
package com.memoryverse.auth;

public record ResetPasswordRequest(
        String token,
        String newPassword
) {}
