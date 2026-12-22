package com.gym.manager.dto;

/**
 * Request payload for creating an additional Admin account.
 * Only accessible by authenticated ROLE_ADMIN users.
 */
public class CreateAdminRequest {

    private String name;
    private String email;
    private String phone;
    private String password;

    public CreateAdminRequest() {}

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
}
