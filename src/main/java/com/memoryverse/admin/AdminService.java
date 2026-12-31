package com.memoryverse.admin;

import com.memoryverse.auth.UserAccount;
import com.memoryverse.auth.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AdminService {

    private final UserRepository userRepository;

    public AdminService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    // ================= DASHBOARD DATA =================

    public Map<String, Object> getDashboardData() {

        List<UserAccount> users = userRepository.findAll();

        long totalUsers = users.size();

        long totalAdmins = users.stream()
                .filter(u -> "ADMIN".equalsIgnoreCase(u.getRole()))
                .count();

        LocalDateTime thirtyDaysAgo =
                LocalDateTime.now().minusDays(30);

        long activeUsers = users.stream()
                .filter(u -> u.getLastLogin() != null)
                .filter(u -> !u.getLastLogin().isBefore(thirtyDaysAgo))
                .count();

        long blockedUsers = users.stream()
                .filter(UserAccount::isBlocked)
                .count();

        Map<String, Long> roles = users.stream()
                .collect(Collectors.groupingBy(
                        u -> u.getRole() == null
                                ? "UNKNOWN" : u.getRole(),
                        Collectors.counting()
                ));

        List<Map<String, Object>> monthlyRegistrations =
                new ArrayList<>();

        for (int i = 11; i >= 0; i--) {

            YearMonth month = YearMonth.now().minusMonths(i);

            long count = users.stream()
                    .filter(u -> u.getCreatedAt() != null)
                    .filter(u -> {
                        try {
                            return YearMonth.from(u.getCreatedAt())
                                    .equals(month);
                        } catch (Exception ex) {
                            return false;
                        }
                    })
                    .count();

            Map<String, Object> item = new LinkedHashMap<>();

            item.put(
                    "month",
                    month.getMonth().toString().substring(0, 3)
            );

            item.put("count", count);

            monthlyRegistrations.add(item);
        }

        List<Map<String, Object>> recentUsers = users.stream()
                .sorted((a, b) -> {
                    if (a.getCreatedAt() == null) return 1;
                    if (b.getCreatedAt() == null) return -1;

                    return b.getCreatedAt()
                            .compareTo(a.getCreatedAt());
                })
                .limit(8)
                .map(this::toUserMap)
                .toList();

        Map<String, Object> result = new LinkedHashMap<>();

        result.put("totalUsers", totalUsers);
        result.put("activeUsers", activeUsers);
        result.put("totalAdmins", totalAdmins);
        result.put("blockedUsers", blockedUsers);

        result.put("monthlyRegistrations", monthlyRegistrations);
        result.put("roles", roles);
        result.put("recentUsers", recentUsers);

        result.put(
                "generatedAt",
                LocalDateTime.now().toString()
        );

        // These modules are not connected to a known database table yet.
        result.put("totalCourses", null);
        result.put("totalProblems", null);
        result.put("totalExecutions", null);

        return result;
    }

    // ================= GET ALL USERS =================

    public List<Map<String, Object>> getAllUsers() {

        return userRepository.findAll().stream()
                .sorted((a, b) -> {
                    if (a.getCreatedAt() == null) return 1;
                    if (b.getCreatedAt() == null) return -1;

                    return b.getCreatedAt()
                            .compareTo(a.getCreatedAt());
                })
                .map(this::toUserMap)
                .toList();
    }

    // ================= BLOCK USER =================

    @Transactional
    public UserAccount blockUser(Long userId, String adminEmail) {

        UserAccount user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found.")
                );

        // Admin accounts cannot be blocked.
        if ("ADMIN".equalsIgnoreCase(user.getRole())) {
            throw new IllegalArgumentException(
                    "Admin accounts cannot be blocked."
            );
        }

        // Admin cannot block their own account.
        if (adminEmail != null
                && user.getEmail() != null
                && user.getEmail().equalsIgnoreCase(adminEmail)) {

            throw new IllegalArgumentException(
                    "You cannot block your own account."
            );
        }

        if (user.isBlocked()) {
            throw new IllegalArgumentException(
                    "This user is already blocked."
            );
        }

        user.setBlocked(true);

        return userRepository.save(user);
    }

    // ================= UNBLOCK USER =================

    @Transactional
    public UserAccount unblockUser(Long userId) {

        UserAccount user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found.")
                );

        // Admin accounts are not managed by this action.
        if ("ADMIN".equalsIgnoreCase(user.getRole())) {
            throw new IllegalArgumentException(
                    "Admin accounts cannot be unblocked here."
            );
        }

        if (!user.isBlocked()) {
            throw new IllegalArgumentException(
                    "This user is not blocked."
            );
        }

        user.setBlocked(false);

        return userRepository.save(user);
    }

    // ================= USER DETAILS MAP =================

    private Map<String, Object> toUserMap(UserAccount user) {

        Map<String, Object> map = new LinkedHashMap<>();

        map.put("id", user.getId());
        map.put("fullName", user.getFullName());
        map.put("email", user.getEmail());
        map.put("phoneNumber", user.getPhoneNumber());
        map.put("username", user.getUsername());
        map.put("role", user.getRole());

        // Block status for admin users page.
        map.put("blocked", user.isBlocked());

        map.put(
                "createdAt",
                user.getCreatedAt() == null
                        ? null : user.getCreatedAt().toString()
        );

        map.put(
                "lastLogin",
                user.getLastLogin() == null
                        ? null : user.getLastLogin().toString()
        );

        return map;
    }
}