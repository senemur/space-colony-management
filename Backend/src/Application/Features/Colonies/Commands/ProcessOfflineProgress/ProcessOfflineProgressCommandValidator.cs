using FluentValidation;

namespace Application.Features.Colonies.Commands.ProcessOfflineProgress;

public class ProcessOfflineProgressCommandValidator : AbstractValidator<ProcessOfflineProgressCommand>
{
    public ProcessOfflineProgressCommandValidator()
    {
        RuleFor(c => c.ColonyId)
            .GreaterThan(0)
            .WithMessage("Geçerli bir koloni kimliği belirtilmelidir.");
    }
}
