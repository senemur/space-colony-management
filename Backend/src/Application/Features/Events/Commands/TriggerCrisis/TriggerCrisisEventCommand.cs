namespace Application.Features.Events.Commands.TriggerCrisis;

using Application.Features.Colonies.Rules;
using Application.Features.Events.Queries.GetEventsByColonyId;
using Application.Services.Realtime;
using Application.Services.Repositories;
using Core.Application.Pipelines.Logging;
using Domain.Entities;
using Domain.Enums;
using MediatR;

public class TriggerCrisisEventCommand : IRequest<ColonyEventDto>, ILoggableRequest
{
    public int ColonyId { get; set; } = 1;

    public class TriggerCrisisEventCommandHandler(
        IColonyRepository colonyRepository,
        IColonyEventRepository colonyEventRepository,
        ColonyBusinessRules colonyBusinessRules,
        IColonyRealtimeNotifier? realtimeNotifier = null
    ) : IRequestHandler<TriggerCrisisEventCommand, ColonyEventDto>
    {
        public async Task<ColonyEventDto> Handle(
            TriggerCrisisEventCommand request,
            CancellationToken cancellationToken
        )
        {
            Colony? colony = await colonyRepository.GetAsync(
                predicate: c => c.Id == request.ColonyId,
                cancellationToken: cancellationToken
            );
            await colonyBusinessRules.ColonyShouldExistWhenRequested(colony);

            var crises = new Func<ColonyEvent>[]
            {
                () => new ColonyEvent(
                    colonyId: colony!.Id,
                    sol: colony.Stats.Sol,
                    title: "Mars Toz Fırtınası Yaklaşıyor",
                    message: "Kuzey kraterlerinden yoğun toz cephesi yaklaşıyor. Solar paneller %30 verim kaybı riski altında — Komutan kararı bekleniyor.",
                    type: EventType.Warning,
                    effectType: EventEffectType.PowerProductionModifier,
                    effectValue: -30,
                    durationInSols: 2,
                    remainingSols: 2,
                    isActive: true
                ),
                () => new ColonyEvent(
                    colonyId: colony!.Id,
                    sol: colony.Stats.Sol,
                    title: "Güneş Fırtınası & Radyasyon Patlaması",
                    message: "Yüksek enerjili güneş patlaması tespit edildi! Manyetik kalkan veya enerji hasadı kararı verilmelidir.",
                    type: EventType.Critical,
                    effectType: EventEffectType.PowerProductionModifier,
                    effectValue: -25,
                    durationInSols: 2,
                    remainingSols: 2,
                    isActive: true
                ),
                () => new ColonyEvent(
                    colonyId: colony!.Id,
                    sol: colony.Stats.Sol,
                    title: "Güç Dağıtım Şebekesi Dalgalanması",
                    message: "Ana reaktör dağıtım hattında voltaj dalgalanması oluştu. Acil onarım veya tasarruf protokolü seçin.",
                    type: EventType.Critical,
                    effectType: EventEffectType.PowerProductionModifier,
                    effectValue: -20,
                    durationInSols: 2,
                    remainingSols: 2,
                    isActive: true
                ),
            };

            var chosen = crises[Random.Shared.Next(crises.Length)]();
            await colonyEventRepository.AddAsync(chosen);

            await (realtimeNotifier ?? NullColonyRealtimeNotifier.Instance).NotifyColonyUpdatedAsync(
                new ColonyRealtimeNotification
                {
                    ColonyId = colony!.Id,
                    EventType = "CrisisTriggered",
                    Title = $"ACİL KRİZ: {chosen.Title}",
                    Message = chosen.Message,
                    Severity = chosen.Type == EventType.Critical ? "error" : "warning",
                    Sol = colony.Stats.Sol,
                    InvalidatedDomains = ["events", "scene", "colony", "analytics"],
                },
                cancellationToken
            );

            return ColonyEventDto.FromEntity(chosen);
        }
    }
}
