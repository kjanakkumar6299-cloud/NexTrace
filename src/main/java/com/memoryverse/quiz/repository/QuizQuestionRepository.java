
package com.memoryverse.quiz.repository;

import com.memoryverse.quiz.entity.QuizQuestion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface QuizQuestionRepository
        extends JpaRepository<QuizQuestion, Long> {

    List<QuizQuestion> findByLanguageIgnoreCaseAndDifficultyIgnoreCase(
            String language,
            String difficulty
    );

    List<QuizQuestion> findByLanguageIgnoreCase(
            String language
    );

}
