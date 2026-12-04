package com.warranty.system.dto.request;

import jakarta.validation.constraints.*;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class DeviceCategoryRequest {
    private Long expectedVersion;

    @NotBlank(message = "Tên loại thiết bị không được để trống")
    @Size(max = 100, message = "Tên loại thiết bị tối đa 100 ký tự")
    private String name;

    @jakarta.validation.constraints.Size(min = 0, max = 2000, message = "Độ dài description phải từ 0 đến 2000 ký tự")
    private String description;

    @NotNull(message = "Số tháng bảo hành tham khảo không được để trống")
    @Min(value = 0, message = "Số tháng bảo hành phải lớn hơn hoặc bằng 0")
    @Max(value = 120, message = "Số tháng bảo hành không vượt quá 120 tháng")
    private Integer defaultWarrantyMonths;

    @jakarta.validation.constraints.Size(min = 0, max = 2000, message = "Độ dài warrantyPolicyNote phải từ 0 đến 2000 ký tự")
    private String warrantyPolicyNote;
}
