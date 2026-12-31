
package com.memoryverse.controller.algox;

import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.client.RestTemplate;

@RestController
@RequestMapping("/api/piston")
public class PistonExecutionController {

    private static final String PISTON_URL =
            "http://localhost:2000/api/v2";

    private final RestTemplate restTemplate =
            new RestTemplate();


    // =================================
    // GET ALL AVAILABLE RUNTIMES
    // =================================

    @GetMapping("/runtimes")
    public ResponseEntity<String> getRuntimes() {

        try {

            ResponseEntity<String> response =
                    restTemplate.getForEntity(
                            PISTON_URL + "/runtimes",
                            String.class
                    );

            return ResponseEntity
                    .status(response.getStatusCode())
                    .body(response.getBody());

        } catch (Exception e) {

            return ResponseEntity
                    .status(HttpStatus.BAD_GATEWAY)
                    .body("{\"message\":\"Piston runtime service unavailable\"}");

        }

    }


    // =================================
    // EXECUTE PROGRAM
    // =================================

    @PostMapping("/execute")
    public ResponseEntity<String> executeCode(
            @RequestBody String requestBody) {

        HttpHeaders headers = new HttpHeaders();

        headers.setContentType(
                MediaType.APPLICATION_JSON
        );

        HttpEntity<String> request =
                new HttpEntity<>(requestBody, headers);

        try {

            ResponseEntity<String> response =
                    restTemplate.postForEntity(
                            PISTON_URL + "/execute",
                            request,
                            String.class
                    );

            return ResponseEntity
                    .status(response.getStatusCode())
                    .body(response.getBody());

        } catch (RestClientResponseException e) {

            return ResponseEntity
                    .status(e.getStatusCode())
                    .body(e.getResponseBodyAsString());

        } catch (Exception e) {

            return ResponseEntity
                    .status(HttpStatus.BAD_GATEWAY)
                    .body("{\"message\":\"Piston execution failed. Check Docker connection.\"}");

        }

    }

}
