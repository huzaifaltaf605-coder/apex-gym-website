package com.gym.manager.services;

import com.gym.manager.models.FoodDiaryGoal;
import com.gym.manager.models.FoodLogEntry;
import com.gym.manager.repositories.FoodDiaryGoalRepository;
import com.gym.manager.repositories.FoodLogEntryRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Food Diary logic: save meals, daily totals, weekly totals and the daily calorie goal.
 * Every method takes the memberId from the caller (the controller reads it from the JWT),
 * and every query is filtered by that memberId, so a member can only touch their own data.
 */
@Service
public class FoodDiaryService {

    private static final Set<String> MEAL_TYPES = Set.of("BREAKFAST", "LUNCH", "DINNER", "SNACK");
    private static final int MIN_GOAL = 800;
    private static final int MAX_GOAL = 6000;

    private final FoodLogEntryRepository logRepository;
    private final FoodDiaryGoalRepository goalRepository;

    public FoodDiaryService(FoodLogEntryRepository logRepository, FoodDiaryGoalRepository goalRepository) {
        this.logRepository = logRepository;
        this.goalRepository = goalRepository;
    }

    // ---------- Request / response shapes ----------

    public record AddEntryRequest(
            String logDate,
            String mealType,
            String dishName,
            String portion,
            Integer calories,
            Integer proteinGrams,
            Integer carbsGrams,
            Integer fatGrams
    ) {
    }

    public record GoalRequest(Integer dailyGoal) {
    }

    public record EntryView(
            String id,
            String mealType,
            String dishName,
            String portion,
            int calories,
            Integer proteinGrams,
            Integer carbsGrams,
            Integer fatGrams,
            Instant createdAt
    ) {
    }

    public record DayView(
            String date,
            int dailyGoal,
            int totalCalories,
            int totalProtein,
            int totalCarbs,
            int totalFat,
            List<EntryView> entries
    ) {
    }

    public record WeekDay(String date, int totalCalories) {
    }

    public record WeekView(int dailyGoal, List<WeekDay> days) {
    }

    /** Error that carries an HTTP status and a message that is safe to show to the user. */
    public static class DiaryException extends RuntimeException {
        private final HttpStatus status;

        public DiaryException(HttpStatus status, String message) {
            super(message);
            this.status = status;
        }

        public HttpStatus getStatus() {
            return status;
        }
    }

    // ---------- Day and week ----------

    public DayView getDay(String memberId, String dateStr) {
        LocalDate date = parseDate(dateStr);
        List<FoodLogEntry> entries =
                logRepository.findByMemberIdAndLogDateOrderByCreatedAtDesc(memberId, date.toString());

        int calories = 0;
        int protein = 0;
        int carbs = 0;
        int fat = 0;
        List<EntryView> views = new ArrayList<>();
        for (FoodLogEntry e : entries) {
            calories += e.getCalories();
            protein += valueOrZero(e.getProteinGrams());
            carbs += valueOrZero(e.getCarbsGrams());
            fat += valueOrZero(e.getFatGrams());
            views.add(toView(e));
        }
        return new DayView(date.toString(), getGoal(memberId), calories, protein, carbs, fat, views);
    }

    /** Seven days ending on endDate (oldest first). Days without meals have 0 calories. */
    public WeekView getWeek(String memberId, String endDateStr) {
        LocalDate end = parseDate(endDateStr);
        LocalDate start = end.minusDays(6);

        List<FoodLogEntry> entries =
                logRepository.findByMemberIdAndLogDateGreaterThanEqualAndLogDateLessThanEqualOrderByCreatedAtDesc(
                        memberId, start.toString(), end.toString());

        Map<String, Integer> totals = new HashMap<>();
        for (FoodLogEntry e : entries) {
            totals.merge(e.getLogDate(), e.getCalories(), Integer::sum);
        }

        List<WeekDay> days = new ArrayList<>();
        for (int i = 0; i < 7; i++) {
            String d = start.plusDays(i).toString();
            days.add(new WeekDay(d, totals.getOrDefault(d, 0)));
        }
        return new WeekView(getGoal(memberId), days);
    }

