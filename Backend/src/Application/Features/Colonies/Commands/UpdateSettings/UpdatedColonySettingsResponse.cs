namespace Application.Features.Colonies.Commands.UpdateSettings;

public class UpdatedColonySettingsResponse
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Commander { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime UpdatedDate { get; set; }
}
