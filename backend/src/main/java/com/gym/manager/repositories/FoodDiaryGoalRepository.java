package com.gym.manager.repositories;

import com.gym.manager.models.FoodDiaryGoal;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface FoodDiaryGoalRepository extends MongoRepository<FoodDiaryGoal, String> {

    Optional<FoodDiaryGoal> findByMemberId(String memberId);
}