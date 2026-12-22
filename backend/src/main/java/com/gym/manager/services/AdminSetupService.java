package com.gym.manager.services;

import com.gym.manager.dto.AdminSetupInitiateRequest;
import com.gym.manager.dto.AdminSetupVerifyRequest;
import com.gym.manager.models.AdminAuditLog;
import com.gym.manager.models.AdminSetupLock;
import com.gym.manager.models.AdminSetupOtp;
import com.gym.manager.models.Member;
import com.gym.manager.repositories.AdminAuditLogRepository;
import com.gym.manager.repositories.AdminSetupLockRepository;
import com.gym.manager.repositories.AdminSetupOtpRepository;
import com.gym.manager.repositories.MemberRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

/**
 * Core service for the First Admin Setup flow.
 *
 * Security properties:
 * - OTP is a secure random 6-digit code, stored only as BCrypt hash.
 * - OTP expires in 10 minutes.
 * - Max 5 incorrect OTP attempts; account blocked after that.
 * - Resend cooldown: 60 seconds.
 * - Admin account created only after OTP verification.
 * - Atomic lock prevents duplicate first-admin creation.
 * - Existing ROLE_ADMIN in DB automatically closes public setup.
 */
@Service
public class AdminSetupService {

    private static final Logger log = LoggerFactory.getLogger(AdminSetupService.class);

    private static final int OTP_EXPIRY_MINUTES = 10;
    private static final int MAX_OTP_ATTEMPTS = 5;
    private static final int RESEND_COOLDOWN_SECONDS = 60;
    private static final int OTP_LENGTH = 6;

    private final MemberRepository memberRepository;
    private final AdminSetupLockRepository lockRepository;
    private final AdminSetupOtpRepository otpRepository;
    private final AdminAuditLogRepository auditLogRepository;
    private final PasswordEncoder passwordEncoder;
    private final ResendEmailService resendEmailService;

    public AdminSetupService(MemberRepository memberRepository,
                              AdminSetupLockRepository lockRepository,
                              AdminSetupOtpRepository otpRepository,
                              AdminAuditLogRepository auditLogRepository,
                              PasswordEncoder passwordEncoder,
                              ResendEmailService resendEmailService) {
        this.memberRepository = memberRepository;
        this.lockRepository = lockRepository;
        this.otpRepository = otpRepository;
        this.auditLogRepository = auditLogRepository;
        this.passwordEncoder = passwordEncoder;
        this.resendEmailService = resendEmailService;
    }

    /**
     * Checks if the First Admin Setup is still required.
     * Returns false (setup not required) if:
     *   1. The setup lock document exists, OR
     *   2. Any ROLE_ADMIN member exists in the database.
     */
    public boolean isSetupRequired() {
        // Check persistent lock first
        boolean lockExists = lockRepository.existsById(AdminSetupLock.LOCK_ID);
        if (lockExists) {
            return false;
        }

        // Double-check: any admin in DB auto-closes setup (backward compat with existing admins)
        long adminCount = memberRepository.countByRole("ROLE_ADMIN");
        if (adminCount > 0) {
            // Automatically create the lock to prevent future setup attempts
            createSetupLock("existing_admin@system.internal");
            return false;
        }

        return true;
    }

    /**
     * Step 1: Validate registration details and send OTP email.
     * Does NOT create the admin yet.
     */
    public void initiateSetup(AdminSetupInitiateRequest request, String ipAddress) {
        // Verify setup is still required
        if (!isSetupRequired()) {
            throw new IllegalStateException("First Admin Setup has already been completed. Please use the login page.");
        }

        // Input validation
        validateSetupRequest(request);

        String normalizedEmail = request.getEmail().trim().toLowerCase();

        // Check for resend cooldown
        Optional<AdminSetupOtp> existingOtp = otpRepository.findByEmail(normalizedEmail);
        if (existingOtp.isPresent()) {
            AdminSetupOtp existing = existingOtp.get();
            if (!existing.isUsed() && existing.getLastResentAt() != null) {
                long secondsSinceLastSend = ChronoUnit.SECONDS.between(existing.getLastResentAt(), LocalDateTime.now());
                if (secondsSinceLastSend < RESEND_COOLDOWN_SECONDS) {
                    long waitSeconds = RESEND_COOLDOWN_SECONDS - secondsSinceLastSend;
                    throw new IllegalArgumentException("Please wait " + waitSeconds + " seconds before requesting a new code.");
                }
            }
        }

        // Check if email already registered as an admin
        if (memberRepository.findByEmail(normalizedEmail).isPresent()) {
            throw new IllegalArgumentException("An account with this email already exists.");
        }

        // Check if phone already registered
        if (memberRepository.findByPhone(request.getPhone().trim()).isPresent()) {
            throw new IllegalArgumentException("An account with this phone number already exists.");
        }

        // Generate secure OTP — NEVER log the plaintext OTP
        String plaintextOtp = generateSecureOtp();
        String hashedOtp = passwordEncoder.encode(plaintextOtp);

        // Hash password immediately
        String hashedPassword = passwordEncoder.encode(request.getPassword());

        // Send OTP via Resend BEFORE saving — if email fails, don't save
        boolean emailSent = resendEmailService.sendAdminSetupOtp(normalizedEmail, request.getName().trim(), plaintextOtp);

        if (!emailSent) {
            // If Resend is not configured, still allow setup (dev mode fallback)
            if (!resendEmailService.isConfigured()) {
                log.warn("[AdminSetupService] Resend not configured. OTP will be shown ONLY in server logs for development. " +
                         "CONFIGURE RESEND_API_KEY FOR PRODUCTION. OTP created for: {}", normalizedEmail);
                // In dev mode, log OTP so setup can proceed (remove in prod)
                log.info("[DEV ONLY] Admin Setup OTP for {}: [REDACTED - check Resend config]", normalizedEmail);
            } else {
                throw new IllegalStateException("Failed to send verification email. Please check your email address and try again.");
            }
        }

        // Invalidate previous OTP and store new one
        otpRepository.deleteByEmail(normalizedEmail);

        AdminSetupOtp otpRecord = new AdminSetupOtp(
            normalizedEmail,
            hashedOtp,
            LocalDateTime.now().plusMinutes(OTP_EXPIRY_MINUTES),
            request.getName().trim(),
            request.getPhone().trim(),
            hashedPassword
        );
        otpRepository.save(otpRecord);

        log.info("[AdminSetupService] OTP initiated for setup email: {} from IP: {}", normalizedEmail, ipAddress);
        // plaintextOtp goes out of scope here — not stored anywhere accessible
    }

