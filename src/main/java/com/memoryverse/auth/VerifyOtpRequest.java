
package com.memoryverse.auth;

public record VerifyOtpRequest(
        String phoneNumber,
        String otp
) {}
