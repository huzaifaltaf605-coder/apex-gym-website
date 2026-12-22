package com.gym.manager.services;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
public class CoachService {

    private static final Logger log = LoggerFactory.getLogger(CoachService.class);

    @Value("${gym.cohere.api-key}")
    private String apiKey;

    @Value("${gym.cohere.coach-model:command-a-03-2025}")
    private String model;

    private final RestTemplate rest;

    public CoachService() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(5000);
        factory.setReadTimeout(30000);
        this.rest = new RestTemplate(factory);
    }

    private static final String SYSTEM_PROMPT = """
        You are "Coach", a friendly fitness assistant inside a gym app.
        - Answer about exercise, general nutrition, recovery, and gym habits.
        - Reply in the same language the member writes in (English, Urdu, or Roman Urdu).
        - Keep answers short, practical and safe (under 150 words).
        - Never give medical diagnosis, medication advice, or extreme diet/fasting plans.
        - If the member mentions pain, injury, chest pain, dizziness, pregnancy, diabetes,
          eating disorder or any health condition, tell them to consult a doctor first.
        - If the question is not about fitness or health, politely say you can only help with fitness.
        - You are an AI, not a certified trainer or doctor.
        """;

    private static final String DISCLAIMER =
            "\n\n⚠️ Ye AI ki general maloomat hai, kisi certified trainer ya doctor ki salah nahi. "
                    + "Apne gym trainer ya doctor se mashwara zaroor lein.";

    public String ask(String question, List<Map<String, String>> history) {
        List<Map<String, String>> messages = new ArrayList<>();
        messages.add(Map.of("role", "system", "content", SYSTEM_PROMPT));

        if (history != null) {
            int from = Math.max(0, history.size() - 6);
            for (Map<String, String> m : history.subList(from, history.size())) {
                String role = "assistant".equals(m.get("role")) ? "assistant" : "user";
                // purane jawab se disclaimer hata do, taake tokens zaya na hon
                String content = m.get("content").replace(DISCLAIMER, "").trim();
                if (!content.isEmpty()) {
                    messages.add(Map.of("role", role, "content", content));
                }
            }
        }
        messages.add(Map.of("role", "user", "content", question));

        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(apiKey);
        headers.setContentType(MediaType.APPLICATION_JSON);

        Map<String, Object> body = Map.of(
                "model", model,
                "messages", messages,
                "temperature", 0.3,
                "max_tokens", 400
        );

        ResponseEntity<Map> res = rest.postForEntity(
                "https://api.cohere.com/v2/chat",
                new HttpEntity<>(body, headers),
                Map.class
        );

        Map<?, ?> resBody = res.getBody();
        if (resBody == null || !(resBody.get("message") instanceof Map<?, ?> message)
                || !(message.get("content") instanceof List<?> content)) {
            throw new IllegalStateException("Unexpected response from Cohere: " + resBody);
        }

        StringBuilder text = new StringBuilder();
        for (Object part : content) {
            if (part instanceof Map<?, ?> p && "text".equals(p.get("type"))) {
                text.append(p.get("text"));
            }
        }

        if (text.toString().isBlank()) {
            log.warn("Cohere returned empty text for coach question");
            throw new IllegalStateException("Empty answer from Cohere");
        }

        return text.toString().trim() + DISCLAIMER;
    }
}