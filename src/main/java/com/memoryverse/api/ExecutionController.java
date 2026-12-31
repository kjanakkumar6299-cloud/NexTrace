
package com.memoryverse.api;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;

@RestController
@RequestMapping("/api/execute")
public class ExecutionController {

    private final String pistonUrl = System.getenv()
            .getOrDefault("PISTON_URL", "http://localhost:2000")
            .replaceAll("/+$", "");

    private final HttpClient httpClient = HttpClient.newBuilder()
            .version(HttpClient.Version.HTTP_1_1)
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    private final ObjectMapper mapper = new ObjectMapper();

    private static final Map<String, String> FILE_NAMES = Map.of(
            "python", "main.py",
            "java", "Main.java",
            "c", "main.c",
            "cpp", "main.cpp",
            "javascript", "main.js",
            "typescript", "main.ts"
    );

    private ResponseEntity<?> pistonError(
            String message, int status, String details) {

        return ResponseEntity.status(HttpStatus.BAD_GATEWAY).body(
                Map.of(
                        "error", message,
                        "pistonStatus", status,
                        "details", details == null ? "" : details
                )
        );
    }

    private HttpResponse<String> sendGet(String path)
            throws IOException, InterruptedException {

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(pistonUrl + path))
                .timeout(Duration.ofSeconds(15))
                .header("Accept", "application/json")
                .GET()
                .build();

        return httpClient.send(
                request, HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> sendPost(
            String path, Object payload)
            throws IOException, InterruptedException {

        String json = mapper.writeValueAsString(payload);

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(pistonUrl + path))
                .timeout(Duration.ofSeconds(30))
                .header("Content-Type", "application/json")
                .header("Accept", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json))
                .build();

        return httpClient.send(
                request, HttpResponse.BodyHandlers.ofString());
    }

    @GetMapping("/languages")
    public ResponseEntity<?> languages() {
        try {
            HttpResponse<String> response =
                    sendGet("/api/v2/runtimes");

            System.out.println(
                    "PISTON RUNTIMES STATUS = " + response.statusCode());
            System.out.println("PISTON URL = " + pistonUrl);
            System.out.println("PISTON RUNTIMES BODY = " + response.body());

            if (response.statusCode() != 200) {
                return pistonError(
                        "Could not load Piston runtimes.",
                        response.statusCode(),
                        response.body());
            }

            List<Map<String, Object>> runtimes =
                    mapper.readValue(
                            response.body(),
                            new TypeReference<>() {});

            return ResponseEntity.ok(Map.of(
                    "runner", "Piston",
                    "languages", runtimes,
                    "pistonUrl", pistonUrl
            ));

        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            return pistonError(
                    "Piston request was interrupted.", 0, ex.getMessage());

        } catch (Exception ex) {
            ex.printStackTrace();
            return pistonError(
                    "Could not connect to Piston.", 0, ex.getMessage());
        }
    }

    @PostMapping
    public ResponseEntity<?> execute(
            @RequestBody Map<String, Object> body) {

        String lang = String.valueOf(
                        body.getOrDefault("language", "python"))
                .trim()
                .toLowerCase(Locale.ROOT);

        String code = String.valueOf(
                body.getOrDefault("code", ""));

        String stdin = String.valueOf(
                body.getOrDefault("stdin", ""));

        if (code.isBlank()) {
            return ResponseEntity.badRequest().body(
                    Map.of("error", "Code cannot be empty."));
        }

        String fileName = FILE_NAMES.get(lang);

        if (fileName == null) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Unsupported language: " + lang,
                    "supportedLanguages", FILE_NAMES.keySet()
            ));
        }

        try {
            HttpResponse<String> runtimeResponse =
                    sendGet("/api/v2/runtimes");

            if (runtimeResponse.statusCode() != 200) {
                return pistonError(
                        "Could not load Piston runtimes.",
                        runtimeResponse.statusCode(),
                        runtimeResponse.body());
            }

            List<Map<String, Object>> runtimes =
                    mapper.readValue(
                            runtimeResponse.body(),
                            new TypeReference<>() {});

            String pistonLanguage =
                    lang.equals("cpp") ? "c++" : lang;

            Map<String, Object> selected = runtimes.stream()
                    .filter(runtime -> {
                        String runtimeLang =
                                String.valueOf(runtime.get("language"));

                        Object aliases = runtime.get("aliases");

                        boolean aliasMatch =
                                aliases instanceof List<?> list
                                        && list.stream().anyMatch(alias ->
                                        String.valueOf(alias)
                                                .equalsIgnoreCase(lang));

                        return runtimeLang.equalsIgnoreCase(pistonLanguage)
                                || aliasMatch;
                    })
                    .findFirst()
                    .orElse(null);

            if (selected == null) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Runtime is not installed in Piston.",
                        "language", lang,
                        "availableRuntimes", runtimes
                ));
            }

            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("language", selected.get("language"));
            payload.put("version", selected.get("version"));
            payload.put("files", List.of(Map.of(
                    "name", fileName,
                    "content", code
            )));
            payload.put("stdin", stdin);
            payload.put("args", List.of());

            System.out.println(
                    "PISTON URL = " + pistonUrl + "/api/v2/execute");
            System.out.println(
                    "PISTON REQUEST = " + mapper.writeValueAsString(payload));

            HttpResponse<String> response =
                    sendPost("/api/v2/execute", payload);

            System.out.println(
                    "PISTON EXECUTE STATUS = " + response.statusCode());
            System.out.println(
                    "PISTON EXECUTE RESPONSE = " + response.body());

            if (response.statusCode() < 200
                    || response.statusCode() >= 300) {
                return pistonError(
                        "Piston rejected the execution request.",
                        response.statusCode(),
                        response.body());
            }

            Object result = mapper.readValue(
                    response.body(), Object.class);

            return ResponseEntity.ok(result);

        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            return pistonError(
                    "Piston request was interrupted.", 0, ex.getMessage());

        } catch (Exception ex) {
            ex.printStackTrace();
            return pistonError(
                    "Could not communicate with Piston.",
                    0,
                    ex.getMessage());
        }
    }
}
