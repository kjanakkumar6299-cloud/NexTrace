
package com.memoryverse.auth;

import java.util.LinkedHashMap;
import java.util.Map;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    // ================= REGISTER =================

    @PostMapping("/register")
    public ResponseEntity<Map<String, Object>> register(
            @RequestBody RegisterRequest request) {

        try {
            String message = authService.register(request);

            return ResponseEntity.ok(
                    response(true, message, null, null));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(
                    response(false, e.getMessage(), null, null));

        } catch (Exception e) {
            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(response(
                            false,
                            "Registration failed. Please try again.",
                            null,
                            null));
        }
    }

    // ================= LOGIN =================

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(
            @RequestBody LoginRequest request,
            HttpServletRequest httpRequest) {

        try {
            AuthService.LoginResult result =
                    authService.login(request);

            if (!result.success()) {
                return ResponseEntity
                        .status(HttpStatus.UNAUTHORIZED)
                        .body(response(
                                false,
                                result.message(),
                                null,
                                null));
            }

            // Invalidate old session
            HttpSession oldSession =
                    httpRequest.getSession(false);

            if (oldSession != null) {
                oldSession.invalidate();
            }

            // Create fresh session
            HttpSession session =
                    httpRequest.getSession(true);

            session.setAttribute(
                    "USER_EMAIL",
                    result.email());

            session.setAttribute(
                    "USER_FULL_NAME",
                    result.fullName());

            session.setAttribute(
                    "USER_ROLE",
                    result.role());

            // Send role to frontend
            Map<String, Object> loginResponse = response(
                    true,
                    result.message(),
                    result.fullName(),
                    result.email());

            loginResponse.put("role", result.role());

            return ResponseEntity.ok(loginResponse);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(
                    response(false, e.getMessage(), null, null));

        } catch (Exception e) {
            e.printStackTrace();

            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(response(
                            false,
                            "Login failed because of a server error.",
                            null,
                            null));
        }
    }

    // ================= CURRENT SESSION =================

    @GetMapping("/session")
    public ResponseEntity<Map<String, Object>> currentSession(
            HttpServletRequest httpRequest) {

        HttpSession session =
                httpRequest.getSession(false);

        if (session == null) {
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body(response(
                            false,
                            "You are not logged in.",
                            null,
                            null));
        }

        String email =
                (String) session.getAttribute("USER_EMAIL");

        String fullName =
                (String) session.getAttribute("USER_FULL_NAME");

        String role =
                (String) session.getAttribute("USER_ROLE");

        if (email == null || role == null) {
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body(response(
                            false,
                            "You are not logged in.",
                            null,
                            null));
        }

        Map<String, Object> sessionResponse = response(
                true,
                "Session is active.",
                fullName,
                email);

        sessionResponse.put("role", role);

        return ResponseEntity.ok(sessionResponse);
    }

    // ================= LOGOUT =================

    @PostMapping("/logout")
    public ResponseEntity<Map<String, Object>> logout(
            HttpServletRequest httpRequest) {

        HttpSession session =
                httpRequest.getSession(false);

        if (session != null) {
            session.invalidate();
        }

        return ResponseEntity.ok(
                response(
                        true,
                        "Logout successful.",
                        null,
                        null));
    }

    // ================= FORGOT PASSWORD =================

    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, Object>> forgotPassword(
            @RequestBody ForgotPasswordRequest request) {

        try {
            String message =
                    authService.forgotPassword(request);

            return ResponseEntity.ok(
                    response(true, message, null, null));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(
                    response(false, e.getMessage(), null, null));

        } catch (Exception e) {
            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(response(
                            false,
                            "Unable to process the forgot-password request.",
                            null,
                            null));
        }
    }

    // ================= VERIFY OTP =================

    @PostMapping("/verify-otp")
    public ResponseEntity<Map<String, Object>> verifyOtp(
            @RequestBody VerifyOtpRequest request) {

        try {
            String token =
                    authService.verifyOtp(request);

            Map<String, Object> result = response(
                    true,
                    "OTP verified successfully.",
                    null,
                    null);

            result.put("token", token);

            return ResponseEntity.ok(result);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(
                    response(false, e.getMessage(), null, null));

        } catch (Exception e) {
            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(response(
                            false,
                            "Unable to verify OTP.",
                            null,
                            null));
        }
    }

    // ================= RESET PASSWORD =================

    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, Object>> resetPassword(
            @RequestBody ResetPasswordRequest request) {

        try {
            String message =
                    authService.resetPassword(request);

            return ResponseEntity.ok(
                    response(true, message, null, null));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(
                    response(false, e.getMessage(), null, null));

        } catch (Exception e) {
            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(response(
                            false,
                            "Unable to reset password.",
                            null,
                            null));
        }
    }

    // ================= COMMON RESPONSE =================

    private Map<String, Object> response(
            boolean success,
            String message,
            String fullName,
            String email) {

        Map<String, Object> result =
                new LinkedHashMap<>();

        result.put("success", success);
        result.put("message", message);

        if (fullName != null) {
            result.put("fullName", fullName);
        }

        if (email != null) {
            result.put("email", email);
        }

        return result;
    }
}
