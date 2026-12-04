package com.warranty.system.service;

import com.warranty.system.dto.response.RepairAttachmentResponse;
import com.warranty.system.entity.RepairAttachment;
import com.warranty.system.entity.RepairRequest;
import com.warranty.system.entity.enums.Role;
import com.warranty.system.exception.BusinessException;
import com.warranty.system.exception.ResourceNotFoundException;
import com.warranty.system.repository.RepairAttachmentRepository;
import com.warranty.system.repository.RepairRequestRepository;
import com.warranty.system.security.CustomUserDetails;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;

@Service @Slf4j
public class RepairAttachmentService {
    static final long MB = 1024 * 1024;
    private final RepairAttachmentRepository attachments;
    private final RepairRequestRepository requests;
    private final Path root;

    public RepairAttachmentService(RepairAttachmentRepository attachments, RepairRequestRepository requests,
            @Value("${app.upload.directory:./uploads/repair-attachments}") String directory) {
        this.attachments = attachments;
        this.requests = requests;
        this.root = Path.of(directory).toAbsolutePath().normalize();
    }

    // Called within request creation: a failed upload rolls back both request and metadata.
    @Transactional(propagation = Propagation.MANDATORY)
    public void save(RepairRequest request, List<MultipartFile> files) {
        if (files == null || files.isEmpty()) return;
        if (files.size() > 5) throw new BusinessException("VALIDATION_ERROR", "attachments", "Mỗi phiếu được đính kèm tối đa 5 tệp.");
        long total = 0;
        List<String> types = new ArrayList<>();
        for (MultipartFile file : files) {
            if (file == null || file.isEmpty()) throw new BusinessException("VALIDATION_ERROR", "attachments", "Tệp đính kèm không được để trống.");
            total += file.getSize();
            if (total > 50 * MB) throw new BusinessException("VALIDATION_ERROR", "attachments", "Tổng dung lượng tệp không được vượt quá 50 MB.");
            String type = detectType(file);
            long limit = type.startsWith("image/") ? 5 * MB : 20 * MB;
            if (file.getSize() > limit) throw new BusinessException("VALIDATION_ERROR", "attachments", "Ảnh tối đa 5 MB; video tối đa 20 MB mỗi tệp.");
            types.add(type);
        }
        for (int i = 0; i < files.size(); i++) {
            if (types.get(i).startsWith("video/")) validateVideo(files.get(i), types.get(i));
        }
        List<Path> written = new ArrayList<>();
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override public void afterCompletion(int status) {
                if (status != STATUS_COMMITTED) {
                    for (Path path : written) {
                        try { Files.deleteIfExists(path); }
                        catch (IOException ex) { log.error("Cannot clean up rolled-back attachment {}", path, ex); }
                    }
                }
            }
        });
        try {
            Files.createDirectories(root);
            for (int i = 0; i < files.size(); i++) {
                MultipartFile file = files.get(i);
                String key = UUID.randomUUID().toString();
                Path target = root.resolve(key);
                written.add(target);
                try (var input = file.getInputStream()) { Files.copy(input, target); }
                attachments.save(RepairAttachment.builder().request(request).storageKey(key)
                        .originalName(safeName(file.getOriginalFilename())).contentType(types.get(i))
                        .sizeBytes(file.getSize()).build());
            }
        } catch (IOException ex) {
            throw new UncheckedIOException("Không thể lưu tệp đính kèm.", ex);
        }
    }

    private static void validateVideo(MultipartFile file, String type) {
        try (var input = file.getInputStream()) {
            byte[] content = input.readNBytes(20 * (int) MB + 1);
            if (content.length > 20 * MB || !VideoContent.hasVideoData(type, content)) {
                throw new BusinessException("VALIDATION_ERROR", "attachments",
                        "Video không có dữ liệu hình ảnh hợp lệ. Vui lòng quay hoặc xuất lại video.");
            }
        } catch (IOException ex) {
            throw new UncheckedIOException("Không thể đọc video đính kèm.", ex);
        }
    }

    @Transactional(readOnly = true)
    public List<RepairAttachmentResponse> list(Long requestId, CustomUserDetails user) {
        checkAccess(requestId, user);
        return attachments.findByRequestIdOrderByIdAsc(requestId).stream().map(RepairAttachmentResponse::from).toList();
    }

    public record Content(Resource resource, String type, String name) {}

    @Transactional(readOnly = true)
    public Content content(Long requestId, Long attachmentId, CustomUserDetails user) {
        checkAccess(requestId, user);
        RepairAttachment file = attachments.findByIdAndRequestId(attachmentId, requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tệp đính kèm của phiếu này."));
        Path path = root.resolve(file.getStorageKey()).normalize();
        if (!path.startsWith(root) || !Files.isRegularFile(path))
            throw new ResourceNotFoundException("Tệp đính kèm không còn trên máy chủ.");
        return new Content(new FileSystemResource(path), file.getContentType(), file.getOriginalName());
    }

    private void checkAccess(Long id, CustomUserDetails user) {
        RepairRequest request = requests.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu sửa chữa."));
        if (user.getRole() != Role.TECHNICIAN &&
                (user.getRole() != Role.CUSTOMER || !request.getCustomer().getId().equals(user.getId())))
            throw new AccessDeniedException("Bạn không có quyền xem tệp của phiếu sửa chữa này.");
    }

    static String safeName(String name) {
        String cleaned = cleanName(name);
        if (cleaned.codePointCount(0, cleaned.length()) <= 200) return cleaned;
        int dot = cleaned.lastIndexOf('.');
        String extension = dot > 0 && cleaned.length() - dot <= 5 ? cleaned.substring(dot) : "";
        return cleaned.substring(0, cleaned.offsetByCodePoints(0, 200 - extension.length())) + extension;
    }

    private static String cleanName(String name) {
        if (name == null || name.isBlank()) return "tep-dinh-kem";
        String cleaned = name.replace('\\', '/');
        cleaned = cleaned.substring(cleaned.lastIndexOf('/') + 1).replaceAll("[\\p{Cntrl}]", "").trim();
        return cleaned.isEmpty() ? "tep-dinh-kem" : cleaned;
    }

    // Inspect container signatures; never trust the browser MIME or filename alone.
    static String detectType(MultipartFile file) {
        byte[] h;
        try (var in = file.getInputStream()) { h = in.readNBytes(512); }
        catch (IOException ex) { throw new UncheckedIOException("Không thể đọc tệp đính kèm.", ex); }
        String type = null;
        if (h.length >= 12) {
            if (h[0] == (byte) 0xff && h[1] == (byte) 0xd8 && h[2] == (byte) 0xff) type = "image/jpeg";
            else if (Arrays.equals(Arrays.copyOf(h, 8), new byte[]{(byte)137,80,78,71,13,10,26,10})) type = "image/png";
            else if (ascii(h, 0, 4).equals("RIFF") && ascii(h, 8, 4).equals("WEBP")) type = "image/webp";
            else if (h.length >= 16 && ascii(h, 4, 4).equals("ftyp") &&
                    Set.of("isom", "iso2", "iso4", "iso5", "iso6", "mp41", "mp42", "avc1", "M4V ", "MSNV", "dash").contains(ascii(h, 8, 4))) type = "video/mp4";
            else if (h[0] == 0x1a && h[1] == 0x45 && h[2] == (byte)0xdf && h[3] == (byte)0xa3 &&
                    new String(h, StandardCharsets.ISO_8859_1).contains("webm")) type = "video/webm";
        }
        String name = cleanName(file.getOriginalFilename()).toLowerCase(Locale.ROOT);
        boolean matches = type != null && switch (type) {
            case "image/jpeg" -> name.endsWith(".jpg") || name.endsWith(".jpeg");
            case "image/png" -> name.endsWith(".png");
            case "image/webp" -> name.endsWith(".webp");
            case "video/mp4" -> name.endsWith(".mp4");
            case "video/webm" -> name.endsWith(".webm");
            default -> false;
        };
        if (!matches) throw new BusinessException("VALIDATION_ERROR", "attachments", "Chỉ chấp nhận ảnh JPG, PNG, WebP hoặc video MP4, WebM có nội dung phù hợp với định dạng.");
        return type;
    }

    private static String ascii(byte[] data, int offset, int length) {
        return new String(data, offset, length, StandardCharsets.US_ASCII);
    }
}
