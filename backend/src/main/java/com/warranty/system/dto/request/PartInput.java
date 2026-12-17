package com.warranty.system.dto.request;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record PartInput(
        @NotBlank(message = "Vui lòng nhập tên linh kiện.")
        @Size(max = 150, message = "Tên linh kiện tối đa 150 ký tự.") String name,
        @Min(value = 1, message = "Số lượng phải từ 1.")
        @Max(value = 9999, message = "Số lượng tối đa 9999.") int quantity,
        @NotNull(message = "Vui lòng nhập đơn giá.")
        @PositiveOrZero(message = "Đơn giá không được âm.")
        @Digits(integer = 10, fraction = 0, message = "Đơn giá phải là số nguyên tối đa 10 chữ số.") BigDecimal unitPrice) {

    public record Quantity(
            @Min(value = 1, message = "Số lượng phải từ 1.")
            @Max(value = 9999, message = "Số lượng tối đa 9999.") int quantity,
            @NotNull(message = "Thiếu phiên bản chi phí.") @PositiveOrZero Long expectedVersion) {}

    public record Decision(
            @NotNull(message = "Thiếu phiên bản chi phí.") @PositiveOrZero Long expectedVersion,
            @NotNull(message = "Vui lòng chọn đồng ý hoặc từ chối.") Boolean accept) {}
}
