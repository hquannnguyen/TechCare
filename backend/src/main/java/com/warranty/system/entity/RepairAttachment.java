package com.warranty.system.entity;

import com.warranty.system.config.BusinessTime;
import jakarta.persistence.*;
import lombok.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "repair_attachments", indexes = @Index(name = "idx_attachments_request_id", columnList = "request_id"))
@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class RepairAttachment {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "request_id", nullable = false)
    private RepairRequest request;
    @Column(nullable = false, length = 200)
    private String originalName;
    @Column(nullable = false, unique = true, length = 36)
    private String storageKey;
    @Column(nullable = false, length = 30)
    private String contentType;
    @Column(nullable = false)
    private long sizeBytes;
    @Column(nullable = false)
    @Builder.Default
    private OffsetDateTime createdAt = OffsetDateTime.now(BusinessTime.ZONE);
}
