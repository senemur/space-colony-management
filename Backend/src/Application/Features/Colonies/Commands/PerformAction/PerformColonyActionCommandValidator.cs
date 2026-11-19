using FluentValidation;

namespace Application.Features.Colonies.Commands.PerformAction;

public class PerformColonyActionCommandValidator : AbstractValidator<PerformColonyActionCommand>
{
    public PerformColonyActionCommandValidator()
    {
        RuleFor(c => c.ColonyId)
            .GreaterThan(0)
            .WithMessage("Geçerli bir koloni kimliği belirtilmelidir.");

        RuleFor(c => c.ActionType)
            .NotEmpty()
            .WithMessage("Eylem türü boş bırakılamaz.")
            .MaximumLength(50)
            .WithMessage("Eylem türü 50 karakterden uzun olamaz.");

        RuleFor(c => c.Amount)
            .GreaterThanOrEqualTo(0)
            .WithMessage("Miktar negatif olamaz.");
    }
}
