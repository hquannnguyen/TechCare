package com.warranty.system.service;

import com.warranty.system.dto.response.NotificationFeedResponse;
import com.warranty.system.dto.response.NotificationResponse;
import com.warranty.system.entity.Notification;
import com.warranty.system.entity.RepairRequest;
import com.warranty.system.entity.User;
import com.warranty.system.entity.enums.NotificationType;
import com.warranty.system.entity.enums.RequestStatus;
import com.warranty.system.entity.enums.Role;
import com.warranty.system.exception.ResourceNotFoundException;
import com.warranty.system.repository.NotificationRepository;
import com.warranty.system.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private static final Locale VI_LOCALE = Locale.forLanguageTag("vi-VN");

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public NotificationFeedResponse getFeed(Long userId, int limit, boolean unreadOnly) {
        PageRequest page = PageRequest.of(0, limit);
        List<Notification> rows = unreadOnly
                ? notificationRepository.findUnreadByRecipientId(userId, page)
                : notificationRepository.findRecentByRecipientId(userId, page);
        long unreadCount = notificationRepository.countByRecipientIdAndIsReadFalse(userId);
        return NotificationFeedResponse.builder()
                .unreadCount(unreadCount)
                .items(rows.stream().map(NotificationResponse::from).toList())
                .build();
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(Long userId) {
        return notificationRepository.countByRecipientIdAndIsReadFalse(userId);
    }

    @Transactional
    public NotificationResponse markAsRead(Long notificationId, Long userId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông báo với ID: " + notificationId));
        if (!notification.getRecipient().getId().equals(userId)) {
            throw new AccessDeniedException("Bạn không có quyền cập nhật thông báo của người dùng khác.");
        }
        if (!Boolean.TRUE.equals(notification.getIsRead())) {
            notification.setIsRead(true);
            notificationRepository.save(notification);
        }
        return NotificationResponse.from(notification);
    }

    @Transactional
    public int markAllAsRead(Long userId) {
        return notificationRepository.markAllAsReadByRecipientId(userId);
    }

    @Transactional
    public void notifyNewRequest(RepairRequest request) {
        List<User> technicians = userRepository.findByRoleAndIsActiveTrue(Role.TECHNICIAN);
        String title = "Phiếu sửa chữa mới " + request.getRequestCode();
        String message = String.format("Khách hàng %s vừa gửi yêu cầu cho thiết bị %s.",
                request.getCustomer().getFullName(), request.getDevice().getDeviceName());
        for (User tech : technicians) {
            save(tech, request, NotificationType.NEW_REQUEST, title, message);
        }
    }

    @Transactional
    public void notifyQuoteSubmitted(RepairRequest request) {
        String title = "Phiếu " + request.getRequestCode() + " đã có báo giá";
        String costText = formatVnd(request.getEstimatedCost());
        String message = String.format("Kỹ thuật viên đã kiểm tra %s và gửi báo giá dự kiến %s. Vui lòng xem và phản hồi.",
                request.getDevice().getDeviceName(), costText);
        save(request.getCustomer(), request, NotificationType.QUOTE_SENT, title, message);
    }

    @Transactional
    public void notifyQuoteResponded(RepairRequest request, boolean accepted) {
        NotificationType type = accepted ? NotificationType.QUOTE_ACCEPTED : NotificationType.QUOTE_REJECTED;
        String title = accepted
                ? "Khách hàng đồng ý báo giá " + request.getRequestCode()
                : "Khách hàng từ chối báo giá " + request.getRequestCode();
        String message = accepted
                ? String.format("%s đã chấp thuận báo giá cho thiết bị %s. Phiếu đã chuyển sang Đang sửa chữa.",
                request.getCustomer().getFullName(), request.getDevice().getDeviceName())
                : String.format("%s đã từ chối báo giá cho thiết bị %s. Phiếu đã kết thúc ở trạng thái Đã từ chối.",
                request.getCustomer().getFullName(), request.getDevice().getDeviceName());

        if (request.getTechnician() != null) {
            save(request.getTechnician(), request, type, title, message);
        } else {
            for (User tech : userRepository.findByRoleAndIsActiveTrue(Role.TECHNICIAN)) {
                save(tech, request, type, title, message);
            }
        }
    }

    @Transactional
    public void notifyExtraCost(RepairRequest request, BigDecimal amount) {
        save(request.getCustomer(), request, NotificationType.QUOTE_SENT,
                "Duyệt phát sinh · " + request.getRequestCode(),
                "Chi phí tăng " + formatVnd(amount) + " so với báo giá ban đầu. Vui lòng xem bảng linh kiện và phản hồi.");
    }

    @Transactional
    public void notifyExtraDecision(RepairRequest request, boolean accepted) {
        if (request.getTechnician() == null) return;
        save(request.getTechnician(), request, accepted ? NotificationType.QUOTE_ACCEPTED : NotificationType.QUOTE_REJECTED,
                "Chi phí phát sinh · " + request.getRequestCode(),
                accepted ? "Khách đã duyệt chi phí phát sinh." : "Khách từ chối chi phí phát sinh. Vui lòng điều chỉnh linh kiện.");
    }

    @Transactional
    public void notifyStatusUpdated(RepairRequest request, RequestStatus nextStatus) {
        if (nextStatus == RequestStatus.COMPLETED) {
            String title = "Thiết bị phiếu " + request.getRequestCode() + " đã sửa xong";
            String message = String.format("Thiết bị %s đã hoàn tất sửa chữa và kiểm tra chất lượng, sẵn sàng bàn giao.",
                    request.getDevice().getDeviceName());
            save(request.getCustomer(), request, NotificationType.REPAIR_COMPLETED, title, message);
        } else if (nextStatus == RequestStatus.DELIVERED) {
            String title = "Phiếu " + request.getRequestCode() + " đã bàn giao";
            String message = String.format("Thiết bị %s đã được xác nhận bàn giao hoàn tất. Cảm ơn bạn đã sử dụng dịch vụ TechCare.",
                    request.getDevice().getDeviceName());
            save(request.getCustomer(), request, NotificationType.DEVICE_DELIVERED, title, message);
        }
    }

    private void save(User recipient, RepairRequest request, NotificationType type, String title, String message) {
        if (recipient == null) return;
        notificationRepository.save(Notification.builder()
                .recipient(recipient)
                .request(request)
                .type(type)
                .title(title)
                .message(message)
                .isRead(false)
                .build());
    }

    private static String formatVnd(BigDecimal amount) {
        if (amount == null) return "0 đ";
        NumberFormat nf = NumberFormat.getNumberInstance(VI_LOCALE);
        nf.setMaximumFractionDigits(0);
        return nf.format(amount) + " đ";
    }
}
