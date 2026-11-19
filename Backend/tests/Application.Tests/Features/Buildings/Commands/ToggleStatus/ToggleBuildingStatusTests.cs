namespace Application.Tests.Features.Buildings.Commands.ToggleStatus;

using Application.Features.Buildings.Commands.ToggleStatus;
using Application.Tests.Mocks.FakeDatas;
using Application.Tests.Mocks.Repositories.Buildings;
using Core.CrossCuttingConcerns.Exception.Types;
using Xunit;

public class ToggleBuildingStatusTests : BuildingMockRepository
{
    private readonly BuildingFakeData _buildingFakeData;
    private readonly ToggleBuildingStatusCommand _command;
    private readonly ToggleBuildingStatusCommand.ToggleBuildingStatusCommandHandler _handler;

    public ToggleBuildingStatusTests(BuildingFakeData buildingFakeData, ToggleBuildingStatusCommand command)
        : base(buildingFakeData)
    {
        _buildingFakeData = buildingFakeData;
        _command = command;
        _handler = new(MockRepository.Object, Mapper, BusinessRules);
    }

    [Fact]
    public async Task Handle_WhenBuildingExists_ShouldToggleActiveStatus()
    {
        // Arrange
        _command.Id = 1;
        var buildingBefore = _buildingFakeData.Data.First(b => b.Id == 1);
        bool initialStatus = buildingBefore.IsActive;

        // Act
        ToggleBuildingStatusResponse result = await _handler.Handle(_command, CancellationToken.None);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(!initialStatus, result.IsActive);
    }

    [Fact]
    public async Task Handle_WhenBuildingDoesNotExist_ShouldThrowBusinessException()
    {
        // Arrange
        _command.Id = 9999;

        // Act & Assert
        await Assert.ThrowsAsync<BusinessException>(async () =>
        {
            await _handler.Handle(_command, CancellationToken.None);
        });
    }
}
