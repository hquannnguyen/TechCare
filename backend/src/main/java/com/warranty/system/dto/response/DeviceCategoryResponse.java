package com.warranty.system.dto.response;

import lombok.*;
import java.time.OffsetDateTime;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DeviceCategoryResponse {
    private Long id;
    private String name;
    private String description;
    private Integer defaultWarrantyMonths;
    private String warrantyPolicyNote;
    private OffsetDateTime createdAt;
    private long version;
}
