package com.gym.manager.repositories;

import com.gym.manager.models.AdminSetupOtp;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface AdminSetupOtpRepository extends MongoRepository<AdminSetupOtp, String> {
    Optional<AdminSetupOtp> findByEmail(String email);
    void deleteByEmail(String email);
}
