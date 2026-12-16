namespace Application.Tests.Features.Colonies.Queries;

using Application.Features.Colonies.Queries.Get3DSceneState;
using Application.Tests.Mocks.FakeDatas;
using Application.Tests.Mocks.Repositories.Buildings;
using Application.Tests.Mocks.Repositories.Colonies;
using Application.Tests.Mocks.Repositories.Events;
using Application.Tests.Mocks.Repositories.Exploration;
using Core.CrossCuttingConcerns.Exception.Types;
using Xunit;

public class GetColony3DSceneStateTests
{
    private readonly ColonyMockRepository _colonyMock;
    private readonly BuildingMockRepository _buildingMock;
    private readonly ColonyEventMockRepository _eventMock;
    private readonly ExplorationMissionMockRepository _explorationMock;
    private readonly GetColony3DSceneStateQuery.GetColony3DSceneStateQueryHandler _handler;

    public GetColony3DSceneStateTests(
        ColonyFakeData colonyFakeData,
        BuildingFakeData buildingFakeData,
        ColonyEventFakeData eventFakeData,
        ExplorationMissionFakeData explorationFakeData
    )
    {
        _colonyMock = new ColonyMockRepository(colonyFakeData);
        _buildingMock = new BuildingMockRepository(buildingFakeData);
        _eventMock = new ColonyEventMockRepository(eventFakeData);
        _explorationMock = new ExplorationMissionMockRepository(explorationFakeData);

        _handler = new GetColony3DSceneStateQuery.GetColony3DSceneStateQueryHandler(
            _colonyMock.MockRepository.Object,
            _buildingMock.MockRepository.Object,
            _eventMock.MockRepository.Object,
            _explorationMock.MockRepository.Object,
            _colonyMock.BusinessRules
        );
    }

    [Fact]
    public async Task Handle_WhenColonyExists_ShouldReturnSceneStateWithNonOverlappingBuildingsAndWeather()
    {
        var result = await _handler.Handle(
            new GetColony3DSceneStateQuery { ColonyId = 1 },
            CancellationToken.None
        );

        Assert.NotNull(result);
        Assert.Equal(1, result.ColonyId);
        Assert.NotEmpty(result.Buildings);
        Assert.NotNull(result.Weather);
        Assert.NotNull(result.RoverTelemetry);
        Assert.StartsWith("Pato-", result.RoverTelemetry.RoverName);

        // Verify all returned buildings have distinct coordinates (no overlapping pads)
        var uniqueCoords = result.Buildings.Select(b => (b.X, b.Z)).Distinct().Count();
        Assert.Equal(result.Buildings.Count, uniqueCoords);
    }

    [Fact]
    public async Task Handle_WhenColonyDoesNotExist_ShouldThrowBusinessException()
    {
        await Assert.ThrowsAsync<BusinessException>(async () =>
        {
            await _handler.Handle(
                new GetColony3DSceneStateQuery { ColonyId = 9999 },
                CancellationToken.None
            );
        });
    }
}
