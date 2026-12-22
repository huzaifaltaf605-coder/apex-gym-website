package com.gym.manager.dto;

/**
 * Request payload for initiating First Admin Setup.
 * Triggers OTP email via Resend.
 */
public class AdminSetupInitiateRequest {

    private String name;
    private String email;
    private String phone;
    private String password;
    private String confirmPassword;

    public AdminSetupInitiateRequest() {}

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }

    public String getConfirmPassword() { return confirmPassword; }
    public void setConfirmPassword(String confirmPassword) { this.confirmPassword = confirmPassword; }
}
