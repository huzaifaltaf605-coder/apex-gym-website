package com.gym.manager.models;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

/**
 * Atomic lock document for the First Admin Setup.
 * Once set, public admin setup is permanently disabled.
 * This persists across application restarts.
 */
@Document(collection = "admin_setup_lock")
public class AdminSetupLock {

    public static final String LOCK_ID = "FIRST_ADMIN_SETUP_LOCK";

    @Id
    private String id;

    private boolean setupCompleted;

    private String adminEmail;

    private LocalDateTime completedAt;

    public AdminSetupLock() {}

    public AdminSetupLock(String adminEmail) {
        this.id = LOCK_ID;
        this.setupCompleted = true;
        this.adminEmail = adminEmail;
        this.completedAt = LocalDateTime.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public boolean isSetupCompleted() { return setupCompleted; }
    public void setSetupCompleted(boolean setupCompleted) { this.setupCompleted = setupCompleted; }

    public String getAdminEmail() { return adminEmail; }
    public void setAdminEmail(String adminEmail) { this.adminEmail = adminEmail; }

    public LocalDateTime getCompletedAt() { return completedAt; }
    public void setCompletedAt(LocalDateTime completedAt) { this.completedAt = completedAt; }
}
