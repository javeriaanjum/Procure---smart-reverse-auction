package com.procure;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Map;

/** Validated access to a JSON request body. */
record Input(Map<String, Object> body) {
    String text(String key, int max) {
        String value = optional(key, max);
        if (value == null) throw ApiException.invalid(key, key + " is required");
        return value;
    }

    String optional(String key, int max) {
        Object raw = body.get(key);
        String value = raw == null ? "" : raw.toString().trim();
        if (value.length() > max) throw ApiException.invalid(key, key + " is too long");
        return value.isEmpty() ? null : value;
    }

    int whole(String key, int min, int max) {
        try {
            int value = new BigDecimal(text(key, 20)).intValueExact();
            if (value >= min && value <= max) return value;
        } catch (NumberFormatException | ArithmeticException e) {
            // reported below
        }
        throw ApiException.invalid(key, key + " must be a whole number from " + min + " to " + max);
    }

    BigDecimal money(String key) {
        try {
            BigDecimal value = new BigDecimal(text(key, 20)).setScale(2, RoundingMode.HALF_UP);
            if (value.signum() > 0 && value.compareTo(new BigDecimal("1000000000000")) < 0) return value;
        } catch (NumberFormatException e) {
            // reported below
        }
        throw ApiException.invalid(key, key + " must be an amount above zero");
    }

    LocalDate date(String key) {
        try {
            return LocalDate.parse(text(key, 10));
        } catch (java.time.format.DateTimeParseException e) {
            throw ApiException.invalid(key, key + " must be a date");
        }
    }

    /** ISO instant such as 2027-01-20T12:30:00Z, returned as UTC. */
    LocalDateTime instant(String key) {
        try {
            return LocalDateTime.ofInstant(Instant.parse(text(key, 30)), ZoneOffset.UTC);
        } catch (java.time.format.DateTimeParseException e) {
            throw ApiException.invalid(key, key + " must be a date and time");
        }
    }
}
