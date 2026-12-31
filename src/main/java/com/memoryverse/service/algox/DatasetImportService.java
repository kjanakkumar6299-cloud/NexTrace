
package com.memoryverse.service.algox;

import com.memoryverse.entity.algox.ImportedProblem;
import com.memoryverse.repository.algox.ImportedProblemRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class DatasetImportService {

    private final ImportedProblemRepository repository;

    public DatasetImportService(
            ImportedProblemRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public Map<String, Object> importProblems(
            List<ImportedProblem> problems) {

        int imported = 0;
        int skipped = 0;

        List<ImportedProblem> batch = new ArrayList<>();

        for (ImportedProblem problem : problems) {

            if (problem == null
                    || problem.getExternalId() == null
                    || problem.getExternalId().isBlank()
                    || problem.getTitle() == null
                    || problem.getTitle().isBlank()) {
                skipped++;
                continue;
            }

            boolean exists = repository.existsByExternalId(
                    problem.getExternalId()
            );

            if (exists) {
                skipped++;
                continue;
            }

            problem.setSourceName(
                    problem.getSourceName() == null
                            ? "TACO"
                            : problem.getSourceName()
            );

            batch.add(problem);

            if (batch.size() >= 500) {
                repository.saveAll(batch);
                imported += batch.size();
                batch.clear();
            }
        }

        if (!batch.isEmpty()) {
            repository.saveAll(batch);
            imported += batch.size();
        }

        Map<String, Object> result = new HashMap<>();

        result.put("success", true);
        result.put("imported", imported);
        result.put("skipped", skipped);
        result.put("totalReceived", problems.size());
        result.put("message", "Question import completed");

        return result;
    }

    public long getTotalQuestions() {
        return repository.count();
    }

    public long getEasyQuestions() {
        return repository.countByDifficultyIgnoreCase("easy");
    }

    public long getMediumQuestions() {
        return repository.countByDifficultyIgnoreCase("medium");
    }

    public long getHardQuestions() {
        return repository.countByDifficultyIgnoreCase("hard");
    }
}
