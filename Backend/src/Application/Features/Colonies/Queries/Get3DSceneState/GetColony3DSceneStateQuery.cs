namespace Application.Features.Colonies.Queries.Get3DSceneState;

using Application.Features.Colonies.Rules;
using Application.Services.Repositories;
using Domain.Entities;
using Domain.Enums;
using MediatR;

public class GetColony3DSceneStateQuery : IRequest<GetColony3DSceneStateResponse>
{
    public int ColonyId { get; set; } = 1;

    public class GetColony3DSceneStateQueryHandler(
        IColonyRepository colonyRepository,
        IBuildingRepository buildingRepository,
        IColonyEventRepository colonyEventRepository,
        IExplorationMissionRepository explorationMissionRepository,
        ColonyBusinessRules colonyBusinessRules
    ) : IRequestHandler<GetColony3DSceneStateQuery, GetColony3DSceneStateResponse>
    {
        // Her bina türü için geniş ve çakışmayan deterministik Mars yüzey koordinat slotları
        private static readonly Dictionary<BuildingType, (string ModelKey, string Category, (double X, double Z)[] Slots)> BuildingSlots = new()
        {
            [BuildingType.Habitat] = ("habitat", "yaşam", [(0, 0), (24, 14), (-24, -14), (28, 34), (-30, -34)]),
            [BuildingType.SolarPanel] = ("solar", "enerji", [(36, -24), (56, -36), (32, -48), (66, -18), (50, -58)]),
            [BuildingType.Greenhouse] = ("farm", "yaşam", [(6, 42), (-26, 44), (38, 46), (-44, 28), (8, 70)]),
            [BuildingType.Mine] = ("mine", "endüstri", [(-34, 20), (-56, 12), (-50, -18), (-64, 34), (-68, -4)]),
            [BuildingType.WaterExtractor] = ("water", "yaşam", [(52, -6), (72, 10), (66, -32), (80, -10), (48, 16)]),
            [BuildingType.ResearchLab] = ("lab", "bilim", [(14, -38), (-14, -44), (-38, -46), (18, -64), (-16, -68)]),
        };

        public async Task<GetColony3DSceneStateResponse> Handle(
            GetColony3DSceneStateQuery request,
            CancellationToken cancellationToken
        )
        {
            Colony? colony = await colonyRepository.GetAsync(
                predicate: c => c.Id == request.ColonyId,
                cancellationToken: cancellationToken
            );
            await colonyBusinessRules.ColonyShouldExistWhenRequested(colony);

            var buildingsPage = await buildingRepository.GetListAsync(
                predicate: b => b.ColonyId == request.ColonyId,
                size: 100,
                cancellationToken: cancellationToken
            );

            var eventsPage = await colonyEventRepository.GetListAsync(
                predicate: e => e.ColonyId == request.ColonyId,
                size: 50,
                cancellationToken: cancellationToken
            );

            var missionsPage = await explorationMissionRepository.GetListAsync(
                predicate: m => m.ColonyId == request.ColonyId && m.Status == MissionStatus.InProgress,
                size: 20,
                cancellationToken: cancellationToken
            );

            // Deterministik slot ataması (aynı türdeki yeni binalar üst üste binmez)
            var typeCounters = new Dictionary<BuildingType, int>();
            var sceneBuildings = new List<SceneBuildingDto>();

            foreach (var b in buildingsPage.Items.OrderBy(x => x.Id))
            {
                typeCounters.TryGetValue(b.BuildingType, out int slotIndex);
                typeCounters[b.BuildingType] = slotIndex + 1;

                var (modelKey, category, coords) = ComputeBuildingPlacement(b.BuildingType, slotIndex);

                sceneBuildings.Add(new SceneBuildingDto
                {
                    Id = b.Id,
                    Name = b.Name,
                    BuildingType = b.BuildingType,
                    ModelKey = modelKey,
                    Category = category,
                    Level = b.Level,
                    Health = b.Health,
                    Workers = b.Workers,
                    MaxWorkers = b.MaxWorkers,
                    PowerConsumption = b.PowerConsumption,
                    PowerProduction = b.PowerProduction,
                    IsActive = b.IsActive,
                    SlotIndex = slotIndex,
                    X = coords.X,
                    Z = coords.Z,
                });
            }

            // Aktif olaylardan 3D hava durumu / fırtına yoğunluğu hesapla
            var activeEvents = eventsPage.Items.Where(e => e.IsActive).ToList();
            var weather = ComputeWeather(colony!.Stats.Sol, activeEvents);

            int reconCount = eventsPage.Items.Count(e =>
                e.Title.Contains("Rover", StringComparison.OrdinalIgnoreCase)
                || e.Title.Contains("Anomali", StringComparison.OrdinalIgnoreCase)
            );

            var activeMissions = missionsPage.Items.Select(m => new SceneMissionDto
            {
                Id = m.Id,
                Name = m.Name,
                TargetZone = m.TargetZone,
                RemainingSols = m.RemainingSols,
                DurationInSols = m.DurationInSols,
                RiskLevel = m.RiskLevel.ToString(),
            }).ToList();

            double batteryPct = colony.Stats.MaxPower > 0
                ? Math.Clamp((double)(colony.Stats.Power / colony.Stats.MaxPower) * 100.0, 25.0, 100.0)
                : 100.0;

            return new GetColony3DSceneStateResponse
            {
                ColonyId = colony.Id,
                Name = colony.Name,
                Commander = colony.Commander,
                Location = colony.Location,
                Planet = colony.Planet,
                Stats = colony.Stats,
                Buildings = sceneBuildings,
                Weather = weather,
                ActiveMissions = activeMissions,
                RoverTelemetry = new SceneRoverTelemetryDto
                {
                    RoverName = $"Pato-{colony.Id + 1}",
                    BatteryPercent = Math.Round(batteryPct, 0),
                    CompletedReconCount = reconCount,
                    SuggestedReconReward = 40 + (colony.Stats.Sol > 50 ? 15 : 0),
                },
            };
        }

        private static (string ModelKey, string Category, (double X, double Z) Coords) ComputeBuildingPlacement(
            BuildingType type,
            int slotIndex
        )
        {
            if (BuildingSlots.TryGetValue(type, out var preset))
            {
                if (slotIndex < preset.Slots.Length)
                    return (preset.ModelKey, preset.Category, preset.Slots[slotIndex]);

                // Ekstra binalar için dış çemberde çakışmayan halka konumu
                double angle = ((int)type * 1.1) + (slotIndex * 0.65);
                double radius = 54 + (slotIndex - preset.Slots.Length) * 12;
                return (
                    preset.ModelKey,
                    preset.Category,
                    (Math.Round(Math.Cos(angle) * radius, 1), Math.Round(Math.Sin(angle) * radius, 1))
                );
            }

            return ("habitat", "yaşam", (slotIndex * 16, 16));
        }

        private static SceneWeatherDto ComputeWeather(int sol, List<ColonyEvent> activeEvents)
        {
            double baseTemp = Math.Round(-63.0 - Math.Sin(sol / 18.0) * 12.0, 1);

            var stormEvent = activeEvents.FirstOrDefault(e =>
                e.Title.Contains("Fırtına", StringComparison.OrdinalIgnoreCase)
                || e.Title.Contains("Storm", StringComparison.OrdinalIgnoreCase)
                || e.Title.Contains("Toz", StringComparison.OrdinalIgnoreCase)
                || e.EffectType == EventEffectType.PowerProductionModifier && e.EffectValue < 0
            );

            if (stormEvent != null)
            {
                bool isSolar = stormEvent.Title.Contains("Güneş", StringComparison.OrdinalIgnoreCase)
                    || stormEvent.Title.Contains("Solar", StringComparison.OrdinalIgnoreCase);

                return new SceneWeatherDto
                {
                    Condition = isSolar ? "SolarStorm" : "DustStorm",
                    Label = isSolar ? "Güneş Fırtınası · radyasyon yüksek" : "Toz Fırtınası · görüş düşük",
                    StormIntensity = isSolar ? 0.72 : 0.92,
                    TemperatureC = isSolar ? baseTemp + 14 : baseTemp - 11,
                    ActiveEventTitle = stormEvent.Title,
                };
            }

            var alertEvent = activeEvents.FirstOrDefault(e => e.Type == EventType.Critical || e.Type == EventType.Warning);
            if (alertEvent != null)
            {
                return new SceneWeatherDto
                {
                    Condition = "ColdSnap",
                    Label = $"Uyarı · {alertEvent.Title}",
                    StormIntensity = 0.35,
                    TemperatureC = baseTemp - 8,
                    ActiveEventTitle = alertEvent.Title,
                };
            }

            return new SceneWeatherDto
            {
                Condition = "Calm",
                Label = "Sakin · görüş iyi",
                StormIntensity = 0.0,
                TemperatureC = baseTemp,
                ActiveEventTitle = null,
            };
        }
    }
}
