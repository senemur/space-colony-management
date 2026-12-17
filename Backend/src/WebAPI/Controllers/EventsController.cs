namespace WebAPI.Controllers;

using Application.Features.Events.Commands.ResolveChoice;
using Application.Features.Events.Commands.TriggerCrisis;
using Application.Features.Events.Queries.GetEventsByColonyId;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;

[ApiController]
[Route("api/[controller]")]
public class EventsController : BaseController
{
    public EventsController(IConfiguration configuration)
        : base(configuration) { }

    [HttpGet("colony/{colonyId}")]
    public async Task<IActionResult> GetByColonyId(
        [FromRoute] int colonyId,
        [FromQuery] int size = 50
    )
    {
        var result = await Mediator.Send(new GetEventsByColonyIdQuery
        {
            ColonyId = colonyId,
            Size = size
        });
        return Ok(result);
    }

    [HttpGet]
    public async Task<IActionResult> GetDefault([FromQuery] int colonyId = 1, [FromQuery] int size = 50)
    {
        var result = await Mediator.Send(new GetEventsByColonyIdQuery
        {
            ColonyId = colonyId,
            Size = size
        });
        return Ok(result);
    }

    [HttpPost("{eventId}/resolve")]
    public async Task<IActionResult> ResolveChoice(
        [FromRoute] int eventId,
        [FromBody] ResolveEventChoiceCommand command
    )
    {
        command.EventId = eventId;
        var result = await Mediator.Send(command);
        return Ok(result);
    }

    [HttpPost("colony/{colonyId}/trigger-crisis")]
    public async Task<IActionResult> TriggerCrisis([FromRoute] int colonyId)
    {
        var result = await Mediator.Send(new TriggerCrisisEventCommand { ColonyId = colonyId });
        return Ok(result);
    }
}
