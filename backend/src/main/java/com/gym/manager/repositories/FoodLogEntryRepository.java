package com.gym.manager.repositories;

import com.gym.manager.models.FoodLogEntry;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

import java.util.List;
import java.util.Optional;

public interface FoodLogEntryRepository extends MongoRepository<FoodLogEntry, String> {

    List<FoodLogEntry> findByMemberIdAndLogDateOrderByCreatedAtDesc(String memberId, String logDate);

    // Explicit query: two conditions on the same field (logDate >= from and logDate <= to)
    // cannot be built from the method name alone in Spring Data MongoDB.
    @Query(value = "{ 'memberId': ?0, 'logDate': { $gte: ?1, $lte: ?2 } }", sort = "{ 'createdAt': -1 }")
    List<FoodLogEntry> findByMemberIdAndLogDateGreaterThanEqualAndLogDateLessThanEqualOrderByCreatedAtDesc(
            String memberId, String fromDate, String toDate);

    Optional<FoodLogEntry> findByIdAndMemberId(String id, String memberId);
}