package com.procure;

import java.util.Map;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestControllerAdvice(basePackages = "com.procure")
public class ApiErrors {
    private static ResponseEntity<Object> body(int status, String code, String message, Map<String, String> fields) {
        return ResponseEntity.status(status)
                .body(Map.of("error", Map.of("code", code, "message", message, "fields", fields)));
    }

    @ExceptionHandler(ApiException.class)
    ResponseEntity<Object> api(ApiException e) { return body(e.status, e.code, e.getMessage(), e.fields); }

    @ExceptionHandler(DuplicateKeyException.class)
    ResponseEntity<Object> duplicate(DuplicateKeyException e) {
        return body(409, "DUPLICATE", "That record already exists", Map.of());
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class})
    ResponseEntity<Object> unreadable(Exception e) { return body(422, "VALIDATION_ERROR", "Invalid input", Map.of()); }

    @ExceptionHandler(Exception.class)
    ResponseEntity<Object> other(Exception e) {
        LoggerFactory.getLogger(ApiErrors.class).error("Request failed", e);
        return body(500, "SERVER_ERROR", "Something went wrong on the server", Map.of());
    }
}
