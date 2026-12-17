namespace Application.Features.Colonies.Commands.TradeWithEarth;

using Domain.ValueObjects;

public class MarketPriceItemDto
{
    public string ResourceType { get; set; } = string.Empty;
    public string Label { get; set; } = string.Empty;
    public string Unit { get; set; } = string.Empty;
    public decimal BuyPrice { get; set; }
    public decimal SellPrice { get; set; }
    public double TrendPercent { get; set; }
}

public class EarthMarketPricesResponse
{
    public int ColonyId { get; set; }
    public int Sol { get; set; }
    public decimal Credits { get; set; }
    public List<MarketPriceItemDto> Prices { get; set; } = [];
}

public class TradeWithEarthResponse
{
    public bool Success { get; set; } = true;
    public string Side { get; set; } = string.Empty; // Buy | Sell
    public string ResourceType { get; set; } = string.Empty;
    public decimal Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal TotalCredits { get; set; }
    public string Message { get; set; } = string.Empty;
    public ColonyStats Stats { get; set; } = new();
}
