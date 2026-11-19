using FluentValidation;

namespace Application.Features.Buildings.Commands.ToggleStatus;

public class ToggleBuildingStatusCommandValidator : AbstractValidator<ToggleBuildingStatusCommand>
{
    public ToggleBuildingStatusCommandValidator()
    {
        RuleFor(c => c.Id)
            .GreaterThan(0)
            .WithMessage("Durumu değiştirilecek bina kimliği geçerli olmalıdır.");
    }
}
