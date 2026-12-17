namespace Application.Features.Colonies.Commands.TransferResources;

using Domain.ValueObjects;

public class TransferResourcesResponse
{
    public bool Success { get; set; } = true;
    public int SourceColonyId { get; set; }
    public int TargetColonyId { get; set; }
    public string SourceColonyName { get; set; } = string.Empty;
    public string TargetColonyName { get; set; } = string.Empty;
    public string ResourceType { get; set; } = string.Empty;
    public decimal AmountSent { get; set; }
    public decimal AmountReceived { get; set; }
    public decimal LogisticsFeeCredits { get; set; }
    public string Message { get; set; } = string.Empty;
    public ColonyStats SourceStats { get; set; } = new();
    public ColonyStats TargetStats { get; set; } = new();
}
