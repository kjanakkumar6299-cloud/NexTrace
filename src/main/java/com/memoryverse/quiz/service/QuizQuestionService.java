
package com.memoryverse.quiz.service;

import com.memoryverse.quiz.dto.QuizAnswerRequest;
import com.memoryverse.quiz.dto.QuizAnswerResponse;
import com.memoryverse.quiz.dto.QuizQuestionResponse;
import com.memoryverse.quiz.entity.QuizQuestion;
import com.memoryverse.quiz.repository.QuizQuestionRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class QuizQuestionService {

    private final QuizQuestionRepository repository;

    public QuizQuestionService(QuizQuestionRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<QuizQuestionResponse> getQuestions(
            String language,
            String difficulty,
            int limit
    ) {
        if (limit < 1 || limit > 50) {
            throw new IllegalArgumentException(
                    "Limit must be between 1 and 50"
            );
        }

        List<QuizQuestion> questions;

        if (language == null || language.isBlank()) {
            questions = repository.findAll();
        } else if (difficulty == null || difficulty.isBlank()) {
            questions = repository.findByLanguageIgnoreCase(language);
        } else {
            questions = repository
                    .findByLanguageIgnoreCaseAndDifficultyIgnoreCase(
                            language,
                            difficulty
                    );
        }

        Collections.shuffle(questions);

        return questions.stream()
                .limit(limit)
                .map(QuizQuestionResponse::new)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public QuizAnswerResponse submitAnswers(
            QuizAnswerRequest request
    ) {
        if (request == null
                || request.getAnswers() == null
                || request.getAnswers().isEmpty()) {
            throw new IllegalArgumentException(
                    "Please submit at least one answer"
            );
        }

        List<QuizAnswerRequest.AnswerItem> answers =
                request.getAnswers();

        if (answers.size() > 50) {
            throw new IllegalArgumentException(
                    "Maximum 50 answers are allowed"
            );
        }

        List<Long> questionIds = answers.stream()
                .map(QuizAnswerRequest.AnswerItem::getQuestionId)
                .collect(Collectors.toList());

        if (questionIds.contains(null)) {
            throw new IllegalArgumentException(
                    "Question ID is required"
            );
        }

        if (questionIds.stream().distinct().count()
                != questionIds.size()) {
            throw new IllegalArgumentException(
                    "Duplicate question IDs are not allowed"
            );
        }

        Map<Long, QuizQuestion> questionMap =
                repository.findAllById(questionIds)
                        .stream()
                        .collect(Collectors.toMap(
                                QuizQuestion::getId,
                                Function.identity()
                        ));

        if (questionMap.size() != questionIds.size()) {
            throw new IllegalArgumentException(
                    "One or more questions were not found"
            );
        }

        int score = 0;

        List<QuizAnswerResponse.ResultItem> results =
                new ArrayList<>();

        for (QuizAnswerRequest.AnswerItem answer : answers) {

            QuizQuestion question =
                    questionMap.get(answer.getQuestionId());

            String selected = answer.getSelectedOption();

            if (selected == null || selected.isBlank()) {
                selected = "";
            } else {
                selected = selected.trim()
                        .toUpperCase(Locale.ROOT);
            }

            if (!selected.isEmpty()
                    && !List.of("A", "B", "C", "D")
                    .contains(selected)) {
                throw new IllegalArgumentException(
                        "Selected option must be A, B, C or D"
                );
            }

            boolean correct = selected.equalsIgnoreCase(
                    question.getCorrectOption()
            );

            if (correct) {
                score++;
            }

            results.add(
                    new QuizAnswerResponse.ResultItem(
                            question.getId(),
                            selected,
                            question.getCorrectOption(),
                            correct,
                            question.getExplanation()
                    )
            );
        }

        int total = answers.size();

        double percentage = total == 0
                ? 0
                : Math.round((score * 100.0 / total) * 100.0)
                / 100.0;

        return new QuizAnswerResponse(
                score,
                total,
                percentage,
                results
        );
    }
}
