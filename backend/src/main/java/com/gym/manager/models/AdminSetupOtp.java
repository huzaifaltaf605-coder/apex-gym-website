package com.gym.manager.models;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

/**
 * Stores a hashed OTP for the First Admin Setup flow.
 * Only one active OTP exists at a time (per email).
 * Never store plaintext OTP.
 */
@Document(collection = "admin_setup_otps")
public class AdminSetupOtp {

    @Id
    private String id;

    @Indexed(unique = true)
    private String email;

    /** BCrypt-hashed OTP — never store plaintext */
    private String hashedOtp;

    private LocalDateTime expiresAt;

    private int attemptCount;

    private LocalDateTime lastResentAt;

    private boolean used;

    // Pending admin details stored temporarily until OTP is verified
    private String pendingName;
    private String pendingPhone;
    private String pendingPasswordHash; // BCrypt-hashed password

    public AdminSetupOtp() {}

    public AdminSetupOtp(String email, String hashedOtp, LocalDateTime expiresAt,
                          String pendingName, String pendingPhone, String pendingPasswordHash) {
        this.email = email;
        this.hashedOtp = hashedOtp;
        this.expiresAt = expiresAt;
        this.pendingName = pendingName;
        this.pendingPhone = pendingPhone;
        this.pendingPasswordHash = pendingPasswordHash;
        this.attemptCount = 0;
        this.used = false;
        this.lastResentAt = LocalDateTime.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getHashedOtp() { return hashedOtp; }
    public void setHashedOtp(String hashedOtp) { this.hashedOtp = hashedOtp; }

    public LocalDateTime getExpiresAt() { return expiresAt; }
    public void setExpiresAt(LocalDateTime expiresAt) { this.expiresAt = expiresAt; }

    public int getAttemptCount() { return attemptCount; }
    public void setAttemptCount(int attemptCount) { this.attemptCount = attemptCount; }

    public LocalDateTime getLastResentAt() { return lastResentAt; }
    public void setLastResentAt(LocalDateTime lastResentAt) { this.lastResentAt = lastResentAt; }

    public boolean isUsed() { return used; }
    public void setUsed(boolean used) { this.used = used; }

    public String getPendingName() { return pendingName; }
    public void setPendingName(String pendingName) { this.pendingName = pendingName; }

    public String getPendingPhone() { return pendingPhone; }
    public void setPendingPhone(String pendingPhone) { this.pendingPhone = pendingPhone; }

    public String getPendingPasswordHash() { return pendingPasswordHash; }
    public void setPendingPasswordHash(String pendingPasswordHash) { this.pendingPasswordHash = pendingPasswordHash; }
}
