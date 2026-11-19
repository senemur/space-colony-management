using FluentValidation;

namespace Application.Features.Colonists.Commands.Create;

public class CreateColonistCommandValidator : AbstractValidator<CreateColonistCommand>
{
    public CreateColonistCommandValidator()
    {
        RuleFor(c => c.ColonyId)
            .GreaterThan(0)
            .WithMessage("Geçerli bir koloni kimliği belirtilmelidir.");

        RuleFor(c => c.Name)
            .NotEmpty()
            .WithMessage("Kolonist adı boş bırakılamaz.")
            .MinimumLength(2)
            .WithMessage("Kolonist adı en az 2 karakter olmalıdır.")
            .MaximumLength(100)
            .WithMessage("Kolonist adı en fazla 100 karakter olabilir.");

        RuleFor(c => c.Role)
            .IsInEnum()
            .WithMessage("Geçerli bir kolonist rolü seçilmelidir.");
    }
}
