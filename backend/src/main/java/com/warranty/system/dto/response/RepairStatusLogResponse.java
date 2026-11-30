package com.warranty.system.dto.response;

import com.warranty.system.entity.enums.RequestStatus;
import com.warranty.system.entity.enums.Role;
import lombok.*;
import java.time.LocalDateTime;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RepairStatusLogResponse {
    private Long id;
    private RequestStatus status;
    private String note;
    private Long updatedById;
    private String updatedByName;
    private Role updatedByRole;
    private LocalDateTime createdAt;
}
