package com.warranty.system.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class BrandRequest {
    private Long expectedVersion;

    @NotBlank(message = "Tên hãng sản xuất không được để trống")
    @Size(max = 100, message = "Tên hãng tối đa 100 ký tự")
    private String name;

    @jakarta.validation.constraints.Size(min = 0, max = 2000, message = "Độ dài description phải từ 0 đến 2000 ký tự")
    private String description;
}
