namespace Application.Tests.Features.Colonies.Commands;

using Application.Features.Colonies.Commands.TradeWithEarth;
using Application.Features.Colonies.Commands.TransferResources;
using Application.Tests.Mocks.FakeDatas;
using Application.Tests.Mocks.Repositories.Colonies;
using Application.Tests.Mocks.Repositories.Events;
using Core.CrossCuttingConcerns.Exception.Types;
using Xunit;

public class TradeAndTransferTests
{
    private readonly ColonyMockRepository _colonyMock;
    private readonly ColonyEventMockRepository _eventMock;

    public TradeAndTransferTests(ColonyFakeData colonyFakeData, ColonyEventFakeData eventFakeData)
    {
        _colonyMock = new ColonyMockRepository(colonyFakeData);
        _eventMock = new ColonyEventMockRepository(eventFakeData);
    }

    [Fact]
    public async Task TransferResources_WhenValid_ShouldMoveMineralsAndDeductLogisticsFee()
    {
        var handler = new TransferResourcesCommand.TransferResourcesCommandHandler(
            _colonyMock.MockRepository.Object,
            _eventMock.MockRepository.Object,
            _colonyMock.BusinessRules
        );

        var result = await handler.Handle(new TransferResourcesCommand
        {
            SourceColonyId = 1,
            TargetColonyId = 2,
            ResourceType = "Minerals",
            Amount = 200m
        }, CancellationToken.None);

        Assert.NotNull(result);
        Assert.True(result.Success);
        Assert.Equal(200m, result.AmountReceived);
        Assert.Equal(150m, result.LogisticsFeeCredits);
        Assert.Equal(1, result.SourceColonyId);
        Assert.Equal(2, result.TargetColonyId);
    }

    [Fact]
    public async Task TransferResources_WhenSameColony_ShouldThrowBusinessException()
    {
        var handler = new TransferResourcesCommand.TransferResourcesCommandHandler(
            _colonyMock.MockRepository.Object,
            _eventMock.MockRepository.Object,
            _colonyMock.BusinessRules
        );

        await Assert.ThrowsAsync<BusinessException>(() =>
            handler.Handle(new TransferResourcesCommand
            {
                SourceColonyId = 1,
                TargetColonyId = 1,
                ResourceType = "Minerals",
                Amount = 50m
            }, CancellationToken.None)
        );
    }

    [Fact]
    public async Task GetEarthMarket_ShouldReturnDynamicPricesForColonySol()
    {
        var handler = new GetEarthMarketQuery.GetEarthMarketQueryHandler(
            _colonyMock.MockRepository.Object,
            _colonyMock.BusinessRules
        );

        var result = await handler.Handle(new GetEarthMarketQuery { ColonyId = 1 }, CancellationToken.None);

        Assert.NotNull(result);
        Assert.Equal(1, result.ColonyId);
        Assert.Equal(5, result.Prices.Count);
        Assert.All(result.Prices, p =>
        {
            Assert.True(p.BuyPrice > 0);
            Assert.True(p.SellPrice > 0);
            Assert.True(p.BuyPrice > p.SellPrice);
        });
    }

    [Fact]
    public async Task TradeWithEarth_WhenBuyingAndSelling_ShouldUpdateResourcesAndCredits()
    {
        var handler = new TradeWithEarthCommand.TradeWithEarthCommandHandler(
            _colonyMock.MockRepository.Object,
            _eventMock.MockRepository.Object,
            _colonyMock.BusinessRules
        );

        var buyRes = await handler.Handle(new TradeWithEarthCommand
        {
            ColonyId = 1,
            Side = "Buy",
            ResourceType = "Minerals",
            Quantity = 50m
        }, CancellationToken.None);

        Assert.True(buyRes.Success);
        Assert.Equal("Buy", buyRes.Side);
        Assert.True(buyRes.TotalCredits > 0);

        var sellRes = await handler.Handle(new TradeWithEarthCommand
        {
            ColonyId = 1,
            Side = "Sell",
            ResourceType = "Minerals",
            Quantity = 25m
        }, CancellationToken.None);

        Assert.True(sellRes.Success);
        Assert.Equal("Sell", sellRes.Side);
        Assert.True(sellRes.TotalCredits > 0);
    }

    [Fact]
    public void Validators_WhenInvalidInputs_ShouldFail()
    {
        var transferValidator = new TransferResourcesCommandValidator();
        var tRes = transferValidator.Validate(new TransferResourcesCommand
        {
            SourceColonyId = 1,
            TargetColonyId = 1,
            ResourceType = "",
            Amount = 0
        });
        Assert.False(tRes.IsValid);

        var marketValidator = new TradeWithEarthCommandValidator();
        var mRes = marketValidator.Validate(new TradeWithEarthCommand
        {
            ColonyId = 1,
            Side = "Hold",
            ResourceType = "Minerals",
            Quantity = -5
        });
        Assert.False(mRes.IsValid);
    }
}
