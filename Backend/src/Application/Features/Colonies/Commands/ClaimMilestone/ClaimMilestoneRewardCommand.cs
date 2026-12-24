namespace Application.Features.Colonies.Commands.ClaimMilestone;

using Application.Features.Colonies.Queries.GetAnalytics;
using Application.Features.Colonies.Rules;
using Application.Services.Realtime;
using Application.Services.Repositories;
using Core.Application.Pipelines.Logging;
using Core.CrossCuttingConcerns.Exception.Types;
using Domain.Entities;
using Domain.Enums;
using FluentValidation;
using MediatR;

public class ClaimMilestoneRewardCommand : IRequest<ClaimMilestoneRewardResponse>, ILoggableRequest
{
    public int ColonyId { get; set; } = 1;
    public string MilestoneCode { get; set; } = string.Empty;

    public class ClaimMilestoneRewardCommandHandler(
        IColonyRepository colonyRepository,
        IBuildingRepository buildingRepository,
        IColonistRepository colonistRepository,
        ITechnologyRepository technologyRepository,
        IColonyEventRepository colonyEventRepository,
        IExplorationMissionRepository explorationMissionRepository,
        ColonyBusinessRules colonyBusinessRules,
        IColonyRealtimeNotifier? realtimeNotifier = null
    ) : IRequestHandler<ClaimMilestoneRewardCommand, ClaimMilestoneRewardResponse>
    {
        public async Task<ClaimMilestoneRewardResponse> Handle(
            ClaimMilestoneRewardCommand request,
            CancellationToken cancellationToken
        )
        {
            Colony? colony = await colonyRepository.GetAsync(
                predicate: c => c.Id == request.ColonyId,
                cancellationToken: cancellationToken
            );
            await colonyBusinessRules.ColonyShouldExistWhenRequested(colony);

            var buildings = (await buildingRepository.GetListAsync(b => b.ColonyId == request.ColonyId, size: 100, cancellationToken: cancellationToken)).Items;
            var colonists = (await colonistRepository.GetListAsync(c => c.ColonyId == request.ColonyId, size: 200, cancellationToken: cancellationToken)).Items;
            var technologies = (await technologyRepository.GetListAsync(t => t.ColonyId == request.ColonyId, size: 50, cancellationToken: cancellationToken)).Items;
            var events = (await colonyEventRepository.GetListAsync(e => e.ColonyId == request.ColonyId, size: 100, cancellationToken: cancellationToken)).Items;
            var missions = (await explorationMissionRepository.GetListAsync(m => m.ColonyId == request.ColonyId, size: 50, cancellationToken: cancellationToken)).Items;

            var milestones = ColonyMilestoneEvaluator.Evaluate(
                colony!, buildings, colonists, technologies, events, missions
            );

            var milestone = milestones.FirstOrDefault(m =>
                m.Code.Equals(request.MilestoneCode.Trim(), StringComparison.OrdinalIgnoreCase)
            ) ?? throw new BusinessException("Belirtilen başarım kodu bulunamadı.");

            if (!milestone.IsCompleted)
                throw new BusinessException($"'{milestone.Title}' başarımı henüz tamamlanmadı ({milestone.CurrentValue}/{milestone.TargetValue}).");

            if (milestone.IsClaimed)
                throw new BusinessException($"'{milestone.Title}' başarım ödülü daha önce alındı.");

            colony!.Stats.Credits += milestone.RewardCredits;
            colony.LastActiveDate = DateTime.UtcNow;
            await colonyRepository.UpdateAsync(colony);

            string tag = ColonyMilestoneEvaluator.ClaimTag(milestone.Code);
            await colonyEventRepository.AddAsync(new ColonyEvent(
                colonyId: colony.Id,
                sol: colony.Stats.Sol,
                title: $"Başarım Kazanıldı: {milestone.Title}",
                message: $"{milestone.Description} +{milestone.RewardCredits:0} ₺ ödül koloni kasasına aktarıldı. {tag}",
                type: EventType.Success,
                effectType: EventEffectType.CreditGrant,
                effectValue: milestone.RewardCredits
            ));

            await (realtimeNotifier ?? NullColonyRealtimeNotifier.Instance).NotifyColonyUpdatedAsync(
                new ColonyRealtimeNotification
                {
                    ColonyId = colony.Id,
                    EventType = "MilestoneClaimed",
                    Title = $"Başarım Ödülü: {milestone.Title}",
                    Message = $"+{milestone.RewardCredits:0} ₺ koloni kasasına aktarıldı.",
                    Severity = "success",
                    Sol = colony.Stats.Sol,
                    InvalidatedDomains = ["colony", "colonies", "analytics", "events"],
                },
                cancellationToken
            );

            return new ClaimMilestoneRewardResponse
            {
                Success = true,
                Code = milestone.Code,
                Title = milestone.Title,
                RewardCredits = milestone.RewardCredits,
                Message = $"Tebrikler! '{milestone.Title}' başarımı için +{milestone.RewardCredits:0} ₺ kredi kasaya aktarıldı.",
                Stats = colony.Stats,
            };
        }
    }
}

public class ClaimMilestoneRewardCommandValidator : AbstractValidator<ClaimMilestoneRewardCommand>
{
    public ClaimMilestoneRewardCommandValidator()
    {
        RuleFor(c => c.ColonyId).GreaterThan(0).WithMessage("Geçerli bir koloni kimliği belirtilmelidir.");
        RuleFor(c => c.MilestoneCode).NotEmpty().WithMessage("Başarım kodu boş bırakılamaz.").MaximumLength(50);
    }
}
