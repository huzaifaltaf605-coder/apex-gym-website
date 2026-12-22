package com.gym.manager.controllers;

import com.gym.manager.dto.AdminSetupInitiateRequest;
import com.gym.manager.dto.AdminSetupVerifyRequest;
import com.gym.manager.models.Member;
import com.gym.manager.services.AdminSetupService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Public API for the First Admin Setup flow.
 * All endpoints are intentionally public (no auth required) but
 * are protected by the setup-lock mechanism on the backend.
 *
 * Once the first admin is created, all endpoints return 409 Conflict.
 */
@RestController
@RequestMapping("/api/admin-setup")
public class AdminSetupController {

    private final AdminSetupService adminSetupService;

    public AdminSetupController(AdminSetupService adminSetupService) {
        this.adminSetupService = adminSetupService;
    }

    /**
     * GET /api/admin-setup/status
     * Returns whether first admin setup is still required.
     * Used by frontend to decide which page to show.
     */
    @GetMapping("/status")
    public ResponseEntity<?> getSetupStatus() {
        boolean required = adminSetupService.isSetupRequired();
        return ResponseEntity.ok(Map.of(
            "setupRequired", required,
            "message", required
                ? "First Admin Setup is required. No administrator account exists yet."
                : "Setup already completed. Please use the login page."
        ));
    }

    /**
     * POST /api/admin-setup/initiate
     * Validates registration details and sends OTP via Resend.
     * Does NOT create admin account yet.
     */
    @PostMapping("/initiate")
    public ResponseEntity<?> initiateSetup(
            @RequestBody AdminSetupInitiateRequest request,
            HttpServletRequest httpRequest) {
        try {
            if (!adminSetupService.isSetupRequired()) {
                return ResponseEntity.status(409).body(Map.of(
                    "error", "Setup already completed. Please use the login page."
                ));
            }

            adminSetupService.initiateSetup(request, getClientIp(httpRequest));

            return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Verification code sent to your email address. Check your inbox and spam folder.",
                "email", request.getEmail().trim().toLowerCase()
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(409).body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "An unexpected error occurred. Please try again."));
        }
    }

    /**
     * POST /api/admin-setup/verify
     * Verifies OTP and atomically creates the first Admin account.
     * Permanently locks public setup after success.
     */
    @PostMapping("/verify")
    public ResponseEntity<?> verifySetup(
            @RequestBody AdminSetupVerifyRequest request,
            HttpServletRequest httpRequest) {
        try {
            if (!adminSetupService.isSetupRequired()) {
                return ResponseEntity.status(409).body(Map.of(
                    "error", "Setup already completed. Please use the login page."
                ));
            }

            Member admin = adminSetupService.verifyOtpAndCreateAdmin(request, getClientIp(httpRequest));

            return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Administrator account created successfully! You can now log in.",
                "adminName", admin.getName(),
                "adminCode", admin.getMemberCode()
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(409).body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "An unexpected error occurred. Please try again."));
        }
    }

    /**
     * POST /api/admin-setup/resend-otp
     * Re-sends the OTP with a 60-second cooldown.
     */
    @PostMapping("/resend-otp")
    public ResponseEntity<?> resendOtp(
            @RequestBody Map<String, String> body,
            HttpServletRequest httpRequest) {
        try {
            if (!adminSetupService.isSetupRequired()) {
                return ResponseEntity.status(409).body(Map.of(
                    "error", "Setup already completed."
                ));
            }

            String email = body.get("email");
            String name = body.get("name");
            String phone = body.get("phone");
            String password = body.get("password");
            String confirmPassword = body.get("confirmPassword");

            if (email == null || email.isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Email is required."));
            }

            AdminSetupInitiateRequest request = new AdminSetupInitiateRequest();
            request.setEmail(email);
            request.setName(name != null ? name : "Admin");
            request.setPhone(phone != null ? phone : "");
            request.setPassword(password != null ? password : "placeholder");
            request.setConfirmPassword(confirmPassword != null ? confirmPassword : "placeholder");

            adminSetupService.initiateSetup(request, getClientIp(httpRequest));

            return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "A new verification code has been sent to your email."
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "Failed to resend code. Please try again."));
        }
    }

    private String getClientIp(HttpServletRequest request) {
        String forwardedFor = request.getHeader("X-Forwarded-For");
        if (forwardedFor != null && !forwardedFor.isBlank()) {
            return forwardedFor.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
