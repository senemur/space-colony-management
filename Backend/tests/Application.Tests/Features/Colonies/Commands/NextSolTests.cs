namespace Application.Tests.Features.Colonies.Commands;

using Application.Features.Colonies.Commands.NextSol;
using Application.Tests.Mocks.FakeDatas;
using Application.Tests.Mocks.Repositories.Buildings;
using Application.Tests.Mocks.Repositories.Colonies;
using Application.Tests.Mocks.Repositories.Colonists;
using Application.Tests.Mocks.Repositories.Events;
using Application.Tests.Mocks.Repositories.Exploration;
using Application.Tests.Mocks.Repositories.Research;
using Core.CrossCuttingConcerns.Exception.Types;
using Xunit;

public class NextSolTests
{
    private readonly ColonyMockRepository _colonyMock;
    private readonly BuildingMockRepository _buildingMock;
    private readonly ColonistMockRepository _colonistMock;
    private readonly TechnologyMockRepository _technologyMock;
    private readonly ColonyEventMockRepository _eventMock;
    private readonly ExplorationMissionMockRepository _explorationMock;
    private readonly NextSolCommand _command;
    private readonly NextSolCommand.NextSolCommandHandler _handler;

    public NextSolTests(
        ColonyFakeData colonyFakeData,
        BuildingFakeData buildingFakeData,
        ColonistFakeData colonistFakeData,
        TechnologyFakeData technologyFakeData,
        ColonyEventFakeData eventFakeData,
        ExplorationMissionFakeData explorationFakeData,
        NextSolCommand command
    )
    {
        _colonyMock = new ColonyMockRepository(colonyFakeData);
        _buildingMock = new BuildingMockRepository(buildingFakeData);
        _colonistMock = new ColonistMockRepository(colonistFakeData);
        _technologyMock = new TechnologyMockRepository(technologyFakeData);
        _eventMock = new ColonyEventMockRepository(eventFakeData);
        _explorationMock = new ExplorationMissionMockRepository(explorationFakeData);
        _command = command;

        _handler = new NextSolCommand.NextSolCommandHandler(
            _colonyMock.MockRepository.Object,
            _buildingMock.MockRepository.Object,
            _colonistMock.MockRepository.Object,
            _technologyMock.MockRepository.Object,
            _eventMock.MockRepository.Object,
            _explorationMock.MockRepository.Object,
            _colonyMock.BusinessRules
        );
    }

    [Fact]
    public async Task Handle_WhenColonyExists_ShouldAdvanceSolAndReturnReport()
    {
        // Arrange
        _command.ColonyId = 1;

        // Act
        var response = await _handler.Handle(_command, CancellationToken.None);

        // Assert
        Assert.NotNull(response);
        Assert.True(response.Sol > 0);
        Assert.NotNull(response.LogMessages);
        Assert.True(response.PowerProduced >= 0);
    }

    [Fact]
    public async Task Handle_WhenColonyDoesNotExist_ShouldThrowBusinessException()
    {
        // Arrange
        _command.ColonyId = 9999;

        // Act & Assert
        await Assert.ThrowsAsync<BusinessException>(async () =>
        {
            await _handler.Handle(_command, CancellationToken.None);
        });
    }
}
