package com.gym.manager.models;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

/**
 * One saved meal in a member's Food Diary.
 * logDate is the member's local calendar day (yyyy-MM-dd), sent by the browser,
 * so "today" is correct for the member's own time zone.
 */
@Document(collection = "food_logs")
public class FoodLogEntry {

    @Id
    private String id;

    @Indexed
    private String memberId;

    private String logDate;
    private String mealType;
    private String dishName;
    private String portion;
    private int calories;
    private Integer proteinGrams;
    private Integer carbsGrams;
    private Integer fatGrams;
    private Instant createdAt = Instant.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getMemberId() { return memberId; }
    public void setMemberId(String memberId) { this.memberId = memberId; }

    public String getLogDate() { return logDate; }
    public void setLogDate(String logDate) { this.logDate = logDate; }

    public String getMealType() { return mealType; }
    public void setMealType(String mealType) { this.mealType = mealType; }

    public String getDishName() { return dishName; }
    public void setDishName(String dishName) { this.dishName = dishName; }

    public String getPortion() { return portion; }
    public void setPortion(String portion) { this.portion = portion; }

    public int getCalories() { return calories; }
    public void setCalories(int calories) { this.calories = calories; }

    public Integer getProteinGrams() { return proteinGrams; }
    public void setProteinGrams(Integer proteinGrams) { this.proteinGrams = proteinGrams; }

    public Integer getCarbsGrams() { return carbsGrams; }
    public void setCarbsGrams(Integer carbsGrams) { this.carbsGrams = carbsGrams; }

    public Integer getFatGrams() { return fatGrams; }
    public void setFatGrams(Integer fatGrams) { this.fatGrams = fatGrams; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}