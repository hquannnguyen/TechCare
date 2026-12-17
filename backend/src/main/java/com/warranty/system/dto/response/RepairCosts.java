package com.warranty.system.dto.response;

import com.warranty.system.entity.RepairPart;
import com.warranty.system.entity.RepairRequest;
import com.warranty.system.entity.enums.QuoteStatus;
import com.warranty.system.entity.enums.WarrantyStatus;

import java.math.BigDecimal;
import java.util.List;

public record RepairCosts(List<Line> parts, BigDecimal laborCost, BigDecimal partsTotal,
                          BigDecimal totalCost, BigDecimal warrantyCovered, BigDecimal customerTotal,
                          BigDecimal additionalCost, QuoteStatus approval, long version) {
    public record Line(Long id, String name, int quantity, BigDecimal unitPrice, BigDecimal subtotal) {
        static Line from(RepairPart part) {
            return new Line(part.getId(), part.getName(), part.getQuantity(), part.getUnitPrice(),
                    part.getUnitPrice().multiply(BigDecimal.valueOf(part.getQuantity())));
        }
    }

    public static RepairCosts from(RepairRequest request) {
        return from(request, true);
    }

    public static RepairCosts from(RepairRequest request, boolean includeLines) {
        var lines = request.getParts().stream().map(Line::from).toList();
        var partsTotal = lines.stream().map(Line::subtotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        var quote = request.getEstimatedCost();
        var labor = request.getLaborCost();
        // A legacy quote is a package. Never add the same material to the package twice.
        var total = labor == null ? quote.max(partsTotal) : labor.add(partsTotal);
        boolean free = request.getWarrantyStatus() == WarrantyStatus.IN_WARRANTY && quote.signum() == 0;
        var covered = free ? total : BigDecimal.ZERO;
        var customer = total.subtract(covered);
        var extra = customer.subtract(quote).max(BigDecimal.ZERO);
        var decision = request.getExtraDecision();
        var approval = extra.signum() == 0 ? QuoteStatus.NOT_QUOTED
                : decision == null ? QuoteStatus.PENDING_APPROVAL : decision;
        return new RepairCosts(includeLines ? lines : List.of(), labor, partsTotal, total, covered,
                customer, extra, approval, request.getCostVersion());
    }

    public boolean requiresApproval() {
        return additionalCost.signum() > 0 && approval != QuoteStatus.ACCEPTED;
    }
}