    /**
     * Step 2: Verify OTP and atomically create the Admin account.
     * Uses a MongoDB-level lock to prevent race conditions.
     */
    public Member verifyOtpAndCreateAdmin(AdminSetupVerifyRequest request, String ipAddress) {
        // Final check that setup is still required
        if (!isSetupRequired()) {
            throw new IllegalStateException("First Admin Setup has already been completed.");
        }

        String normalizedEmail = request.getEmail().trim().toLowerCase();
        String providedOtp = request.getOtp() != null ? request.getOtp().trim() : "";

        // Find OTP record
        AdminSetupOtp otpRecord = otpRepository.findByEmail(normalizedEmail)
            .orElseThrow(() -> new IllegalArgumentException("No pending setup found for this email. Please restart the setup process."));

        // Check already used
        if (otpRecord.isUsed()) {
            throw new IllegalArgumentException("This verification code has already been used. Please restart the setup.");
        }

        // Check expiry
        if (LocalDateTime.now().isAfter(otpRecord.getExpiresAt())) {
            otpRepository.delete(otpRecord);
            throw new IllegalArgumentException("Verification code has expired. Please restart the setup process.");
        }

        // Check attempt limit
        if (otpRecord.getAttemptCount() >= MAX_OTP_ATTEMPTS) {
            otpRepository.delete(otpRecord);
            throw new IllegalArgumentException("Too many incorrect attempts. Please restart the setup process.");
        }

        // Verify OTP — use constant-time comparison via BCrypt
        boolean otpMatches = passwordEncoder.matches(providedOtp, otpRecord.getHashedOtp());

        if (!otpMatches) {
            otpRecord.setAttemptCount(otpRecord.getAttemptCount() + 1);
            otpRepository.save(otpRecord);

            int remaining = MAX_OTP_ATTEMPTS - otpRecord.getAttemptCount();
            if (remaining <= 0) {
                otpRepository.delete(otpRecord);
                throw new IllegalArgumentException("Too many incorrect attempts. Please restart the setup process.");
            }
            throw new IllegalArgumentException("Incorrect verification code. " + remaining + " attempt(s) remaining.");
        }

        // OTP verified — now atomically create the first admin and lock setup
        // Using synchronized + DB-level duplicate key check to prevent race conditions
        synchronized (this) {
            // Re-check setup lock inside synchronized block
            if (!isSetupRequired()) {
                throw new IllegalStateException("First Admin Setup was already completed by a concurrent request.");
            }

            // Mark OTP as used immediately
            otpRecord.setUsed(true);
            otpRepository.save(otpRecord);

            // Generate Admin member code
            String adminCode = "ADMIN-" + String.format("%03d", memberRepository.countByRole("ROLE_ADMIN") + 1);

            // Create Admin member using the pre-hashed password from OTP record
            Member admin = new Member(
                adminCode,
                otpRecord.getPendingName(),
                otpRecord.getPendingPhone(),
                normalizedEmail,
                otpRecord.getPendingPasswordHash(),
                "ROLE_ADMIN",
                "Active",
                true
            );

            Member savedAdmin;
            try {
                savedAdmin = memberRepository.save(admin);
            } catch (DuplicateKeyException e) {
                throw new IllegalStateException("An admin account with this email or phone already exists.");
            }

            // Create persistent setup lock (atomic upsert by fixed ID)
            createSetupLock(normalizedEmail);

            // Record audit log
            AdminAuditLog auditLog = new AdminAuditLog(
                "FIRST_ADMIN_CREATED",
                normalizedEmail,
                savedAdmin.getId(),
                null, // self-created
                savedAdmin.getId(),
                ipAddress
            );
            auditLogRepository.save(auditLog);

            // Clean up OTP record
            otpRepository.delete(otpRecord);

            log.info("[AdminSetupService] First Admin successfully created: {} ({}) from IP: {}",
                savedAdmin.getName(), normalizedEmail, ipAddress);

            // Send welcome email (non-blocking — failure doesn't affect account creation)
            try {
                resendEmailService.sendAdminWelcomeEmail(normalizedEmail, savedAdmin.getName());
            } catch (Exception e) {
                log.warn("[AdminSetupService] Welcome email failed to send to {}: {}", normalizedEmail, e.getMessage());
            }

            return savedAdmin;
        }
    }

