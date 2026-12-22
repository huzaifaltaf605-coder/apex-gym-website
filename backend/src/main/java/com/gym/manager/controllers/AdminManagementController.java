package com.gym.manager.controllers;

import com.gym.manager.dto.CreateAdminRequest;
import com.gym.manager.models.Member;
import com.gym.manager.repositories.AdminAuditLogRepository;
import com.gym.manager.repositories.MemberRepository;
import com.gym.manager.services.AdminSetupService;
import io.jsonwebtoken.Claims;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.*;

/**
 * Admin-only endpoints for managing Admin accounts.
 * Requires ROLE_ADMIN JWT token.
 * Public setup (AdminSetupController) is separate from this.
 */
@RestController
@RequestMapping("/api/admin/admins")
@PreAuthorize("hasRole('ADMIN')")
public class AdminManagementController {

    private final MemberRepository memberRepository;
    private final AdminSetupService adminSetupService;
    private final AdminAuditLogRepository auditLogRepository;

    public AdminManagementController(MemberRepository memberRepository,
                                      AdminSetupService adminSetupService,
                                      AdminAuditLogRepository auditLogRepository) {
        this.memberRepository = memberRepository;
        this.adminSetupService = adminSetupService;
        this.auditLogRepository = auditLogRepository;
    }

    /**
     * GET /api/admin/admins — List all Admin accounts (safe, no passwords)
     */
    @GetMapping
    public ResponseEntity<?> getAllAdmins() {
        List<Member> admins = memberRepository.findByRole("ROLE_ADMIN");
        List<Map<String, Object>> result = new ArrayList<>();
        for (Member admin : admins) {
            result.add(safeAdminMap(admin));
        }
        return ResponseEntity.ok(result);
    }

    /**
     * POST /api/admin/admins — Create a new Admin account
     * Only existing Admins can call this.
     */
    @PostMapping
    public ResponseEntity<?> createAdmin(
            @RequestBody CreateAdminRequest request,
            Authentication authentication,
            HttpServletRequest httpRequest) {
        try {
            if (authentication == null || !(authentication.getDetails() instanceof Claims claims)) {
                return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
            }

            String createdByEmail = claims.getSubject();
            String createdById = claims.get("memberId", String.class);

            if (request.getName() == null || request.getName().isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Name is required."));
            }
            if (request.getEmail() == null || request.getEmail().isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Email is required."));
            }
            if (request.getPhone() == null || request.getPhone().isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Phone number is required."));
            }
            if (request.getPassword() == null || request.getPassword().length() < 8) {
                return ResponseEntity.badRequest().body(Map.of("error", "Password must be at least 8 characters."));
            }

            String ip = getClientIp(httpRequest);
            Member admin = adminSetupService.createAdditionalAdmin(
                request.getName(),
                request.getEmail(),
                request.getPhone(),
                request.getPassword(),
                createdByEmail,
                createdById,
                ip
            );

            return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Admin account created successfully.",
                "admin", safeAdminMap(admin)
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "Failed to create admin account."));
        }
    }

    /**
     * PATCH /api/admin/admins/{id}/deactivate — Deactivate an Admin
     * Prevents deactivating self if only one admin remains.
     */
    @PatchMapping("/{id}/deactivate")
    public ResponseEntity<?> deactivateAdmin(@PathVariable String id, Authentication authentication) {
        try {
            if (authentication == null || !(authentication.getDetails() instanceof Claims claims)) {
                return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
            }

            String requestingAdminId = claims.get("memberId", String.class);

            Member target = memberRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Admin not found."));

            if (!"ROLE_ADMIN".equals(target.getRole())) {
                return ResponseEntity.badRequest().body(Map.of("error", "Target user is not an admin."));
            }

            // Prevent deactivating self if last active admin
            long activeAdminCount = memberRepository.findByRole("ROLE_ADMIN").stream()
                .filter(a -> "Active".equals(a.getStatus())).count();

            if (activeAdminCount <= 1) {
                return ResponseEntity.status(409).body(Map.of(
                    "error", "Cannot deactivate the last active administrator. The system requires at least one active admin."
                ));
            }

            if (id.equals(requestingAdminId)) {
                if (activeAdminCount <= 1) {
                    return ResponseEntity.status(409).body(Map.of("error", "You cannot deactivate yourself as the last admin."));
                }
            }

            target.setStatus("Inactive");
            memberRepository.save(target);

            return ResponseEntity.ok(Map.of("success", true, "message", "Admin account deactivated."));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * PATCH /api/admin/admins/{id}/activate — Re-activate an Admin
     */
    @PatchMapping("/{id}/activate")
    public ResponseEntity<?> activateAdmin(@PathVariable String id) {
        try {
            Member target = memberRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Admin not found."));

            if (!"ROLE_ADMIN".equals(target.getRole())) {
                return ResponseEntity.badRequest().body(Map.of("error", "Target user is not an admin."));
            }

            target.setStatus("Active");
            memberRepository.save(target);

            return ResponseEntity.ok(Map.of("success", true, "message", "Admin account activated."));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/admin/admins/audit-logs — Get admin audit log
     */
    @GetMapping("/audit-logs")
    public ResponseEntity<?> getAuditLogs() {
        return ResponseEntity.ok(auditLogRepository.findAllByOrderByPerformedAtDesc());
    }

    private Map<String, Object> safeAdminMap(Member admin) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", admin.getId());
        map.put("memberCode", admin.getMemberCode());
        map.put("name", admin.getName());
        map.put("email", admin.getEmail());
        map.put("phone", admin.getPhone());
        map.put("status", admin.getStatus());
        map.put("role", admin.getRole());
        map.put("createdAt", admin.getCreatedAt());
        // NEVER include password or password hash
        return map;
    }

    private String getClientIp(HttpServletRequest request) {
        String forwardedFor = request.getHeader("X-Forwarded-For");
        if (forwardedFor != null && !forwardedFor.isBlank()) {
            return forwardedFor.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
