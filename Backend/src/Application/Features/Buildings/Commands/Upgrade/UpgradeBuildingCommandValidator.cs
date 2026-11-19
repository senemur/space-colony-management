using FluentValidation;

namespace Application.Features.Buildings.Commands.Upgrade;

public class UpgradeBuildingCommandValidator : AbstractValidator<UpgradeBuildingCommand>
{
    public UpgradeBuildingCommandValidator()
    {
        RuleFor(c => c.Id)
            .GreaterThan(0)
            .WithMessage("Yükseltilecek bina kimliği geçerli olmalıdır.");
    }
}
