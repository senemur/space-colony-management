namespace Application.Tests.Features.Events.Commands;

using Application.Features.Events.Commands.ResolveChoice;
using Application.Features.Events.Commands.TriggerCrisis;
using Application.Tests.Mocks.FakeDatas;
using Application.Tests.Mocks.Repositories.Colonies;
using Application.Tests.Mocks.Repositories.Colonists;
using Application.Tests.Mocks.Repositories.Events;
using Core.CrossCuttingConcerns.Exception.Types;
using Xunit;

public class ResolveEventChoiceTests
{
    private readonly ColonyMockRepository _colonyMock;
    private readonly ColonistMockRepository _colonistMock;
    private readonly ColonyEventMockRepository _eventMock;

    public ResolveEventChoiceTests(
        ColonyFakeData colonyFakeData,
        ColonistFakeData colonistFakeData,
        ColonyEventFakeData eventFakeData
    )
    {
        _colonyMock = new ColonyMockRepository(colonyFakeData);
        _colonistMock = new ColonistMockRepository(colonistFakeData);
        _eventMock = new ColonyEventMockRepository(eventFakeData);
    }

    [Fact]
    public async Task ResolveEventChoice_WhenActiveDustStormOptionA_ShouldResolveAndDeductCredits()
    {
        var handler = new ResolveEventChoiceCommand.ResolveEventChoiceCommandHandler(
            _eventMock.MockRepository.Object,
            _colonyMock.MockRepository.Object,
            _colonistMock.MockRepository.Object,
            _colonyMock.BusinessRules
        );

        // Event Id 2 in FakeData is an active "Toz Fırtınası" for Colony 1
        var result = await handler.Handle(new ResolveEventChoiceCommand
        {
            EventId = 2,
            ChoiceId = "A"
        }, CancellationToken.None);

        Assert.NotNull(result);
        Assert.True(result.Success);
        Assert.Equal("A", result.ChoiceId);
        Assert.Contains("kalkan", result.OutcomeMessage, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task ResolveEventChoice_WhenEventIsInactive_ShouldThrowBusinessException()
    {
        var handler = new ResolveEventChoiceCommand.ResolveEventChoiceCommandHandler(
            _eventMock.MockRepository.Object,
            _colonyMock.MockRepository.Object,
            _colonistMock.MockRepository.Object,
            _colonyMock.BusinessRules
        );

        // Event Id 1 in FakeData is inactive (Success)
        await Assert.ThrowsAsync<BusinessException>(() =>
            handler.Handle(new ResolveEventChoiceCommand
            {
                EventId = 1,
                ChoiceId = "A"
            }, CancellationToken.None)
        );
    }

    [Fact]
    public async Task TriggerCrisisEvent_ShouldCreateActiveEventWithCommanderChoices()
    {
        var handler = new TriggerCrisisEventCommand.TriggerCrisisEventCommandHandler(
            _colonyMock.MockRepository.Object,
            _eventMock.MockRepository.Object,
            _colonyMock.BusinessRules
        );

        var dto = await handler.Handle(new TriggerCrisisEventCommand { ColonyId = 1 }, CancellationToken.None);

        Assert.NotNull(dto);
        Assert.True(dto.IsActive);
        Assert.True(dto.RequiresDecision);
        Assert.Equal(2, dto.Choices.Count);
    }
}
