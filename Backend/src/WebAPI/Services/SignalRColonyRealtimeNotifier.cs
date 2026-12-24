namespace WebAPI.Services;

using Application.Services.Realtime;
using Microsoft.AspNetCore.SignalR;
using WebAPI.Hubs;

public sealed class SignalRColonyRealtimeNotifier(
    IHubContext<ColonyHub> hubContext,
    ILogger<SignalRColonyRealtimeNotifier> logger
) : IColonyRealtimeNotifier
{
    public const string ClientMethodName = "ColonyUpdated";

    public async Task NotifyColonyUpdatedAsync(
        ColonyRealtimeNotification notification,
        CancellationToken cancellationToken = default
    )
    {
        try
        {
            if (notification.ColonyId > 0)
            {
                await hubContext.Clients
                    .Group(ColonyHub.GetGroupName(notification.ColonyId))
                    .SendAsync(ClientMethodName, notification, cancellationToken);
            }
            else
            {
                await hubContext.Clients.All
                    .SendAsync(ClientMethodName, notification, cancellationToken);
            }
        }
        catch (Exception ex)
        {
            logger.LogWarning(
                ex,
                "SignalR realtime notification failed for colony {ColonyId} ({EventType}).",
                notification.ColonyId,
                notification.EventType
            );
        }
    }
}
