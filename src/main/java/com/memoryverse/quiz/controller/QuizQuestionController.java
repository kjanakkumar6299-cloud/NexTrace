
package com.memoryverse.quiz.controller;

import com.memoryverse.quiz.dto.QuizAnswerRequest;
import com.memoryverse.quiz.dto.QuizAnswerResponse;
import com.memoryverse.quiz.dto.QuizQuestionResponse;
import com.memoryverse.quiz.service.QuizQuestionService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/quiz")
@CrossOrigin
public class QuizQuestionController {

    private final QuizQuestionService service;

    public QuizQuestionController(QuizQuestionService service) {
        this.service = service;
    }

    @GetMapping("/questions")
    public ResponseEntity<?> getQuestions(
            @RequestParam(required = false) String language,
            @RequestParam(required = false) String difficulty,
            @RequestParam(defaultValue = "10") int limit
    ) {
        try {
            List<QuizQuestionResponse> questions =
                    service.getQuestions(
                            language,
                            difficulty,
                            limit
                    );

            return ResponseEntity.ok(questions);

        } catch (IllegalArgumentException e) {
            return ResponseEntity
                    .badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/submit")
    public ResponseEntity<?> submitAnswers(
            @RequestBody QuizAnswerRequest request
    ) {
        try {
            QuizAnswerResponse result =
                    service.submitAnswers(request);

            return ResponseEntity.ok(result);

        } catch (IllegalArgumentException e) {
            return ResponseEntity
                    .badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }
}
