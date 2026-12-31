
package com.memoryverse.auth;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final SecureRandom secureRandom = new SecureRandom();
    private final RestClient restClient = RestClient.create();

    @Value("${app.otp.local-mode:true}")
    private boolean localOtpMode;

    @Value("${MSG91_AUTHKEY:}")
    private String msg91AuthKey;

    @Value("${MSG91_TOKEN_AUTH:}")
    private String msg91TokenAuth;

    @Value("${MSG91_WIDGET_ID:}")
    private String msg91WidgetId;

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

        if (user.getLockUntil() != null
                && user.getLockUntil().isAfter(now)) {
            throw new IllegalArgumentException(
                    "Account locked. Please try again after "
                            + user.getLockUntil() + ".");
        }

        if (user.getLockUntil() != null
                && !user.getLockUntil().isAfter(now)) {

            user.setLockUntil(null);
            user.setFailedAttempts(0);
        }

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

        if (user.isBlocked()) {
            throw new IllegalArgumentException(
                    "Your account has been blocked. "
                            + "Please contact the administrator.");
        }

        user.setFailedAttempts(0);
        user.setLockUntil(null);
        user.setLastLogin(LocalDateTime.now());

        userRepository.saveAndFlush(user);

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

        if (!phone.matches("\\d{10}")) {
            throw new IllegalArgumentException(
                    "Please enter a valid 10-digit mobile number.");
        }

        UserAccount user = userRepository
                .findByPhoneNumber(phone)
                .orElseThrow(() -> new IllegalArgumentException(
                        "This mobile number is not registered. "
                                + "Enter the number used to create your account."));

        LocalDateTime now = LocalDateTime.now();

        if (user.getResetOtpSentAt() != null
                && user.getResetOtpSentAt()
                .plusSeconds(60).isAfter(now)) {

            throw new IllegalArgumentException(
                    "Please wait 60 seconds before requesting another OTP.");
        }

        if (localOtpMode) {

            String otp = String.format(
                    "%06d",
                    secureRandom.nextInt(1_000_000));

            user.setResetOtpHash(passwordEncoder.encode(otp));
            user.setResetOtpExpiry(now.plusMinutes(10));
            user.setResetOtpSentAt(now);
            user.setResetOtpAttempts(0);
            user.setMsg91ReqId(null);

            userRepository.saveAndFlush(user);

            System.out.println(
                    "[LOCAL TEST OTP] " + otp);

            return "Test OTP generated. Check the IntelliJ console.";
        }

        checkMsg91SendConfiguration();

        String identifier = "91" + phone;

        try {

            Map response = restClient.post()
                    .uri("https://api.msg91.com/api/v5/widget/sendOtp")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of(
                            "widgetId", msg91WidgetId,
                            "identifier", identifier,
                            "tokenAuth", msg91TokenAuth
                    ))
                    .retrieve()
                    .body(Map.class);

            if (response == null
                    || !"success".equalsIgnoreCase(
                    String.valueOf(response.get("type")))) {

                throw new IllegalStateException(
                        "MSG91 could not send OTP. Please check widget settings.");
            }

            Object reqId = response.get("message");

            if (reqId == null || String.valueOf(reqId).isBlank()) {
                throw new IllegalStateException(
                        "MSG91 did not return an OTP request ID.");
            }

            user.setMsg91ReqId(String.valueOf(reqId));
            user.setResetOtpHash(null);
            user.setResetOtpExpiry(now.plusMinutes(10));
            user.setResetOtpSentAt(now);
            user.setResetOtpAttempts(0);

            userRepository.saveAndFlush(user);

            return "OTP sent successfully to your registered mobile number.";

        } catch (RestClientResponseException ex) {

            System.err.println(
                    "MSG91 HTTP Status: " + ex.getStatusCode());

            // Do not print auth keys or access tokens in logs.
            System.err.println(
                    "MSG91 response: " + ex.getResponseBodyAsString());

            throw new IllegalStateException(
                    "MSG91 OTP service failed. Please try again.");

        } catch (Exception ex) {

            System.err.println(
                    "MSG91 Error: " + ex.getMessage());

            throw new IllegalStateException(
                    "Unable to send OTP. Please try again.");
        }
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

        if (user.getResetOtpExpiry() == null
                || !user.getResetOtpExpiry().isAfter(now)) {

            throw new IllegalArgumentException(
                    "OTP is invalid or expired. Request a new OTP.");
        }

        if (user.getResetOtpAttempts() >= 5) {
            throw new IllegalArgumentException(
                    "Too many OTP attempts. Request a new OTP.");
        }

        if (localOtpMode) {

            if (user.getResetOtpHash() == null) {
                throw new IllegalArgumentException(
                        "OTP is invalid or expired.");
            }

            if (!passwordEncoder.matches(
                    request.otp().trim(),
                    user.getResetOtpHash())) {

                user.setResetOtpAttempts(
                        user.getResetOtpAttempts() + 1);

                userRepository.saveAndFlush(user);

                throw new IllegalArgumentException("Invalid OTP.");
            }

        } else {

            checkMsg91Configuration();

            if (user.getMsg91ReqId() == null
                    || user.getMsg91ReqId().isBlank()) {
                throw new IllegalArgumentException(
                        "OTP request not found. Please request a new OTP.");
            }

            try {

                Map response = restClient.post()
                        .uri("https://api.msg91.com/api/v5/widget/verifyOtp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("authkey", msg91AuthKey)
                        .body(Map.of(
                                "widgetId", msg91WidgetId,
                                "reqId", user.getMsg91ReqId(),
                                "otp", request.otp().trim()
                        ))
                        .retrieve()
                        .body(Map.class);

                if (response == null
                        || !"success".equalsIgnoreCase(
                        String.valueOf(response.get("type")))) {

                    user.setResetOtpAttempts(
                            user.getResetOtpAttempts() + 1);

                    userRepository.saveAndFlush(user);

                    throw new IllegalArgumentException(
                            "Invalid OTP. Please try again.");
                }

                String accessToken = String.valueOf(
                        response.get("message"));

                String verifiedMobile =
                        verifyMsg91AccessToken(accessToken);

                String expectedMobile = "91" + phone;

                String actualMobile = verifiedMobile
                        .replaceAll("[^0-9]", "");

                if (!actualMobile.equals(expectedMobile)
                        && !actualMobile.equals(phone)) {

                    throw new IllegalArgumentException(
                            "Verified mobile number does not match.");
                }

            } catch (RestClientResponseException ex) {

                System.err.println(
                        "MSG91 Verify HTTP Status: " + ex.getStatusCode());

                throw new IllegalArgumentException(
                        "OTP verification failed. Please try again.");
            }
        }

        String token = UUID.randomUUID().toString();

        user.setResetTokenHash(passwordEncoder.encode(token));
        user.setResetTokenExpiry(now.plusMinutes(10));

        user.setResetOtpHash(null);
        user.setResetOtpExpiry(null);
        user.setResetOtpAttempts(0);
        user.setMsg91ReqId(null);

        userRepository.saveAndFlush(user);

        return token;
    }

    // ================= MSG91 ACCESS TOKEN =================

    @Transactional
    public String verifyMsg91AccessToken(String accessToken) {

        if (accessToken == null || accessToken.isBlank()) {
            throw new IllegalArgumentException(
                    "MSG91 access token is required.");
        }

        checkMsg91Configuration();

        try {

            Map response = restClient.post()
                    .uri("https://api.msg91.com/api/v5/widget/verifyAccessToken")
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("authkey", msg91AuthKey)
                    .body(Map.of("access-token", accessToken))
                    .retrieve()
                    .body(Map.class);

            if (response == null
                    || !"success".equalsIgnoreCase(
                    String.valueOf(response.get("type")))) {

                throw new IllegalArgumentException(
                        "MSG91 access token verification failed.");
            }

            return String.valueOf(response.get("message"));

        } catch (RestClientResponseException ex) {

            System.err.println(
                    "MSG91 Token HTTP Status: " + ex.getStatusCode());

            throw new IllegalArgumentException(
                    "MSG91 access token verification failed.");
        }
    }

    // ================= MSG91 CONFIGURATION =================

    private void checkMsg91SendConfiguration() {

        if (msg91TokenAuth == null || msg91TokenAuth.isBlank()
                || msg91WidgetId == null || msg91WidgetId.isBlank()) {

            throw new IllegalStateException(
                    "MSG91 send OTP configuration is missing. "
                            + "Check MSG91_TOKEN_AUTH and MSG91_WIDGET_ID.");
        }
    }

    private void checkMsg91Configuration() {

        if (msg91AuthKey == null || msg91AuthKey.isBlank()
                || msg91WidgetId == null || msg91WidgetId.isBlank()) {

            throw new IllegalStateException(
                    "MSG91 verification configuration is missing. "
                            + "Check MSG91_AUTHKEY and MSG91_WIDGET_ID.");
        }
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
                        passwordEncoder.encode(newPassword));

                user.setFailedAttempts(0);
                user.setLockUntil(null);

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
