using FluentValidation;

namespace Application.Features.Colonies.Commands.TransferResources;

public class TransferResourcesCommandValidator : AbstractValidator<TransferResourcesCommand>
{
    public TransferResourcesCommandValidator()
    {
        RuleFor(c => c.SourceColonyId).GreaterThan(0).WithMessage("Geçerli bir kaynak koloni seçilmelidir.");
        RuleFor(c => c.TargetColonyId).GreaterThan(0).WithMessage("Geçerli bir hedef koloni seçilmelidir.");
        RuleFor(c => c.TargetColonyId)
            .NotEqual(c => c.SourceColonyId)
            .WithMessage("Kaynak ve hedef koloni farklı olmalıdır.");
        RuleFor(c => c.ResourceType).NotEmpty().WithMessage("Kaynak türü belirtilmelidir.");
        RuleFor(c => c.Amount)
            .GreaterThan(0)
            .WithMessage("Transfer miktarı 0'dan büyük olmalıdır.")
            .LessThanOrEqualTo(50000)
            .WithMessage("Tek seferde en fazla 50.000 birim transfer edilebilir.");
    }
}
