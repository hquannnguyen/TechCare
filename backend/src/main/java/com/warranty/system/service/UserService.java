package com.warranty.system.service;

import com.warranty.system.dto.request.UpdateProfileRequest;
import com.warranty.system.dto.response.UserResponse;
import com.warranty.system.entity.User;
import com.warranty.system.exception.DuplicateResourceException;
import com.warranty.system.exception.ResourceNotFoundException;
import com.warranty.system.mapper.DtoMapper;
import com.warranty.system.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final DtoMapper dtoMapper;

    @Transactional(readOnly = true)
    public UserResponse getProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông tin người dùng"));
        return dtoMapper.toUserResponse(user);
    }

    @Transactional
    public UserResponse updateProfile(Long userId, UpdateProfileRequest req) {
        User user = userRepository.findByIdForUpdate(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông tin người dùng"));
        if (req.getExpectedUpdatedAt() != null && !req.getExpectedUpdatedAt().isEqual(user.getUpdatedAt())) {
            throw new DuplicateResourceException("PROFILE_CHANGED", null,
                    "Hồ sơ đã được cập nhật ở nơi khác. Hãy tải thông tin mới nhất trước khi lưu lại.");
        }
        user.setFullName(req.getFullName().trim());
        user.setPhone(req.getPhone().trim());
        user.setAddress(req.getAddress() != null ? req.getAddress().trim() : null);
        return dtoMapper.toUserResponse(userRepository.saveAndFlush(user));
    }
}
