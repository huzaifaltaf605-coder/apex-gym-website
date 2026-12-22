package com.gym.manager.dto;

/**
 * Request payload for verifying OTP and completing First Admin Setup.
 */
public class AdminSetupVerifyRequest {

    private String email;
    private String otp;

    public AdminSetupVerifyRequest() {}

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getOtp() { return otp; }
    public void setOtp(String otp) { this.otp = otp; }
}
