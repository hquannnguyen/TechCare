package com.warranty.system.dto.response;

import lombok.*;
import java.time.LocalDate;
import java.time.OffsetDateTime;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CustomerDeviceResponse {
    private Long id;
    private Long customerId;
    private String customerName;
    private Long brandId;
    private String brandName;
    private Long categoryId;
    private String categoryName;
    private String deviceName;
    private String model;
    private String serialNumber;
    private LocalDate purchaseDate;
    private LocalDate warrantyEndDate;
    private boolean underWarranty;
    @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_NULL)
    private Boolean hasRequests;
    private String openRequestCode;
    private OffsetDateTime createdAt;
    private long version;
}
