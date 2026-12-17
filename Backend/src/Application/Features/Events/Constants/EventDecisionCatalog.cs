namespace Application.Features.Events.Constants;

using Domain.Entities;
using Domain.Enums;

public class EventChoiceDto
{
    public string ChoiceId { get; set; } = string.Empty; // "A" or "B"
    public string Label { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string CostBadge { get; set; } = string.Empty;
    public string OutcomeBadge { get; set; } = string.Empty;
    public bool IsRisky { get; set; }
}

public static class EventDecisionCatalog
{
    public static bool RequiresDecision(ColonyEvent ev)
    {
        return ev.IsActive
            && (ev.Type == EventType.Warning || ev.Type == EventType.Critical)
            && !ev.Message.Contains("[KARAR:", StringComparison.OrdinalIgnoreCase);
    }

    public static List<EventChoiceDto> GetChoicesForEvent(ColonyEvent ev)
    {
        if (!RequiresDecision(ev))
            return [];

        string t = ev.Title.ToLowerInvariant();

        if (t.Contains("güneş") || t.Contains("solar") || t.Contains("radyasyon"))
        {
            return
            [
                new EventChoiceDto
                {
                    ChoiceId = "A",
                    Label = "Manyetik Sığınak Protokolü",
                    Description = "Tüm mürettebatı radyasyon sığınağına al ve kalkanları tam güçle çalıştır.",
                    CostBadge = "-800 ₺ Kredi",
                    OutcomeBadge = "Fırtına biter · +8 Sağlık/Moral · +5 Güvenlik",
                    IsRisky = false,
                },
                new EventChoiceDto
                {
                    ChoiceId = "B",
                    Label = "Yüksek Enerji Hasadı (Riskli)",
                    Description = "Güneş patlamasını kondansatörlere yönlendir; yüksek enerji ve veri topla ama mürettebat risk alır.",
                    CostBadge = "-8 Sağlık Riski",
                    OutcomeBadge = "+90 kW Enerji · +600 ₺ Bilim Geliri",
                    IsRisky = true,
                },
            ];
        }

        if (t.Contains("toz") || t.Contains("fırtına") || t.Contains("storm"))
        {
            return
            [
                new EventChoiceDto
                {
                    ChoiceId = "A",
                    Label = "Acil Kalkan & Filtre Koruması",
                    Description = "Elektrostatik toz kalkanlarını ateşle ve solar panelleri koruma moduna al.",
                    CostBadge = "-600 ₺ Kredi · -20 kW",
                    OutcomeBadge = "Fırtına hemen bastırılır · +5 Güvenlik",
                    IsRisky = false,
                },
                new EventChoiceDto
                {
                    ChoiceId = "B",
                    Label = "Üretime Devam & Yüzey Kazısı",
                    Description = "Ekipmanları riske atmadan fırtınanın açtığı yeni mineral katmanlarını topla.",
                    CostBadge = "-4 Güvenlik",
                    OutcomeBadge = "+75 t Maden · Fırtına etkisi hafifler",
                    IsRisky = true,
                },
            ];
        }

        if (t.Contains("şebeke") || t.Contains("güç") || t.Contains("enerji"))
        {
            return
            [
                new EventChoiceDto
                {
                    ChoiceId = "A",
                    Label = "Yedek Kapasitörlerle Anında Onarım",
                    Description = "Maden stoğundan yedek süper-iletken üreterek ana hattı yenile.",
                    CostBadge = "-120 t Maden",
                    OutcomeBadge = "Şebeke onarılır · +45 kW Enerji · +5 Güvenlik",
                    IsRisky = false,
                },
                new EventChoiceDto
                {
                    ChoiceId = "B",
                    Label = "Düşük Güç Tasarruf Modu",
                    Description = "İkincil modülleri geçici olarak kısarak krizi ücretsiz atlat.",
                    CostBadge = "-20 kg Besin",
                    OutcomeBadge = "Şebeke dengelenir · Kredi harcanmaz",
                    IsRisky = true,
                },
            ];
        }

        // Default strategic crisis choices for any other active warning/critical event
        return
        [
            new EventChoiceDto
            {
                ChoiceId = "A",
                Label = "Acil Müdahale Ekibi Gönder",
                Description = "Özel teknik ekibi tam donanımla gönderip krizi derhal çöz.",
                CostBadge = "-450 ₺ Kredi",
                OutcomeBadge = "Olay sonlanır · +4 Güvenlik",
                IsRisky = false,
            },
            new EventChoiceDto
            {
                ChoiceId = "B",
                Label = "Kontrollü İzleme & Kurtarma",
                Description = "Bütçe harcamadan durumu izle ve açığa çıkan malzemeleri geri dönüştür.",
                CostBadge = "-3 Güvenlik",
                OutcomeBadge = "+45 t Maden · Olay kapanır",
                IsRisky = true,
            },
        ];
    }
}
