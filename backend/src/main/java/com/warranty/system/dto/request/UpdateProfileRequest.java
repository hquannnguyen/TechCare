package com.warranty.system.dto.request;

import jakarta.validation.constraints.*;
import lombok.*;
import java.time.OffsetDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class UpdateProfileRequest {
    @NotBlank(message = "Họ và tên không được để trống")
    @Size(min = 2, max = 100, message = "Họ và tên phải từ 2 đến 100 ký tự")
    private String fullName;

    public void setFullName(String fullName) {
        this.fullName = fullName == null ? null : fullName.trim();
    }

    @NotBlank(message = "Số điện thoại không được để trống")
    @Pattern(regexp = "^\\+?[0-9]{9,15}$", message = "Số điện thoại không hợp lệ")
    private String phone;

    public void setPhone(String phone) {
        this.phone = phone == null ? null : phone.replace(" ", "").replace("-", "");
    }

    @jakarta.validation.constraints.Size(min = 0, max = 500, message = "Độ dài address phải từ 0 đến 500 ký tự")
    private String address;

    private OffsetDateTime expectedUpdatedAt;
}
