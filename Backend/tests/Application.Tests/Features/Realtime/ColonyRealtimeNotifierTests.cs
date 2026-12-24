namespace Application.Tests.Features.Realtime;

using Application.Features.Colonies.Commands.ClaimMilestone;
using Application.Features.Colonies.Commands.NextSol;
using Application.Features.Colonies.Commands.TradeWithEarth;
using Application.Features.Colonies.Commands.TransferResources;
using Application.Features.Events.Commands.ResolveChoice;
using Application.Features.Events.Commands.TriggerCrisis;
using Application.Services.Realtime;
using Application.Tests.Mocks.FakeDatas;
using Application.Tests.Mocks.Repositories.Buildings;
using Application.Tests.Mocks.Repositories.Colonies;
using Application.Tests.Mocks.Repositories.Colonists;
using Application.Tests.Mocks.Repositories.Events;
using Application.Tests.Mocks.Repositories.Exploration;
using Application.Tests.Mocks.Repositories.Research;
using Xunit;

public class ColonyRealtimeNotifierTests
{
    private readonly ColonyMockRepository _colonyMock;
    private readonly BuildingMockRepository _buildingMock;
    private readonly ColonistMockRepository _colonistMock;
    private readonly TechnologyMockRepository _techMock;
    private readonly ColonyEventMockRepository _eventMock;
    private readonly ExplorationMissionMockRepository _missionMock;

    public ColonyRealtimeNotifierTests(
        ColonyFakeData colonyFakeData,
        BuildingFakeData buildingFakeData,
        ColonistFakeData colonistFakeData,
        TechnologyFakeData techFakeData,
        ColonyEventFakeData eventFakeData,
        ExplorationMissionFakeData missionFakeData
    )
    {
        _colonyMock = new ColonyMockRepository(colonyFakeData);
        _buildingMock = new BuildingMockRepository(buildingFakeData);
        _colonistMock = new ColonistMockRepository(colonistFakeData);
        _techMock = new TechnologyMockRepository(techFakeData);
        _eventMock = new ColonyEventMockRepository(eventFakeData);
        _missionMock = new ExplorationMissionMockRepository(missionFakeData);
    }

    private sealed class SpyColonyRealtimeNotifier : IColonyRealtimeNotifier
    {
        public List<ColonyRealtimeNotification> Sent { get; } = [];

        public Task NotifyColonyUpdatedAsync(
            ColonyRealtimeNotification notification,
            CancellationToken cancellationToken = default
        )
        {
            Sent.Add(notification);
            return Task.CompletedTask;
        }
    }

    [Fact]
    public async Task NextSolCommand_ShouldEmitSolAdvancedNotification()
    {
        var spy = new SpyColonyRealtimeNotifier();
        var handler = new NextSolCommand.NextSolCommandHandler(
            _colonyMock.MockRepository.Object,
            _buildingMock.MockRepository.Object,
            _colonistMock.MockRepository.Object,
            _techMock.MockRepository.Object,
            _eventMock.MockRepository.Object,
            _missionMock.MockRepository.Object,
            _colonyMock.BusinessRules,
            spy
        );

        var result = await handler.Handle(new NextSolCommand { ColonyId = 1 }, CancellationToken.None);

        Assert.Single(spy.Sent);
        var notification = spy.Sent[0];
        Assert.Equal(1, notification.ColonyId);
        Assert.Equal("SolAdvanced", notification.EventType);
        Assert.Equal(result.Sol, notification.Sol);
        Assert.Contains("colony", notification.InvalidatedDomains);
        Assert.Contains("analytics", notification.InvalidatedDomains);
        Assert.Contains("scene", notification.InvalidatedDomains);
    }

