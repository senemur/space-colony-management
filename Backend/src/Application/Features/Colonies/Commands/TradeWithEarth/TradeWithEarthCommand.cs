namespace Application.Features.Colonies.Commands.TradeWithEarth;

using Application.Features.Colonies.Rules;
using Application.Services.Realtime;
using Application.Services.Repositories;
using Core.Application.Pipelines.Logging;
using Core.CrossCuttingConcerns.Exception.Types;
using Domain.Entities;
using Domain.Enums;
using MediatR;

public static class EarthMarketPricing
{
    private static readonly (string Key, string Label, string Unit, decimal BaseBuy, decimal BaseSell, double Freq)[] Catalog =
    [
        ("Food", "Besin", "kg", 18m, 12m, 0.45),
        ("Water", "Su", "L", 22m, 15m, 0.35),
        ("Minerals", "Maden", "t", 16m, 11m, 0.60),
        ("Power", "Enerji Hücresi", "kW", 20m, 13m, 0.50),
        ("Oxygen", "Oksijen Tüpü", "%", 35m, 22m, 0.30),
    ];

    public static List<MarketPriceItemDto> GetPricesForSol(int sol)
    {
        return Catalog.Select(item =>
        {
            double wave = Math.Sin((sol + 1) * item.Freq) * 0.14; // ±14% dynamic market fluctuation
            decimal buy = Math.Max(5m, Math.Round(item.BaseBuy * (decimal)(1.0 + wave), 0));
            decimal sell = Math.Max(3m, Math.Round(item.BaseSell * (decimal)(1.0 + wave), 0));
            return new MarketPriceItemDto
            {
                ResourceType = item.Key,
                Label = item.Label,
                Unit = item.Unit,
                BuyPrice = buy,
                SellPrice = sell,
                TrendPercent = Math.Round(wave * 100.0, 1),
            };
        }).ToList();
    }
}

public class GetEarthMarketQuery : IRequest<EarthMarketPricesResponse>
{
    public int ColonyId { get; set; } = 1;

    public class GetEarthMarketQueryHandler(
        IColonyRepository colonyRepository,
        ColonyBusinessRules colonyBusinessRules
    ) : IRequestHandler<GetEarthMarketQuery, EarthMarketPricesResponse>
    {
        public async Task<EarthMarketPricesResponse> Handle(
            GetEarthMarketQuery request,
            CancellationToken cancellationToken
        )
        {
            Colony? colony = await colonyRepository.GetAsync(
                predicate: c => c.Id == request.ColonyId,
                cancellationToken: cancellationToken
            );
            await colonyBusinessRules.ColonyShouldExistWhenRequested(colony);

            return new EarthMarketPricesResponse
            {
                ColonyId = colony!.Id,
                Sol = colony.Stats.Sol,
                Credits = colony.Stats.Credits,
                Prices = EarthMarketPricing.GetPricesForSol(colony.Stats.Sol),
            };
        }
    }
}

public class TradeWithEarthCommand : IRequest<TradeWithEarthResponse>, ILoggableRequest
{
    public int ColonyId { get; set; } = 1;
    public string Side { get; set; } = "Buy"; // Buy | Sell
    public string ResourceType { get; set; } = string.Empty;
    public decimal Quantity { get; set; }

