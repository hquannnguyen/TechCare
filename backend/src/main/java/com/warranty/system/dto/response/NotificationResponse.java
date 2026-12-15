package com.warranty.system.dto.response;

import com.warranty.system.entity.Notification;
import com.warranty.system.entity.enums.NotificationType;
import lombok.*;

import java.time.OffsetDateTime;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationResponse {
    private Long id;
    private Long requestId;
    private String requestCode;
    private NotificationType type;
    private String title;
    private String message;
    private boolean read;
    private OffsetDateTime createdAt;

    public static NotificationResponse from(Notification n) {
        return NotificationResponse.builder()
                .id(n.getId())
                .requestId(n.getRequest() != null ? n.getRequest().getId() : null)
                .requestCode(n.getRequest() != null ? n.getRequest().getRequestCode() : null)
                .type(n.getType())
                .title(n.getTitle())
                .message(n.getMessage())
                .read(Boolean.TRUE.equals(n.getIsRead()))
                .createdAt(n.getCreatedAt())
                .build();
    }
}
