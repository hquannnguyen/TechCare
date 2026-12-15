package com.warranty.system.controller;

import com.warranty.system.dto.response.NotificationFeedResponse;
import com.warranty.system.dto.response.NotificationResponse;
import com.warranty.system.security.CustomUserDetails;
import com.warranty.system.service.NotificationService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@Validated
@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    @PreAuthorize("hasAnyRole('CUSTOMER', 'TECHNICIAN')")
    public ResponseEntity<NotificationFeedResponse> getFeed(
            @AuthenticationPrincipal CustomUserDetails user,
            @RequestParam(defaultValue = "20") @Min(value = 1, message = "Số lượng thông báo tối thiểu là 1.")
            @Max(value = 50, message = "Số lượng thông báo tối đa là 50.") int limit,
            @RequestParam(defaultValue = "false") boolean unreadOnly) {
        return ResponseEntity.ok(notificationService.getFeed(user.getId(), limit, unreadOnly));
    }

    @GetMapping("/unread-count")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'TECHNICIAN')")
    public ResponseEntity<Map<String, Long>> getUnreadCount(@AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(Map.of("unreadCount", notificationService.getUnreadCount(user.getId())));
    }

    @PatchMapping("/{id}/read")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'TECHNICIAN')")
    public ResponseEntity<NotificationResponse> markAsRead(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(notificationService.markAsRead(id, user.getId()));
    }

    @PatchMapping("/read-all")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'TECHNICIAN')")
    public ResponseEntity<Map<String, Integer>> markAllAsRead(@AuthenticationPrincipal CustomUserDetails user) {
        int updated = notificationService.markAllAsRead(user.getId());
        return ResponseEntity.ok(Map.of("updatedCount", updated));
    }
}
