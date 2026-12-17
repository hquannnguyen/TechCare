package com.warranty.system.service;

import com.warranty.system.dto.request.PartInput;
import com.warranty.system.dto.request.UpdateStatusRequestDto;
import com.warranty.system.entity.User;
import org.springframework.security.access.AccessDeniedException;
import com.warranty.system.entity.RepairRequest;
import com.warranty.system.entity.enums.RequestStatus;
import com.warranty.system.entity.enums.QuoteStatus;
import com.warranty.system.entity.enums.WarrantyStatus;
import com.warranty.system.dto.response.RepairCosts;
import com.warranty.system.exception.DuplicateResourceException;
import com.warranty.system.repository.UserRepository;
import com.warranty.system.repository.RepairStatusLogRepository;
import com.warranty.system.exception.BusinessException;
import com.warranty.system.exception.ResourceNotFoundException;
import com.warranty.system.repository.RepairRequestRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.BeforeEach;
import com.warranty.system.repository.NotificationRepository;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import java.math.BigDecimal;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RepairPartsTest {
    @Mock RepairRequestRepository repository;
    @Mock NotificationRepository notifications;
    @Mock UserRepository userRepository;
    @Mock RepairStatusLogRepository logRepository;
    private RepairRequestService service;

    @BeforeEach void setup() {
        service = new RepairRequestService(repository, logRepository, null, userRepository,
                null, null, new NotificationService(notifications, userRepository));
    }

    private final RepairRequest request = RepairRequest.builder().status(RequestStatus.IN_PROGRESS)
            .estimatedCost(BigDecimal.valueOf(100000)).laborCost(BigDecimal.valueOf(100000))
            .quoteStatus(QuoteStatus.ACCEPTED).build();
    private final PartInput input = new PartInput("A", 2, BigDecimal.valueOf(150000));

    @Test void recalculateFromCurrentLines() {
        when(repository.findLockedById(1L)).thenReturn(Optional.of(request));
        var first = service.addPart(1L, input, 0L, 2L);
        ReflectionTestUtils.setField(request.getParts().get(0), "id", 5L);
        assertEquals(400000, first.totalCost().intValueExact());
        assertEquals(250000, service.changeQuantity(1L, 5L, 1, request.getCostVersion(), 2L).totalCost().intValueExact());
        assertEquals(250000, service.changeQuantity(1L, 5L, 1, request.getCostVersion(), 2L).totalCost().intValueExact());
        var second = service.addPart(1L, new PartInput("B", 3, BigDecimal.valueOf(10000)), 2L, 2L);
        ReflectionTestUtils.setField(request.getParts().get(1), "id", 6L);
        assertEquals(180000, second.partsTotal().intValueExact());
        assertEquals(130000, service.removePart(1L, 5L, 3L, 2L).totalCost().intValueExact());
        assertEquals(100000, service.removePart(1L, 6L, 4L, 2L).totalCost().intValueExact());
        assertEquals(100000, request.getEstimatedCost().intValueExact());
    }

    @Test void legacyPackageOnlyChargesTheExcess() {
        when(repository.findLockedById(1L)).thenReturn(Optional.of(request));
        request.setLaborCost(null);
        var costs = service.addPart(1L, new PartInput("A", 1, BigDecimal.valueOf(100000)), 0L, 2L);
        assertEquals(100000, costs.customerTotal().intValueExact());
        assertFalse(costs.requiresApproval());
        var higher = service.addPart(1L, input, 1L, 2L);
        assertEquals(300000, higher.additionalCost().intValueExact());
        assertTrue(higher.requiresApproval());
    }

    @Test void freeWarrantyKeepsInternalCostsSeparate() {
        when(repository.findLockedById(1L)).thenReturn(Optional.of(request));
        request.setEstimatedCost(BigDecimal.ZERO);
        request.setLaborCost(BigDecimal.ZERO);
        request.setWarrantyStatus(WarrantyStatus.IN_WARRANTY);
        var costs = service.addPart(1L, input, 0L, 2L);
        assertEquals(300000, costs.warrantyCovered().intValueExact());
        assertEquals(0, costs.customerTotal().signum());
        assertFalse(costs.requiresApproval());
        request.setWarrantyStatus(WarrantyStatus.OUT_OF_WARRANTY);
        assertTrue(RepairCosts.from(request).requiresApproval());
    }

    @Test void staleChangesFailAndRealChangesInvalidateConsent() {
        when(repository.findLockedById(1L)).thenReturn(Optional.of(request));
        service.addPart(1L, input, 0L, 2L);
        ReflectionTestUtils.setField(request.getParts().get(0), "id", 5L);
        request.setExtraDecision(QuoteStatus.ACCEPTED);
        assertThrows(DuplicateResourceException.class, () -> service.changeQuantity(1L, 5L, 3, 0L, 2L));
        assertThrows(DuplicateResourceException.class, () -> service.removePart(1L, 5L, 0L, 2L));
        assertFalse(service.changeQuantity(1L, 5L, 2, 1L, 2L).requiresApproval());
        assertTrue(service.changeQuantity(1L, 5L, 3, 1L, 2L).requiresApproval());
    }

    @Test void pendingAndRejectedAmountsBlockCompletion() {
        when(repository.findLockedById(1L)).thenReturn(Optional.of(request));
        when(userRepository.findById(2L)).thenReturn(Optional.of(User.builder().id(2L).build()));
        var costs = service.addPart(1L, input, 0L, 2L);
        var update = new UpdateStatusRequestDto(RequestStatus.COMPLETED, costs.version(), "Đã kiểm tra");
        for (var decision : new QuoteStatus[]{null, QuoteStatus.REJECTED}) {
            request.setExtraDecision(decision);
            var error = assertThrows(BusinessException.class, () -> service.updateProgressStatus(1L, 2L, update));
            assertEquals("EXTRA_COST_UNAPPROVED", error.getCode());
            assertEquals(RequestStatus.IN_PROGRESS, request.getStatus());
            assertNull(request.getCompletedAt());
        }
        update.setExpectedCostVersion(0L);
        assertThrows(DuplicateResourceException.class, () -> service.updateProgressStatus(1L, 2L, update));
    }

    @Test void onlyOwnerCanDecideOnCurrentProposal() {
        when(repository.findLockedById(1L)).thenReturn(Optional.of(request));
        request.setCustomer(User.builder().id(7L).build());
        service.addPart(1L, input, 0L, 2L);
        var stale = new PartInput.Decision(0L, true);
        assertThrows(AccessDeniedException.class, () -> service.respondToExtraCost(1L, stale, 9L));
        assertThrows(DuplicateResourceException.class, () -> service.respondToExtraCost(1L, stale, 7L));
        assertTrue(RepairCosts.from(request).requiresApproval());
    }

    @Test void rejectForeignPartsAndClosedRequests() {
        when(repository.findLockedById(1L)).thenReturn(Optional.of(request));
        assertThrows(ResourceNotFoundException.class, () -> service.removePart(1L, 77L, 0L, 2L));
        assertThrows(ResourceNotFoundException.class, () -> service.changeQuantity(1L, 77L, 2, 0L, 2L));
        for (var status : RequestStatus.values()) {
            if (status == RequestStatus.IN_PROGRESS) continue;
            request.setStatus(status);
            assertThrows(BusinessException.class, () -> service.addPart(1L, input, 0L, 2L));
            assertThrows(BusinessException.class, () -> service.changeQuantity(1L, 5L, 1, request.getCostVersion(), 2L));
            assertThrows(BusinessException.class, () -> service.removePart(1L, 5L, 3L, 2L));
        }
    }
}
