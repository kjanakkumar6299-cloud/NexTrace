
package com.memoryverse.controller.algox;

import com.memoryverse.entity.algox.ImportedProblem;
import com.memoryverse.service.algox.DatasetImportService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/algox/import")
@CrossOrigin(origins = "*")
public class DatasetImportController {

    private final DatasetImportService importService;

    public DatasetImportController(
            DatasetImportService importService) {
        this.importService = importService;
    }

    // Import questions from dataset
    @PostMapping
    public ResponseEntity<Map<String, Object>> importQuestions(
            @RequestBody List<ImportedProblem> problems) {

        if (problems == null || problems.isEmpty()) {
            return ResponseEntity.badRequest().body(
                    Map.of(
                            "success", false,
                            "message", "No questions received"
                    )
            );
        }

        if (problems.size() > 1000) {
            return ResponseEntity.badRequest().body(
                    Map.of(
                            "success", false,
                            "message", "Maximum 1000 questions per request"
                    )
            );
        }

        Map<String, Object> result =
                importService.importProblems(problems);

        return ResponseEntity.ok(result);
    }

    // Get import statistics
    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> getStats() {

        Map<String, Object> stats = Map.of(
                "totalQuestions",
                importService.getTotalQuestions(),

                "easy",
                importService.getEasyQuestions(),

                "medium",
                importService.getMediumQuestions(),

                "hard",
                importService.getHardQuestions()
        );

        return ResponseEntity.ok(stats);
    }
}
