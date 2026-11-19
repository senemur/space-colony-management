namespace Application.Tests.Features.Validation;

using Application.Features.Buildings.Commands.Create;
using Application.Features.Buildings.Commands.ToggleStatus;
using Application.Features.Buildings.Commands.Upgrade;
using Application.Features.Colonies.Commands.Create;
using Application.Features.Colonies.Commands.NextSol;
using Application.Features.Colonies.Commands.PerformAction;
using Application.Features.Colonists.Commands.Create;
using Application.Features.Exploration.Commands.StartMission;
using Application.Features.Research.Commands.StartResearch;
using Domain.Enums;
using Xunit;

public class CommandValidationTests
{
    [Fact]
    public void CreateBuildingCommandValidator_WhenValid_ShouldHaveNoErrors()
    {
        var validator = new CreateBuildingCommandValidator();
        var command = new CreateBuildingCommand
        {
            ColonyId = 1,
            Name = "Hydroponics Dome",
            BuildingType = BuildingType.Greenhouse,
            MaxWorkers = 4,
            PowerConsumption = 15,
            PowerProduction = 0
        };

        var result = validator.Validate(command);

        Assert.True(result.IsValid);
    }

    [Fact]
    public void CreateBuildingCommandValidator_WhenInvalid_ShouldHaveValidationErrors()
    {
        var validator = new CreateBuildingCommandValidator();
        var command = new CreateBuildingCommand
        {
            ColonyId = 0,
            Name = "", // empty
            BuildingType = (BuildingType)999, // invalid enum
            MaxWorkers = -1 // negative
        };

        var result = validator.Validate(command);

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(CreateBuildingCommand.ColonyId));
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(CreateBuildingCommand.Name));
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(CreateBuildingCommand.MaxWorkers));
    }

    [Fact]
    public void NextSolCommandValidator_WhenColonyIdZero_ShouldFail()
    {
        var validator = new NextSolCommandValidator();
        var command = new NextSolCommand { ColonyId = 0 };

        var result = validator.Validate(command);

        Assert.False(result.IsValid);
        Assert.Single(result.Errors);
    }

    [Fact]
    public void NextSolCommandValidator_WhenValid_ShouldPass()
    {
        var validator = new NextSolCommandValidator();
        var command = new NextSolCommand { ColonyId = 1 };

        var result = validator.Validate(command);

        Assert.True(result.IsValid);
    }

    [Fact]
    public void PerformColonyActionCommandValidator_WhenInvalid_ShouldFail()
    {
        var validator = new PerformColonyActionCommandValidator();
        var command = new PerformColonyActionCommand
        {
            ColonyId = -1,
            ActionType = "",
            Amount = -10
        };

        var result = validator.Validate(command);

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(PerformColonyActionCommand.ColonyId));
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(PerformColonyActionCommand.ActionType));
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(PerformColonyActionCommand.Amount));
    }

    [Fact]
    public void CreateColonistCommandValidator_WhenNameTooShort_ShouldFail()
    {
        var validator = new CreateColonistCommandValidator();
        var command = new CreateColonistCommand
        {
            ColonyId = 1,
            Name = "A", // too short (min 2)
            Role = ColonistRole.Scientist
        };

        var result = validator.Validate(command);

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(CreateColonistCommand.Name));
    }

    [Fact]
    public void StartMissionCommandValidator_WhenMissionIdZero_ShouldFail()
    {
        var validator = new StartMissionCommandValidator();
        var command = new StartMissionCommand
        {
            ColonyId = 1,
            MissionId = 0
        };

        var result = validator.Validate(command);

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(StartMissionCommand.MissionId));
    }

    [Fact]
    public void StartResearchCommandValidator_WhenValid_ShouldPass()
    {
        var validator = new StartResearchCommandValidator();
        var command = new StartResearchCommand
        {
            ColonyId = 1,
            TechnologyId = 2
        };

        var result = validator.Validate(command);

        Assert.True(result.IsValid);
    }

    [Fact]
    public void UpgradeBuildingCommandValidator_WhenIdZero_ShouldFail()
    {
        var validator = new UpgradeBuildingCommandValidator();
        var command = new UpgradeBuildingCommand { Id = 0 };

        var result = validator.Validate(command);

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(UpgradeBuildingCommand.Id));
    }

    [Fact]
    public void ToggleBuildingStatusCommandValidator_WhenIdZero_ShouldFail()
    {
        var validator = new ToggleBuildingStatusCommandValidator();
        var command = new ToggleBuildingStatusCommand { Id = 0 };

        var result = validator.Validate(command);

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(ToggleBuildingStatusCommand.Id));
    }
}
