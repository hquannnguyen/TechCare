package com.warranty.system.controller;

import com.warranty.system.dto.request.CustomerDeviceRequest;
import com.warranty.system.dto.response.CustomerDeviceResponse;
import com.warranty.system.security.CustomUserDetails;
import com.warranty.system.service.CustomerDeviceService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import org.springframework.validation.annotation.Validated;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@Validated
@RestController
@RequestMapping("/api/devices")
@RequiredArgsConstructor
public class CustomerDeviceController {

    private final CustomerDeviceService deviceService;

    @GetMapping("/my")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<List<CustomerDeviceResponse>> getMyDevices(@AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(deviceService.getMyDevices(user.getId()));
    }

    @PostMapping
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<CustomerDeviceResponse> create(@AuthenticationPrincipal CustomUserDetails user,
                                                         @Valid @RequestBody CustomerDeviceRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(deviceService.createDevice(user.getId(), request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<CustomerDeviceResponse> update(@AuthenticationPrincipal CustomUserDetails user,
                                                         @PathVariable Long id,
                                                         @Valid @RequestBody CustomerDeviceRequest request) {
        return ResponseEntity.ok(deviceService.updateDevice(user.getId(), id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<Map<String, String>> delete(@AuthenticationPrincipal CustomUserDetails user,
                                                      @PathVariable Long id) {
        deviceService.deleteDevice(user.getId(), id);
        return ResponseEntity.ok(Map.of("message", "Đã xóa thiết bị thành công"));
    }

    @GetMapping
    @PreAuthorize("hasRole('TECHNICIAN')")
    public ResponseEntity<List<CustomerDeviceResponse>> searchAll(
            @RequestParam(required = false) @Size(max = 100, message = "Từ khóa tìm kiếm tối đa 100 ký tự.") String serialNumber,
            @RequestParam(required = false) @Positive(message = "Mã định danh phải là số nguyên dương.") Long customerId,
            @RequestParam(required = false) @Positive(message = "Mã định danh phải là số nguyên dương.") Long categoryId) {
        return ResponseEntity.ok(deviceService.searchAllDevices(serialNumber, customerId, categoryId));
    }
}
