package com.warranty.system.service;

import com.warranty.system.dto.request.DeviceCategoryRequest;
import com.warranty.system.dto.response.DeviceCategoryResponse;
import com.warranty.system.entity.DeviceCategory;
import com.warranty.system.exception.DuplicateResourceException;
import com.warranty.system.exception.ResourceNotFoundException;
import com.warranty.system.mapper.DtoMapper;
import com.warranty.system.repository.CustomerDeviceRepository;
import com.warranty.system.repository.DeviceCategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class DeviceCategoryService {

    private final DeviceCategoryRepository categoryRepository;
    private final CustomerDeviceRepository deviceRepository;
    private final DtoMapper dtoMapper;

    @Transactional(readOnly = true)
    public List<DeviceCategoryResponse> getAll() {
        return categoryRepository.findAll(Sort.by(Sort.Direction.ASC, "name"))
                .stream()
                .map(dtoMapper::toCategoryResponse)
                .toList();
    }

    @Transactional
    public DeviceCategoryResponse create(DeviceCategoryRequest req) {
        String name = req.getName().trim();
        if (categoryRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("NAME_EXISTS", "name", "Loại thiết bị '" + name + "' đã tồn tại.");
        }
        DeviceCategory saved = categoryRepository.save(DeviceCategory.builder()
                .name(name)
                .description(req.getDescription() != null ? req.getDescription().trim() : null)
                .defaultWarrantyMonths(req.getDefaultWarrantyMonths())
                .warrantyPolicyNote(req.getWarrantyPolicyNote() != null ? req.getWarrantyPolicyNote().trim() : null)
                .build());
        return dtoMapper.toCategoryResponse(saved);
    }

    @Transactional
    public DeviceCategoryResponse update(Long id, DeviceCategoryRequest req) {
        DeviceCategory category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy loại thiết bị với ID: " + id));
        if (req.getExpectedVersion() != null && req.getExpectedVersion() != category.getVersion()) {
            throw new DuplicateResourceException("CATALOG_CHANGED", null,
                    "Danh mục đã được cập nhật ở nơi khác. Hãy tải dữ liệu mới nhất trước khi lưu lại.");
        }
        String name = req.getName().trim();
        if (categoryRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new DuplicateResourceException("NAME_EXISTS", "name", "Loại thiết bị '" + name + "' đã tồn tại.");
        }
        category.setName(name);
        category.setDescription(req.getDescription() != null ? req.getDescription().trim() : null);
        category.setDefaultWarrantyMonths(req.getDefaultWarrantyMonths());
        category.setWarrantyPolicyNote(req.getWarrantyPolicyNote() != null ? req.getWarrantyPolicyNote().trim() : null);
        return dtoMapper.toCategoryResponse(categoryRepository.saveAndFlush(category));
    }

    @Transactional
    public void delete(Long id) {
        DeviceCategory category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy loại thiết bị với ID: " + id));
        if (deviceRepository.existsByCategoryId(id)) {
            throw new DuplicateResourceException("RESOURCE_IN_USE", null, "Không thể xóa loại thiết bị '" + category.getName() + "' vì đang có thiết bị khách hàng sử dụng.");
        }
        categoryRepository.delete(category);
    }
}
