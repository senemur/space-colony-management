using FluentValidation;

namespace Application.Features.Exploration.Commands.StartMission;

public class StartMissionCommandValidator : AbstractValidator<StartMissionCommand>
{
    public StartMissionCommandValidator()
    {
        RuleFor(c => c.ColonyId)
            .GreaterThan(0)
            .WithMessage("Geçerli bir koloni kimliği belirtilmelidir.");

        RuleFor(c => c.MissionId)
            .GreaterThan(0)
            .WithMessage("Geçerli bir keşif görevi kimliği belirtilmelidir.");
    }
}
