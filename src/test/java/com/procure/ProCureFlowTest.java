package com.procure;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.net.CookieManager;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** End-to-end tests over real HTTP against a real MySQL database. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ProCureFlowTest {
    @Value("${local.server.port}")
    int port;

    private final ObjectMapper json = new ObjectMapper();

    class User {
        final HttpClient http = HttpClient.newBuilder().cookieHandler(new CookieManager()).build();
        final String portal;
        String csrf = "";

        User(String portal) { this.portal = portal; }

        JsonNode call(int expected, String method, String path, Object body) throws Exception {
            var request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/v1" + path))
                    .header("Content-Type", "application/json").header("X-Portal", portal).header("X-CSRF-Token", csrf)
                    .method(method, body == null ? HttpRequest.BodyPublishers.noBody()
                            : HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body))).build();
            var response = http.send(request, HttpResponse.BodyHandlers.ofString());
            assertEquals(expected, response.statusCode(), method + " " + path + " -> " + response.body());
            return json.readTree(response.body());
        }

        JsonNode get(String path) throws Exception { return call(200, "GET", path, null); }
        JsonNode post(String path, Object body) throws Exception { return call(200, "POST", path, body); }

        User login(String email, String password) throws Exception {
            post("/auth/login", Map.of("email", email, "password", password, "portal", portal));
            csrf = get("/auth/me").get("csrf_token").asString();
            return this;
        }
    }

    private User demo(String role, String email) throws Exception {
        return new User(role).login(email, "Procure@123");
    }

    @Test
    void workedExampleAndFullFlow() throws Exception {
        var customer = demo("customer", "customer@procure.test");
        var admin = demo("admin", "admin@procure.test");

        var ranked = customer.get("/requests/1/comparison").get("ranked");
        assertEquals(90.95, ranked.get(0).get("total_score").asDouble());
        assertEquals(78.24, ranked.get(1).get("total_score").asDouble());
        assertEquals(77.32, ranked.get(2).get("total_score").asDouble());

        // register, duplicate email, categories
        var account = Map.of("role", "seller", "name", "New Seller", "company", "New Co",
                "email", "new@procure.test", "password", "Secret123!");
        new User("").post("/auth/register", account);
        new User("").call(409, "POST", "/auth/register", account);
        var seller = new User("seller").login("new@procure.test", "Secret123!");
        seller.call(200, "PUT", "/profile/categories", Map.of("category_ids", List.of(2)));

        var fields = Map.of("category_id", 2, "product_name", "Desk", "description", "Wooden desk",
                "quantity", 5, "unit", "pieces", "budget", 50000, "delivery_location", "Mysuru",
                "expected_date", LocalDate.now().plusDays(40).toString(),
                "deadline_at", Instant.now().plus(10, ChronoUnit.DAYS).toString());
        int request = customer.post("/requests", fields).get("id").asInt();
        customer.call(200, "PUT", "/requests/" + request, fields);

        var quote = Map.of("unit_price", 9000, "available_qty", 5, "delivery_days", 7, "warranty_months", 12,
                "description", "Teak desk", "valid_until", LocalDate.now().plusDays(30).toString());
        int quoteId = seller.post("/requests/" + request + "/quotations", quote).get("id").asInt();
        assertEquals(quoteId, seller.post("/requests/" + request + "/quotations", quote).get("id").asInt());

        // permissions and CSRF
        seller.call(403, "GET", "/requests/" + request + "/comparison", null);
        demo("customer", "customer2@procure.test").call(404, "GET", "/requests/" + request, null);
        demo("seller", "seller.a@procure.test").call(404, "POST", "/quotations/" + quoteId + "/withdraw", null);
        customer.call(403, "GET", "/admin/users", null);
        var token = customer.csrf;
        customer.csrf = "wrong";
        customer.call(403, "POST", "/quotations/" + quoteId + "/accept", null);
        customer.csrf = token;

        // award, fulfil, review, complain
        int order = customer.post("/quotations/" + quoteId + "/accept", Map.of()).get("order_id").asInt();
        customer.call(409, "POST", "/quotations/" + quoteId + "/accept", null);
        customer.call(409, "POST", "/orders/" + order + "/status", Map.of("status", "accepted"));
        for (var status : List.of("accepted", "processing", "shipped", "delivered"))
            seller.post("/orders/" + order + "/status", Map.of("status", status));
        customer.post("/orders/" + order + "/review", Map.of("rating", 5));
        customer.call(409, "POST", "/orders/" + order + "/review", Map.of("rating", 5));
        int complaint = customer.post("/complaints", Map.of("order_id", order, "subject", "Scratch", "body", "Minor"))
                .get("id").asInt();
        customer.get("/notifications");
        customer.get("/dashboard");
        seller.get("/dashboard");
        seller.get("/orders/" + order + "/history");

        // administration
        admin.post("/admin/complaints/" + complaint + "/resolve", Map.of("resolution", "Refunded"));
        admin.call(422, "POST", "/admin/weights", Map.of("price", 40, "delivery", 25, "warranty", 15, "rating", 10));
        admin.get("/dashboard");
        admin.get("/admin/audit-logs");
        int sellerId = seller.get("/auth/me").get("id").asInt();
        admin.post("/admin/users/" + sellerId + "/status", Map.of("status", "suspended"));
        seller.call(401, "GET", "/auth/me", null);

        // cancelling an order reopens the request
        var gamma = demo("seller", "seller.c@procure.test");
        int second = customer.post("/requests", fields).get("id").asInt();
        int other = gamma.post("/requests/" + second + "/quotations", quote).get("id").asInt();
        int cancelled = customer.post("/quotations/" + other + "/accept", Map.of()).get("order_id").asInt();
        customer.post("/orders/" + cancelled + "/status", Map.of("status", "cancelled", "note", "Changed plans"));
        assertEquals("open", customer.get("/requests/" + second).get("status").asString());
        customer.post("/requests/" + second + "/cancel", Map.of());
    }
}