    // ---------- Entries ----------

    public EntryView addEntry(String memberId, AddEntryRequest request) {
        if (request == null) {
            throw bad("Request is empty.");
        }
        LocalDate date = parseDate(request.logDate());
        if (date.isAfter(LocalDate.now().plusDays(1))) {
            throw bad("Date cannot be in the future.");
        }

        String mealType = request.mealType() == null ? "" : request.mealType().trim().toUpperCase();
        if (!MEAL_TYPES.contains(mealType)) {
            throw bad("Please choose Breakfast, Lunch, Dinner or Snack.");
        }

        String dishName = clean(request.dishName(), 100);
        if (dishName.isEmpty()) {
            throw bad("Dish name is required.");
        }

        Integer calories = request.calories();
        if (calories == null || calories < 0 || calories > 10000) {
            throw bad("Calories must be between 0 and 10000.");
        }

        FoodLogEntry entry = new FoodLogEntry();
        entry.setMemberId(memberId);
        entry.setLogDate(date.toString());
        entry.setMealType(mealType);
        entry.setDishName(dishName);
        entry.setPortion(clean(request.portion(), 200));
        entry.setCalories(calories);
        entry.setProteinGrams(checkMacro(request.proteinGrams()));
        entry.setCarbsGrams(checkMacro(request.carbsGrams()));
        entry.setFatGrams(checkMacro(request.fatGrams()));
        entry.setCreatedAt(Instant.now());

        return toView(logRepository.save(entry));
    }

    public void deleteEntry(String memberId, String entryId) {
        FoodLogEntry entry = logRepository.findByIdAndMemberId(entryId, memberId)
                .orElseThrow(() -> new DiaryException(HttpStatus.NOT_FOUND, "Entry not found."));
        logRepository.delete(entry);
    }

    // ---------- Goal ----------

    public int getGoal(String memberId) {
        return goalRepository.findByMemberId(memberId)
                .map(FoodDiaryGoal::getDailyGoal)
                .orElse(FoodDiaryGoal.DEFAULT_DAILY_GOAL);
    }

    public int setGoal(String memberId, GoalRequest request) {
        Integer value = request == null ? null : request.dailyGoal();
        if (value == null || value < MIN_GOAL || value > MAX_GOAL) {
            throw bad("Goal must be between " + MIN_GOAL + " and " + MAX_GOAL + " kcal.");
        }
        FoodDiaryGoal goal = goalRepository.findByMemberId(memberId).orElseGet(() -> {
            FoodDiaryGoal g = new FoodDiaryGoal();
            g.setMemberId(memberId);
            return g;
        });
        goal.setDailyGoal(value);
        goal.setUpdatedAt(Instant.now());
        goalRepository.save(goal);
        return value;
    }

    // ---------- Helpers ----------

    private EntryView toView(FoodLogEntry e) {
        return new EntryView(
                e.getId(),
                e.getMealType(),
                e.getDishName(),
                e.getPortion(),
                e.getCalories(),
                e.getProteinGrams(),
                e.getCarbsGrams(),
                e.getFatGrams(),
                e.getCreatedAt()
        );
    }

    private LocalDate parseDate(String value) {
        try {
            return LocalDate.parse(value == null ? "" : value.trim());
        } catch (DateTimeParseException e) {
            throw bad("Invalid date. Use the format yyyy-MM-dd.");
        }
    }

    private Integer checkMacro(Integer value) {
        if (value == null) return null;
        if (value < 0 || value > 2000) {
            throw bad("Protein, carbs and fat must be between 0 and 2000 grams.");
        }
        return value;
    }

    private String clean(String value, int maxLength) {
        if (value == null) return "";
        String trimmed = value.trim();
        return trimmed.length() > maxLength ? trimmed.substring(0, maxLength) : trimmed;
    }

    private int valueOrZero(Integer value) {
        return value == null ? 0 : value;
    }

    private DiaryException bad(String message) {
        return new DiaryException(HttpStatus.BAD_REQUEST, message);
    }
}