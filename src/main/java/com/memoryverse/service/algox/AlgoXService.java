
package com.memoryverse.service.algox;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
public class AlgoXService {

    @Value("${piston.base-url:http://localhost:2000}")
    private String pistonUrl;

    private final RestTemplate restTemplate = new RestTemplate();

    public Map<String, Object> execute(
            String language, String code, String stdin) {

        String pistonLanguage;
        String version;
        String fileName;

        switch (language.toLowerCase()) {

            case "java":
                pistonLanguage = "java";
                version = "15.0.2";
                fileName = "Main.java";
                break;

            case "python":
                pistonLanguage = "python";
                version = "3.12.0";
                fileName = "main.py";
                break;

            case "cpp":
            case "c++":
                pistonLanguage = "c++";
                version = "10.2.0";
                fileName = "main.cpp";
                break;

            case "javascript":
                pistonLanguage = "javascript";
                version = "20.11.1";
                fileName = "main.js";
                break;

            default:
                throw new IllegalArgumentException(
                        "Unsupported language: " + language);
        }

        Map<String, Object> file = new HashMap<>();
        file.put("name", fileName);
        file.put("content", code);

        List<Map<String, Object>> files = new ArrayList<>();
        files.add(file);

        Map<String, Object> payload = new HashMap<>();
        payload.put("language", pistonLanguage);
        payload.put("version", version);
        payload.put("files", files);
        payload.put("stdin", stdin == null ? "" : stdin);

        Map response = restTemplate.postForObject(
                pistonUrl + "/api/v2/execute",
                payload,
                Map.class
        );

        return response;
    }
}
