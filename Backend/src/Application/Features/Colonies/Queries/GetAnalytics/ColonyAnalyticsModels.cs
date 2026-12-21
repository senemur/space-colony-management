namespace Application.Features.Colonies.Queries.GetAnalytics;

using Domain.ValueObjects;

public class SolTrendPointDto
{
    public int Sol { get; set; }
    public decimal Power { get; set; }
    public decimal Water { get; set; }
    public decimal Food { get; set; }
    public decimal Oxygen { get; set; }
    public decimal Minerals { get; set; }
    public decimal Credits { get; set; }
}

public class ResourceNetBalanceDto
{
    public decimal PowerNet { get; set; }
    public decimal WaterNet { get; set; }
    public decimal FoodNet { get; set; }
    public decimal OxygenNet { get; set; }
    public decimal MineralsNet { get; set; }
    public int PowerProduction { get; set; }
    public int PowerConsumption { get; set; }
}

public class ColonyMilestoneDto
{
    public string Code { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty; // Building, Crew, Science, Exploration, Economy, Survival
    public decimal CurrentValue { get; set; }
    public decimal TargetValue { get; set; }
    public int ProgressPercent { get; set; }
    public bool IsCompleted { get; set; }
    public bool IsClaimed { get; set; }
    public decimal RewardCredits { get; set; }
}

public class GetColonyAnalyticsResponse
{
    public int ColonyId { get; set; }
    public string ColonyName { get; set; } = string.Empty;
    public int CurrentSol { get; set; }
    public ResourceNetBalanceDto NetBalance { get; set; } = new();
    public List<SolTrendPointDto> Trends { get; set; } = [];
    public List<ColonyMilestoneDto> Milestones { get; set; } = [];
    public int CompletedMilestonesCount { get; set; }
    public int ClaimedMilestonesCount { get; set; }
    public int TotalMilestonesCount { get; set; }
}

public class ClaimMilestoneRewardResponse
{
    public bool Success { get; set; } = true;
    public string Code { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public decimal RewardCredits { get; set; }
    public string Message { get; set; } = string.Empty;
    public ColonyStats Stats { get; set; } = new();
}
