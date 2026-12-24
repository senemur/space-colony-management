namespace WebAPI.Hubs;

using Microsoft.AspNetCore.SignalR;

public sealed class ColonyHub : Hub
{
    public static string GetGroupName(int colonyId) => $"colony-{colonyId}";

    public async Task JoinColonyGroup(int colonyId)
    {
        if (colonyId <= 0) return;
        await Groups.AddToGroupAsync(Context.ConnectionId, GetGroupName(colonyId));
    }

    public async Task LeaveColonyGroup(int colonyId)
    {
        if (colonyId <= 0) return;
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, GetGroupName(colonyId));
    }

    public Task<DateTime> Ping() => Task.FromResult(DateTime.UtcNow);
}
