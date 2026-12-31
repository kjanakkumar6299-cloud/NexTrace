
package com.memoryverse.controller.algox;

import com.memoryverse.entity.algox.ImportedProblem;
import com.memoryverse.repository.algox.ImportedProblemRepository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/algox/problems")
@CrossOrigin
public class ImportedProblemController {

    private final ImportedProblemRepository repository;

    public ImportedProblemController(
            ImportedProblemRepository repository) {
        this.repository = repository;
    }

    // Get all problems with pagination and filters
    @GetMapping
    public ResponseEntity<Page<ImportedProblem>> getProblems(

            @RequestParam(defaultValue = "") String search,
            @RequestParam(defaultValue = "All") String difficulty,
            @RequestParam(defaultValue = "All") String topic,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        if (page < 0 || size < 1 || size > 100) {
            return ResponseEntity.badRequest().build();
        }

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by(Sort.Direction.ASC, "id")
        );

        Page<ImportedProblem> problems =
                repository.searchProblems(
                        search.trim(),
                        difficulty.trim(),
                        topic.trim(),
                        pageable
                );

        return ResponseEntity.ok(problems);
    }

    // Get one problem by ID
    @GetMapping("/{id}")
    public ResponseEntity<?> getProblem(@PathVariable Long id) {

        return repository.findById(id)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // Get question statistics
    @GetMapping("/stats")
    public ResponseEntity<Map<String, Long>> getStats() {

        return ResponseEntity.ok(Map.of(
                "total", repository.count(),
                "easy", repository.countByDifficultyIgnoreCase("Easy"),
                "medium", repository.countByDifficultyIgnoreCase("Medium"),
                "hard", repository.countByDifficultyIgnoreCase("Hard")
        ));
    }
}