    public class TradeWithEarthCommandHandler(
        IColonyRepository colonyRepository,
        IColonyEventRepository colonyEventRepository,
        ColonyBusinessRules colonyBusinessRules,
        IColonyRealtimeNotifier? realtimeNotifier = null
    ) : IRequestHandler<TradeWithEarthCommand, TradeWithEarthResponse>
    {
        public async Task<TradeWithEarthResponse> Handle(
            TradeWithEarthCommand request,
            CancellationToken cancellationToken
        )
        {
            Colony? colony = await colonyRepository.GetAsync(
                predicate: c => c.Id == request.ColonyId,
                cancellationToken: cancellationToken
            );
            await colonyBusinessRules.ColonyShouldExistWhenRequested(colony);

            var prices = EarthMarketPricing.GetPricesForSol(colony!.Stats.Sol);
            var item = prices.FirstOrDefault(p =>
                p.ResourceType.Equals(request.ResourceType.Trim(), StringComparison.OrdinalIgnoreCase)
            ) ?? throw new BusinessException("Borsada bu kaynak türü bulunamadı.");

            bool isBuy = request.Side.Equals("Buy", StringComparison.OrdinalIgnoreCase);
            bool isSell = request.Side.Equals("Sell", StringComparison.OrdinalIgnoreCase);
            if (!isBuy && !isSell)
                throw new BusinessException("İşlem yönü 'Buy' veya 'Sell' olmalıdır.");

            decimal qty = Math.Round(request.Quantity, 2);
            decimal unitPrice = isBuy ? item.BuyPrice : item.SellPrice;
            decimal totalCredits = Math.Round(qty * unitPrice, 2);

            if (isBuy)
            {
                if (colony.Stats.Credits < totalCredits)
                    throw new BusinessException($"Yetersiz kredi! Gerekli: {totalCredits:0} ₺, Mevcut: {colony.Stats.Credits:0} ₺");

                switch (item.ResourceType)
                {
                    case "Food":
                        colony.Stats.Food = Math.Min(colony.Stats.MaxFood, colony.Stats.Food + qty);
                        break;
                    case "Water":
                        colony.Stats.Water = Math.Min(colony.Stats.MaxWater, colony.Stats.Water + qty);
                        break;
                    case "Minerals":
                        colony.Stats.Minerals += qty;
                        break;
                    case "Power":
                        colony.Stats.Power = Math.Min(colony.Stats.MaxPower, colony.Stats.Power + qty);
                        break;
                    case "Oxygen":
                        colony.Stats.Oxygen = Math.Min(colony.Stats.MaxOxygen, colony.Stats.Oxygen + qty);
                        break;
                }
                colony.Stats.Credits -= totalCredits;
            }
            else
            {
                switch (item.ResourceType)
                {
                    case "Food":
                        if (colony.Stats.Food < qty)
                            throw new BusinessException($"Satılacak yeterli besin yok. Mevcut: {colony.Stats.Food:0} kg");
                        colony.Stats.Food -= qty;
                        break;
                    case "Water":
                        if (colony.Stats.Water < qty)
                            throw new BusinessException($"Satılacak yeterli su yok. Mevcut: {colony.Stats.Water:0} L");
                        colony.Stats.Water -= qty;
                        break;
                    case "Minerals":
                        if (colony.Stats.Minerals < qty)
                            throw new BusinessException($"Satılacak yeterli maden yok. Mevcut: {colony.Stats.Minerals:0} t");
                        colony.Stats.Minerals -= qty;
                        break;
                    case "Power":
                        if (colony.Stats.Power < qty)
                            throw new BusinessException($"Satılacak yeterli enerji yok. Mevcut: {colony.Stats.Power:0} kW");
                        colony.Stats.Power -= qty;
                        break;
                    case "Oxygen":
                        if (colony.Stats.Oxygen < qty)
                            throw new BusinessException($"Satılacak yeterli oksijen yok. Mevcut: %{colony.Stats.Oxygen:0}");
                        colony.Stats.Oxygen -= qty;
                        break;
                }
                colony.Stats.Credits += totalCredits;
            }

            colony.LastActiveDate = DateTime.UtcNow;
            await colonyRepository.UpdateAsync(colony);

            string summary = isBuy
                ? $"Dünya kargo borsasından {qty:0} {item.Unit} {item.Label} satın alındı (-{totalCredits:0} ₺)."
                : $"Dünya kargo borsasına {qty:0} {item.Unit} {item.Label} satıldı (+{totalCredits:0} ₺).";

            await colonyEventRepository.AddAsync(new ColonyEvent(
                colonyId: colony.Id,
                sol: colony.Stats.Sol,
                title: isBuy ? $"Dünya İthalatı: {item.Label}" : $"Dünya İhracatı: {item.Label}",
                message: summary,
                type: isBuy ? EventType.Info : EventType.Success,
                effectType: isBuy ? EventEffectType.None : EventEffectType.CreditGrant,
                effectValue: isBuy ? 0 : totalCredits
            ));

            await (realtimeNotifier ?? NullColonyRealtimeNotifier.Instance).NotifyColonyUpdatedAsync(
                new ColonyRealtimeNotification
                {
                    ColonyId = colony.Id,
                    EventType = "EarthTrade",
                    Title = isBuy ? $"Dünya İthalatı: {item.Label}" : $"Dünya İhracatı: {item.Label}",
                    Message = summary,
                    Severity = isBuy ? "info" : "success",
                    Sol = colony.Stats.Sol,
                    InvalidatedDomains = ["colony", "colonies", "analytics", "market", "events", "scene"],
                },
                cancellationToken
            );

            return new TradeWithEarthResponse
            {
                Success = true,
                Side = isBuy ? "Buy" : "Sell",
                ResourceType = item.ResourceType,
                Quantity = qty,
                UnitPrice = unitPrice,
                TotalCredits = totalCredits,
                Message = summary,
                Stats = colony.Stats,
            };
        }
    }
}
