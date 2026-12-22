package com.gym.manager.models;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

/** A member's daily calorie goal. One document per member. */
@Document(collection = "food_diary_goals")
public class FoodDiaryGoal {

    public static final int DEFAULT_DAILY_GOAL = 2000;

    @Id
    private String id;

    @Indexed(unique = true)
    private String memberId;

    private int dailyGoal = DEFAULT_DAILY_GOAL;
    private Instant updatedAt = Instant.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getMemberId() { return memberId; }
    public void setMemberId(String memberId) { this.memberId = memberId; }

    public int getDailyGoal() { return dailyGoal; }
    public void setDailyGoal(int dailyGoal) { this.dailyGoal = dailyGoal; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}