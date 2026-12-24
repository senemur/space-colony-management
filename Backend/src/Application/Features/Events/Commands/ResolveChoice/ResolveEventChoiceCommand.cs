namespace Application.Features.Events.Commands.ResolveChoice;

using Application.Features.Colonies.Rules;
using Application.Features.Events.Constants;
using Application.Services.Realtime;
using Application.Services.Repositories;
using Core.Application.Pipelines.Logging;
using Core.CrossCuttingConcerns.Exception.Types;
using Domain.Entities;
using Domain.Enums;
using Domain.ValueObjects;
using FluentValidation;
using MediatR;

public class ResolveEventChoiceResponse
{
    public bool Success { get; set; } = true;
    public int EventId { get; set; }
    public string ChoiceId { get; set; } = string.Empty;
    public string ChoiceLabel { get; set; } = string.Empty;
    public string OutcomeMessage { get; set; } = string.Empty;
    public ColonyStats Stats { get; set; } = new();
}

public class ResolveEventChoiceCommand : IRequest<ResolveEventChoiceResponse>, ILoggableRequest
{
    public int EventId { get; set; }
    public string ChoiceId { get; set; } = "A"; // "A" or "B"

    public class ResolveEventChoiceCommandHandler(
        IColonyEventRepository colonyEventRepository,
        IColonyRepository colonyRepository,
        IColonistRepository colonistRepository,
        ColonyBusinessRules colonyBusinessRules,
        IColonyRealtimeNotifier? realtimeNotifier = null
    ) : IRequestHandler<ResolveEventChoiceCommand, ResolveEventChoiceResponse>
    {
        public async Task<ResolveEventChoiceResponse> Handle(
            ResolveEventChoiceCommand request,
            CancellationToken cancellationToken
        )
        {
            ColonyEvent? ev = await colonyEventRepository.GetAsync(
                predicate: e => e.Id == request.EventId,
                cancellationToken: cancellationToken
            );
            if (ev == null)
                throw new BusinessException("Karar verilecek olay kaydı bulunamadı.");

            if (!EventDecisionCatalog.RequiresDecision(ev))
                throw new BusinessException("Bu olay için bekleyen bir komutan kararı bulunmuyor.");

            Colony? colony = await colonyRepository.GetAsync(
                predicate: c => c.Id == ev.ColonyId,
                cancellationToken: cancellationToken
            );
            await colonyBusinessRules.ColonyShouldExistWhenRequested(colony);

            string choice = request.ChoiceId.Trim().ToUpperInvariant();
            var choices = EventDecisionCatalog.GetChoicesForEvent(ev);
            var selected = choices.FirstOrDefault(c => c.ChoiceId == choice)
                ?? throw new BusinessException("Geçersiz seçenek. 'A' veya 'B' seçilmelidir.");

            string titleLower = ev.Title.ToLowerInvariant();
            string outcome;

            if (titleLower.Contains("güneş") || titleLower.Contains("solar") || titleLower.Contains("radyasyon"))
            {
                if (choice == "A")
                {
                    if (colony!.Stats.Credits < 800m)
                        throw new BusinessException("Manyetik sığınak protokolü için 800 ₺ kredi gerekli.");
                    colony.Stats.Credits -= 800m;
                    colony.Stats.SafetyScore = Math.Min(100, colony.Stats.SafetyScore + 5);
                    await AdjustColonistsAsync(ev.ColonyId, +8, +8, cancellationToken);
                    outcome = "Manyetik sığınak protokolü başarıyla uygulandı! Mürettebat korundu (+8 Sağlık/Moral, -800 ₺).";
                }
                else
                {
                    colony!.Stats.Power = Math.Min(colony.Stats.MaxPower, colony.Stats.Power + 90m);
                    colony.Stats.Credits += 600m;
                    await AdjustColonistsAsync(ev.ColonyId, -8, -5, cancellationToken);
                    outcome = "Yüksek enerji hasadı yapıldı (+90 kW Enerji, +600 ₺ Bilim Geliri), ancak radyasyon mürettebatı yordu (-8 Sağlık).";
                }
            }
            else if (titleLower.Contains("toz") || titleLower.Contains("fırtına") || titleLower.Contains("storm"))
            {
                if (choice == "A")
                {
                    if (colony!.Stats.Credits < 600m)
                        throw new BusinessException("Acil kalkan protokolü için 600 ₺ kredi gerekli.");
                    colony.Stats.Credits -= 600m;
                    colony.Stats.Power = Math.Max(0, colony.Stats.Power - 20m);
                    colony.Stats.SafetyScore = Math.Min(100, colony.Stats.SafetyScore + 5);
                    outcome = "Elektrostatik kalkanlar toz fırtınasını bastırdı! Tesisler korundu (-600 ₺, -20 kW, +5 Güvenlik).";
                }
                else
                {
                    colony!.Stats.Minerals += 75m;
                    colony.Stats.SafetyScore = Math.Max(0, colony.Stats.SafetyScore - 4);
                    outcome = "Fırtına sırasında yüzeye çıkan damardan +75 t Maden toplandı (-4 Güvenlik).";
                }
            }
            else if (titleLower.Contains("şebeke") || titleLower.Contains("güç") || titleLower.Contains("enerji"))
            {
                if (choice == "A")
                {
                    if (colony!.Stats.Minerals < 120m)
                        throw new BusinessException("Yedek kapasitör üretimi için 120 t maden gerekli.");
                    colony.Stats.Minerals -= 120m;
                    colony.Stats.Power = Math.Min(colony.Stats.MaxPower, colony.Stats.Power + 45m);
                    colony.Stats.SafetyScore = Math.Min(100, colony.Stats.SafetyScore + 5);
                    outcome = "Ana güç hattı yedek kapasitörlerle onarıldı (+45 kW Enerji, +5 Güvenlik, -120 t Maden).";
                }
                else
                {
                    colony!.Stats.Food = Math.Max(0, colony.Stats.Food - 20m);
                    outcome = "Düşük güç tasarruf moduyla şebeke dengelendi (-20 kg Besin, kredi harcanmadı).";
                }
            }
            else
            {
                if (choice == "A")
                {
                    if (colony!.Stats.Credits < 450m)
                        throw new BusinessException("Acil müdahale ekibi için 450 ₺ kredi gerekli.");
                    colony.Stats.Credits -= 450m;
                    colony.Stats.SafetyScore = Math.Min(100, colony.Stats.SafetyScore + 4);
                    outcome = "Acil müdahale ekibi krizi başarıyla çözdü (-450 ₺ Kredi, +4 Güvenlik).";
                }
                else
                {
                    colony!.Stats.Minerals += 45m;
                    colony.Stats.SafetyScore = Math.Max(0, colony.Stats.SafetyScore - 3);
                    outcome = "Durum kontrollü şekilde kapatıldı ve +45 t geri dönüştürülmüş maden kazanıldı (-3 Güvenlik).";
                }
            }

            ev.IsActive = false;
            ev.RemainingSols = 0;
            ev.Type = choice == "A" ? EventType.Success : EventType.Info;
            ev.Message = $"{ev.Message} [KARAR: {selected.Label} → {outcome}]";

            await colonyEventRepository.UpdateAsync(ev);
            colony.LastActiveDate = DateTime.UtcNow;
            await colonyRepository.UpdateAsync(colony);

            await (realtimeNotifier ?? NullColonyRealtimeNotifier.Instance).NotifyColonyUpdatedAsync(
                new ColonyRealtimeNotification
                {
                    ColonyId = colony.Id,
                    EventType = "CrisisResolved",
                    Title = $"Kriz Kararı: {selected.Label}",
                    Message = outcome,
                    Severity = choice == "A" ? "success" : "info",
                    Sol = colony.Stats.Sol,
                    InvalidatedDomains = ["colony", "colonies", "colonists", "events", "analytics", "scene"],
                },
                cancellationToken
            );

            return new ResolveEventChoiceResponse
            {
                Success = true,
                EventId = ev.Id,
                ChoiceId = selected.ChoiceId,
                ChoiceLabel = selected.Label,
                OutcomeMessage = outcome,
                Stats = colony.Stats,
            };
        }

        private async Task AdjustColonistsAsync(int colonyId, int healthDelta, int moraleDelta, CancellationToken ct)
        {
            var colonists = await colonistRepository.GetListAsync(
                predicate: c => c.ColonyId == colonyId,
                size: 200,
                cancellationToken: ct
            );
            foreach (var c in colonists.Items)
            {
                c.Health = Math.Clamp(c.Health + healthDelta, 10, 100);
                c.Morale = Math.Clamp(c.Morale + moraleDelta, 10, 100);
                await colonistRepository.UpdateAsync(c);
            }
        }
    }
}

public class ResolveEventChoiceCommandValidator : AbstractValidator<ResolveEventChoiceCommand>
{
    public ResolveEventChoiceCommandValidator()
    {
        RuleFor(c => c.EventId).GreaterThan(0).WithMessage("Geçerli bir olay kimliği belirtilmelidir.");
        RuleFor(c => c.ChoiceId)
            .Must(x => x.Equals("A", StringComparison.OrdinalIgnoreCase) || x.Equals("B", StringComparison.OrdinalIgnoreCase))
            .WithMessage("Karar seçeneği 'A' veya 'B' olmalıdır.");
    }
}
