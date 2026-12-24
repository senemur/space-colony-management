namespace Application.Services.Realtime;

public sealed class NullColonyRealtimeNotifier : IColonyRealtimeNotifier
{
    public static readonly NullColonyRealtimeNotifier Instance = new();

    public Task NotifyColonyUpdatedAsync(
        ColonyRealtimeNotification notification,
        CancellationToken cancellationToken = default
    ) => Task.CompletedTask;
}
