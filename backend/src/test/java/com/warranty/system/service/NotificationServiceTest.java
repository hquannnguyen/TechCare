package com.warranty.system.service;

import com.warranty.system.dto.response.NotificationResponse;
import com.warranty.system.entity.CustomerDevice;
import com.warranty.system.entity.Notification;
import com.warranty.system.entity.RepairRequest;
import com.warranty.system.entity.User;
import com.warranty.system.entity.enums.NotificationType;
import com.warranty.system.entity.enums.RequestStatus;
import com.warranty.system.entity.enums.Role;
import com.warranty.system.exception.ResourceNotFoundException;
import com.warranty.system.repository.NotificationRepository;
import com.warranty.system.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

    @Mock
    private NotificationRepository notificationRepository;
    @Mock
    private UserRepository userRepository;

    private NotificationService service;
    private User tech;
    private User customer;
    private RepairRequest request;

    @BeforeEach
    void setUp() {
        service = new NotificationService(notificationRepository, userRepository);
        tech = User.builder().id(1L).fullName("KTV Quân").role(Role.TECHNICIAN).isActive(true).build();
        customer = User.builder().id(2L).fullName("Lan Anh").role(Role.CUSTOMER).isActive(true).build();
        CustomerDevice device = CustomerDevice.builder().id(10L).deviceName("iPhone 15 Pro").customer(customer).build();
        request = RepairRequest.builder()
                .id(100L)
                .requestCode("REQ-202612-0001")
                .customer(customer)
                .technician(tech)
                .device(device)
                .estimatedCost(new BigDecimal("450000"))
                .build();
    }

    @Test
    void notifyNewRequest_sendsToAllActiveTechnicians() {
        when(userRepository.findByRoleAndIsActiveTrue(Role.TECHNICIAN)).thenReturn(List.of(tech));
        service.notifyNewRequest(request);

        ArgumentCaptor<Notification> captor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository).save(captor.capture());
        Notification saved = captor.getValue();
        assertEquals(tech, saved.getRecipient());
        assertEquals(NotificationType.NEW_REQUEST, saved.getType());
        assertTrue(saved.getTitle().contains("REQ-202612-0001"));
        assertFalse(saved.getIsRead());
    }

    @Test
    void notifyQuoteSubmitted_sendsToCustomerWithFormattedCost() {
        service.notifyQuoteSubmitted(request);

        ArgumentCaptor<Notification> captor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository).save(captor.capture());
        Notification saved = captor.getValue();
        assertEquals(customer, saved.getRecipient());
        assertEquals(NotificationType.QUOTE_SENT, saved.getType());
        assertTrue(saved.getMessage().contains("450.000"));
    }

    @Test
    void notifyQuoteResponded_acceptAndRejectNotifyAssignedTechnician() {
        service.notifyQuoteResponded(request, true);
        service.notifyQuoteResponded(request, false);

        ArgumentCaptor<Notification> captor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository, times(2)).save(captor.capture());
        List<Notification> saved = captor.getAllValues();
        assertEquals(NotificationType.QUOTE_ACCEPTED, saved.get(0).getType());
        assertEquals(tech, saved.get(0).getRecipient());
        assertEquals(NotificationType.QUOTE_REJECTED, saved.get(1).getType());
        assertEquals(tech, saved.get(1).getRecipient());
    }

    @Test
    void notifyStatusUpdated_completedAndDeliveredNotifyCustomer() {
        service.notifyStatusUpdated(request, RequestStatus.COMPLETED);
        service.notifyStatusUpdated(request, RequestStatus.DELIVERED);

        ArgumentCaptor<Notification> captor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository, times(2)).save(captor.capture());
        List<Notification> saved = captor.getAllValues();
        assertEquals(NotificationType.REPAIR_COMPLETED, saved.get(0).getType());
        assertEquals(customer, saved.get(0).getRecipient());
        assertEquals(NotificationType.DEVICE_DELIVERED, saved.get(1).getType());
        assertEquals(customer, saved.get(1).getRecipient());
    }

    @Test
    void markAsRead_enforcesOwnershipAndMarksRead() {
        Notification n = Notification.builder()
                .id(55L)
                .recipient(customer)
                .request(request)
                .type(NotificationType.QUOTE_SENT)
                .title("Báo giá")
                .message("Chi tiết")
                .isRead(false)
                .createdAt(OffsetDateTime.now())
                .build();
        when(notificationRepository.findById(55L)).thenReturn(Optional.of(n));
        when(notificationRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        // IDOR attempt by another user must throw AccessDeniedException
        assertThrows(AccessDeniedException.class, () -> service.markAsRead(55L, 999L));
        assertFalse(n.getIsRead());

        // Owner marks read
        NotificationResponse res = service.markAsRead(55L, customer.getId());
        assertTrue(res.isRead());
        assertTrue(n.getIsRead());
    }

    @Test
    void markAsRead_missingNotificationThrowsNotFound() {
        when(notificationRepository.findById(777L)).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> service.markAsRead(777L, customer.getId()));
    }
}
