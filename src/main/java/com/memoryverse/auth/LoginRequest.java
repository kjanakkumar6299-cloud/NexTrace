
package com.memoryverse.auth;

public record LoginRequest(
        String email,
        String password) {
}
