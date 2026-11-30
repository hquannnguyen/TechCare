package com.warranty.system.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class QuoteResponseDto {
    @NotBlank(message = "Hành động phản hồi không được để trống")
    @Pattern(regexp = "^(ACCEPT|REJECT)$", message = "Hành động chỉ được phép là ACCEPT hoặc REJECT")
    private String action;

    @jakarta.validation.constraints.Size(min = 0, max = 2000, message = "Độ dài note phải từ 0 đến 2000 ký tự")
    private String note;
}
