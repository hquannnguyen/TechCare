package com.warranty.system.security;
import com.warranty.system.entity.RevokedToken;
import com.warranty.system.repository.RevokedTokenRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.Date;
import java.util.HexFormat;
@Service @RequiredArgsConstructor
public class TokenBlacklistService {
    private final RevokedTokenRepository repository;
    @Transactional
    public void blacklist(String token, Date expiration) {
        if (token == null || token.isBlank()) return;
        repository.save(new RevokedToken(hash(token), expiration.toInstant()));
        repository.deleteByExpiresAtBefore(Instant.now());
    }
    @Transactional(readOnly = true)
    public boolean isBlacklisted(String token) {
        return token != null && repository.existsByTokenHashAndExpiresAtAfter(hash(token), Instant.now());
    }
    private String hash(String token) {
        try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8))); }
        catch (NoSuchAlgorithmException ex) { throw new IllegalStateException(ex); }
    }
}
