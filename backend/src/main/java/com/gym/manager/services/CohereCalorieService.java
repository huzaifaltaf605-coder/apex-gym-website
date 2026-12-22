package com.gym.manager.services;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.gym.manager.dto.CalorieEstimateResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Duration;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Estimates calories of a food photo using Cohere's vision model (Chat API v2).
 * API key and model name are read from application.properties.
 * Never logs the API key or the image data.
 */
@Service
public class CohereCalorieService {

    private static final Logger log = LoggerFactory.getLogger(CohereCalorieService.class);
    private static final String COHERE_CHAT_URL = "https://api.cohere.com/v2/chat";
    private static final long MAX_IMAGE_BYTES = 5L * 1024 * 1024;
    private static final Set<String> ALLOWED_TYPES = Set.of("image/jpeg", "image/png", "image/webp");

    private static final String PROMPT = """
            You are a nutrition assistant inside a gym app. Look at the photo and estimate the calories of the food shown.

            Reply with ONLY one JSON object. No explanation, no markdown, no code fences.
            Use exactly this shape:
            {
              "foodDetected": true,
              "dishName": "short name of the meal",
              "portion": "short description of the portion you assumed, e.g. 1 plate, about 350 g",
              "calories": 0,
              "caloriesMin": 0,
              "caloriesMax": 0,
              "proteinGrams": 0,
              "carbsGrams": 0,
              "fatGrams": 0,
              "items": [ { "name": "food item", "calories": 0 } ],
              "notes": "one short sentence about your main assumptions (portion size, oil, sauces)"
            }

            Rules:
            - "calories" is the total for everything visible in the photo.
            - "caloriesMin" and "caloriesMax" give a realistic range around the total.
            - Use whole numbers only.
            - List each visible food item in "items"; the item calories should add up to about the total.
            - If the photo does not show food, return {"foodDetected": false, "notes": "short reason"} and nothing else.
            - Write all text in English.
            """;

    @Value("${gym.cohere.api-key:}")
    private String apiKey;

    @Value("${gym.cohere.model:command-a-vision-07-2025}")
    private String model;

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    public CohereCalorieService(RestTemplateBuilder builder, ObjectMapper objectMapper) {
        this.restTemplate = builder
                .setConnectTimeout(Duration.ofSeconds(10))
                .setReadTimeout(Duration.ofSeconds(60))
                .build();
        this.objectMapper = objectMapper;
    }

    public boolean isConfigured() {
        return apiKey != null
                && !apiKey.isBlank()
                && !apiKey.startsWith("YAHAN_");
    }

    public CalorieEstimateResponse estimate(MultipartFile image) {
        if (!isConfigured()) {
            log.warn("[CohereCalorieService] gym.cohere.api-key is not set. Calorie scan skipped.");
            throw new CalorieException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Calorie scanner is not set up yet. Please ask the admin to add the Cohere API key.");
        }
        if (image == null || image.isEmpty()) {
            throw new CalorieException(HttpStatus.BAD_REQUEST, "Please choose a food photo first.");
        }
        String contentType = image.getContentType() == null ? "" : image.getContentType().toLowerCase();
        if (!ALLOWED_TYPES.contains(contentType)) {
            throw new CalorieException(HttpStatus.BAD_REQUEST, "Only JPG, PNG or WEBP photos are supported.");
        }
        if (image.getSize() > MAX_IMAGE_BYTES) {
            throw new CalorieException(HttpStatus.BAD_REQUEST, "Photo is too large. Maximum size is 5 MB.");
        }

        String dataUrl;
        try {
            dataUrl = "data:" + contentType + ";base64," + Base64.getEncoder().encodeToString(image.getBytes());
        } catch (IOException e) {
            throw new CalorieException(HttpStatus.BAD_REQUEST, "Could not read the photo. Please try another one.");
        }

        String modelText = callCohere(dataUrl);
        return parseEstimate(modelText);
    }

