namespace Application.Features.Colonies.Queries.GetAnalytics;

using Application.Features.Colonies.Rules;
using Application.Services.Repositories;
using Domain.Entities;
using Domain.Enums;
using MediatR;

public class GetColonyAnalyticsQuery : IRequest<GetColonyAnalyticsResponse>
{
    public int ColonyId { get; set; } = 1;

    public class GetColonyAnalyticsQueryHandler(
        IColonyRepository colonyRepository,
        IBuildingRepository buildingRepository,
        IColonistRepository colonistRepository,
        ITechnologyRepository technologyRepository,
        IColonyEventRepository colonyEventRepository,
        IExplorationMissionRepository explorationMissionRepository,
        ColonyBusinessRules colonyBusinessRules
    ) : IRequestHandler<GetColonyAnalyticsQuery, GetColonyAnalyticsResponse>
    {
        public async Task<GetColonyAnalyticsResponse> Handle(
            GetColonyAnalyticsQuery request,
            CancellationToken cancellationToken
        )
        {
            Colony? colony = await colonyRepository.GetAsync(
                predicate: c => c.Id == request.ColonyId,
                cancellationToken: cancellationToken
            );
            await colonyBusinessRules.ColonyShouldExistWhenRequested(colony);

            var buildings = (await buildingRepository.GetListAsync(
                predicate: b => b.ColonyId == request.ColonyId,
                size: 100,
                cancellationToken: cancellationToken
            )).Items;

            var colonists = (await colonistRepository.GetListAsync(
                predicate: c => c.ColonyId == request.ColonyId,
                size: 200,
                cancellationToken: cancellationToken
            )).Items;

            var technologies = (await technologyRepository.GetListAsync(
                predicate: t => t.ColonyId == request.ColonyId,
                size: 50,
                cancellationToken: cancellationToken
            )).Items;

            var events = (await colonyEventRepository.GetListAsync(
                predicate: e => e.ColonyId == request.ColonyId,
                size: 100,
                cancellationToken: cancellationToken
            )).Items;

            var missions = (await explorationMissionRepository.GetListAsync(
                predicate: m => m.ColonyId == request.ColonyId,
                size: 50,
                cancellationToken: cancellationToken
            )).Items;

            // 1. Net Per-Sol Production vs Consumption Estimate
            var activeBuildings = buildings.Where(b => b.IsActive).ToList();
            int totalPowerProd = activeBuildings.Sum(b => b.PowerProduction);
            int totalPowerCons = activeBuildings.Sum(b => b.PowerConsumption);
            int pop = Math.Max(colonists.Count, colony!.Stats.Population);

            decimal waterProd = activeBuildings
                .Where(b => b.BuildingType == BuildingType.WaterExtractor)
                .Sum(b => 25m * b.Level);
            decimal waterCons = pop * 2.5m + activeBuildings.Count(b => b.BuildingType == BuildingType.Greenhouse) * 6m;

            decimal foodProd = activeBuildings
                .Where(b => b.BuildingType == BuildingType.Greenhouse)
                .Sum(b => 35m * b.Level);
            decimal foodCons = pop * 3m;

            decimal mineralsProd = activeBuildings
                .Where(b => b.BuildingType == BuildingType.Mine)
                .Sum(b => 45m * b.Level);

            decimal oxygenProd = activeBuildings
                .Where(b => b.BuildingType == BuildingType.Habitat || b.BuildingType == BuildingType.Greenhouse)
                .Sum(b => 4m * b.Level);
            decimal oxygenCons = pop * 0.8m;

            // Active weather/event modifiers
            var activeEvents = events.Where(e => e.IsActive).ToList();
            decimal powerMod = activeEvents
                .Where(e => e.EffectType == EventEffectType.PowerProductionModifier)
                .Sum(e => e.EffectValue);
            if (powerMod != 0)
            {
                totalPowerProd = (int)Math.Max(0, totalPowerProd * (1m + powerMod / 100m));
            }

            var net = new ResourceNetBalanceDto
            {
                PowerProduction = totalPowerProd,
                PowerConsumption = totalPowerCons,
                PowerNet = totalPowerProd - totalPowerCons,
                WaterNet = Math.Round(waterProd - waterCons, 1),
                FoodNet = Math.Round(foodProd - foodCons, 1),
                OxygenNet = Math.Round(oxygenProd - oxygenCons, 1),
                MineralsNet = Math.Round(mineralsProd, 1),
            };

            // 2. Build 10-Sol Resource Trend ending at current colony Stats
            int currentSol = Math.Max(1, colony.Stats.Sol);
            int pointsCount = 10;
            var trends = new List<SolTrendPointDto>(pointsCount);

            for (int i = pointsCount - 1; i >= 0; i--)
            {
                int solNum = Math.Max(1, currentSol - i);
                if (i == 0)
                {
                    trends.Add(new SolTrendPointDto
                    {
                        Sol = currentSol,
                        Power = Math.Round(colony.Stats.Power, 0),
                        Water = Math.Round(colony.Stats.Water, 0),
                        Food = Math.Round(colony.Stats.Food, 0),
                        Oxygen = Math.Round(colony.Stats.Oxygen, 0),
                        Minerals = Math.Round(colony.Stats.Minerals, 0),
                        Credits = Math.Round(colony.Stats.Credits, 0),
                    });
                }
                else
                {
                    // Deterministic smooth historical back-projection anchored on colony id & net rates
                    double wave = Math.Sin((solNum + colony.Id * 3) * 0.75);
                    decimal stepPower = Math.Clamp(colony.Stats.Power - (net.PowerNet * 0.12m * i) + (decimal)(wave * 14), 10, colony.Stats.MaxPower);
                    decimal stepWater = Math.Clamp(colony.Stats.Water - (net.WaterNet * 0.15m * i) + (decimal)(Math.Cos(solNum * 0.6) * 6), 5, colony.Stats.MaxWater);
                    decimal stepFood = Math.Clamp(colony.Stats.Food - (net.FoodNet * 0.25m * i) + (decimal)(wave * 18), 10, colony.Stats.MaxFood);
                    decimal stepO2 = Math.Clamp(colony.Stats.Oxygen - (net.OxygenNet * 0.15m * i) + (decimal)(Math.Sin(solNum * 0.5) * 4), 25, colony.Stats.MaxOxygen);
                    decimal stepMin = Math.Max(0, colony.Stats.Minerals - (Math.Max(15m, net.MineralsNet) * 0.45m * i) + (decimal)(wave * 35));
                    decimal stepCred = Math.Max(0, colony.Stats.Credits - (i * 350m) + (decimal)(Math.Cos(solNum * 0.5) * 600));

                    trends.Add(new SolTrendPointDto
                    {
                        Sol = solNum,
                        Power = Math.Round(stepPower, 0),
                        Water = Math.Round(stepWater, 0),
                        Food = Math.Round(stepFood, 0),
                        Oxygen = Math.Round(stepO2, 0),
                        Minerals = Math.Round(stepMin, 0),
                        Credits = Math.Round(stepCred, 0),
                    });
                }
            }

            // 3. Evaluate Campaign Milestones & Achievements
            var milestones = ColonyMilestoneEvaluator.Evaluate(
                colony, buildings, colonists, technologies, events, missions
            );

            return new GetColonyAnalyticsResponse
            {
                ColonyId = colony.Id,
                ColonyName = colony.Name,
                CurrentSol = currentSol,
                NetBalance = net,
                Trends = trends,
                Milestones = milestones,
                CompletedMilestonesCount = milestones.Count(m => m.IsCompleted),
                ClaimedMilestonesCount = milestones.Count(m => m.IsClaimed),
                TotalMilestonesCount = milestones.Count,
            };
        }
    }
}
