namespace Application.Features.Colonies.Commands.TransferResources;

using Application.Features.Colonies.Rules;
using Application.Services.Realtime;
using Application.Services.Repositories;
using Core.Application.Pipelines.Logging;
using Core.CrossCuttingConcerns.Exception.Types;
using Domain.Entities;
using Domain.Enums;
using MediatR;

public class TransferResourcesCommand : IRequest<TransferResourcesResponse>, ILoggableRequest
{
    public int SourceColonyId { get; set; } = 1;
    public int TargetColonyId { get; set; }
    public string ResourceType { get; set; } = string.Empty; // Food, Water, Minerals, Power, Credits
    public decimal Amount { get; set; }

    public class TransferResourcesCommandHandler(
        IColonyRepository colonyRepository,
        IColonyEventRepository colonyEventRepository,
        ColonyBusinessRules colonyBusinessRules,
        IColonyRealtimeNotifier? realtimeNotifier = null
    ) : IRequestHandler<TransferResourcesCommand, TransferResourcesResponse>
    {
        public async Task<TransferResourcesResponse> Handle(
            TransferResourcesCommand request,
            CancellationToken cancellationToken
        )
        {
            if (request.SourceColonyId == request.TargetColonyId)
                throw new BusinessException("Kaynak ve hedef koloni aynı olamaz.");

            Colony? source = await colonyRepository.GetAsync(
                predicate: c => c.Id == request.SourceColonyId,
                cancellationToken: cancellationToken
            );
            await colonyBusinessRules.ColonyShouldExistWhenRequested(source);

            Colony? target = await colonyRepository.GetAsync(
                predicate: c => c.Id == request.TargetColonyId,
                cancellationToken: cancellationToken
            );
            await colonyBusinessRules.ColonyShouldExistWhenRequested(target);

            string resourceKey = request.ResourceType.Trim().ToLowerInvariant();
            decimal amount = Math.Round(request.Amount, 2);
            decimal fee = resourceKey == "credits"
                ? Math.Max(50m, Math.Round(amount * 0.03m, 0))
                : 150m;

            decimal received;
            string unit;
            string trLabel;

            switch (resourceKey)
            {
                case "food":
                case "besin":
                    if (source!.Stats.Food < amount)
                        throw new BusinessException($"Yetersiz besin stoğu. Mevcut: {source.Stats.Food:0} kg");
                    if (source.Stats.Credits < fee)
                        throw new BusinessException($"Lojistik taşıma ücreti ({fee:0} ₺) için yetersiz kredi.");
                    source.Stats.Food -= amount;
                    source.Stats.Credits -= fee;
                    decimal foodSpace = Math.Max(0, target!.Stats.MaxFood - target.Stats.Food);
                    received = Math.Min(amount, foodSpace);
                    if (received <= 0)
                        throw new BusinessException($"{target.Name} besin depoları tamamen dolu.");
                    target.Stats.Food += received;
                    unit = "kg";
                    trLabel = "Besin";
                    break;

                case "water":
                case "su":
                    if (source!.Stats.Water < amount)
                        throw new BusinessException($"Yetersiz su stoğu. Mevcut: {source.Stats.Water:0} L");
                    if (source.Stats.Credits < fee)
                        throw new BusinessException($"Lojistik taşıma ücreti ({fee:0} ₺) için yetersiz kredi.");
                    source.Stats.Water -= amount;
                    source.Stats.Credits -= fee;
                    decimal waterSpace = Math.Max(0, target!.Stats.MaxWater - target.Stats.Water);
                    received = Math.Min(amount, waterSpace);
                    if (received <= 0)
                        throw new BusinessException($"{target.Name} su tankları tamamen dolu.");
                    target.Stats.Water += received;
                    unit = "L";
                    trLabel = "Su";
                    break;

                case "minerals":
                case "maden":
                    if (source!.Stats.Minerals < amount)
                        throw new BusinessException($"Yetersiz maden stoğu. Mevcut: {source.Stats.Minerals:0} t");
                    if (source.Stats.Credits < fee)
                        throw new BusinessException($"Lojistik taşıma ücreti ({fee:0} ₺) için yetersiz kredi.");
                    source.Stats.Minerals -= amount;
                    source.Stats.Credits -= fee;
                    received = amount;
                    target!.Stats.Minerals += received;
                    unit = "t";
                    trLabel = "Maden";
                    break;

                case "power":
                case "enerji":
                    if (source!.Stats.Power < amount)
                        throw new BusinessException($"Yetersiz enerji hücresi. Mevcut: {source.Stats.Power:0} kW");
                    if (source.Stats.Credits < fee)
                        throw new BusinessException($"Lojistik taşıma ücreti ({fee:0} ₺) için yetersiz kredi.");
                    source.Stats.Power -= amount;
                    source.Stats.Credits -= fee;
                    decimal powerSpace = Math.Max(0, target!.Stats.MaxPower - target.Stats.Power);
                    received = Math.Min(amount, powerSpace);
                    if (received <= 0)
                        throw new BusinessException($"{target.Name} enerji bataryaları tamamen dolu.");
                    target.Stats.Power += received;
                    unit = "kW";
                    trLabel = "Enerji";
                    break;

                case "credits":
                case "kredi":
                    if (source!.Stats.Credits < amount + fee)
                        throw new BusinessException($"Yetersiz kredi. Gerekli: {amount + fee:0} ₺ (transfer + {fee:0} ₺ komisyon)");
                    source.Stats.Credits -= (amount + fee);
                    received = amount;
                    target!.Stats.Credits += received;
                    unit = "₺";
                    trLabel = "Kredi";
                    break;

                default:
                    throw new BusinessException("Geçersiz kaynak türü. Desteklenenler: Food, Water, Minerals, Power, Credits.");
            }

            source.LastActiveDate = DateTime.UtcNow;
            target.LastActiveDate = DateTime.UtcNow;
            await colonyRepository.UpdateAsync(source);
            await colonyRepository.UpdateAsync(target);

            await colonyEventRepository.AddAsync(new ColonyEvent(
                colonyId: source.Id,
                sol: source.Stats.Sol,
                title: $"Kargo Transferi → {target.Name}",
                message: $"{target.Name} kolonisine {amount:0} {unit} {trLabel} kargo mekiği ile gönderildi (Lojistik ücreti: {fee:0} ₺).",
                type: EventType.Info
            ));

            await colonyEventRepository.AddAsync(new ColonyEvent(
                colonyId: target.Id,
                sol: target.Stats.Sol,
                title: $"Kargo Alındı ← {source.Name}",
                message: $"{source.Name} kolonisinden {received:0} {unit} {trLabel} ikmal kargosu ulaştı.",
                type: EventType.Success
            ));

            var notifier = realtimeNotifier ?? NullColonyRealtimeNotifier.Instance;
            await notifier.NotifyColonyUpdatedAsync(
                new ColonyRealtimeNotification
                {
                    ColonyId = source.Id,
                    EventType = "ResourceTransfer",
                    Title = $"Kargo Sevk Edildi → {target.Name}",
                    Message = $"{amount:0} {unit} {trLabel} gönderildi (Lojistik: -{fee:0} ₺).",
                    Severity = "info",
                    Sol = source.Stats.Sol,
                    InvalidatedDomains = ["colony", "colonies", "analytics", "events", "market", "scene"],
                },
                cancellationToken
            );

            await notifier.NotifyColonyUpdatedAsync(
                new ColonyRealtimeNotification
                {
                    ColonyId = target.Id,
                    EventType = "ResourceTransfer",
                    Title = $"Kargo Ulaştı ← {source.Name}",
                    Message = $"{source.Name} kolonisinden +{received:0} {unit} {trLabel} ikmal kargosu alındı.",
                    Severity = "success",
                    Sol = target.Stats.Sol,
                    InvalidatedDomains = ["colony", "colonies", "analytics", "events", "market", "scene"],
                },
                cancellationToken
            );

            return new TransferResourcesResponse
            {
                Success = true,
                SourceColonyId = source.Id,
                TargetColonyId = target.Id,
                SourceColonyName = source.Name,
                TargetColonyName = target.Name,
                ResourceType = trLabel,
                AmountSent = amount,
                AmountReceived = received,
                LogisticsFeeCredits = fee,
                Message = $"{source.Name} → {target.Name}: {received:0} {unit} {trLabel} başarıyla sevk edildi (Lojistik: -{fee:0} ₺).",
                SourceStats = source.Stats,
                TargetStats = target.Stats,
            };
        }
    }
}
