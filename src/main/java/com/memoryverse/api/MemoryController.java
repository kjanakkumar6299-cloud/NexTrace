package com.memoryverse.api;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/memory")
@CrossOrigin
public class MemoryController {

    private static final Pattern STUDENT_PATTERN = Pattern.compile(
            "^(?:Student\\s+)?([A-Za-z_$][\\w$]*)\\s*=\\s*new\\s+Student\\s*\\(\\s*\"([^\"]*)\"\\s*,\\s*(-?\\d+)\\s*\\)\\s*;?$"
    );

    private static final Pattern JAVA_ARRAY_PATTERN = Pattern.compile(
            "^(?:(?:int|long|double|float|String|char|boolean)\\s*\\[\\s*\\]\\s+)?([A-Za-z_$][\\w$]*)\\s*=\\s*\\{([^}]*)\\}\\s*;?$"
    );

    private static final Pattern SCRIPT_ARRAY_PATTERN = Pattern.compile(
            "^(?:(?:const|let|var)\\s+)?([A-Za-z_$][\\w$]*)\\s*=\\s*\\[([^\\]]*)\\]\\s*;?$"
    );

    private static final Pattern DECLARATION_PATTERN = Pattern.compile(
            "^(?:(?:public|private|protected|static|final|const|let|var|int|long|short|byte|double|float|boolean|bool|String|char|auto|Integer|Object|Student)\\s+)*([A-Za-z_$][\\w$]*)\\s*=\\s*(.+?)\\s*;?$"
    );

    @GetMapping("/health")
    public Map<String, Object> health() {
        return Map.of(
                "status", "ok",
                "application", "MemoryVerse",
                "mode", "estimated-educational-trace"
        );
    }

    @PostMapping("/trace")
    public Map<String, Object> trace(
            @RequestBody Map<String, Object> request) {

        String code = String.valueOf(
                request.getOrDefault("code", "")
        );

        String language = String.valueOf(
                request.getOrDefault("language", "java")
        ).toLowerCase(Locale.ROOT);

        if (code.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please enter code."
            );
        }

        Set<String> supported = Set.of(
                "java", "python", "c", "cpp", "javascript",
                "typescript", "go", "rust", "php", "ruby", "bash"
        );

