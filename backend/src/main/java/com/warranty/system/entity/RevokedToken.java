package com.warranty.system.entity;
import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;
@Entity @Table(name = "revoked_tokens")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class RevokedToken {
    @Id @Column(length = 64) private String tokenHash;
    @Column(nullable = false) private Instant expiresAt;
}
