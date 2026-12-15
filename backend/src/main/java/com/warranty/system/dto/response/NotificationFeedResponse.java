package com.warranty.system.dto.response;

import lombok.*;

import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationFeedResponse {
    private long unreadCount;
    private List<NotificationResponse> items;
}
