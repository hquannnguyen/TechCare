package com.warranty.system.dto.request;

import com.warranty.system.entity.enums.RequestStatus;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class UpdateStatusRequestDto {
    @NotNull(message = "Trạng thái cập nhật không được để trống")
    private RequestStatus status;

    @jakarta.validation.constraints.PositiveOrZero
    private Long expectedCostVersion;

    @jakarta.validation.constraints.Size(min = 3, max = 2000, message = "Độ dài note phải từ 3 đến 2000 ký tự")
    @jakarta.validation.constraints.NotBlank(message = "Vui lòng ghi kết quả sửa chữa hoặc bàn giao")
    private String note;

    public void setNote(String note) {
        this.note = note == null ? null : note.trim();
    }
}
