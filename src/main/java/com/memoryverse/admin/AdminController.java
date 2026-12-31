package com.memoryverse.admin;

import com.memoryverse.auth.UserAccount;
import com.memoryverse.auth.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;
    private final UserRepository userRepository;

    public AdminController(
            AdminService adminService,
            UserRepository userRepository) {

        this.adminService = adminService;
        this.userRepository = userRepository;
    }

    // ================= ADMIN AUTHENTICATION =================

    private ResponseEntity<Map<String, Object>> checkAdmin(
            HttpServletRequest request) {

        HttpSession session = request.getSession(false);

        if (session == null) {
            return errorResponse(
                    HttpStatus.UNAUTHORIZED,
                    "Please login first."
            );
        }

        String email = (String) session.getAttribute("USER_EMAIL");

        if (email == null || email.isBlank()) {
            return errorResponse(
                    HttpStatus.UNAUTHORIZED,
                    "Login session not found."
            );
        }

        UserAccount user = userRepository
                .findByEmailIgnoreCase(email)
                .orElse(null);

        if (user == null) {
            return errorResponse(
                    HttpStatus.UNAUTHORIZED,
                    "User account not found."
            );
        }

        if (!"ADMIN".equalsIgnoreCase(user.getRole())) {
            return errorResponse(
                    HttpStatus.FORBIDDEN,
                    "Admin access required."
            );
        }

        return null;
    }

    // ================= DASHBOARD =================

    @GetMapping("/dashboard")
    public ResponseEntity<?> dashboard(
            HttpServletRequest request) {

        ResponseEntity<Map<String, Object>> denied =
                checkAdmin(request);

        if (denied != null) {
            return denied;
        }

        return ResponseEntity.ok(
                adminService.getDashboardData()
        );
    }

    // ================= GET ALL USERS =================

    @GetMapping("/users")
    public ResponseEntity<?> users(
            HttpServletRequest request) {

        ResponseEntity<Map<String, Object>> denied =
                checkAdmin(request);

        if (denied != null) {
            return denied;
        }

        return ResponseEntity.ok(
                adminService.getAllUsers()
        );
    }

    // ================= BLOCK USER =================

    @PatchMapping("/users/{id}/block")
    public ResponseEntity<?> blockUser(
            @PathVariable Long id,
            HttpServletRequest request) {

        ResponseEntity<Map<String, Object>> denied =
                checkAdmin(request);

        if (denied != null) {
            return denied;
        }

        HttpSession session = request.getSession(false);

        String adminEmail =
                (String) session.getAttribute("USER_EMAIL");

        try {
            UserAccount user =
                    adminService.blockUser(id, adminEmail);

            Map<String, Object> response =
                    new LinkedHashMap<>();

            response.put("success", true);
            response.put("message", "User blocked successfully.");
            response.put("blocked", user.isBlocked());
            response.put("userId", user.getId());

            return ResponseEntity.ok(response);

        } catch (IllegalArgumentException e) {

            return errorResponse(
                    HttpStatus.BAD_REQUEST,
                    e.getMessage()
            );
        }
    }

    // ================= UNBLOCK USER =================

    @PatchMapping("/users/{id}/unblock")
    public ResponseEntity<?> unblockUser(
            @PathVariable Long id,
            HttpServletRequest request) {

        ResponseEntity<Map<String, Object>> denied =
                checkAdmin(request);

        if (denied != null) {
            return denied;
        }

        try {
            UserAccount user =
                    adminService.unblockUser(id);

            Map<String, Object> response =
                    new LinkedHashMap<>();

            response.put("success", true);
            response.put("message", "User unblocked successfully.");
            response.put("blocked", user.isBlocked());
            response.put("userId", user.getId());

            return ResponseEntity.ok(response);

        } catch (IllegalArgumentException e) {

            return errorResponse(
                    HttpStatus.BAD_REQUEST,
                    e.getMessage()
            );
        }
    }

    // ================= ERROR RESPONSE =================

    private ResponseEntity<Map<String, Object>> errorResponse(
            HttpStatus status,
            String message) {

        Map<String, Object> response =
                new LinkedHashMap<>();

        response.put("success", false);
        response.put("message", message);

        return ResponseEntity
                .status(status)
                .body(response);
    }
}