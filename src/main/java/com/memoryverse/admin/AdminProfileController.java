
package com.memoryverse.admin;

import jakarta.servlet.http.HttpSession;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/profile")
public class AdminProfileController {

    private final AdminProfileService profileService;

    public AdminProfileController(AdminProfileService profileService) {
        this.profileService = profileService;
    }

    // Check Admin Login
    private String checkAdmin(HttpSession session) {

        Object email = session.getAttribute("USER_EMAIL");
        Object role = session.getAttribute("USER_ROLE");

        if (email == null) {
            throw new ProfileException(
                    HttpStatus.UNAUTHORIZED,
                    "Please login first."
            );
        }

        if (role == null ||
                !"ADMIN".equalsIgnoreCase(role.toString())) {

            throw new ProfileException(
                    HttpStatus.FORBIDDEN,
                    "Admin access only."
            );
        }

        return email.toString();
    }

    // 1. Get Admin Profile
    @GetMapping
    public ResponseEntity<?> getProfile(HttpSession session) {

        try {
            String email = checkAdmin(session);

            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "data", profileService.getProfile(email)
            ));

        } catch (ProfileException e) {
            return error(e.status, e.getMessage());

        } catch (IllegalArgumentException e) {
            return error(HttpStatus.NOT_FOUND, e.getMessage());
        }
    }

    // 2. Update Admin Profile
    @PutMapping
    public ResponseEntity<?> updateProfile(
            @RequestBody AdminProfileService.ProfileRequest request,
            HttpSession session) {

        try {
            String email = checkAdmin(session);

            Map<String, Object> updated =
                    profileService.updateProfile(email, request);

            session.setAttribute(
                    "USER_EMAIL", updated.get("email")
            );

            session.setAttribute(
                    "USER_FULL_NAME", updated.get("fullName")
            );

            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "message", "Profile updated successfully.",
                    "data", updated
            ));

        } catch (ProfileException e) {
            return error(e.status, e.getMessage());

        } catch (IllegalArgumentException e) {
            return error(HttpStatus.BAD_REQUEST, e.getMessage());
        }
    }

    // 3. Upload Admin Profile Image
    @PostMapping("/upload-image")
    public ResponseEntity<?> uploadImage(
            @RequestParam("image") MultipartFile image,
            HttpSession session) {

        try {
            String email = checkAdmin(session);

            Map<String, Object> updated =
                    profileService.uploadProfileImage(email, image);

            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "message", "Profile image uploaded successfully.",
                    "data", updated
            ));

        } catch (ProfileException e) {
            return error(e.status, e.getMessage());

        } catch (IllegalArgumentException e) {
            return error(HttpStatus.BAD_REQUEST, e.getMessage());

        } catch (Exception e) {
            return error(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Image upload failed."
            );
        }
    }

    // 4. Change Admin Password
    @PutMapping("/change-password")
    public ResponseEntity<?> changePassword(
            @RequestBody AdminProfileService.PasswordRequest request,
            HttpSession session) {

        try {
            String email = checkAdmin(session);

            profileService.changePassword(email, request);

            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "message", "Password changed successfully."
            ));

        } catch (ProfileException e) {
            return error(e.status, e.getMessage());

        } catch (IllegalArgumentException e) {
            return error(HttpStatus.BAD_REQUEST, e.getMessage());
        }
    }

    // Common Error Response
    private ResponseEntity<Map<String, Object>> error(
            HttpStatus status,
            String message) {

        return ResponseEntity.status(status).body(Map.of(
                "success", false,
                "message", message
        ));
    }

    // Profile Exception
    private static class ProfileException extends RuntimeException {

        private final HttpStatus status;

        ProfileException(HttpStatus status, String message) {
            super(message);
            this.status = status;
        }
    }
}
