namespace Application.Features.Colonies.Queries.Get3DSceneState;

using Domain.Enums;
using Domain.ValueObjects;

public class GetColony3DSceneStateResponse
{
    public int ColonyId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Commander { get; set; } = string.Empty;
    public string Location { get; set; } = string.Empty;
    public string Planet { get; set; } = "Mars";
    public ColonyStats Stats { get; set; } = new();
    public List<SceneBuildingDto> Buildings { get; set; } = [];
    public SceneWeatherDto Weather { get; set; } = new();
    public List<SceneMissionDto> ActiveMissions { get; set; } = [];
    public SceneRoverTelemetryDto RoverTelemetry { get; set; } = new();
}

public class SceneBuildingDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public BuildingType BuildingType { get; set; }
    public string ModelKey { get; set; } = "habitat";
    public string Category { get; set; } = "yaşam";
    public int Level { get; set; }
    public int Health { get; set; }
    public int Workers { get; set; }
    public int MaxWorkers { get; set; }
    public int PowerConsumption { get; set; }
    public int PowerProduction { get; set; }
    public bool IsActive { get; set; }
    public int SlotIndex { get; set; }
    public double X { get; set; }
    public double Z { get; set; }
}

public class SceneWeatherDto
{
    public string Condition { get; set; } = "Calm"; // Calm, DustStorm, SolarStorm, ColdSnap
    public string Label { get; set; } = "Sakin · görüş iyi";
    public double StormIntensity { get; set; } // 0.0 - 1.0
    public double TemperatureC { get; set; } = -63;
    public string? ActiveEventTitle { get; set; }
}

public class SceneMissionDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string TargetZone { get; set; } = string.Empty;
    public int RemainingSols { get; set; }
    public int DurationInSols { get; set; }
    public string RiskLevel { get; set; } = string.Empty;
}

public class SceneRoverTelemetryDto
{
    public string RoverName { get; set; } = "Pato-2";
    public double BatteryPercent { get; set; } = 100;
    public int CompletedReconCount { get; set; }
    public decimal SuggestedReconReward { get; set; } = 40;
}
