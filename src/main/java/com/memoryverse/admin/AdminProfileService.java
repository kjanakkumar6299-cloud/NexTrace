
package com.memoryverse.admin;

import com.memoryverse.auth.UserAccount;
import com.memoryverse.auth.UserRepository;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@Service
public class AdminProfileService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminProfileService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    // Get Admin Profile
    public Map<String, Object> getProfile(String email) {

        UserAccount user = findUser(email);

        return profileData(user);
    }

    // Update Admin Profile
    @Transactional
    public Map<String, Object> updateProfile(
            String currentEmail,
            ProfileRequest request) {

        UserAccount user = findUser(currentEmail);

        if (request.fullName() == null ||
                request.fullName().isBlank()) {

            throw new IllegalArgumentException(
                    "Full name is required.");
        }

        if (request.email() == null ||
                !request.email().matches(
                        "^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+$")) {

            throw new IllegalArgumentException(
                    "Valid email is required.");
        }

        String newEmail = request.email().trim();

        userRepository.findByEmailIgnoreCase(newEmail)
                .ifPresent(existing -> {

                    if (!existing.getId().equals(user.getId())) {
                        throw new IllegalArgumentException(
                                "Email already exists.");
                    }
                });

        if (request.phoneNumber() != null &&
                !request.phoneNumber().isBlank()) {

            userRepository.findByPhoneNumber(
                    request.phoneNumber().trim()
            ).ifPresent(existing -> {

                if (!existing.getId().equals(user.getId())) {
                    throw new IllegalArgumentException(
                            "Phone number already exists.");
                }
            });
        }

        if (request.username() != null &&
                !request.username().isBlank()) {

            userRepository.findByUsernameIgnoreCase(
                    request.username().trim()
            ).ifPresent(existing -> {

                if (!existing.getId().equals(user.getId())) {
                    throw new IllegalArgumentException(
                            "Username already exists.");
                }
            });
        }

        user.setFullName(request.fullName().trim());
        user.setEmail(newEmail);
        user.setPhoneNumber(clean(request.phoneNumber()));
        user.setUsername(clean(request.username()));
        user.setBio(clean(request.bio()));
        user.setDateOfBirth(request.dateOfBirth());

        // Preserve uploaded image if URL field is empty
        if (request.profileImage() != null &&
                !request.profileImage().isBlank()) {

            user.setProfileImage(request.profileImage().trim());
        }

        userRepository.save(user);

        return profileData(user);
    }

    // Upload Admin Profile Image
    @Transactional
    public Map<String, Object> uploadProfileImage(
            String email,
            MultipartFile image) throws IOException {

        // Validate image
        if (image == null || image.isEmpty()) {

            throw new IllegalArgumentException(
                    "Please select an image.");
        }

        String contentType = image.getContentType();

        if (contentType == null ||
                !(contentType.equalsIgnoreCase("image/jpeg") ||
                        contentType.equalsIgnoreCase("image/png"))) {

            throw new IllegalArgumentException(
                    "Only JPG and PNG images are allowed.");
        }

        // Maximum image size: 5 MB
        if (image.getSize() > 5 * 1024 * 1024) {

            throw new IllegalArgumentException(
                    "Image size must be less than 5 MB.");
        }

        // Find current admin
        UserAccount user = findUser(email);

        // Generate unique filename for every upload
        String extension =
                contentType.equalsIgnoreCase("image/png")
                        ? ".png"
                        : ".jpg";

        String fileName = UUID.randomUUID() + extension;

        // External upload directory
        Path uploadPath = Paths.get(
                System.getProperty("user.home"),
                "nextrace-uploads",
                "admin"
        ).toAbsolutePath().normalize();

        // Create directory
        Files.createDirectories(uploadPath);

        // Destination file
        Path targetPath = uploadPath
                .resolve(fileName)
                .normalize();

        if (!targetPath.startsWith(uploadPath)) {

            throw new IllegalArgumentException(
                    "Invalid image path.");
        }

        // Save new image
        try (var inputStream = image.getInputStream()) {

            Files.copy(inputStream, targetPath);
        }

        // Generate image URL
        String imageUrl = "/uploads/admin/" + fileName;

        // Update database with latest image
        user.setProfileImage(imageUrl);

        userRepository.save(user);

        // Return updated profile
        return profileData(user);
    }

    // Change Admin Password
    @Transactional
    public void changePassword(
            String email,
            PasswordRequest request) {

        UserAccount user = findUser(email);

        if (request.currentPassword() == null ||
                !passwordEncoder.matches(
                        request.currentPassword(),
                        user.getPassword())) {

            throw new IllegalArgumentException(
                    "Current password is incorrect.");
        }

        String newPassword = request.newPassword();

        if (newPassword == null ||
                newPassword.length() < 8 ||
                newPassword.length() > 72) {

            throw new IllegalArgumentException(
                    "New password must be between 8 and 72 characters.");
        }

        if (passwordEncoder.matches(
                newPassword,
                user.getPassword())) {

            throw new IllegalArgumentException(
                    "New password must be different from current password.");
        }

        user.setPassword(
                passwordEncoder.encode(newPassword));

        userRepository.save(user);
    }

    // Find Admin
    private UserAccount findUser(String email) {

        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Admin account not found."));
    }

    // Clean Empty Values
    private String clean(String value) {

        return value == null || value.isBlank()
                ? null
                : value.trim();
    }

    // Profile Response
    private Map<String, Object> profileData(UserAccount user) {

        Map<String, Object> data = new LinkedHashMap<>();

        data.put("id", user.getId());
        data.put("fullName", user.getFullName());
        data.put("email", user.getEmail());
        data.put("phoneNumber", user.getPhoneNumber());
        data.put("username", user.getUsername());
        data.put("bio", user.getBio());
        data.put("dateOfBirth", user.getDateOfBirth());
        data.put("profileImage", user.getProfileImage());
        data.put("role", user.getRole());
        data.put("createdAt", user.getCreatedAt());
        data.put("lastLogin", user.getLastLogin());

        return data;
    }

    // Profile Update Request
    public record ProfileRequest(
            String fullName,
            String email,
            String phoneNumber,
            String username,
            String bio,
            java.time.LocalDate dateOfBirth,
            String profileImage
    ) {}

    // Password Request
    public record PasswordRequest(
            String currentPassword,
            String newPassword
    ) {}
}
