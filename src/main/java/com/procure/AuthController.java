package com.procure;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class AuthController {
    private final Db db;
    private final Events events;
    private final BCryptPasswordEncoder passwords = new BCryptPasswordEncoder();
    // failed logins per email: {count, first failure time}
    private final Map<String, long[]> failures = new ConcurrentHashMap<>();

    AuthController(Db db, Events events) {
        this.db = db;
        this.events = events;
    }

    @PostMapping("/auth/register")
    @Transactional
    public Map<String, Object> register(@RequestBody Map<String, Object> body) {
        var in = new Input(body);
        String role = in.text("role", 10);
        if (!role.equals("customer") && !role.equals("seller"))
            throw ApiException.invalid("role", "Choose customer or seller");
        String email = in.text("email", 190).toLowerCase();
        if (!email.matches("[^@\\s]+@[^@\\s]+\\.[^@\\s]+")) throw ApiException.invalid("email", "Enter a valid email");
        String password = in.text("password", 72);
        if (password.length() < 8) throw ApiException.invalid("password", "Use at least 8 characters");
        if (db.count("SELECT COUNT(*) FROM users WHERE email = ?", email) > 0)
            throw ApiException.conflict("That email is already registered");
        int id = db.insert("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)",
                in.text("name", 120), email, passwords.encode(password), role);
        if (role.equals("seller"))
            db.update("INSERT INTO seller_profiles (user_id, company, phone, city) VALUES (?, ?, ?, ?)",
                    id, in.text("company", 160), in.optional("phone", 20), in.optional("city", 80));
        else
            db.update("INSERT INTO customer_profiles (user_id, organisation, phone, city) VALUES (?, ?, ?, ?)",
                    id, in.optional("company", 160), in.optional("phone", 20), in.optional("city", 80));
        events.audit(id, "REGISTER", "user", id);
        return Map.of("id", id);
    }

    @PostMapping("/auth/login")
    public Map<String, Object> login(@RequestBody Map<String, Object> body, HttpServletResponse response) {
        var in = new Input(body);
        String email = in.text("email", 190).toLowerCase();
        String portal = in.text("portal", 10);
        long now = System.currentTimeMillis();
        long[] failed = failures.get(email);
        if (failed != null && failed[0] >= 5 && now - failed[1] < 900_000)
            throw new ApiException(429, "TOO_MANY_ATTEMPTS", "Too many attempts. Try again in 15 minutes");
        var rows = db.list("SELECT id, role, status, password_hash FROM users WHERE email = ?", email);
        if (rows.isEmpty() || !rows.get(0).get("role").equals(portal)
                || !passwords.matches(in.text("password", 72), (String) rows.get(0).get("password_hash"))) {
            failures.merge(email, new long[] {1, now},
                    (old, add) -> now - old[1] < 900_000 ? new long[] {old[0] + 1, old[1]} : add);
            throw new ApiException(401, "BAD_LOGIN", "Wrong email or password for this portal");
        }
        var user = rows.get(0);
        if (user.get("status").equals("suspended"))
            throw new ApiException(403, "SUSPENDED", "This account is suspended");
        failures.remove(email);
        String token = Security.random();
        db.update("""
                INSERT INTO sessions (user_id, token_hash, csrf_token, expires_at)
                VALUES (?, ?, ?, UTC_TIMESTAMP() + INTERVAL 8 HOUR)""",
                user.get("id"), Security.hash(token), Security.random());
        cookie(response, portal, token, Duration.ofHours(8));
        return Map.of("role", portal);
    }

    private void cookie(HttpServletResponse response, String portal, String value, Duration age) {
        response.addHeader(HttpHeaders.SET_COOKIE, ResponseCookie.from("pc_" + portal, value)
                .httpOnly(true).sameSite("Strict").path("/").maxAge(age).build().toString());
    }

    @PostMapping("/auth/logout")
    public Map<String, Object> logout(@RequestAttribute("me") Me me, HttpServletRequest request,
            HttpServletResponse response) {
        db.update("DELETE FROM sessions WHERE token_hash = ?", Security.hash(Security.cookie(request, me.role())));
        cookie(response, me.role(), "", Duration.ZERO);
        return Map.of("ok", true);
    }

    @GetMapping("/auth/me")
    public Map<String, Object> me(@RequestAttribute("me") Me me) {
        return Map.of("id", me.id(), "role", me.role(), "name", me.name(), "email", me.email(),
                "csrf_token", me.csrf());
    }

    @GetMapping("/categories")
    public List<Map<String, Object>> categories() {
        return db.list("SELECT id, slug FROM categories ORDER BY id");
    }

    @GetMapping("/profile/categories")
    public List<Map<String, Object>> mine(@RequestAttribute("me") Me me) {
        me.require("seller");
        return db.list("SELECT category_id FROM seller_categories WHERE seller_id = ?", me.id());
    }

    @PutMapping("/profile/categories")
    @Transactional
    public Map<String, Object> save(@RequestAttribute("me") Me me, @RequestBody Map<String, Object> body) {
        me.require("seller");
        if (!(body.get("category_ids") instanceof List<?> ids))
            throw ApiException.invalid("category_ids", "Choose categories");
        db.update("DELETE FROM seller_categories WHERE seller_id = ?", me.id());
        for (Object raw : ids.stream().distinct().toList()) {
            int id = new Input(new LinkedHashMap<>(Map.of("id", raw))).whole("id", 1, Integer.MAX_VALUE);
            db.one("SELECT id FROM categories WHERE id = ?", id);
            db.update("INSERT INTO seller_categories (seller_id, category_id) VALUES (?, ?)", me.id(), id);
        }
        return Map.of("ok", true);
    }
}
