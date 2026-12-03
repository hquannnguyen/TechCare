package com.warranty.system.dto.response;

import com.warranty.system.entity.RepairAttachment;
import java.time.OffsetDateTime;

public record RepairAttachmentResponse(Long id, String originalName, String contentType,
                                       long sizeBytes, OffsetDateTime createdAt) {
    public static RepairAttachmentResponse from(RepairAttachment file) {
        return new RepairAttachmentResponse(file.getId(), file.getOriginalName(), file.getContentType(),
                file.getSizeBytes(), file.getCreatedAt());
    }
}