        if (!supported.contains(language)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unsupported language: " + language
            );
        }

        return buildEstimatedTrace(code, language);
    }

    /*
     * Educational source-based trace.
     * This is NOT actual JVM/native runtime memory inspection.
     */
    private Map<String, Object> buildEstimatedTrace(
            String code, String language) {

        String[] lines = code.split("\\R", -1);

        Map<String, Object> variables = new LinkedHashMap<>();
        Map<String, Map<String, Object>> heap = new LinkedHashMap<>();
        List<Map<String, Object>> steps = new ArrayList<>();

        int[] nextAddress = {0x1020};

        for (int i = 0; i < lines.length; i++) {
            String line = lines[i].trim();

            if (line.isBlank()
                    || line.startsWith("//")
                    || line.startsWith("#")
                    || line.startsWith("/*")
                    || line.startsWith("*")
                    || line.equals("{")
                    || line.equals("}")
                    || line.equals("};")) {
                continue;
            }

            boolean changed = false;
            String change = "Statement reached; full runtime state unavailable";

            // 1. Student object: Student s1 = new Student("Aman", 21);
            Matcher studentMatcher = STUDENT_PATTERN.matcher(line);

            if (studentMatcher.matches()) {
                String variableName = studentMatcher.group(1);
                String studentName = studentMatcher.group(2);
                int studentAge = Integer.parseInt(studentMatcher.group(3));

                variables.put(variableName, "Student reference");

                Map<String, Object> fields = new LinkedHashMap<>();
                fields.put("name", studentName);
                fields.put("age", studentAge);

                Map<String, Object> studentObject = new LinkedHashMap<>();
                studentObject.put("id", variableName);
                studentObject.put("name", variableName);
                studentObject.put("type", "Student");
                studentObject.put(
                        "address",
                        String.format("0x%04X", nextAddress[0])
                );
                studentObject.put("fields", fields);
                studentObject.put("sizeBytesEstimated", 24);

                nextAddress[0] += 0x20;
                heap.put(variableName, studentObject);

                changed = true;
                change = "Student object estimated: name="
                        + studentName + ", age=" + studentAge;
            }

            // 2. Java array: int[] scores = {85, 90, 75};
            if (!changed) {
                Matcher arrayMatcher = JAVA_ARRAY_PATTERN.matcher(line);

                if (arrayMatcher.matches()) {
                    String variableName = arrayMatcher.group(1);
                    String content = arrayMatcher.group(2);

                    List<Object> values = parseArrayValues(content, variables);

                    variables.put(variableName, new ArrayList<>(values));

                    Map<String, Object> fields = new LinkedHashMap<>();
                    fields.put("length", values.size());

                    for (int n = 0; n < values.size(); n++) {
                        fields.put("[" + n + "]", values.get(n));
                    }

                    fields.put("values", new ArrayList<>(values));

                    Map<String, Object> arrayObject = new LinkedHashMap<>();
                    arrayObject.put("id", variableName);
                    arrayObject.put("name", variableName);
                    arrayObject.put("type", "Array");
                    arrayObject.put(
                            "address",
                            String.format("0x%04X", nextAddress[0])
                    );
                    arrayObject.put("fields", fields);
                    arrayObject.put(
                            "sizeBytesEstimated",
                            16 + values.size() * 4
                    );

                    nextAddress[0] += 0x20;
                    heap.put(variableName, arrayObject);

                    changed = true;
                    change = "Array estimated with " + values.size() + " elements";
                }
            }

            // 3. Script-style array: let scores = [85, 90, 75];
            if (!changed) {
                Matcher arrayMatcher = SCRIPT_ARRAY_PATTERN.matcher(line);

                if (arrayMatcher.matches()) {
                    String variableName = arrayMatcher.group(1);
                    String content = arrayMatcher.group(2);

                    List<Object> values = parseArrayValues(content, variables);

                    variables.put(variableName, new ArrayList<>(values));

                    Map<String, Object> fields = new LinkedHashMap<>();
                    fields.put("length", values.size());

                    for (int n = 0; n < values.size(); n++) {
                        fields.put("[" + n + "]", values.get(n));
                    }

                    fields.put("values", new ArrayList<>(values));

                    Map<String, Object> arrayObject = new LinkedHashMap<>();
                    arrayObject.put("id", variableName);
                    arrayObject.put("name", variableName);
                    arrayObject.put("type", "Array");
                    arrayObject.put(
                            "address",
                            String.format("0x%04X", nextAddress[0])
                    );
                    arrayObject.put("fields", fields);
                    arrayObject.put(
                            "sizeBytesEstimated",
                            16 + values.size() * 4
                    );

                    nextAddress[0] += 0x20;
                    heap.put(variableName, arrayObject);

                    changed = true;
                    change = "Array estimated with " + values.size() + " elements";
                }
            }

            // 4. Basic variables and String values
            if (!changed) {
                Matcher declarationMatcher =
                        DECLARATION_PATTERN.matcher(line);

                if (declarationMatcher.matches()
                        && !line.contains("==")
                        && !line.contains("!=")
                        && !line.contains(">=")
                        && !line.contains("<=")
                        && !line.contains("=>")) {

                    String variableName = declarationMatcher.group(1);
                    String expression = declarationMatcher.group(2).trim();

                    Object value = parseValue(expression, variables);

                    if (value != Unknown.VALUE) {
                        variables.put(variableName, value);
                        changed = true;
                        change = "Variable updated: " + variableName;

                        // Create a String object for quoted text.
                        if (value instanceof String
                                && isQuoted(expression)) {

                            String text = (String) value;

                            Map<String, Object> fields = new LinkedHashMap<>();
                            fields.put("value", text);
                            fields.put("length", text.length());

                            Map<String, Object> stringObject = new LinkedHashMap<>();
                            stringObject.put("id", variableName);
                            stringObject.put("name", variableName);
                            stringObject.put("type", "String");
                            stringObject.put(
                                    "address",
                                    String.format("0x%04X", nextAddress[0])
                            );
                            stringObject.put("fields", fields);
                            stringObject.put(
                                    "sizeBytesEstimated",
                                    24 + text.length() * 2
                            );

                            nextAddress[0] += 0x20;
                            heap.put(variableName, stringObject);
                        }
                    }
                }
            }

            addStep(
                    steps,
                    variables,
                    heap,
                    i + 1,
                    line,
                    change
            );
        }

        addStep(
                steps,
                variables,
                heap,
                Math.max(1, lines.length),
                "Program finished",
                "Educational trace completed"
        );

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("steps", steps);
        response.put("mode", "estimated-educational-trace");
        response.put("estimatedMemory", true);
        response.put("language", language);
        response.put(
                "message",
                "Source-based educational estimate, not actual runtime heap measurement."
        );

        return response;
    }

    private List<Object> parseArrayValues(
            String content, Map<String, Object> variables) {

        List<Object> values = new ArrayList<>();

        if (content == null || content.isBlank()) {
            return values;
        }

        for (String part : content.split(",")) {
            Object value = parseValue(part.trim(), variables);
            values.add(value == Unknown.VALUE ? part.trim() : value);
        }

        return values;
    }

    private boolean isQuoted(String expression) {
        String value = expression.trim();

        return value.length() >= 2
                && ((value.startsWith("\"") && value.endsWith("\""))
                || (value.startsWith("'") && value.endsWith("'")));
    }

    private Object parseValue(
            String expression, Map<String, Object> variables) {

        String value = expression
                .replaceAll(";+$", "")
                .trim();

        if (variables.containsKey(value)) {
            return variables.get(value);
        }

        if (value.matches("-?\\d+")) {
            try {
                return Integer.parseInt(value);
            } catch (NumberFormatException ignored) {
                return Unknown.VALUE;
            }
        }

        if (value.matches("-?\\d+\\.\\d+")) {
            try {
                return Double.parseDouble(value);
            } catch (NumberFormatException ignored) {
                return Unknown.VALUE;
            }
        }

        if (value.equals("true") || value.equals("false")) {
            return Boolean.parseBoolean(value);
        }

        if (isQuoted(value)) {
            return value.substring(1, value.length() - 1);
        }

        Matcher addition = Pattern.compile(
                "^([\\w$]+|-?\\d+)\\s*\\+\\s*([\\w$]+|-?\\d+)$"
        ).matcher(value);

        if (addition.matches()) {
            Object left = parseValue(addition.group(1), variables);
            Object right = parseValue(addition.group(2), variables);

            if (left instanceof Number a && right instanceof Number b) {
                if (a instanceof Integer && b instanceof Integer) {
                    return a.intValue() + b.intValue();
                }

                return a.doubleValue() + b.doubleValue();
            }

            if (left != Unknown.VALUE && right != Unknown.VALUE) {
                return String.valueOf(left) + right;
            }
        }

        return Unknown.VALUE;
    }

    private void addStep(
            List<Map<String, Object>> steps,
            Map<String, Object> variables,
            Map<String, Map<String, Object>> heap,
            int line,
            String statement,
            String change) {

        Map<String, Object> step = new LinkedHashMap<>();

        step.put("index", steps.size());
        step.put("line", line);
        step.put("statement", statement);
        step.put("variables", new LinkedHashMap<>(variables));

        List<Map<String, Object>> objects = new ArrayList<>();

        for (Map<String, Object> object : heap.values()) {
            Map<String, Object> copy = new LinkedHashMap<>(object);

            Object rawFields = object.get("fields");
            Map<String, Object> fields = new LinkedHashMap<>();

            if (rawFields instanceof Map<?, ?> map) {
                map.forEach((key, value) ->
                        fields.put(String.valueOf(key), value)
                );
            }

            copy.put("fields", fields);
            objects.add(copy);
        }

        step.put("objects", objects);
        step.put("objectCount", objects.size());

        int heapBytes = 0;

        for (Map<String, Object> object : objects) {
            Object size = object.get("sizeBytesEstimated");

            if (size instanceof Number number) {
                heapBytes += number.intValue();
            }
        }

        // Source-based estimate only; these are not live JVM measurements.
        step.put("heapBytes", heapBytes);
        step.put("heapCommittedBytes", null);
        step.put("heapMaxBytes", null);
        step.put("estimatedMemory", true);
        step.put("memoryMode", "estimated-educational-trace");
        step.put("memoryChange", change);

        steps.add(step);
    }

    private enum Unknown {
        VALUE
    }
}
