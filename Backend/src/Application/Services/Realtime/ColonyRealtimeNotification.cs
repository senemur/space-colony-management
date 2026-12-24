namespace Application.Services.Realtime;

public sealed class ColonyRealtimeNotification
{
    public int ColonyId { get; set; }
    public string EventType { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public string Severity { get; set; } = "info"; // info | success | warning | error
    public int? Sol { get; set; }
    public string[] InvalidatedDomains { get; set; } = [];
    public DateTime TimestampUtc { get; set; } = DateTime.UtcNow;
}
