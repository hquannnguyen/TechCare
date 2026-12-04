package com.warranty.system.entity;

import com.warranty.system.config.BusinessTime;
import jakarta.persistence.*;
import lombok.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "device_categories")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DeviceCategory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "name", nullable = false, unique = true, length = 100)
    private String name;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "default_warranty_months", nullable = false)
    @Builder.Default
    private Integer defaultWarrantyMonths = 12;

    @Column(name = "warranty_policy_note", columnDefinition = "TEXT")
    private String warrantyPolicyNote;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Version
    @Column(nullable = false, columnDefinition = "bigint default 0")
    private long version;

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) this.createdAt = OffsetDateTime.now(BusinessTime.ZONE);
    }
}