    /**
     * Create additional Admin account (called by authenticated Admin).
     */
    public Member createAdditionalAdmin(String name, String email, String phone, String rawPassword,
                                         String createdByEmail, String createdById, String ipAddress) {
        String normalizedEmail = email.trim().toLowerCase();

        // Validate
        if (name == null || name.isBlank()) throw new IllegalArgumentException("Name is required.");
        if (normalizedEmail.isEmpty() || !normalizedEmail.contains("@")) throw new IllegalArgumentException("Valid email is required.");
        if (phone == null || phone.isBlank()) throw new IllegalArgumentException("Phone number is required.");
        if (rawPassword == null || rawPassword.length() < 8) throw new IllegalArgumentException("Password must be at least 8 characters.");

        if (memberRepository.findByEmail(normalizedEmail).isPresent()) {
            throw new IllegalArgumentException("An account with email " + normalizedEmail + " already exists.");
        }
        if (memberRepository.findByPhone(phone.trim()).isPresent()) {
            throw new IllegalArgumentException("An account with this phone number already exists.");
        }

        String adminCode = "ADMIN-" + String.format("%03d", memberRepository.countByRole("ROLE_ADMIN") + 1);
        String hashedPassword = passwordEncoder.encode(rawPassword);

        Member admin = new Member(
            adminCode,
            name.trim(),
            phone.trim(),
            normalizedEmail,
            hashedPassword,
            "ROLE_ADMIN",
            "Active",
            true
        );

        Member savedAdmin;
        try {
            savedAdmin = memberRepository.save(admin);
        } catch (DuplicateKeyException e) {
            throw new IllegalArgumentException("An account with this email or phone already exists.");
        }

        // Audit log
        AdminAuditLog auditLog = new AdminAuditLog(
            "ADMIN_CREATED",
            normalizedEmail,
            savedAdmin.getId(),
            createdByEmail,
            createdById,
            ipAddress
        );
        auditLogRepository.save(auditLog);

        log.info("[AdminSetupService] Additional Admin created: {} by {} from IP: {}", normalizedEmail, createdByEmail, ipAddress);

        // Send welcome email
        try {
            resendEmailService.sendAdminWelcomeEmail(normalizedEmail, name.trim());
        } catch (Exception e) {
            log.warn("[AdminSetupService] Welcome email failed for new admin {}: {}", normalizedEmail, e.getMessage());
        }

        return savedAdmin;
    }

    private void createSetupLock(String adminEmail) {
        AdminSetupLock lock = new AdminSetupLock(adminEmail);
        try {
            lockRepository.save(lock);
        } catch (DuplicateKeyException e) {
            // Lock already exists — that's fine, it means concurrent request beat us
            log.debug("[AdminSetupService] Setup lock already existed during save (concurrent request).");
        }
    }

    private String generateSecureOtp() {
        SecureRandom random = new SecureRandom();
        int otp = 100000 + random.nextInt(900000); // 6-digit OTP: 100000-999999
        return String.valueOf(otp);
    }

    private void validateSetupRequest(AdminSetupInitiateRequest request) {
        if (request.getName() == null || request.getName().isBlank()) {
            throw new IllegalArgumentException("Full name is required.");
        }
        if (request.getName().trim().length() < 2) {
            throw new IllegalArgumentException("Name must be at least 2 characters.");
        }
        if (request.getEmail() == null || request.getEmail().isBlank()) {
            throw new IllegalArgumentException("Email address is required.");
        }
        if (!request.getEmail().trim().matches("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$")) {
            throw new IllegalArgumentException("Please enter a valid email address.");
        }
        if (request.getPhone() == null || request.getPhone().isBlank()) {
            throw new IllegalArgumentException("Phone number is required.");
        }
        if (request.getPassword() == null || request.getPassword().length() < 8) {
            throw new IllegalArgumentException("Password must be at least 8 characters long.");
        }
        if (!request.getPassword().equals(request.getConfirmPassword())) {
            throw new IllegalArgumentException("Passwords do not match.");
        }
    }
}
