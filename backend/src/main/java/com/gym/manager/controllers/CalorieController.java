package com.gym.manager.controllers;

import com.gym.manager.services.CohereCalorieService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

/**
 * Food photo calorie scanner.
 * /api/calories/** is covered by "anyRequest().authenticated()" in SecurityConfig,
 * so only logged-in members and admins can use it.
 */
@RestController
@RequestMapping("/api/calories")
public class CalorieController {

    private final CohereCalorieService calorieService;

    public CalorieController(CohereCalorieService calorieService) {
        this.calorieService = calorieService;
    }

    @PostMapping(value = "/estimate", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> estimate(@RequestParam("image") MultipartFile image) {
        try {
            return ResponseEntity.ok(calorieService.estimate(image));
        } catch (CohereCalorieService.CalorieException e) {
            return ResponseEntity.status(e.getStatus()).body(Map.of("message", e.getMessage()));
        }
    }
}