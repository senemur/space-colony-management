using FluentValidation;

namespace Application.Features.Colonists.Commands.AssignToBuilding;

public class AssignColonistToBuildingCommandValidator : AbstractValidator<AssignColonistToBuildingCommand>
{
    public AssignColonistToBuildingCommandValidator()
    {
        RuleFor(c => c.ColonistId)
            .GreaterThan(0)
            .WithMessage("Geçerli bir kolonist kimliği belirtilmelidir.");

        RuleFor(c => c.BuildingId)
            .GreaterThan(0)
            .When(c => c.BuildingId.HasValue)
            .WithMessage("Atanacak bina kimliği pozitif olmalıdır.");
    }
}
