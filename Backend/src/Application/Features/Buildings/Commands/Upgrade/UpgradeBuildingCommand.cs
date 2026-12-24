using Application.Features.Buildings.Rules;
using Application.Services.Realtime;
using Application.Services.Repositories;
using AutoMapper;
using Core.Application.Pipelines.Logging;
using Domain.Entities;
using MediatR;

namespace Application.Features.Buildings.Commands.Upgrade;

public class UpgradeBuildingCommand : IRequest<UpgradedBuildingResponse>, ILoggableRequest
{
    public int Id { get; set; }

    public class UpgradeBuildingCommandHandler(
        IBuildingRepository buildingRepository,
        IMapper mapper,
        BuildingBusinessRules buildingBusinessRules,
        IColonyRealtimeNotifier? realtimeNotifier = null
    ) : IRequestHandler<UpgradeBuildingCommand, UpgradedBuildingResponse>
    {
        public async Task<UpgradedBuildingResponse> Handle(
            UpgradeBuildingCommand request,
            CancellationToken cancellationToken
        )
        {
            Building? building = await buildingRepository.GetAsync(
                predicate: b => b.Id == request.Id,
                cancellationToken: cancellationToken
            );

            await buildingBusinessRules.BuildingShouldExistWhenSelected(building);
            await buildingBusinessRules.BuildingMustBeActiveToUpgrade(building!.IsActive);
            await buildingBusinessRules.BuildingLevelCannotExceedMaxLimit(building.Level);

            // Yükseltme formülü: Seviye + 1, Kapasite %25 artar, Enerji tüketimi/üretimi %30 artar
            building.Level += 1;
            building.MaxWorkers = (int)Math.Ceiling(building.MaxWorkers * 1.25);
            if (building.PowerProduction > 0)
                building.PowerProduction = (int)Math.Ceiling(building.PowerProduction * 1.3);
            if (building.PowerConsumption > 0)
                building.PowerConsumption = (int)Math.Ceiling(building.PowerConsumption * 1.3);

            await buildingRepository.UpdateAsync(building);

            await (realtimeNotifier ?? NullColonyRealtimeNotifier.Instance).NotifyColonyUpdatedAsync(
                new ColonyRealtimeNotification
                {
                    ColonyId = building.ColonyId,
                    EventType = "BuildingUpdated",
                    Title = $"Bina Yükseltildi: {building.Name}",
                    Message = $"{building.Name} Seviye {building.Level} düzeyine ulaştı.",
                    Severity = "success",
                    InvalidatedDomains = ["buildings", "colony", "colonies", "analytics", "scene"],
                },
                cancellationToken
            );

            return mapper.Map<UpgradedBuildingResponse>(building);
        }
    }
}
