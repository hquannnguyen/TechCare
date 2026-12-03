package com.warranty.system.dto.request;

import com.warranty.system.entity.enums.Severity;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class CreateRepairRequestDto {
    @NotNull(message = "Vui lòng chọn thiết bị cần sửa chữa")
    private Long deviceId;

    @NotBlank(message = "Vui lòng mô tả chi tiết tình trạng lỗi")
    @jakarta.validation.constraints.Size(min = 10, max = 5000, message = "Độ dài issueDescription phải từ 10 đến 5000 ký tự")
    private String issueDescription;

    public void setIssueDescription(String issueDescription) {
        this.issueDescription = issueDescription == null ? null : issueDescription.trim();
    }

    @NotNull(message = "Vui lòng chọn mức độ ảnh hưởng")
    private Severity severity;
}
