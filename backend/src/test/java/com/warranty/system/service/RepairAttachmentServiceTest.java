package com.warranty.system.service;

import com.warranty.system.entity.*;
import com.warranty.system.entity.enums.Role;
import com.warranty.system.exception.BusinessException;
import com.warranty.system.exception.ResourceNotFoundException;
import com.warranty.system.repository.*;
import com.warranty.system.security.CustomUserDetails;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.transaction.support.*;
import java.nio.file.*;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class RepairAttachmentServiceTest {
    @TempDir Path root;
    RepairAttachmentRepository attachments;
    RepairRequestRepository requests;
    RepairAttachmentService service;
    RepairRequest request;
    byte[] png = Base64.getDecoder().decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6pAAAAABJRU5ErkJggg==");

    @BeforeEach void setup() {
        attachments = mock(RepairAttachmentRepository.class);
        requests = mock(RepairRequestRepository.class);
        service = new RepairAttachmentService(attachments, requests, root.toString());
        request = RepairRequest.builder().id(7L).customer(User.builder().id(1L).build()).build();
        when(requests.findById(7L)).thenReturn(Optional.of(request));
        TransactionSynchronizationManager.initSynchronization();
    }
    @AfterEach void cleanup() { TransactionSynchronizationManager.clearSynchronization(); }
    CustomUserDetails user(long id, Role role) { return new CustomUserDetails(User.builder().id(id).role(role).build()); }
    MockMultipartFile image(String name) { return new MockMultipartFile("files", name, "image/png", png); }

    @Test void rejectsHtmlDisguisedAsImageBeforeWriting() {
        assertThrows(BusinessException.class, () -> service.save(request, List.of(new MockMultipartFile("files", "fault.png", "image/png", "<script>alert(1)</script>".getBytes()))));
        verifyNoInteractions(attachments);
    }
    @Test void rejectsMismatchedExtensionAndEmptyFiles() {
        assertThrows(BusinessException.class, () -> service.save(request, List.of(image("fault.mp4"))));
        assertThrows(BusinessException.class, () -> service.save(request, List.of(new MockMultipartFile("files", "fault.png", "image/png", new byte[0]))));
    }
    @Test void rejectsTooManyFilesAndOversizedImages() {
        assertThrows(BusinessException.class, () -> service.save(request, Collections.nCopies(6, image("fault.png"))));
        byte[] big = Arrays.copyOf(png, 5 * 1024 * 1024 + 1);
        assertThrows(BusinessException.class, () -> service.save(request, List.of(new MockMultipartFile("files", "big.png", "image/png", big))));
    }
    @Test void acceptsSupportedVideoContainersAndRejectsTotalLimit() {
        byte[] mp4 = new byte[32];
        System.arraycopy("ftypisom".getBytes(), 0, mp4, 4, 8);
        var video = new MockMultipartFile("files", "fault.mp4", "application/octet-stream", mp4);
        assertEquals("video/mp4", RepairAttachmentService.detectType(video));
        var webm = new MockMultipartFile("files", "fault.webm", "video/webm", new byte[]{0x1a,0x45,(byte)0xdf,(byte)0xa3,0,0,0,0,'w','e','b','m'});
        assertEquals("video/webm", RepairAttachmentService.detectType(webm));
        var large = new MockMultipartFile("files", "fault.mp4", "video/mp4", Arrays.copyOf(mp4, 20 * 1024 * 1024));
        assertThrows(BusinessException.class, () -> service.save(request, List.of(large, large, large)));
        verifyNoInteractions(attachments);
    }
    @Test void writesUuidFilesAndCleansUpOnRollback() throws Exception {
        service.save(request, List.of(image("../../fault.png")));
        try (var paths = Files.list(root)) { assertEquals(1, paths.count()); }
        verify(attachments).save(argThat(a -> a.getOriginalName().equals("fault.png") && a.getStorageKey().matches("[a-f0-9-]{36}")));
        TransactionSynchronizationManager.getSynchronizations().forEach(s -> s.afterCompletion(TransactionSynchronization.STATUS_ROLLED_BACK));
        try (var paths = Files.list(root)) { assertEquals(0, paths.count()); }
    }

    @Test void retainsExtensionForLongAttachmentNames() {
        String name = "ả".repeat(202) + ".png";
        service.save(request, List.of(image(name)));
        verify(attachments).save(argThat(file -> file.getOriginalName().equals("ả".repeat(196) + ".png")));
    }

    @Test void rejectsVideoWithoutMediaDataBeforeWriting() throws Exception {
        byte[] header = new byte[16];
        System.arraycopy("ftypisom".getBytes(), 0, header, 4, 8);
        var video = new MockMultipartFile("files", "incomplete.mp4", "video/mp4", header);
        var error = assertThrows(BusinessException.class, () -> service.save(request, List.of(video)));
        assertTrue(error.getMessage().contains("Video không có dữ liệu hình ảnh"));
        verifyNoInteractions(attachments);
        try (var paths = Files.list(root)) { assertEquals(0, paths.count()); }
    }
    @Test void storageFailureIsAServerError() throws Exception {
        Path regularFile = Files.createFile(root.resolve("not-a-directory"));
        var failingStorage = new RepairAttachmentService(attachments, requests, regularFile.toString());
        assertThrows(java.io.UncheckedIOException.class, () -> failingStorage.save(request, List.of(image("fault.png"))));
        verifyNoInteractions(attachments);
    }

    @Test void retainsFilesAfterCommit() throws Exception {
        service.save(request, List.of(image("fault.png")));
        TransactionSynchronizationManager.getSynchronizations().forEach(s -> s.afterCompletion(TransactionSynchronization.STATUS_COMMITTED));
        try (var paths = Files.list(root)) { assertEquals(1, paths.count()); }
    }
    @Test void deniesOtherCustomerForBothMetadataAndContent() {
        assertThrows(AccessDeniedException.class, () -> service.list(7L, user(2, Role.CUSTOMER)));
        assertThrows(AccessDeniedException.class, () -> service.content(7L, 5L, user(2, Role.CUSTOMER)));
        verifyNoInteractions(attachments);
    }
    @Test void allowsOwnerAndTechnicianButBindsFileToRequest() {
        when(attachments.findByRequestIdOrderByIdAsc(7L)).thenReturn(List.of());
        assertTrue(service.list(7L, user(1, Role.CUSTOMER)).isEmpty());
        assertTrue(service.list(7L, user(9, Role.TECHNICIAN)).isEmpty());
        when(attachments.findByIdAndRequestId(5L, 7L)).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> service.content(7L, 5L, user(9, Role.TECHNICIAN)));
    }
}
