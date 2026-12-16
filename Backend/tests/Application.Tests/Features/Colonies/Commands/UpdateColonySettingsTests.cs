namespace Application.Tests.Features.Colonies.Commands;

using Application.Features.Colonies.Commands.UpdateSettings;
using Application.Tests.Mocks.FakeDatas;
using Application.Tests.Mocks.Repositories.Colonies;
using Core.CrossCuttingConcerns.Exception.Types;
using Xunit;

public class UpdateColonySettingsTests : ColonyMockRepository
{
    private readonly UpdateColonySettingsCommand.UpdateColonySettingsCommandHandler _handler;

    public UpdateColonySettingsTests(ColonyFakeData colonyFakeData)
        : base(colonyFakeData)
    {
        _handler = new(MockRepository.Object, BusinessRules);
    }

    [Fact]
    public async Task Handle_WhenColonyExists_ShouldUpdateNameAndCommander()
    {
        var command = new UpdateColonySettingsCommand
        {
            ColonyId = 1,
            Name = "Ares Prime MK-II",
            Commander = "Commander Lewis",
            Description = "Yükseltilmiş Mars üssü"
        };

        var result = await _handler.Handle(command, CancellationToken.None);

        Assert.NotNull(result);
        Assert.Equal("Ares Prime MK-II", result.Name);
        Assert.Equal("Commander Lewis", result.Commander);
        Assert.Equal("Yükseltilmiş Mars üssü", result.Description);
    }

    [Fact]
    public async Task Handle_WhenColonyDoesNotExist_ShouldThrowBusinessException()
    {
        var command = new UpdateColonySettingsCommand
        {
            ColonyId = 9999,
            Name = "Ghost Base",
            Commander = "Nobody"
        };

        await Assert.ThrowsAsync<BusinessException>(async () =>
        {
            await _handler.Handle(command, CancellationToken.None);
        });
    }

    [Fact]
    public void Validator_WhenNameOrCommanderEmpty_ShouldFail()
    {
        var validator = new UpdateColonySettingsCommandValidator();
        var result = validator.Validate(new UpdateColonySettingsCommand
        {
            ColonyId = 1,
            Name = "",
            Commander = "A"
        });

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(UpdateColonySettingsCommand.Name));
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(UpdateColonySettingsCommand.Commander));
    }
}
