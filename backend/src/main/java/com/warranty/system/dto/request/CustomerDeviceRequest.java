package com.warranty.system.dto.request;

import jakarta.validation.constraints.*;
import lombok.*;
import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class CustomerDeviceRequest {
    @NotNull(message = "Vui lòng chọn hãng sản xuất")
    private Long brandId;

    @NotNull(message = "Vui lòng chọn loại thiết bị")
    private Long categoryId;

    @NotBlank(message = "Tên thiết bị không được để trống")
    @Size(max = 150, message = "Tên thiết bị tối đa 150 ký tự")
    private String deviceName;

    @NotBlank(message = "Model thiết bị không được để trống")
    @Size(max = 100, message = "Model tối đa 100 ký tự")
    private String model;

    @NotBlank(message = "Số serial không được để trống")
    @Size(max = 100, message = "Số serial tối đa 100 ký tự")
    private String serialNumber;

    @NotNull(message = "Ngày mua không được để trống")
    private LocalDate purchaseDate;

    @NotNull(message = "Ngày hết hạn bảo hành không được để trống")
    private LocalDate warrantyEndDate;

    @PositiveOrZero(message = "Phiên bản thiết bị không hợp lệ")
    private Long expectedVersion;
}
