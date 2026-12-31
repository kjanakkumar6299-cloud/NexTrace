
package com.memoryverse.auth;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import javax.imageio.ImageIO;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.profile-upload-dir:uploads/profile-images}")
    private String profileUploadDir;

    public ProfileController(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    // ==========================================
    // GET LOGGED-IN USER PROFILE
    // ==========================================

    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> getProfile(
            HttpServletRequest request) {

        try {
            UserAccount user = getLoggedInUser(request);

            if (user == null) {
                return error(
                        HttpStatus.UNAUTHORIZED,
                        "Please login to access your profile.");
            }

            return ResponseEntity.ok(profileResponse(
                    user,
                    "Profile loaded successfully."));

        } catch (Exception e) {
            e.printStackTrace();

            return error(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Unable to load profile.");
        }
    }

    // ==========================================
    // UPLOAD PROFILE PHOTO
    // ==========================================

    @PostMapping(
            value = "/photo",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<Map<String, Object>> uploadProfilePhoto(
            @RequestParam("file") MultipartFile file,
            HttpServletRequest request) {

        try {
            UserAccount user = getLoggedInUser(request);

            if (user == null) {
                return error(
                        HttpStatus.UNAUTHORIZED,
                        "Please login first.");
            }

            if (file == null || file.isEmpty()) {
                return error(
                        HttpStatus.BAD_REQUEST,
                        "Please select an image.");
            }

            // Maximum file size: 2 MB
            if (file.getSize() > 2 * 1024 * 1024) {
                return error(
                        HttpStatus.BAD_REQUEST,
                        "Image size must be below 2 MB.");
            }

            // Allow JPG and PNG only
            String contentType = file.getContentType();

            String extension;

            if ("image/jpeg".equalsIgnoreCase(contentType)) {
                extension = ".jpg";

            } else if ("image/png".equalsIgnoreCase(contentType)) {
                extension = ".png";

            } else {
                return error(
                        HttpStatus.BAD_REQUEST,
                        "Only JPG and PNG images are allowed.");
            }

            // Verify actual image content
            try (var input = file.getInputStream()) {

                if (ImageIO.read(input) == null) {
                    return error(
                            HttpStatus.BAD_REQUEST,
                            "Invalid image file.");
                }
            }

            // Create upload directory
            Path uploadPath = Path.of(profileUploadDir)
                    .toAbsolutePath()
                    .normalize();

            Files.createDirectories(uploadPath);

            // Generate a unique filename
            String fileName = UUID.randomUUID() + extension;

            Path destination = uploadPath
                    .resolve(fileName)
                    .normalize();

            if (!destination.startsWith(uploadPath)) {
                return error(
                        HttpStatus.BAD_REQUEST,
                        "Invalid file path.");
            }

            // Save image on server
            file.transferTo(destination);

            // Save image URL in database
            String imageUrl =
                    "/uploads/profile-images/" + fileName;

            user.setProfileImage(imageUrl);

            UserAccount savedUser =
                    userRepository.save(user);

            return ResponseEntity.ok(
                    profileResponse(
                            savedUser,
                            "Profile photo uploaded successfully.")
            );

        } catch (IOException e) {

            e.printStackTrace();

            return error(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Unable to save profile photo.");

        } catch (Exception e) {

            e.printStackTrace();

            return error(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Profile photo upload failed.");
        }
    }

    // ==========================================
    // UPDATE PROFILE
    // ==========================================

    @PutMapping("/update")
    public ResponseEntity<Map<String, Object>> updateProfile(
            @RequestBody Map<String, String> requestBody,
            HttpServletRequest request) {

        try {
            UserAccount user = getLoggedInUser(request);

            if (user == null) {
                return error(
                        HttpStatus.UNAUTHORIZED,
                        "Please login first.");
            }

            // Full name
            String fullName = requestBody.get("fullName");

            if (fullName == null || fullName.trim().isEmpty()) {
                return error(
                        HttpStatus.BAD_REQUEST,
                        "Full name is required.");
            }

            fullName = fullName.trim();

            if (fullName.length() > 100) {
                return error(
                        HttpStatus.BAD_REQUEST,
                        "Full name must not exceed 100 characters.");
            }

            // Phone number
            String phone = requestBody.get("phone");

            if (phone != null) {
                phone = phone.trim();

                if (phone.isEmpty()) {
                    phone = null;
                }
            }

            if (phone != null) {

                if (!phone.matches("[0-9]{10,15}")) {
                    return error(
                            HttpStatus.BAD_REQUEST,
                            "Enter a valid phone number.");
                }

                Optional<UserAccount> existingPhone =
                        userRepository.findByPhoneNumber(phone);

                if (existingPhone.isPresent()
                        && !existingPhone.get().getId()
                        .equals(user.getId())) {

                    return error(
                            HttpStatus.BAD_REQUEST,
                            "This phone number is already registered.");
                }
            }

            // Username
            String username = requestBody.get("username");

            if (username != null) {
                username = username.trim();

                if (username.isEmpty()) {
                    username = null;
                }
            }

            if (username != null) {

                if (!username.matches("[a-zA-Z0-9_]{3,50}")) {
                    return error(
                            HttpStatus.BAD_REQUEST,
                            "Username must be 3-50 characters and contain only letters, numbers or underscores.");
                }

                Optional<UserAccount> existingUsername =
                        userRepository.findByUsernameIgnoreCase(username);

                if (existingUsername.isPresent()
                        && !existingUsername.get().getId()
                        .equals(user.getId())) {

                    return error(
                            HttpStatus.BAD_REQUEST,
                            "This username is already taken.");
                }
            }

            // Bio
            String bio = requestBody.get("bio");

            if (bio != null) {
                bio = bio.trim();

                if (bio.length() > 500) {
                    return error(
                            HttpStatus.BAD_REQUEST,
                            "Bio must not exceed 500 characters.");
                }
            }

            // Date of birth
            String dobValue = requestBody.get("dateOfBirth");
            LocalDate dateOfBirth = null;

            if (dobValue != null && !dobValue.trim().isEmpty()) {

                try {
                    dateOfBirth = LocalDate.parse(dobValue.trim());

                    if (dateOfBirth.isAfter(LocalDate.now())) {
                        return error(
                                HttpStatus.BAD_REQUEST,
                                "Date of birth cannot be in the future.");
                    }

                } catch (DateTimeParseException e) {
                    return error(
                            HttpStatus.BAD_REQUEST,
                            "Invalid date of birth. Use YYYY-MM-DD.");
                }
            }

            // Save profile fields
            // Do not overwrite the existing image during normal profile update.
            user.setFullName(fullName);
            user.setPhoneNumber(phone);
            user.setUsername(username);
            user.setBio(bio);
            user.setDateOfBirth(dateOfBirth);

            UserAccount savedUser =
                    userRepository.save(user);

            // Update session name
            HttpSession session =
                    request.getSession(false);

            if (session != null) {
                session.setAttribute(
                        "USER_FULL_NAME",
                        savedUser.getFullName());
            }

            return ResponseEntity.ok(profileResponse(
                    savedUser,
                    "Profile updated successfully."));

        } catch (Exception e) {
            e.printStackTrace();

            return error(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Unable to update profile.");
        }
    }

    // ==========================================
    // CHANGE PASSWORD
    // ==========================================

    @PostMapping("/change-password")
    public ResponseEntity<Map<String, Object>> changePassword(
            @RequestBody Map<String, String> requestBody,
            HttpServletRequest request) {

        try {
            UserAccount user = getLoggedInUser(request);

            if (user == null) {
                return error(
                        HttpStatus.UNAUTHORIZED,
                        "Please login first.");
            }

            String currentPassword =
                    requestBody.get("currentPassword");

            String newPassword =
                    requestBody.get("newPassword");

            if (currentPassword == null
                    || currentPassword.isEmpty()
                    || newPassword == null
                    || newPassword.isEmpty()) {

                return error(
                        HttpStatus.BAD_REQUEST,
                        "All password fields are required.");
            }

            if (!passwordEncoder.matches(
                    currentPassword,
                    user.getPassword())) {

                return error(
                        HttpStatus.BAD_REQUEST,
                        "Current password is incorrect.");
            }

            if (newPassword.length() < 8) {
                return error(
                        HttpStatus.BAD_REQUEST,
                        "New password must contain at least 8 characters.");
            }

            if (newPassword.length() > 72) {
                return error(
                        HttpStatus.BAD_REQUEST,
                        "New password is too long.");
            }

            if (passwordEncoder.matches(
                    newPassword,
                    user.getPassword())) {

                return error(
                        HttpStatus.BAD_REQUEST,
                        "New password must be different from current password.");
            }

            user.setPassword(
                    passwordEncoder.encode(newPassword));

            userRepository.save(user);

            Map<String, Object> result =
                    new LinkedHashMap<>();

            result.put("success", true);
            result.put("message", "Password changed successfully.");

            return ResponseEntity.ok(result);

        } catch (Exception e) {
            e.printStackTrace();

            return error(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Unable to change password.");
        }
    }

    // ==========================================
    // GET LOGGED-IN USER FROM SESSION
    // ==========================================

    private UserAccount getLoggedInUser(
            HttpServletRequest request) {

        HttpSession session =
                request.getSession(false);

        if (session == null) {
            return null;
        }

        String email =
                (String) session.getAttribute("USER_EMAIL");

        if (email == null || email.trim().isEmpty()) {
            return null;
        }

        return userRepository
                .findByEmailIgnoreCase(email)
                .orElse(null);
    }

    // ==========================================
    // PROFILE JSON RESPONSE
    // ==========================================

    private Map<String, Object> profileResponse(
            UserAccount user,
            String message) {

        Map<String, Object> result =
                new LinkedHashMap<>();

        result.put("success", true);
        result.put("message", message);

        result.put("fullName", user.getFullName());
        result.put("email", user.getEmail());
        result.put("phone", user.getPhoneNumber());

        result.put("username", user.getUsername());
        result.put("bio", user.getBio());

        result.put(
                "dateOfBirth",
                user.getDateOfBirth() != null
                        ? user.getDateOfBirth().toString()
                        : null);

        result.put("profileImage", user.getProfileImage());

        result.put("role", user.getRole() != null
                ? user.getRole() : "USER");

        result.put("status", "Active");

        result.put(
                "memberSince",
                user.getCreatedAt() != null
                        ? user.getCreatedAt().toLocalDate().toString()
                        : null);

        result.put(
                "lastLogin",
                user.getLastLogin() != null
                        ? user.getLastLogin().toString()
                        : null);

        return result;
    }

    // ==========================================
    // COMMON ERROR RESPONSE
    // ==========================================

    private ResponseEntity<Map<String, Object>> error(
            HttpStatus status,
            String message) {

        Map<String, Object> result =
                new LinkedHashMap<>();

        result.put("success", false);
        result.put("message", message);

        return ResponseEntity.status(status).body(result);
    }
}
