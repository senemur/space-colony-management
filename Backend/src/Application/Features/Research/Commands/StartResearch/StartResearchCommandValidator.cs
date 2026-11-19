using FluentValidation;

namespace Application.Features.Research.Commands.StartResearch;

public class StartResearchCommandValidator : AbstractValidator<StartResearchCommand>
{
    public StartResearchCommandValidator()
    {
        RuleFor(c => c.ColonyId)
            .GreaterThan(0)
            .WithMessage("Geçerli bir koloni kimliği belirtilmelidir.");

        RuleFor(c => c.TechnologyId)
            .GreaterThan(0)
            .WithMessage("Geçerli bir teknoloji kimliği belirtilmelidir.");
    }
}
