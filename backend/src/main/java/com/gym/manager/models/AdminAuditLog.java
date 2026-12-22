package com.gym.manager.models;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

/**
 * Audit trail for Admin account creation and role changes.
 */
@Document(collection = "admin_audit_logs")
public class AdminAuditLog {

    @Id
    private String id;

    private String action; // e.g. FIRST_ADMIN_CREATED, ADMIN_CREATED, ADMIN_DEACTIVATED, ADMIN_ACTIVATED

    private String targetAdminEmail;

    private String targetAdminId;

    private String performedByEmail; // null for FIRST_ADMIN_CREATED (self)

    private String performedById;

    private LocalDateTime performedAt;

    private String ipAddress;

    public AdminAuditLog() {}

    public AdminAuditLog(String action, String targetAdminEmail, String targetAdminId,
                          String performedByEmail, String performedById, String ipAddress) {
        this.action = action;
        this.targetAdminEmail = targetAdminEmail;
        this.targetAdminId = targetAdminId;
        this.performedByEmail = performedByEmail;
        this.performedById = performedById;
        this.ipAddress = ipAddress;
        this.performedAt = LocalDateTime.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getAction() { return action; }
    public void setAction(String action) { this.action = action; }

    public String getTargetAdminEmail() { return targetAdminEmail; }
    public void setTargetAdminEmail(String targetAdminEmail) { this.targetAdminEmail = targetAdminEmail; }

    public String getTargetAdminId() { return targetAdminId; }
    public void setTargetAdminId(String targetAdminId) { this.targetAdminId = targetAdminId; }

    public String getPerformedByEmail() { return performedByEmail; }
    public void setPerformedByEmail(String performedByEmail) { this.performedByEmail = performedByEmail; }

    public String getPerformedById() { return performedById; }
    public void setPerformedById(String performedById) { this.performedById = performedById; }

    public LocalDateTime getPerformedAt() { return performedAt; }
    public void setPerformedAt(LocalDateTime performedAt) { this.performedAt = performedAt; }

    public String getIpAddress() { return ipAddress; }
    public void setIpAddress(String ipAddress) { this.ipAddress = ipAddress; }
}