    private String callCohere(String dataUrl) {
        Map<String, Object> textPart = new HashMap<>();
        textPart.put("type", "text");
        textPart.put("text", PROMPT);

        Map<String, Object> imagePart = new HashMap<>();
        imagePart.put("type", "image_url");
        imagePart.put("image_url", Map.of("url", dataUrl));

        Map<String, Object> message = new HashMap<>();
        message.put("role", "user");
        message.put("content", List.of(textPart, imagePart));

        Map<String, Object> payload = new HashMap<>();
        payload.put("model", model);
        payload.put("messages", List.of(message));
        payload.put("temperature", 0.2);
        payload.put("max_tokens", 800);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(apiKey.trim());

        try {
            JsonNode root = restTemplate.postForObject(
                    COHERE_CHAT_URL, new HttpEntity<>(payload, headers), JsonNode.class);
            String text = extractText(root);
            if (text == null || text.isBlank()) {
                log.error("[CohereCalorieService] Cohere returned an empty answer.");
                throw new CalorieException(HttpStatus.BAD_GATEWAY, "The AI service returned an empty answer. Please try again.");
            }
            return text;
        } catch (HttpStatusCodeException e) {
            log.error("[CohereCalorieService] Cohere rejected the request | status={} | body={}",
                    e.getStatusCode(), e.getResponseBodyAsString());
            int code = e.getStatusCode().value();
            if (code == 429) {
                throw new CalorieException(HttpStatus.TOO_MANY_REQUESTS,
                        "Too many scans right now. Please wait a minute and try again.");
            }
            if (code == 401 || code == 403) {
                throw new CalorieException(HttpStatus.BAD_GATEWAY,
                        "The AI service rejected our key. Please ask the admin to check the Cohere API key.");
            }
            throw new CalorieException(HttpStatus.BAD_GATEWAY, "The AI service could not read this photo. Please try again.");
        } catch (CalorieException e) {
            throw e;
        } catch (Exception e) {
            log.error("[CohereCalorieService] Could not reach Cohere: {}", e.toString());
            throw new CalorieException(HttpStatus.BAD_GATEWAY, "Could not reach the AI service. Please try again.");
        }
    }

    /** Cohere v2 answer: message.content is a list of parts like { "type": "text", "text": "..." }. */
    private String extractText(JsonNode root) {
        if (root == null) return null;
        JsonNode content = root.path("message").path("content");
        if (content.isTextual()) return content.asText();
        StringBuilder sb = new StringBuilder();
        if (content.isArray()) {
            for (JsonNode part : content) {
                if ("text".equals(part.path("type").asText()) && part.hasNonNull("text")) {
                    sb.append(part.get("text").asText());
                }
            }
        }
        return sb.toString();
    }

    private CalorieEstimateResponse parseEstimate(String modelText) {
        String json = extractJsonObject(modelText);
        if (json == null) {
            log.error("[CohereCalorieService] Model answer had no JSON object.");
            throw new CalorieException(HttpStatus.BAD_GATEWAY, "Could not understand the AI answer. Please try again.");
        }
        try {
            CalorieEstimateResponse result = objectMapper.readValue(json, CalorieEstimateResponse.class);
            if (result.foodDetected() && result.calories() == null) {
                throw new CalorieException(HttpStatus.BAD_GATEWAY, "The AI answer had no calorie number. Please try again.");
            }
            return result;
        } catch (CalorieException e) {
            throw e;
        } catch (Exception e) {
            log.error("[CohereCalorieService] Could not parse the model answer: {}", e.toString());
            throw new CalorieException(HttpStatus.BAD_GATEWAY, "Could not understand the AI answer. Please try again.");
        }
    }

    /** Takes the text between the first '{' and the last '}', which also strips ``` fences. */
    private String extractJsonObject(String text) {
        if (text == null) return null;
        int start = text.indexOf('{');
        int end = text.lastIndexOf('}');
        if (start < 0 || end <= start) return null;
        return text.substring(start, end + 1);
    }

    /** Error that carries the HTTP status and a message that is safe to show to the user. */
    public static class CalorieException extends RuntimeException {
        private final HttpStatus status;

        public CalorieException(HttpStatus status, String message) {
            super(message);
            this.status = status;
        }

        public HttpStatus getStatus() {
            return status;
        }
    }
}