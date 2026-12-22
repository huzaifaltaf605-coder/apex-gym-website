package com.gym.manager.controllers;

import com.gym.manager.services.CoachService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * AI fitness assistant "Ask Coach".
 * /api/coach/** is covered by "anyRequest().authenticated()" in SecurityConfig.
 */
@RestController
@RequestMapping("/api/coach")
public class CoachController {

    private static final Logger log = LoggerFactory.getLogger(CoachController.class);
    private static final int DAILY_LIMIT = 20;

    private record Usage(LocalDate day, int count) {}

    private final Map<String, Usage> usage = new ConcurrentHashMap<>();
    private final CoachService coach;

    public CoachController(CoachService coach) {
        this.coach = coach;
    }

    @PostMapping("/ask")
    public ResponseEntity<?> ask(@RequestBody Map<String, Object> req, Principal principal) {
        String question = String.valueOf(req.getOrDefault("question", "")).trim();
        if (question.isEmpty() || question.length() > 500) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Sawal 1 se 500 characters ke beech hona chahiye."));
        }

        String user = principal != null ? principal.getName() : "anonymous";
        if (!allowed(user)) {
            return ResponseEntity.status(429)
                    .body(Map.of("message", "Aaj ke " + DAILY_LIMIT + " sawal poore ho gaye. Kal dobara poochein."));
        }

        try {
            return ResponseEntity.ok(Map.of("answer", coach.ask(question, parseHistory(req.get("history")))));
        } catch (Exception e) {
            log.error("Coach request failed", e);
            return ResponseEntity.status(502)
                    .body(Map.of("message", "Coach abhi available nahi hai. Thori der baad try karo."));
        }
    }

    private boolean allowed(String user) {
        LocalDate today = LocalDate.now();
        int[] count = new int[1];
        usage.compute(user, (k, v) -> {
            int next = (v == null || !v.day().equals(today)) ? 1 : v.count() + 1;
            count[0] = next;
            return new Usage(today, next);
        });
        return count[0] <= DAILY_LIMIT;
    }

    private List<Map<String, String>> parseHistory(Object raw) {
        List<Map<String, String>> out = new ArrayList<>();
        if (raw instanceof List<?> list) {
            for (Object o : list) {
                if (o instanceof Map<?, ?> m && m.get("content") != null) {
                    String content = String.valueOf(m.get("content")).trim();
                    if (content.isEmpty()) continue;
                    if (content.length() > 1500) content = content.substring(0, 1500);
                    out.add(Map.of("role", String.valueOf(m.get("role")), "content", content));
                }
            }
        }
        return out;
    }
}