package com.procure;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Cookie sessions stored in MySQL. Each portal has its own cookie, so two roles can be open at once. */
@Configuration
public class Security implements WebMvcConfigurer, HandlerInterceptor {
    static final List<String> ROLES = List.of("customer", "seller", "admin");
    private static final Set<String> PUBLIC =
            Set.of("/api/v1/auth/register", "/api/v1/auth/login", "/api/v1/categories");
    private final Db db;

    Security(Db db) { this.db = db; }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(this).addPathPatterns("/api/**");
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        response.setHeader("Cache-Control", "no-store");
        if (PUBLIC.contains(request.getRequestURI())) return true;
        String portal = request.getHeader("X-Portal");
        String token = cookie(request, portal);
        var rows = token == null ? List.<Map<String, Object>>of() : db.list("""
                SELECT u.id, u.role, u.name, u.email, s.csrf_token FROM sessions s JOIN users u ON u.id = s.user_id
                WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP() AND u.status = 'active' AND u.role = ?""",
                hash(token), portal);
        if (rows.isEmpty()) throw new ApiException(401, "NOT_SIGNED_IN", "Please sign in");
        var row = rows.get(0);
        if (!request.getMethod().equals("GET") && !row.get("csrf_token").equals(request.getHeader("X-CSRF-Token")))
            throw new ApiException(403, "BAD_CSRF", "Please reload the page and try again");
        request.setAttribute("me", new Me(Db.num(row, "id"), (String) row.get("role"), (String) row.get("name"),
                (String) row.get("email"), (String) row.get("csrf_token")));
        return true;
    }

    static String cookie(HttpServletRequest request, String portal) {
        if (portal == null || !ROLES.contains(portal) || request.getCookies() == null) return null;
        for (Cookie c : request.getCookies()) if (c.getName().equals("pc_" + portal)) return c.getValue();
        return null;
    }

    static String random() {
        byte[] bytes = new byte[32];
        new SecureRandom().nextBytes(bytes);
        return HexFormat.of().formatHex(bytes);
    }

    static String hash(String value) {
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
