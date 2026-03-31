package com.g96.base.service.Impl;

import java.util.Set;
import java.util.concurrent.TimeUnit;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

@Service
public class RedisService {
    private final RedisTemplate<String, Object> redisTemplate;

    @Value("${email-verification-token-expiration-in-seconds:86400}")
    private long emailVerificationTokenExpirationInSeconds;

    private static final String PASSWORD_RESET_PREFIX = "password_reset:";
    private static final long PASSWORD_RESET_TTL = 3600; // 1 hour

    public RedisService(RedisTemplate<String, Object> redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    public void save(String key, Object value, long timeout) {
        redisTemplate.opsForValue().set(key, value, timeout, TimeUnit.SECONDS);
    }

    public Object get(String key) {
        return redisTemplate.opsForValue().get(key);
    }

    public void delete(String key) {
        redisTemplate.delete(key);
    }

    public boolean isTokenBlacklisted(String token) {
        try {
            return redisTemplate.opsForValue().get(token) != null;
        } catch (RedisConnectionFailureException e) {
            throw e;
        } catch (Exception e) {
            throw e;
        }
    }

    public void addToBlacklist(String token, long expSeconds) {
        save(token, "blacklisted", expSeconds);
    }

    // --- Email verification single-use token helpers ---

    public String emailKey(String email) {
        return "verify:email:" + email;
    }

    /**
     * Store a verification token and ensure any previous token for the same email
     * is removed.
     * token -> email and email -> token mappings are saved with TTL configured by
     * emailVerificationTokenExpirationInSeconds.
     */
    public void storeEmailVerificationToken(String token, String email) {
        // remove old token if exists
        String existingToken = (String) redisTemplate.opsForValue().get(emailKey(email));
        if (existingToken != null) {
            redisTemplate.delete(existingToken);
        }

        // store new mappings with TTL
        redisTemplate.opsForValue().set(token, email, emailVerificationTokenExpirationInSeconds,
                TimeUnit.SECONDS);
        redisTemplate.opsForValue().set(emailKey(email), token, emailVerificationTokenExpirationInSeconds,
                TimeUnit.SECONDS);
    }

    /**
     * Get email associated with a verification token. Returns null if not
     * found/expired.
     */
    public String getEmailByVerificationToken(String token) {
        Object v = redisTemplate.opsForValue().get(token);
        return v != null ? v.toString() : null;
    }

    /**
     * Delete verification token and its email mapping.
     */
    public void deleteVerificationToken(String token) {
        String email = getEmailByVerificationToken(token);
        if (email != null) {
            redisTemplate.delete(emailKey(email));
        }
        redisTemplate.delete(token);
    }

    /**
     * Force delete any verification token for the given email (useful when creating
     * a new token or cancelling).
     */
    public void deleteVerificationTokenByEmail(String email) {
        String token = (String) redisTemplate.opsForValue().get(emailKey(email));
        if (token != null) {
            redisTemplate.delete(token);
            redisTemplate.delete(emailKey(email));
        }
    }

    // --- Rate limit helpers ---
    public boolean isRateLimited(String key, int maxAttempts, long ttlSeconds) {
        String redisKey = "rate_limit:" + key;
        Long current = redisTemplate.opsForValue().increment(redisKey);
        if (current == 1) {
            redisTemplate.expire(redisKey, ttlSeconds, TimeUnit.SECONDS);
        }
        return current > maxAttempts;
    }

    // --- Password reset token helpers ---

    public String passwordResetKey(String token) {
        return PASSWORD_RESET_PREFIX + token;
    }

    /**
     * Store a password reset token (token -> email mapping).
     */
    public void storePasswordResetToken(String token, String email) {
        redisTemplate.opsForValue().set(passwordResetKey(token), email, PASSWORD_RESET_TTL, TimeUnit.SECONDS);
    }

    /**
     * Get email associated with a password reset token.
     */
    public String getPasswordResetEmail(String token) {
        Object v = redisTemplate.opsForValue().get(passwordResetKey(token));
        return v != null ? v.toString() : null;
    }

    /**
     * Delete password reset token.
     */
    public void deletePasswordResetToken(String token) {
        redisTemplate.delete(passwordResetKey(token));
    }

    /**
     * Delete any existing password reset token for the given email.
     */
    public void deletePasswordResetTokenByEmail(String email) {
        Set<String> keys = redisTemplate.keys(PASSWORD_RESET_PREFIX + "*");
        if (keys != null) {
            for (String key : keys) {
                String storedEmail = (String) redisTemplate.opsForValue().get(key);
                if (email.equals(storedEmail)) {
                    redisTemplate.delete(key);
                }
            }
        }
    }
}
