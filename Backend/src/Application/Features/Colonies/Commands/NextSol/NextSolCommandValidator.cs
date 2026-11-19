using FluentValidation;

namespace Application.Features.Colonies.Commands.NextSol;

public class NextSolCommandValidator : AbstractValidator<NextSolCommand>
{
    public NextSolCommandValidator()
    {
        RuleFor(c => c.ColonyId)
            .GreaterThan(0)
            .WithMessage("Geçerli bir koloni kimliği belirtilmelidir.");
    }
}
