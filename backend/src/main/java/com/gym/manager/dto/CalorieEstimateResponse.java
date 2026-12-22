package com.gym.manager.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.List;

/**
 * Result of a food-photo calorie estimate.
 * Filled from the JSON that the Cohere vision model returns, then sent to the frontend as-is.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record CalorieEstimateResponse(
        boolean foodDetected,
        String dishName,
        String portion,
        Integer calories,
        Integer caloriesMin,
        Integer caloriesMax,
        Integer proteinGrams,
        Integer carbsGrams,
        Integer fatGrams,
        List<Item> items,
        String notes
) {
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Item(String name, Integer calories) {
    }
}