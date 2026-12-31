
package com.memoryverse.auth;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final SecureRandom secureRandom = new SecureRandom();

    @Value("${app.otp.local-mode:true}")
    private boolean localOtpMode;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    private String normalizeEmail(String email) {
        return email == null
                ? ""
                : email.trim().toLowerCase(Locale.ROOT);
    }

    // ================= REGISTER =================

    @Transactional
    public String register(RegisterRequest request) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Registration details are required.");
        }

        String fullName = request.fullName() == null
                ? "" : request.fullName().trim();

        String email = normalizeEmail(request.email());

        String phone = request.phoneNumber() == null
                ? "" : request.phoneNumber().trim();

        String rawPassword = request.password();

        if (fullName.isBlank() || email.isBlank()
                || phone.isBlank() || rawPassword == null) {
            throw new IllegalArgumentException(
                    "Please fill in all required fields.");
        }

        if (rawPassword.length() < 8 || rawPassword.length() > 72) {
            throw new IllegalArgumentException(
                    "Password must be between 8 and 72 characters.");
        }

        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new IllegalArgumentException(
                    "An account with this email already exists.");
        }

        if (userRepository.existsByPhoneNumber(phone)) {
            throw new IllegalArgumentException(
                    "An account with this phone number already exists.");
        }

        UserAccount user = new UserAccount();

        user.setFullName(fullName);
        user.setEmail(email);
        user.setPhoneNumber(phone);
        user.setPassword(passwordEncoder.encode(rawPassword));
        user.setFailedAttempts(0);
        user.setLockUntil(null);

        userRepository.save(user);

        return "Registration successful. You can now log in.";
    }

    // ================= LOGIN =================

    /*
     * Failed-attempt changes must be committed
     * even when login is rejected.
     */
    @Transactional(noRollbackFor = IllegalArgumentException.class)
    public LoginResult login(LoginRequest request) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Email and password are required.");
        }

        String email = normalizeEmail(request.email());
        String rawPassword = request.password();

        if (email.isBlank() || rawPassword == null
                || rawPassword.isEmpty()) {
            throw new IllegalArgumentException(
                    "Please enter your email and password.");
        }

        UserAccount user = userRepository
                .findByEmailIgnoreCase(email)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Invalid email or password."));

        LocalDateTime now = LocalDateTime.now();

        // Account already locked?
        if (user.getLockUntil() != null
                && user.getLockUntil().isAfter(now)) {

            throw new IllegalArgumentException(
                    "Account locked. Please try again after "
                            + user.getLockUntil() + ".");
        }

        // Two-hour lock expired: reset old counter.
        if (user.getLockUntil() != null
                && !user.getLockUntil().isAfter(now)) {

            user.setLockUntil(null);
            user.setFailedAttempts(0);
        }

        // Incorrect password.
        if (!passwordEncoder.matches(
                rawPassword, user.getPassword())) {

            int attempts = user.getFailedAttempts() + 1;

            user.setFailedAttempts(attempts);

            if (attempts >= 5) {

                user.setLockUntil(now.plusHours(2));
                userRepository.saveAndFlush(user);

                throw new IllegalArgumentException(
                        "Five incorrect attempts. "
                                + "Your account is locked for 2 hours.");
            }

            userRepository.saveAndFlush(user);

            throw new IllegalArgumentException(
                    "Invalid email or password. Attempts remaining: "
                            + (5 - attempts));
        }

        // Check whether account is blocked.
        if (user.isBlocked()) {
            throw new IllegalArgumentException(
                    "Your account has been blocked. "
                            + "Please contact the administrator.");
        }

        // Correct password: clear failed attempts.
        user.setFailedAttempts(0);
        user.setLockUntil(null);

        // Update last login date and time.
        user.setLastLogin(LocalDateTime.now());

        userRepository.saveAndFlush(user);

        // Return login result with user role.
        return new LoginResult(
                true,
                "Login successful.",
                user.getFullName(),
                user.getEmail(),
                String.valueOf(user.getRole())
        );
    }

    // ================= FORGOT PASSWORD =================

    @Transactional
    public String forgotPassword(ForgotPasswordRequest request) {

        if (request == null
                || request.phoneNumber() == null
                || request.phoneNumber().isBlank()) {

            throw new IllegalArgumentException(
                    "Please enter your registered phone number.");
        }

        String phone = request.phoneNumber().trim();

        // Only a registered phone number is accepted.
        UserAccount user = userRepository
                .findByPhoneNumber(phone)
                .orElseThrow(() -> new IllegalArgumentException(
                        "This mobile number is not registered. "
                                + "Enter the number used to create your account."));

        LocalDateTime now = LocalDateTime.now();

        // OTP resend cooldown.
        if (user.getResetOtpSentAt() != null
                && user.getResetOtpSentAt()
                .plusSeconds(60).isAfter(now)) {

            throw new IllegalArgumentException(
                    "Please wait 60 seconds before requesting another OTP.");
        }

        String otp = String.format(
                "%06d",
                secureRandom.nextInt(1_000_000)
        );

        user.setResetOtpHash(passwordEncoder.encode(otp));
        user.setResetOtpExpiry(now.plusMinutes(10));
        user.setResetOtpSentAt(now);
        user.setResetOtpAttempts(0);

        userRepository.saveAndFlush(user);

        // Local testing only. This does not send an SMS.
        if (!localOtpMode) {
            throw new IllegalStateException(
                    "OTP delivery is not configured. "
                            + "Configure an SMS provider.");
        }

        System.out.println(
                "[MemoryVerse LOCAL TEST OTP] " + otp
        );

        return "Test OTP generated. Check the IntelliJ console.";
    }

    // ================= VERIFY OTP =================

    @Transactional(noRollbackFor = IllegalArgumentException.class)
    public String verifyOtp(VerifyOtpRequest request) {

        if (request == null
                || request.phoneNumber() == null
                || request.phoneNumber().isBlank()
                || request.otp() == null
                || request.otp().isBlank()) {

            throw new IllegalArgumentException(
                    "Phone number and OTP are required.");
        }

        String phone = request.phoneNumber().trim();

        UserAccount user = userRepository
                .findByPhoneNumber(phone)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Invalid phone number or OTP."));

        LocalDateTime now = LocalDateTime.now();

        if (user.getResetOtpHash() == null
                || user.getResetOtpExpiry() == null
                || !user.getResetOtpExpiry().isAfter(now)) {

            throw new IllegalArgumentException(
                    "OTP is invalid or expired. Request a new OTP.");
        }

        if (user.getResetOtpAttempts() >= 5) {
            throw new IllegalArgumentException(
                    "Too many OTP attempts. Request a new OTP.");
        }

        if (!passwordEncoder.matches(
                request.otp().trim(),
                user.getResetOtpHash())) {

            user.setResetOtpAttempts(
                    user.getResetOtpAttempts() + 1
            );

            userRepository.saveAndFlush(user);

            throw new IllegalArgumentException("Invalid OTP.");
        }

        String token = UUID.randomUUID().toString();

        user.setResetTokenHash(passwordEncoder.encode(token));
        user.setResetTokenExpiry(now.plusMinutes(10));

        // OTP becomes invalid after successful verification.
        user.setResetOtpHash(null);
        user.setResetOtpExpiry(null);
        user.setResetOtpAttempts(0);

        userRepository.saveAndFlush(user);

        return token;
    }

    // ================= RESET PASSWORD =================

    @Transactional
    public String resetPassword(ResetPasswordRequest request) {

        if (request == null
                || request.token() == null
                || request.newPassword() == null) {

            throw new IllegalArgumentException(
                    "Reset token and new password are required.");
        }

        String token = request.token().trim();
        String newPassword = request.newPassword();

        if (token.isEmpty()) {
            throw new IllegalArgumentException(
                    "Reset token is required.");
        }

        if (newPassword.length() < 8
                || newPassword.length() > 72) {

            throw new IllegalArgumentException(
                    "Password must be between 8 and 72 characters.");
        }

        LocalDateTime now = LocalDateTime.now();

        for (UserAccount user : userRepository.findAll()) {

            if (user.getResetTokenHash() == null
                    || user.getResetTokenExpiry() == null
                    || !user.getResetTokenExpiry().isAfter(now)) {

                continue;
            }

            if (passwordEncoder.matches(
                    token,
                    user.getResetTokenHash())) {

                user.setPassword(
                        passwordEncoder.encode(newPassword)
                );

                user.setFailedAttempts(0);
                user.setLockUntil(null);

                // Reset token can only be used once.
                user.setResetTokenHash(null);
                user.setResetTokenExpiry(null);

                userRepository.saveAndFlush(user);

                UserAccount savedUser = userRepository
                        .findById(user.getId())
                        .orElseThrow(() -> new IllegalStateException(
                                "User record not found after password update."));

                if (!passwordEncoder.matches(
                        newPassword,
                        savedUser.getPassword())) {

                    throw new IllegalStateException(
                            "Saved password verification failed.");
                }

                return "Password reset successful. You can now log in.";
            }
        }

        throw new IllegalArgumentException(
                "Reset token is invalid or expired.");
    }

    // ================= LOGIN RESULT =================

    public record LoginResult(
            boolean success,
            String message,
            String fullName,
            String email,
            String role) {
    }
}
