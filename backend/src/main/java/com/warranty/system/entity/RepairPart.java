package com.warranty.system.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;

@Entity
@Table(name = "repair_parts", indexes = @Index(name = "idx_parts_request", columnList = "request_id"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class RepairPart {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "request_id", nullable = false)
    private RepairRequest request;

    @Column(nullable = false, length = 150)
    private String name;

    @Setter @Column(nullable = false)
    private int quantity;

    @Column(name = "unit_price", nullable = false, precision = 10, scale = 0)
    private BigDecimal unitPrice;

    public RepairPart(RepairRequest request, String name, int quantity, BigDecimal unitPrice) {
        this.request = request;
        this.name = name.strip();
        this.quantity = quantity;
        this.unitPrice = unitPrice;
    }
}
