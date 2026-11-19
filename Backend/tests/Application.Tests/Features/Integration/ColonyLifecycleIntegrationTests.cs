namespace Application.Tests.Features.Integration;

using Application.Features.Buildings.Commands.Create;
using Application.Features.Buildings.Commands.ToggleStatus;
using Application.Features.Buildings.Commands.Upgrade;
using Application.Features.Colonies.Commands.Create;
using Application.Features.Colonies.Commands.NextSol;
using Application.Features.Colonies.Commands.PerformAction;
using Application.Features.Colonists.Commands.AssignToBuilding;
using Application.Features.Colonists.Commands.Create;
using Application.Tests.Mocks.FakeDatas;
using Application.Tests.Mocks.Repositories.Buildings;
using Application.Tests.Mocks.Repositories.Colonies;
using Application.Tests.Mocks.Repositories.Colonists;
using Application.Tests.Mocks.Repositories.Events;
using Application.Tests.Mocks.Repositories.Exploration;
using Application.Tests.Mocks.Repositories.Research;
using Domain.Enums;
using Xunit;

public class ColonyLifecycleIntegrationTests
{
    private readonly ColonyMockRepository _colonyMock;
    private readonly BuildingMockRepository _buildingMock;
    private readonly ColonistMockRepository _colonistMock;
    private readonly TechnologyMockRepository _technologyMock;
    private readonly ColonyEventMockRepository _eventMock;
    private readonly ExplorationMissionMockRepository _explorationMock;

    public ColonyLifecycleIntegrationTests(
        ColonyFakeData colonyFakeData,
        BuildingFakeData buildingFakeData,
        ColonistFakeData colonistFakeData,
        TechnologyFakeData technologyFakeData,
        ColonyEventFakeData eventFakeData,
        ExplorationMissionFakeData explorationFakeData
    )
    {
        _colonyMock = new ColonyMockRepository(colonyFakeData);
        _buildingMock = new BuildingMockRepository(buildingFakeData);
        _colonistMock = new ColonistMockRepository(colonistFakeData);
        _technologyMock = new TechnologyMockRepository(technologyFakeData);
        _eventMock = new ColonyEventMockRepository(eventFakeData);
        _explorationMock = new ExplorationMissionMockRepository(explorationFakeData);
    }

    [Fact]
    public async Task FullColonyLifecycle_Create_Build_Upgrade_PerformAction_AdvanceSol_ShouldSucceed()
    {
        // 1. Koloni Oluştur
        var createColonyHandler = new CreateColonyCommand.CreateColonyCommandHandler(
            _colonyMock.MockRepository.Object,
            _colonyMock.Mapper,
            _colonyMock.BusinessRules
        );

        var createdColony = await createColonyHandler.Handle(new CreateColonyCommand
        {
            Name = "Titan Base Omega",
            Description = "Entegre test kolonisi",
            Commander = "Commander Shepard",
            Planet = "Mars",
            Location = "Chryse Planitia"
        }, CancellationToken.None);

        Assert.NotNull(createdColony);
        Assert.Equal("Titan Base Omega", createdColony.Name);

        // 2. Bina İnşa Et
        var createBuildingHandler = new CreateBuildingCommand.CreateBuildingCommandHandler(
            _buildingMock.MockRepository.Object,
            _buildingMock.Mapper,
            _buildingMock.BusinessRules
        );

        var createdBuilding = await createBuildingHandler.Handle(new CreateBuildingCommand
        {
            ColonyId = 1,
            Name = "Solar Array Theta",
            BuildingType = BuildingType.SolarPanel,
            MaxWorkers = 2,
            PowerConsumption = 0,
            PowerProduction = 80
        }, CancellationToken.None);

        Assert.NotNull(createdBuilding);
        Assert.Equal("Solar Array Theta", createdBuilding.Name);
        Assert.Equal(1, createdBuilding.Level);

        // 3. Binayı Yükselt
        var upgradeHandler = new UpgradeBuildingCommand.UpgradeBuildingCommandHandler(
            _buildingMock.MockRepository.Object,
            _buildingMock.Mapper,
            _buildingMock.BusinessRules
        );

        var upgradedBuilding = await upgradeHandler.Handle(new UpgradeBuildingCommand
        {
            Id = 1
        }, CancellationToken.None);

        Assert.NotNull(upgradedBuilding);
        Assert.True(upgradedBuilding.Level > 1);

        // 4. Koloni Eylemi Gerçekleştir (Besin Toplama)
        var actionHandler = new PerformColonyActionCommand.PerformColonyActionCommandHandler(
            _colonyMock.MockRepository.Object,
            _buildingMock.MockRepository.Object,
            _technologyMock.MockRepository.Object,
            _eventMock.MockRepository.Object,
            _colonyMock.BusinessRules
        );

        var actionResult = await actionHandler.Handle(new PerformColonyActionCommand
        {
            ColonyId = 1,
            ActionType = "HarvestFood",
            Amount = 50m
        }, CancellationToken.None);

        Assert.NotNull(actionResult);
        Assert.True(actionResult.Success);
        Assert.Equal(50m, actionResult.ResourceGained);

        // 5. Bir Sonraki Güne (Sol) Geç
        var nextSolHandler = new NextSolCommand.NextSolCommandHandler(
            _colonyMock.MockRepository.Object,
            _buildingMock.MockRepository.Object,
            _colonistMock.MockRepository.Object,
            _technologyMock.MockRepository.Object,
            _eventMock.MockRepository.Object,
            _explorationMock.MockRepository.Object,
            _colonyMock.BusinessRules
        );

        var nextSolResult = await nextSolHandler.Handle(new NextSolCommand
        {
            ColonyId = 1
        }, CancellationToken.None);

        Assert.NotNull(nextSolResult);
        Assert.True(nextSolResult.Sol > 0);
        Assert.NotNull(nextSolResult.LogMessages);
    }

    [Fact]
    public async Task ColonistRecruitmentAndAssignment_Integration_ShouldWorkConsistently()
    {
        // 1. Kolonist İşe Al
        var createColonistHandler = new CreateColonistCommand.CreateColonistCommandHandler(
            _colonistMock.MockRepository.Object,
            _colonistMock.Mapper,
            _colonistMock.BusinessRules
        );

        var createdColonist = await createColonistHandler.Handle(new CreateColonistCommand
        {
            ColonyId = 1,
            Name = "Dr. Elena Rostova",
            Role = ColonistRole.Scientist
        }, CancellationToken.None);

        Assert.NotNull(createdColonist);
        Assert.Equal("Dr. Elena Rostova", createdColonist.Name);

        // 2. Kolonisti Binaya Ata
        var assignHandler = new AssignColonistToBuildingCommand.AssignColonistToBuildingCommandHandler(
            _colonistMock.MockRepository.Object,
            _buildingMock.MockRepository.Object,
            _colonistMock.Mapper,
            _colonistMock.BusinessRules
        );

        var assignResult = await assignHandler.Handle(new AssignColonistToBuildingCommand
        {
            ColonistId = 1,
            BuildingId = 1
        }, CancellationToken.None);

        Assert.NotNull(assignResult);
        Assert.True(assignResult.IsAssigned);
        Assert.Equal(1, assignResult.BuildingId);
    }
}
