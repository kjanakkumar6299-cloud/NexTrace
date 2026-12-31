
package com.memoryverse.quiz.dto;

import java.util.List;

public class QuizAnswerResponse {

    private int score;
    private int total;
    private double percentage;
    private List<ResultItem> results;

    public QuizAnswerResponse(
            int score,
            int total,
            double percentage,
            List<ResultItem> results
    ) {
        this.score = score;
        this.total = total;
        this.percentage = percentage;
        this.results = results;
    }

    public int getScore() {
        return score;
    }

    public int getTotal() {
        return total;
    }

    public double getPercentage() {
        return percentage;
    }

    public List<ResultItem> getResults() {
        return results;
    }

    public static class ResultItem {

        private Long questionId;
        private String selectedOption;
        private String correctOption;
        private boolean correct;
        private String explanation;

        public ResultItem(
                Long questionId,
                String selectedOption,
                String correctOption,
                boolean correct,
                String explanation
        ) {
            this.questionId = questionId;
            this.selectedOption = selectedOption;
            this.correctOption = correctOption;
            this.correct = correct;
            this.explanation = explanation;
        }

        public Long getQuestionId() {
            return questionId;
        }

        public String getSelectedOption() {
            return selectedOption;
        }

        public String getCorrectOption() {
            return correctOption;
        }

        public boolean isCorrect() {
            return correct;
        }

        public String getExplanation() {
            return explanation;
        }
    }
}
