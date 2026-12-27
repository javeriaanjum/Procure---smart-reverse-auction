package com.procure;

import java.util.Map;

public class ApiException extends RuntimeException {
    final int status;
    final String code;
    final Map<String, String> fields;

    ApiException(int status, String code, String message) {
        this(status, code, message, Map.of());
    }

    ApiException(int status, String code, String message, Map<String, String> fields) {
        super(message);
        this.status = status;
        this.code = code;
        this.fields = fields;
    }

    static ApiException notFound() { return new ApiException(404, "NOT_FOUND", "Record not found"); }
    static ApiException conflict(String message) { return new ApiException(409, "CONFLICT", message); }
    static ApiException invalid(String field, String message) {
        return new ApiException(422, "VALIDATION_ERROR", message, Map.of(field, message));
    }
}
