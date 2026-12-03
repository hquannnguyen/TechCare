package com.warranty.system.dto.request;

import com.warranty.system.entity.enums.WarrantyStatus;
import jakarta.validation.constraints.*;
import lombok.*;
import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class QuoteRequestDto {
    @NotBlank(message = "Kết quả kiểm tra không được để trống")
    @jakarta.validation.constraints.Size(min = 10, max = 5000, message = "Độ dài inspectionResult phải từ 10 đến 5000 ký tự")
    private String inspectionResult;

    public void setInspectionResult(String inspectionResult) {
        this.inspectionResult = inspectionResult == null ? null : inspectionResult.trim();
    }

    @NotBlank(message = "Nguyên nhân lỗi không được để trống")
    @jakarta.validation.constraints.Size(min = 3, max = 2000, message = "Độ dài rootCause phải từ 3 đến 2000 ký tự")
    private String rootCause;

    public void setRootCause(String rootCause) {
        this.rootCause = rootCause == null ? null : rootCause.trim();
    }

    @NotNull(message = "Vui lòng xác nhận trạng thái bảo hành")
    private WarrantyStatus warrantyStatus;

    @NotNull(message = "Chi phí dự kiến không được để trống")
    @DecimalMin(value = "0.0", inclusive = true, message = "Chi phí dự kiến phải lớn hơn hoặc bằng 0")
    @Digits(integer = 10, fraction = 2, message = "Chi phí tối đa 10 chữ số nguyên và 2 chữ số thập phân")
    private BigDecimal estimatedCost;

    @jakarta.validation.constraints.Size(min = 0, max = 2000, message = "Độ dài note phải từ 0 đến 2000 ký tự")
    private String note;
}
