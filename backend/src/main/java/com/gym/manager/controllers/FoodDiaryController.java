package com.gym.manager.controllers;

import com.gym.manager.services.FoodDiaryService;
import io.jsonwebtoken.Claims;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Food Diary endpoints. Members only (ROLE_MEMBER).
 * The member is always identified from the JWT, never from a value sent by the browser.
 */
@RestController
@RequestMapping("/api/food-diary")
public class FoodDiaryController {

    private final FoodDiaryService diaryService;

    public FoodDiaryController(FoodDiaryService diaryService) {
        this.diaryService = diaryService;
    }

    @GetMapping("/day")
    public FoodDiaryService.DayView getDay(@RequestParam("date") String date) {
        return diaryService.getDay(currentMemberId(), date);
    }

    @GetMapping("/week")
    public FoodDiaryService.WeekView getWeek(@RequestParam("endDate") String endDate) {
        return diaryService.getWeek(currentMemberId(), endDate);
    }

    @PostMapping("/entries")
    public FoodDiaryService.EntryView addEntry(@RequestBody FoodDiaryService.AddEntryRequest request) {
        return diaryService.addEntry(currentMemberId(), request);
    }

    @DeleteMapping("/entries/{id}")
    public Map<String, Object> deleteEntry(@PathVariable("id") String id) {
        diaryService.deleteEntry(currentMemberId(), id);
        return Map.of("success", true);
    }

    @PutMapping("/goal")
    public Map<String, Object> setGoal(@RequestBody FoodDiaryService.GoalRequest request) {
        int goal = diaryService.setGoal(currentMemberId(), request);
        return Map.of("dailyGoal", goal);
    }

    @ExceptionHandler(FoodDiaryService.DiaryException.class)
    public ResponseEntity<Map<String, String>> handleDiaryException(FoodDiaryService.DiaryException e) {
        return ResponseEntity.status(e.getStatus()).body(Map.of("message", e.getMessage()));
    }

    /**
     * JwtAuthenticationFilter stores the token claims in the authentication details.
     * Only ROLE_MEMBER may use the diary, and the member id always comes from the token.
     */
    private String currentMemberId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getDetails() instanceof Claims claims)) {
            throw new FoodDiaryService.DiaryException(HttpStatus.FORBIDDEN,
                    "Login details were not found. Please log out and log in again.");
        }

        String role = claims.get("role", String.class);
        if (!"ROLE_MEMBER".equals(role)) {
            throw new FoodDiaryService.DiaryException(HttpStatus.FORBIDDEN,
                    "Food Diary is only for members. Your account role is: " + role);
        }

        String memberId = claims.get("memberId", String.class);
        if (memberId == null || memberId.isBlank()) {
            throw new FoodDiaryService.DiaryException(HttpStatus.FORBIDDEN,
                    "Your login has no member id. Please log out and log in again.");
        }
        return memberId;
    }
}