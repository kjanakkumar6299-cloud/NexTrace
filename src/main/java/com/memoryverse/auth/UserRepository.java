
package com.memoryverse.auth;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface UserRepository
        extends JpaRepository<UserAccount, Long> {

    // Find user by email
    Optional<UserAccount> findByEmailIgnoreCase(String email);

    // Find user by phone number
    Optional<UserAccount> findByPhoneNumber(String phoneNumber);

    // Find user by username (case-insensitive)
    Optional<UserAccount> findByUsernameIgnoreCase(String username);

    // Check duplicate email
    boolean existsByEmailIgnoreCase(String email);

    // Check duplicate phone number
    boolean existsByPhoneNumber(String phoneNumber);

    // Check duplicate username
    boolean existsByUsernameIgnoreCase(String username);
}
