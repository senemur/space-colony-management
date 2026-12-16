using FluentValidation;

namespace Application.Features.Colonies.Commands.UpdateSettings;

public class UpdateColonySettingsCommandValidator : AbstractValidator<UpdateColonySettingsCommand>
{
    public UpdateColonySettingsCommandValidator()
    {
        RuleFor(c => c.ColonyId)
            .GreaterThan(0)
            .WithMessage("Geçerli bir koloni kimliği belirtilmelidir.");

        RuleFor(c => c.Name)
            .NotEmpty()
            .WithMessage("Koloni adı boş bırakılamaz.")
            .MinimumLength(2)
            .WithMessage("Koloni adı en az 2 karakter olmalıdır.")
            .MaximumLength(100)
            .WithMessage("Koloni adı en fazla 100 karakter olabilir.");

        RuleFor(c => c.Commander)
            .NotEmpty()
            .WithMessage("Komutan adı boş bırakılamaz.")
            .MinimumLength(2)
            .WithMessage("Komutan adı en az 2 karakter olmalıdır.")
            .MaximumLength(100)
            .WithMessage("Komutan adı en fazla 100 karakter olabilir.");

        RuleFor(c => c.Description)
            .MaximumLength(500)
            .When(c => c.Description != null)
            .WithMessage("Açıklama en fazla 500 karakter olabilir.");
    }
}
