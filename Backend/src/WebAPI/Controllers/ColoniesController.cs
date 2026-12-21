namespace WebAPI.Controllers;

using Application.Features.Colonies.Commands.ClaimMilestone;
using Application.Features.Colonies.Commands.Create;
using Application.Features.Colonies.Commands.NextSol;
using Application.Features.Colonies.Commands.PerformAction;
using Application.Features.Colonies.Commands.ProcessOfflineProgress;
using Application.Features.Colonies.Commands.TradeWithEarth;
using Application.Features.Colonies.Commands.TransferResources;
using Application.Features.Colonies.Commands.UpdateSettings;
using Application.Features.Colonies.Queries.Get3DSceneState;
using Application.Features.Colonies.Queries.GetAnalytics;
using Application.Features.Colonies.Queries.GetOverview;
using Microsoft.AspNetCore.Mvc;

[ApiController]
[Route("api/[controller]")]
public class ColoniesController : BaseController
{
    public ColoniesController(IConfiguration configuration)
        : base(configuration) { }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateColonyCommand createColonyCommand)
    {
        CreatedColonyResponse result = await Mediator.Send(createColonyCommand);
        return Created(uri: "", result);
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var result = await Mediator.Send(new Application.Features.Colonies.Queries.GetAll.GetAllColoniesQuery());
        return Ok(result);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById([FromRoute] int id)
    {
        GetColonyOverviewResponse result = await Mediator.Send(
            new GetColonyOverviewQuery { Id = id }
        );
        return Ok(result);
    }

    [HttpGet("overview")]
    public async Task<IActionResult> GetOverview([FromQuery] int id = 1)
    {
        var result = await Mediator.Send(new GetColonyOverviewQuery { Id = id });
        return Ok(result);
    }

    [HttpPost("{id}/nextSol")]
    public async Task<IActionResult> NextSol([FromRoute] int id)
    {
        NextSolResponse result = await Mediator.Send(new NextSolCommand { ColonyId = id });
        return Ok(result);
    }

    [HttpPost("{id}/offline-progress")]
    public async Task<IActionResult> ProcessOfflineProgress([FromRoute] int id)
    {
        OfflineProgressResponse result = await Mediator.Send(
            new ProcessOfflineProgressCommand { ColonyId = id }
        );
        return Ok(result);
    }

    [HttpPost("{id}/action")]
    public async Task<IActionResult> PerformAction(
        [FromRoute] int id,
        [FromBody] PerformColonyActionCommand command
    )
    {
        command.ColonyId = id;
        PerformColonyActionResponse result = await Mediator.Send(command);
        return Ok(result);
    }

    [HttpGet("{id}/scene-state")]
    public async Task<IActionResult> Get3DSceneState([FromRoute] int id)
    {
        GetColony3DSceneStateResponse result = await Mediator.Send(
            new GetColony3DSceneStateQuery { ColonyId = id }
        );
        return Ok(result);
    }

    [HttpPut("{id}/settings")]
    public async Task<IActionResult> UpdateSettings(
        [FromRoute] int id,
        [FromBody] UpdateColonySettingsCommand command
    )
    {
        command.ColonyId = id;
        UpdatedColonySettingsResponse result = await Mediator.Send(command);
        return Ok(result);
    }

    [HttpPost("{id}/transfer")]
    public async Task<IActionResult> TransferResources(
        [FromRoute] int id,
        [FromBody] TransferResourcesCommand command
    )
    {
        command.SourceColonyId = id;
        TransferResourcesResponse result = await Mediator.Send(command);
        return Ok(result);
    }

    [HttpGet("{id}/market")]
    public async Task<IActionResult> GetEarthMarket([FromRoute] int id)
    {
        EarthMarketPricesResponse result = await Mediator.Send(
            new GetEarthMarketQuery { ColonyId = id }
        );
        return Ok(result);
    }

    [HttpPost("{id}/market")]
    public async Task<IActionResult> TradeWithEarth(
        [FromRoute] int id,
        [FromBody] TradeWithEarthCommand command
    )
    {
        command.ColonyId = id;
        TradeWithEarthResponse result = await Mediator.Send(command);
        return Ok(result);
    }

    [HttpGet("{id}/analytics")]
    public async Task<IActionResult> GetAnalytics([FromRoute] int id)
    {
        GetColonyAnalyticsResponse result = await Mediator.Send(
            new GetColonyAnalyticsQuery { ColonyId = id }
        );
        return Ok(result);
    }

    [HttpPost("{id}/milestones/{code}/claim")]
    public async Task<IActionResult> ClaimMilestone(
        [FromRoute] int id,
        [FromRoute] string code
    )
    {
        ClaimMilestoneRewardResponse result = await Mediator.Send(
            new ClaimMilestoneRewardCommand { ColonyId = id, MilestoneCode = code }
        );
        return Ok(result);
    }
}
