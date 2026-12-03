package com.warranty.system.service;

import com.warranty.system.dto.request.LoginRequest;
import com.warranty.system.dto.request.RegisterRequest;
import com.warranty.system.dto.response.AuthResponse;
import com.warranty.system.entity.User;
import com.warranty.system.entity.enums.Role;
import com.warranty.system.exception.DuplicateResourceException;
import com.warranty.system.mapper.DtoMapper;
import com.warranty.system.repository.UserRepository;
import com.warranty.system.security.CustomUserDetails;
import com.warranty.system.security.JwtTokenProvider;
import com.warranty.system.security.TokenBlacklistService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Date;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider jwtTokenProvider;
    private final TokenBlacklistService tokenBlacklistService;
    private final DtoMapper dtoMapper;

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        if (req.getPassword().getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72) {
            throw new com.warranty.system.exception.BusinessException("VALIDATION_ERROR", "password", "Mật khẩu không được vượt quá 72 byte UTF-8.");
        }
        String normalizedEmail = req.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new DuplicateResourceException("EMAIL_EXISTS", "email", "Email '" + normalizedEmail + "' đã được sử dụng trong hệ thống.");
        }

        // Tài khoản tự đăng ký LUÔN được gán vai trò CUSTOMER (ngăn leo thang đặc quyền)
        User user = User.builder()
                .fullName(req.getFullName().trim())
                .email(normalizedEmail)
                .passwordHash(passwordEncoder.encode(req.getPassword()))
                .phone(req.getPhone().trim())
                .address(req.getAddress() != null ? req.getAddress().trim() : null)
                .role(Role.CUSTOMER)
                .isActive(true)
                .build();

        User saved = userRepository.save(user);
        CustomUserDetails userDetails = new CustomUserDetails(saved);
        String token = jwtTokenProvider.generateToken(userDetails);

        return AuthResponse.builder()
                .accessToken(token)
                .tokenType("Bearer")
                .user(dtoMapper.toUserResponse(saved))
                .build();
    }

    public AuthResponse login(LoginRequest req) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(req.getEmail().trim().toLowerCase(), req.getPassword())
        );

        CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();
        String token = jwtTokenProvider.generateToken(userDetails);

        User user = userRepository.findById(userDetails.getId())
                .orElseThrow();

        return AuthResponse.builder()
                .accessToken(token)
                .tokenType("Bearer")
                .user(dtoMapper.toUserResponse(user))
                .build();
    }

    public void logout(String token) {
        if (token != null && jwtTokenProvider.validateToken(token)) {
            Date exp = jwtTokenProvider.getExpirationFromToken(token);
            tokenBlacklistService.blacklist(token, exp);
        }
    }
}
