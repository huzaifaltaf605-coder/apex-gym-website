package com.gym.manager.services;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Email delivery service using the Resend API (https://resend.com).
 * API key and from address are read from application.properties.
 * Never logs or exposes the OTP or API key.
 */
@Service
public class ResendEmailService {

    private static final Logger log = LoggerFactory.getLogger(ResendEmailService.class);
    private static final String RESEND_API_URL = "https://api.resend.com/emails";

    @Value("${gym.resend.api-key:}")
    private String apiKey;

    @Value("${gym.resend.from-email:onboarding@resend.dev}")
    private String fromEmail;

    private final RestTemplate restTemplate;

    // RestTemplate khud banta hai, alag @Bean ki zaroorat nahi
    public ResendEmailService(RestTemplateBuilder builder) {
        this.restTemplate = builder
                .setConnectTimeout(Duration.ofSeconds(10))
                .setReadTimeout(Duration.ofSeconds(15))
                .build();
    }

    /**
     * Returns true if Resend is properly configured.
     */
    public boolean isConfigured() {
        return apiKey != null && !apiKey.isBlank() && !apiKey.equals("re_placeholder");
    }

    /**
     * Send OTP email for First Admin Setup.
     * @param toEmail recipient email
     * @param adminName recipient name
     * @param otp      plaintext OTP to include in email (never log this)
     * @return true if Resend accepted the email
     */
    public boolean sendAdminSetupOtp(String toEmail, String adminName, String otp) {
        if (!isConfigured()) {
            log.warn("[ResendEmailService] Resend API key not configured. Email NOT sent to {}. " +
                    "Set gym.resend.api-key in application.properties.", toEmail);
            return false;
        }

        String htmlBody = buildOtpEmailHtml(adminName, otp);

        return sendEmail(
                toEmail,
                "APEX GYM OS — Admin Setup Verification Code",
                htmlBody
        );
    }

    /**
     * Send welcome email to a newly created admin.
     */
    public boolean sendAdminWelcomeEmail(String toEmail, String adminName) {
        if (!isConfigured()) {
            log.warn("[ResendEmailService] Resend not configured. Admin welcome email NOT sent to {}.", toEmail);
            return false;
        }

        String htmlBody = buildWelcomeEmailHtml(adminName);

        return sendEmail(
                toEmail,
                "Welcome to APEX GYM OS — Admin Account Created",
                htmlBody
        );
    }

    private String formattedFrom() {
        if (fromEmail == null || fromEmail.isBlank()) {
            return "APEX GYM OS <onboarding@resend.dev>";
        }
        // Agar already "Name <email>" format diya hai to wahi use karo
        if (fromEmail.contains("<")) {
            return fromEmail;
        }
        return "APEX GYM OS <" + fromEmail.trim() + ">";
    }

    private boolean sendEmail(String toEmail, String subject, String htmlBody) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(apiKey.trim());

            Map<String, Object> payload = new HashMap<>();
            payload.put("from", formattedFrom());
            payload.put("to", List.of(toEmail));
            payload.put("subject", subject);
            payload.put("html", htmlBody);

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(payload, headers);
            ResponseEntity<Map> response = restTemplate.postForEntity(RESEND_API_URL, request, Map.class);

            if (response.getStatusCode().is2xxSuccessful()) {
                log.info("[ResendEmailService] Email sent successfully to {} | Subject: {}", toEmail, subject);
                return true;
            } else {
                log.error("[ResendEmailService] Resend returned non-2xx status {} for email to {}", response.getStatusCode(), toEmail);
                return false;
            }
        } catch (HttpStatusCodeException e) {
            // Resend ka asli error message yahan milta hai (masalan: domain not verified, invalid API key)
            log.error("[ResendEmailService] Resend rejected email to {} | status={} | body={}",
                    toEmail, e.getStatusCode(), e.getResponseBodyAsString());
            return false;
        } catch (Exception e) {
            log.error("[ResendEmailService] Failed to send email to {}: {}", toEmail, e.toString());
            return false;
        }
    }

    private String buildOtpEmailHtml(String adminName, String otp) {
        // Professional HTML email template — OTP is embedded but never logged
        return "<!DOCTYPE html>\n" +
                "<html lang=\"en\">\n" +
                "<head>\n" +
                "  <meta charset=\"UTF-8\">\n" +
                "  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n" +
                "  <title>Admin Setup Verification</title>\n" +
                "</head>\n" +
                "<body style=\"margin:0;padding:0;background:#0a0d14;font-family:'Helvetica Neue',Arial,sans-serif;\">\n" +
                "  <table width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"background:#0a0d14;padding:40px 20px;\">\n" +
                "    <tr><td align=\"center\">\n" +
                "      <table width=\"560\" cellpadding=\"0\" cellspacing=\"0\" style=\"background:#111622;border-radius:20px;border:1px solid #1e293b;overflow:hidden;max-width:100%;\">\n" +
                "        <!-- Header -->\n" +
                "        <tr>\n" +
                "          <td style=\"background:linear-gradient(135deg,#ff2d78,#c026d3);padding:32px 40px;text-align:center;\">\n" +
                "            <div style=\"font-size:28px;font-weight:900;color:#fff;letter-spacing:-1px;text-transform:uppercase;\">APEX<span style=\"opacity:0.85;\">GYM</span> OS</div>\n" +
                "            <div style=\"font-size:12px;color:rgba(255,255,255,0.75);margin-top:6px;letter-spacing:2px;text-transform:uppercase;\">Professional Gym Management</div>\n" +
                "          </td>\n" +
                "        </tr>\n" +
                "        <!-- Body -->\n" +
                "        <tr>\n" +
                "          <td style=\"padding:40px;\">\n" +
                "            <p style=\"margin:0 0 8px;font-size:13px;color:#94a3b8;text-transform:uppercase;letter-spacing:1.5px;font-weight:700;\">First Admin Setup</p>\n" +
                "            <h1 style=\"margin:0 0 20px;font-size:22px;font-weight:800;color:#f1f5f9;\">Hello, " + escapeHtml(adminName) + "!</h1>\n" +
                "            <p style=\"margin:0 0 28px;font-size:15px;color:#94a3b8;line-height:1.65;\">You are setting up the first administrator account for <strong style=\"color:#f1f5f9;\">APEX GYM OS</strong>. Use the verification code below to complete your setup.</p>\n" +
                "\n" +
                "            <!-- OTP Box -->\n" +
                "            <div style=\"background:#0a0d14;border:2px solid #ff2d78;border-radius:14px;padding:28px;text-align:center;margin:0 0 28px;\">\n" +
                "              <div style=\"font-size:12px;color:#94a3b8;text-transform:uppercase;letter-spacing:2px;margin-bottom:14px;font-weight:700;\">Your Verification Code</div>\n" +
                "              <div style=\"font-size:48px;font-weight:900;color:#ff2d78;letter-spacing:12px;font-family:'Courier New',monospace;\">" + otp + "</div>\n" +
                "              <div style=\"margin-top:16px;font-size:13px;color:#64748b;\">This code expires in <strong style=\"color:#f59e0b;\">10 minutes</strong></div>\n" +
                "            </div>\n" +
                "\n" +
                "            <!-- Security Warning -->\n" +
                "            <div style=\"background:#1e293b;border-left:4px solid #f59e0b;border-radius:0 10px 10px 0;padding:16px 20px;margin:0 0 28px;\">\n" +
                "              <div style=\"font-size:12px;font-weight:700;color:#f59e0b;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px;\">⚠ Security Notice</div>\n" +
                "              <p style=\"margin:0;font-size:13px;color:#94a3b8;line-height:1.6;\">\n" +
                "                If you did not request this setup, your email may have been entered by mistake. Do not share this code with anyone. This code is valid for a single use only.\n" +
                "              </p>\n" +
                "            </div>\n" +
                "\n" +
                "            <p style=\"margin:0;font-size:13px;color:#64748b;line-height:1.6;\">After verification, your administrator account will be created and you can begin managing your gym.</p>\n" +
                "          </td>\n" +
                "        </tr>\n" +
                "        <!-- Footer -->\n" +
                "        <tr>\n" +
                "          <td style=\"background:#0a0d14;padding:24px 40px;border-top:1px solid #1e293b;text-align:center;\">\n" +
                "            <p style=\"margin:0;font-size:11px;color:#475569;\">This email was sent by <strong>APEX GYM OS</strong> · Do not reply to this email</p>\n" +
                "            <p style=\"margin:6px 0 0;font-size:11px;color:#334155;\">If you did not request this, please ignore this email safely.</p>\n" +
                "          </td>\n" +
                "        </tr>\n" +
                "      </table>\n" +
                "    </td></tr>\n" +
                "  </table>\n" +
                "</body>\n" +
                "</html>";
    }

    private String buildWelcomeEmailHtml(String adminName) {
        return "<!DOCTYPE html>\n" +
                "<html lang=\"en\">\n" +
                "<head><meta charset=\"UTF-8\"><title>Admin Account Created</title></head>\n" +
                "<body style=\"margin:0;padding:0;background:#0a0d14;font-family:'Helvetica Neue',Arial,sans-serif;\">\n" +
                "  <table width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"background:#0a0d14;padding:40px 20px;\">\n" +
                "    <tr><td align=\"center\">\n" +
                "      <table width=\"560\" cellpadding=\"0\" cellspacing=\"0\" style=\"background:#111622;border-radius:20px;border:1px solid #1e293b;overflow:hidden;max-width:100%;\">\n" +
                "        <tr><td style=\"background:linear-gradient(135deg,#ff2d78,#c026d3);padding:32px 40px;text-align:center;\">\n" +
                "          <div style=\"font-size:28px;font-weight:900;color:#fff;text-transform:uppercase;\">APEXGYM OS</div>\n" +
                "          <div style=\"font-size:12px;color:rgba(255,255,255,0.75);margin-top:6px;letter-spacing:2px;\">ADMIN ACCOUNT CREATED</div>\n" +
                "        </td></tr>\n" +
                "        <tr><td style=\"padding:40px;\">\n" +
                "          <h1 style=\"margin:0 0 16px;font-size:22px;font-weight:800;color:#f1f5f9;\">Welcome, " + escapeHtml(adminName) + "!</h1>\n" +
                "          <p style=\"margin:0 0 20px;font-size:15px;color:#94a3b8;line-height:1.65;\">Your administrator account has been successfully created for <strong style=\"color:#f1f5f9;\">APEX GYM OS</strong>.</p>\n" +
                "          <div style=\"background:#1e293b;border-radius:12px;padding:20px;\">\n" +
                "            <div style=\"font-size:12px;color:#ff2d78;font-weight:700;text-transform:uppercase;letter-spacing:1px;margin-bottom:10px;\">✓ Admin Access Granted</div>\n" +
                "            <p style=\"margin:0;font-size:13px;color:#94a3b8;line-height:1.6;\">You now have full administrative access to manage members, memberships, payments, attendance, and system settings.</p>\n" +
                "          </div>\n" +
                "        </td></tr>\n" +
                "        <tr><td style=\"background:#0a0d14;padding:24px 40px;border-top:1px solid #1e293b;text-align:center;\">\n" +
                "          <p style=\"margin:0;font-size:11px;color:#475569;\">APEX GYM OS · Secure Admin Notification</p>\n" +
                "        </td></tr>\n" +
                "      </table>\n" +
                "    </td></tr>\n" +
                "  </table>\n" +
                "</body></html>";
    }

    private String escapeHtml(String input) {
        if (input == null) return "";
        return input.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#x27;");
    }
}