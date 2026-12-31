
package com.memoryverse.controller.algox;

import com.memoryverse.service.algox.AlgoXService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/algox")
@CrossOrigin
public class AlgoXController {

    private final AlgoXService algoXService;

    public AlgoXController(AlgoXService algoXService) {
        this.algoXService = algoXService;
    }

    @PostMapping("/execute")
    public ResponseEntity<?> execute(
            @RequestBody Map<String, String> request) {

        try {
            String language = request.get("language");
            String code = request.get("code");
            String stdin = request.getOrDefault("stdin", "");

            if (language == null || code == null || code.isBlank()) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "Language and code are required"));
            }

            return ResponseEntity.ok(
                    algoXService.execute(language, code, stdin)
            );

        } catch (Exception e) {
            return ResponseEntity.internalServerError()
                    .body(Map.of("error", e.getMessage() == null
                            ? "Code execution failed" : e.getMessage()));
        }
    }
}
