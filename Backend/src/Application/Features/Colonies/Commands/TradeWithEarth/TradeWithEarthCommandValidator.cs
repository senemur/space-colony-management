using FluentValidation;

namespace Application.Features.Colonies.Commands.TradeWithEarth;

public class TradeWithEarthCommandValidator : AbstractValidator<TradeWithEarthCommand>
{
    public TradeWithEarthCommandValidator()
    {
        RuleFor(c => c.ColonyId).GreaterThan(0).WithMessage("Geçerli bir koloni kimliği belirtilmelidir.");
        RuleFor(c => c.Side)
            .Must(s => s.Equals("Buy", StringComparison.OrdinalIgnoreCase) || s.Equals("Sell", StringComparison.OrdinalIgnoreCase))
            .WithMessage("İşlem yönü 'Buy' veya 'Sell' olmalıdır.");
        RuleFor(c => c.ResourceType).NotEmpty().WithMessage("Kaynak türü belirtilmelidir.");
        RuleFor(c => c.Quantity)
            .GreaterThan(0)
            .WithMessage("Miktar 0'dan büyük olmalıdır.")
            .LessThanOrEqualTo(10000)
            .WithMessage("Tek işlemde en fazla 10.000 birim alınıp satılabilir.");
    }
}
