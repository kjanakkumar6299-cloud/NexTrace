
package com.memoryverse.quiz.dto;

import com.memoryverse.quiz.entity.QuizQuestion;

public class QuizQuestionResponse {

    private Long id;
    private String language;
    private String difficulty;
    private String question;

    private String optionA;
    private String optionB;
    private String optionC;
    private String optionD;

    public QuizQuestionResponse(QuizQuestion q) {
        this.id = q.getId();
        this.language = q.getLanguage();
        this.difficulty = q.getDifficulty();
        this.question = q.getQuestion();

        this.optionA = q.getOptionA();
        this.optionB = q.getOptionB();
        this.optionC = q.getOptionC();
        this.optionD = q.getOptionD();
    }

    public Long getId() {
        return id;
    }

    public String getLanguage() {
        return language;
    }

    public String getDifficulty() {
        return difficulty;
    }

    public String getQuestion() {
        return question;
    }

    public String getOptionA() {
        return optionA;
    }

    public String getOptionB() {
        return optionB;
    }

    public String getOptionC() {
        return optionC;
    }

    public String getOptionD() {
        return optionD;
    }
}
