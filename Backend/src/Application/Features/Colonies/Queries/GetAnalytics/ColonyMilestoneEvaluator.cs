namespace Application.Features.Colonies.Queries.GetAnalytics;

using Domain.Entities;
using Domain.Enums;

public static class ColonyMilestoneEvaluator
{
    public static string ClaimTag(string code) => $"[BAŞARIM ÖDÜLÜ: {code.ToUpperInvariant()}]";

    public static List<ColonyMilestoneDto> Evaluate(
        Colony colony,
        IList<Building> buildings,
        IList<Colonist> colonists,
        IList<Technology> technologies,
        IList<ColonyEvent> events,
        IList<ExplorationMission> missions
    )
    {
        var claimedCodes = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var ev in events)
        {
            if (ev.Message.Contains("[BAŞARIM ÖDÜLÜ:", StringComparison.OrdinalIgnoreCase))
            {
                int start = ev.Message.IndexOf("[BAŞARIM ÖDÜLÜ:", StringComparison.OrdinalIgnoreCase) + "[BAŞARIM ÖDÜLÜ:".Length;
                int end = ev.Message.IndexOf(']', start);
                if (end > start)
                {
                    claimedCodes.Add(ev.Message[start..end].Trim());
                }
            }
        }

        int greenhouseCount = buildings.Count(b => b.BuildingType == BuildingType.Greenhouse);
        int maxBuildingLevel = buildings.Any() ? buildings.Max(b => b.Level) : 0;
        int population = Math.Max(colonists.Count, colony.Stats.Population);
        int completedTechs = technologies.Count(t => t.Status == ResearchStatus.Completed);
        int explorationCount =
            missions.Count(m => m.Status == MissionStatus.Completed || m.Status == MissionStatus.InProgress)
            + events.Count(e =>
                e.Title.Contains("Rover", StringComparison.OrdinalIgnoreCase)
                || e.Title.Contains("Keşif", StringComparison.OrdinalIgnoreCase)
            );
        int tradeCount = events.Count(e =>
            e.Title.Contains("Dünya İthalatı", StringComparison.OrdinalIgnoreCase)
            || e.Title.Contains("Dünya İhracatı", StringComparison.OrdinalIgnoreCase)
            || e.Title.Contains("Kargo Transferi", StringComparison.OrdinalIgnoreCase)
            || e.Title.Contains("Kargo Roketi", StringComparison.OrdinalIgnoreCase)
        );

        ColonyMilestoneDto Build(
            string code,
            string title,
            string desc,
            string category,
            decimal current,
            decimal target,
            decimal reward
        )
        {
            int pct = target > 0 ? (int)Math.Clamp(Math.Round((current / target) * 100m), 0, 100) : 100;
            return new ColonyMilestoneDto
            {
                Code = code,
                Title = title,
                Description = desc,
                Category = category,
                CurrentValue = Math.Round(current, 0),
                TargetValue = target,
                ProgressPercent = pct,
                IsCompleted = current >= target,
                IsClaimed = claimedCodes.Contains(code),
                RewardCredits = reward,
            };
        }

        return
        [
            Build(
                "FIRST_GREENHOUSE",
                "Yeşil Vaha",
                "Kolonide en az 1 Hidroponik Tarım Serası inşa et.",
                "Building",
                greenhouseCount,
                1,
                500m
            ),
            Build(
                "UPGRADE_MASTER",
                "Mühendislik Harikası",
                "Herhangi bir koloni tesisini Seviye 3 veya üzerine yükselt.",
                "Building",
                maxBuildingLevel,
                3,
                900m
            ),
            Build(
                "CREW_EXPANSION",
                "Büyüyen Mürettebat",
                "Koloni nüfusunu en az 8 aktif koloniste çıkar.",
                "Crew",
                population,
                8,
                800m
            ),
            Build(
                "TECH_PIONEER",
                "Bilim Öncüsü",
                "Araştırma ağacında en az 1 teknolojiyi tamamla.",
                "Science",
                completedTechs,
                1,
                1000m
            ),
            Build(
                "MARS_EXPLORER",
                "Kızıl Gezgin",
                "Bir keşif görevi başlat veya 3D Rover ile yüzey anomalisi tara.",
                "Exploration",
                explorationCount,
                1,
                1200m
            ),
            Build(
                "TRADE_TYCOON",
                "Yörünge Tüccarı",
                "Dünya borsasında alım-satım yap veya başka koloniye kargo gönder.",
                "Economy",
                tradeCount,
                1,
                750m
            ),
            Build(
                "INDUSTRIAL_GIANT",
                "Maden İmparatorluğu",
                "Koloni ambarlarında 1.500 ton Maden rezervine ulaş.",
                "Economy",
                colony.Stats.Minerals,
                1500m,
                1000m
            ),
            Build(
                "SOL_SURVIVOR",
                "Mars Kıdemlisi",
                "Koloniyi başarıyla Sol 10 gününe kadar yaşat.",
                "Survival",
                colony.Stats.Sol,
                10,
                1500m
            ),
        ];
    }
}