    [Fact]
    public async Task TransferResourcesCommand_ShouldNotifyBothSourceAndTargetColonies()
    {
        var spy = new SpyColonyRealtimeNotifier();
        var handler = new TransferResourcesCommand.TransferResourcesCommandHandler(
            _colonyMock.MockRepository.Object,
            _eventMock.MockRepository.Object,
            _colonyMock.BusinessRules,
            spy
        );

        await handler.Handle(
            new TransferResourcesCommand
            {
                SourceColonyId = 1,
                TargetColonyId = 2,
                ResourceType = "Minerals",
                Amount = 50,
            },
            CancellationToken.None
        );

        Assert.Equal(2, spy.Sent.Count);
        Assert.Contains(spy.Sent, n => n.ColonyId == 1 && n.EventType == "ResourceTransfer" && n.Severity == "info");
        Assert.Contains(spy.Sent, n => n.ColonyId == 2 && n.EventType == "ResourceTransfer" && n.Severity == "success");
    }

    [Fact]
    public async Task TradeWithEarthCommand_ShouldEmitEarthTradeNotification()
    {
        var spy = new SpyColonyRealtimeNotifier();
        var handler = new TradeWithEarthCommand.TradeWithEarthCommandHandler(
            _colonyMock.MockRepository.Object,
            _eventMock.MockRepository.Object,
            _colonyMock.BusinessRules,
            spy
        );

        await handler.Handle(
            new TradeWithEarthCommand
            {
                ColonyId = 1,
                Side = "Sell",
                ResourceType = "Minerals",
                Quantity = 25,
            },
            CancellationToken.None
        );

        Assert.Single(spy.Sent);
        Assert.Equal("EarthTrade", spy.Sent[0].EventType);
        Assert.Equal("success", spy.Sent[0].Severity);
        Assert.Contains("market", spy.Sent[0].InvalidatedDomains);
    }

    [Fact]
    public async Task TriggerAndResolveCrisis_ShouldEmitCrisisNotifications()
    {
        var spy = new SpyColonyRealtimeNotifier();
        var triggerHandler = new TriggerCrisisEventCommand.TriggerCrisisEventCommandHandler(
            _colonyMock.MockRepository.Object,
            _eventMock.MockRepository.Object,
            _colonyMock.BusinessRules,
            spy
        );
        var crisis = await triggerHandler.Handle(new TriggerCrisisEventCommand { ColonyId = 1 }, CancellationToken.None);

        Assert.Single(spy.Sent);
        Assert.Equal("CrisisTriggered", spy.Sent[0].EventType);

        var resolveHandler = new ResolveEventChoiceCommand.ResolveEventChoiceCommandHandler(
            _eventMock.MockRepository.Object,
            _colonyMock.MockRepository.Object,
            _colonistMock.MockRepository.Object,
            _colonyMock.BusinessRules,
            spy
        );
        await resolveHandler.Handle(
            new ResolveEventChoiceCommand { EventId = crisis.Id, ChoiceId = "B" },
            CancellationToken.None
        );

        Assert.Equal(2, spy.Sent.Count);
        Assert.Equal("CrisisResolved", spy.Sent[1].EventType);
        Assert.Contains("events", spy.Sent[1].InvalidatedDomains);
        Assert.Contains("scene", spy.Sent[1].InvalidatedDomains);
    }

    [Fact]
    public async Task ClaimMilestoneCommand_ShouldEmitMilestoneClaimedNotification()
    {
        var spy = new SpyColonyRealtimeNotifier();
        var handler = new ClaimMilestoneRewardCommand.ClaimMilestoneRewardCommandHandler(
            _colonyMock.MockRepository.Object,
            _buildingMock.MockRepository.Object,
            _colonistMock.MockRepository.Object,
            _techMock.MockRepository.Object,
            _eventMock.MockRepository.Object,
            _missionMock.MockRepository.Object,
            _colonyMock.BusinessRules,
            spy
        );

        await handler.Handle(
            new ClaimMilestoneRewardCommand { ColonyId = 1, MilestoneCode = "SOL_SURVIVOR" },
            CancellationToken.None
        );

        Assert.Single(spy.Sent);
        Assert.Equal("MilestoneClaimed", spy.Sent[0].EventType);
        Assert.Equal("success", spy.Sent[0].Severity);
        Assert.Contains("analytics", spy.Sent[0].InvalidatedDomains);
    }
}
