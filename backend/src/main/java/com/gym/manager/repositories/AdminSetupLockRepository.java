package com.gym.manager.repositories;

import com.gym.manager.models.AdminSetupLock;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AdminSetupLockRepository extends MongoRepository<AdminSetupLock, String> {
}
