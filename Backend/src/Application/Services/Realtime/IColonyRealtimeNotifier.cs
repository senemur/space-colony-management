namespace Application.Services.Realtime;

public interface IColonyRealtimeNotifier
{
    Task NotifyColonyUpdatedAsync(
        ColonyRealtimeNotification notification,
        CancellationToken cancellationToken = default
    );
}
