package com.warranty.system.service;

import com.warranty.system.dto.request.BrandRequest;
import com.warranty.system.dto.response.BrandResponse;
import com.warranty.system.entity.Brand;
import com.warranty.system.exception.DuplicateResourceException;
import com.warranty.system.exception.ResourceNotFoundException;
import com.warranty.system.mapper.DtoMapper;
import com.warranty.system.repository.BrandRepository;
import com.warranty.system.repository.CustomerDeviceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class BrandService {

    private final BrandRepository brandRepository;
    private final CustomerDeviceRepository deviceRepository;
    private final DtoMapper dtoMapper;

    @Transactional(readOnly = true)
    public List<BrandResponse> getAll() {
        return brandRepository.findAll(Sort.by(Sort.Direction.ASC, "name"))
                .stream()
                .map(dtoMapper::toBrandResponse)
                .toList();
    }

    @Transactional
    public BrandResponse create(BrandRequest req) {
        String name = req.getName().trim();
        if (brandRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("NAME_EXISTS", "name", "Hãng sản xuất '" + name + "' đã tồn tại.");
        }
        Brand saved = brandRepository.save(Brand.builder()
                .name(name)
                .description(req.getDescription() != null ? req.getDescription().trim() : null)
                .build());
        return dtoMapper.toBrandResponse(saved);
    }

    @Transactional
    public BrandResponse update(Long id, BrandRequest req) {
        Brand brand = brandRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy hãng sản xuất với ID: " + id));
        if (req.getExpectedVersion() != null && req.getExpectedVersion() != brand.getVersion()) {
            throw new DuplicateResourceException("CATALOG_CHANGED", null,
                    "Danh mục đã được cập nhật ở nơi khác. Hãy tải dữ liệu mới nhất trước khi lưu lại.");
        }
        String name = req.getName().trim();
        if (brandRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new DuplicateResourceException("NAME_EXISTS", "name", "Tên hãng '" + name + "' đã thuộc về hãng sản xuất khác.");
        }
        brand.setName(name);
        brand.setDescription(req.getDescription() != null ? req.getDescription().trim() : null);
        return dtoMapper.toBrandResponse(brandRepository.saveAndFlush(brand));
    }

    @Transactional
    public void delete(Long id) {
        Brand brand = brandRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy hãng sản xuất với ID: " + id));
        if (deviceRepository.existsByBrandId(id)) {
            throw new DuplicateResourceException("RESOURCE_IN_USE", null, "Không thể xóa hãng '" + brand.getName() + "' vì đang có thiết bị khách hàng thuộc hãng này.");
        }
        brandRepository.delete(brand);
    }
}
