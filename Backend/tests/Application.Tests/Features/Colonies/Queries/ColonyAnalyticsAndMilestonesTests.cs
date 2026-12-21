namespace Application.Tests.Features.Colonies.Queries;

using Application.Features.Colonies.Commands.ClaimMilestone;
using Application.Features.Colonies.Queries.GetAnalytics;
using Application.Tests.Mocks.FakeDatas;
using Application.Tests.Mocks.Repositories.Buildings;
using Application.Tests.Mocks.Repositories.Colonies;
using Application.Tests.Mocks.Repositories.Colonists;
using Application.Tests.Mocks.Repositories.Events;
using Application.Tests.Mocks.Repositories.Exploration;
using Application.Tests.Mocks.Repositories.Research;
using Core.CrossCuttingConcerns.Exception.Types;
using Xunit;

public class ColonyAnalyticsAndMilestonesTests
{
    private readonly ColonyMockRepository _colonyMock;
    private readonly BuildingMockRepository _buildingMock;
    private readonly ColonistMockRepository _colonistMock;
    private readonly TechnologyMockRepository _techMock;
    private readonly ColonyEventMockRepository _eventMock;
    private readonly ExplorationMissionMockRepository _missionMock;

    public ColonyAnalyticsAndMilestonesTests(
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

    [Fact]
    public async Task GetAnalytics_WhenColonyExists_ShouldReturn10SolTrendAndMilestones()
    {
        var handler = new GetColonyAnalyticsQuery.GetColonyAnalyticsQueryHandler(
            _colonyMock.MockRepository.Object,
            _buildingMock.MockRepository.Object,
            _colonistMock.MockRepository.Object,
            _techMock.MockRepository.Object,
            _eventMock.MockRepository.Object,
            _missionMock.MockRepository.Object,
            _colonyMock.BusinessRules
        );

        var result = await handler.Handle(new GetColonyAnalyticsQuery { ColonyId = 1 }, CancellationToken.None);

        Assert.NotNull(result);
        Assert.Equal(1, result.ColonyId);
        Assert.Equal(10, result.Trends.Count);
        Assert.NotNull(result.NetBalance);
        Assert.Equal(8, result.TotalMilestonesCount);
        Assert.True(result.CompletedMilestonesCount >= 1);
    }

    [Fact]
    public async Task ClaimMilestone_WhenCompleted_ShouldAwardCreditsAndPreventDuplicateClaim()
    {
        var handler = new ClaimMilestoneRewardCommand.ClaimMilestoneRewardCommandHandler(
            _colonyMock.MockRepository.Object,
            _buildingMock.MockRepository.Object,
            _colonistMock.MockRepository.Object,
            _techMock.MockRepository.Object,
            _eventMock.MockRepository.Object,
            _missionMock.MockRepository.Object,
            _colonyMock.BusinessRules
        );

        // Colony 1 in FakeData has Sol = 10 -> SOL_SURVIVOR (target 10) is completed!
        var claimRes = await handler.Handle(new ClaimMilestoneRewardCommand
        {
            ColonyId = 1,
            MilestoneCode = "SOL_SURVIVOR"
        }, CancellationToken.None);

        Assert.True(claimRes.Success);
        Assert.Equal("SOL_SURVIVOR", claimRes.Code);
        Assert.Equal(1500m, claimRes.RewardCredits);

        // Second claim for same milestone should throw BusinessException
        await Assert.ThrowsAsync<BusinessException>(() =>
            handler.Handle(new ClaimMilestoneRewardCommand
            {
                ColonyId = 1,
                MilestoneCode = "SOL_SURVIVOR"
            }, CancellationToken.None)
        );
    }

    [Fact]
    public async Task ClaimMilestone_WhenInvalidCode_ShouldThrowBusinessException()
    {
        var handler = new ClaimMilestoneRewardCommand.ClaimMilestoneRewardCommandHandler(
            _colonyMock.MockRepository.Object,
            _buildingMock.MockRepository.Object,
            _colonistMock.MockRepository.Object,
            _techMock.MockRepository.Object,
            _eventMock.MockRepository.Object,
            _missionMock.MockRepository.Object,
            _colonyMock.BusinessRules
        );

        await Assert.ThrowsAsync<BusinessException>(() =>
            handler.Handle(new ClaimMilestoneRewardCommand
            {
                ColonyId = 1,
                MilestoneCode = "NON_EXISTENT_BADGE"
            }, CancellationToken.None)
        );
    }

    [Fact]
    public void ClaimMilestoneValidator_WhenEmptyCode_ShouldFail()
    {
        var validator = new ClaimMilestoneRewardCommandValidator();
        var result = validator.Validate(new ClaimMilestoneRewardCommand { ColonyId = 1, MilestoneCode = "" });
        Assert.False(result.IsValid);
    }
}
