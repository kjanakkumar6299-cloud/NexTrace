
package com.memoryverse.auth;

public record RegisterRequest(
        String fullName,
        String email,
        String phoneNumber,
        String password) {
}
