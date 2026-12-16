namespace Application.Features.Colonies.Commands.UpdateSettings;

using Application.Features.Colonies.Rules;
using Application.Services.Repositories;
using Core.Application.Pipelines.Logging;
using Domain.Entities;
using MediatR;

public class UpdateColonySettingsCommand : IRequest<UpdatedColonySettingsResponse>, ILoggableRequest
{
    public int ColonyId { get; set; } = 1;
    public string Name { get; set; } = string.Empty;
    public string Commander { get; set; } = string.Empty;
    public string? Description { get; set; }

    public class UpdateColonySettingsCommandHandler(
        IColonyRepository colonyRepository,
        ColonyBusinessRules colonyBusinessRules
    ) : IRequestHandler<UpdateColonySettingsCommand, UpdatedColonySettingsResponse>
    {
        public async Task<UpdatedColonySettingsResponse> Handle(
            UpdateColonySettingsCommand request,
            CancellationToken cancellationToken
        )
        {
            Colony? colony = await colonyRepository.GetAsync(
                predicate: c => c.Id == request.ColonyId,
                cancellationToken: cancellationToken
            );
            await colonyBusinessRules.ColonyShouldExistWhenRequested(colony);

            colony!.Name = request.Name.Trim();
            colony.Commander = request.Commander.Trim();
            if (request.Description != null)
            {
                colony.Description = request.Description.Trim();
            }
            colony.UpdatedDate = DateTime.UtcNow;

            await colonyRepository.UpdateAsync(colony);

            return new UpdatedColonySettingsResponse
            {
                Id = colony.Id,
                Name = colony.Name,
                Commander = colony.Commander,
                Description = colony.Description,
                UpdatedDate = colony.UpdatedDate ?? DateTime.UtcNow,
            };
        }
    }
}
