package com.warranty.system.controller;

import com.warranty.system.dto.request.CreateRepairRequestDto;
import com.warranty.system.dto.request.QuoteRequestDto;
import com.warranty.system.dto.request.QuoteResponseDto;
import com.warranty.system.dto.request.UpdateStatusRequestDto;
import com.warranty.system.dto.response.RepairRequestResponse;
import com.warranty.system.entity.enums.RequestStatus;
import com.warranty.system.security.CustomUserDetails;
import com.warranty.system.service.RepairRequestService;
import com.warranty.system.dto.request.PartInput;
import com.warranty.system.dto.response.RepairCosts;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Size;
import org.springframework.validation.annotation.Validated;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Validated
@RestController
@RequestMapping("/api/repair-requests")
@RequiredArgsConstructor
public class RepairRequestController {

    private final RepairRequestService repairRequestService;
    private final com.warranty.system.service.RepairAttachmentService attachmentService;

    @PostMapping(consumes = "application/json")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<RepairRequestResponse> create(@AuthenticationPrincipal CustomUserDetails user,
                                                        @Valid @RequestBody CreateRepairRequestDto request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(repairRequestService.createRequest(user.getId(), request));
    }

    @PostMapping(consumes = "multipart/form-data")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<RepairRequestResponse> createWithAttachments(
            @AuthenticationPrincipal CustomUserDetails user,
            @Valid @RequestPart("request") CreateRepairRequestDto request,
            @RequestPart(value = "files", required = false) List<org.springframework.web.multipart.MultipartFile> files) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(repairRequestService.createRequest(user.getId(), request, files));
    }

    @GetMapping("/{id}/attachments")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'TECHNICIAN')")
    public ResponseEntity<List<com.warranty.system.dto.response.RepairAttachmentResponse>> attachments(
            @PathVariable Long id, @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok().cacheControl(org.springframework.http.CacheControl.noStore())
                .body(attachmentService.list(id, user));
    }

    @GetMapping("/{id}/attachments/{attachmentId}/content")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'TECHNICIAN')")
    public ResponseEntity<org.springframework.core.io.Resource> attachmentContent(
            @PathVariable Long id, @PathVariable Long attachmentId,
            @AuthenticationPrincipal CustomUserDetails user) {
        var file = attachmentService.content(id, attachmentId, user);
        return ResponseEntity.ok().contentType(org.springframework.http.MediaType.parseMediaType(file.type()))
                .cacheControl(org.springframework.http.CacheControl.noStore())
                .header("X-Content-Type-Options", "nosniff")
                .header("Content-Disposition", org.springframework.http.ContentDisposition.inline()
                        .filename(file.name(), java.nio.charset.StandardCharsets.UTF_8).build().toString())
                .body(file.resource());
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<List<RepairRequestResponse>> getMyRequests(
            @AuthenticationPrincipal CustomUserDetails user,
            @RequestParam(required = false) RequestStatus status) {
        return ResponseEntity.ok(repairRequestService.getMyRequests(user.getId(), status));
    }

    @GetMapping
    @PreAuthorize("hasRole('TECHNICIAN')")
    public ResponseEntity<Page<RepairRequestResponse>> searchAll(
            @RequestParam(required = false) @Size(max = 100, message = "Từ khóa tìm kiếm tối đa 100 ký tự.") String code,
            @RequestParam(required = false) @Size(max = 100, message = "Từ khóa tìm kiếm tối đa 100 ký tự.") String customerName,
            @RequestParam(required = false) @Positive(message = "Mã định danh phải là số nguyên dương.") Long categoryId,
            @RequestParam(required = false) RequestStatus status,
            @RequestParam(defaultValue = "0") @Min(value = 0, message = "Trang phải từ 0 trở lên.") int page,
            @RequestParam(defaultValue = "10") @Min(value = 1, message = "Kích thước trang tối thiểu là 1.")
            @Max(value = 100, message = "Kích thước trang tối đa là 100.") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt", "id"));
        return ResponseEntity.ok(repairRequestService.searchRequests(code, customerName, categoryId, status, pageable));
    }

    @GetMapping("/{id}")
    public ResponseEntity<RepairRequestResponse> getDetail(@PathVariable Long id,
                                                           @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(repairRequestService.getDetail(id, user));
    }

    @PostMapping("/{id}/parts")
    @PreAuthorize("hasRole('TECHNICIAN')")
    @ResponseStatus(HttpStatus.CREATED)
    public RepairCosts addPart(@PathVariable Long id, @Valid @RequestBody PartInput input,
                               @RequestParam(required = false) Long expectedVersion,
                               @AuthenticationPrincipal CustomUserDetails user) {
        return repairRequestService.addPart(id, input, expectedVersion, user.getId());
    }

    @PatchMapping("/{id}/parts/{partId}")
    @PreAuthorize("hasRole('TECHNICIAN')")
    public RepairCosts changeQuantity(@PathVariable Long id, @PathVariable Long partId,
                                      @Valid @RequestBody PartInput.Quantity input,
                                      @AuthenticationPrincipal CustomUserDetails user) {
        return repairRequestService.changeQuantity(id, partId, input.quantity(), input.expectedVersion(), user.getId());
    }

    @DeleteMapping("/{id}/parts/{partId}")
    @PreAuthorize("hasRole('TECHNICIAN')")
    public RepairCosts removePart(@PathVariable Long id, @PathVariable Long partId,
                                  @RequestParam(required = false) Long expectedVersion,
                                  @AuthenticationPrincipal CustomUserDetails user) {
        return repairRequestService.removePart(id, partId, expectedVersion, user.getId());
    }

    @PatchMapping("/{id}/extra-cost-response")
    @PreAuthorize("hasRole('CUSTOMER')")
    public RepairRequestResponse respondToExtraCost(@PathVariable Long id, @Valid @RequestBody PartInput.Decision decision,
                                                     @AuthenticationPrincipal CustomUserDetails user) {
        return repairRequestService.respondToExtraCost(id, decision, user.getId());
    }

    @PutMapping("/{id}/quote")
    @PreAuthorize("hasRole('TECHNICIAN')")
    public ResponseEntity<RepairRequestResponse> submitQuote(@PathVariable Long id,
                                                             @AuthenticationPrincipal CustomUserDetails user,
                                                             @Valid @RequestBody QuoteRequestDto request) {
        return ResponseEntity.ok(repairRequestService.submitQuote(id, user.getId(), request));
    }

    @PatchMapping("/{id}/quote-response")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<RepairRequestResponse> respondToQuote(@PathVariable Long id,
                                                                @AuthenticationPrincipal CustomUserDetails user,
                                                                @Valid @RequestBody QuoteResponseDto request) {
        return ResponseEntity.ok(repairRequestService.respondToQuote(id, user.getId(), request));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('TECHNICIAN')")
    public ResponseEntity<RepairRequestResponse> updateStatus(@PathVariable Long id,
                                                              @AuthenticationPrincipal CustomUserDetails user,
                                                              @Valid @RequestBody UpdateStatusRequestDto request) {
        return ResponseEntity.ok(repairRequestService.updateProgressStatus(id, user.getId(), request));
    }
}
