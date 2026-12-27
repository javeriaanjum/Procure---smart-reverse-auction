package com.procure;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.ObjectMapper;

@RestController
@RequestMapping("/api/v1")
public class QuotationController {
    private final Db db;
    private final Events events;
    private final Scoring scoring;
    private final ObjectMapper json;

    QuotationController(Db db, Events events, Scoring scoring, ObjectMapper json) {
        this.db = db;
        this.events = events;
        this.scoring = scoring;
        this.json = json;
    }

    @GetMapping("/quotations")
    public List<Map<String, Object>> list(@RequestAttribute("me") Me me) {
        String sql = """
                SELECT q.*, r.product_name, r.quantity, r.effective_status AS request_status, p.company
                FROM quotations q JOIN v_requests r ON r.id = q.request_id
                JOIN seller_profiles p ON p.user_id = q.seller_id """;
        if (me.is("seller")) return db.list(sql + " WHERE q.seller_id = ? ORDER BY q.id DESC", me.id());
        if (me.is("customer")) return db.list(sql + " WHERE r.customer_id = ? ORDER BY q.id DESC", me.id());
        return db.list(sql + " ORDER BY q.id DESC LIMIT 200");
    }

    /** Creates the seller's quotation for a request, or updates the one they already have. */
    @PostMapping("/requests/{requestId}/quotations")
    @Transactional
    public Map<String, Object> submit(@RequestAttribute("me") Me me, @PathVariable int requestId,
            @RequestBody Map<String, Object> body) {
        me.require("seller");
        var request = db.one("""
                SELECT r.*, (r.deadline_at > UTC_TIMESTAMP()) AS in_time FROM procurement_requests r
                WHERE r.id = ? AND r.category_id IN (SELECT category_id FROM seller_categories WHERE seller_id = ?)
                FOR UPDATE""", requestId, me.id());
        if (!request.get("status").equals("open") || ((Number) request.get("in_time")).intValue() == 0)
            throw ApiException.conflict("This request is no longer accepting quotations");
        var in = new Input(body);
        BigDecimal unit = in.money("unit_price");
        int available = in.whole("available_qty", 1, 1_000_000);
        BigDecimal total = unit.multiply(BigDecimal.valueOf(Math.min(available, Db.num(request, "quantity"))));
        int days = in.whole("delivery_days", 1, 3650);
        int warranty = in.whole("warranty_months", 0, 600);
        LocalDate valid = in.date("valid_until");
        if (valid.isBefore(LocalDate.now(ZoneOffset.UTC)))
            throw ApiException.invalid("valid_until", "Validity date is in the past");
        String description = in.text("description", 4000);

        var existing = db.list("SELECT id, status FROM quotations WHERE request_id = ? AND seller_id = ?",
                requestId, me.id());
        int id;
        if (existing.isEmpty()) {
            id = db.insert("""
                    INSERT INTO quotations (request_id, seller_id, unit_price, total_price, available_qty, delivery_days,
                      warranty_months, warranty_terms, description, offers, valid_until)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""", requestId, me.id(), unit, total, available, days,
                    warranty, in.optional("warranty_terms", 500), description, in.optional("offers", 500), valid);
            events.notify(Db.num(request, "customer_id"), "NEW_QUOTATION",
                    Map.of("product", request.get("product_name"), "request_id", requestId));
        } else {
            if (existing.get(0).get("status").equals("rejected"))
                throw ApiException.conflict("The customer rejected your quotation for this request");
            id = Db.num(existing.get(0), "id");
            db.update("""
                    UPDATE quotations SET unit_price = ?, total_price = ?, available_qty = ?, delivery_days = ?,
                      warranty_months = ?, warranty_terms = ?, description = ?, offers = ?, valid_until = ?,
                      status = 'submitted' WHERE id = ?""", unit, total, available, days, warranty,
                    in.optional("warranty_terms", 500), description, in.optional("offers", 500), valid, id);
        }
        events.audit(me.id(), "SUBMIT_QUOTATION", "quotation", id);
        return Map.of("id", id);
    }

    @PostMapping("/quotations/{id}/withdraw")
    @Transactional
    public Map<String, Object> withdraw(@RequestAttribute("me") Me me, @PathVariable int id) {
        me.require("seller");
        db.one("SELECT id FROM quotations WHERE id = ? AND seller_id = ?", id, me.id());
        int changed = db.update("""
                UPDATE quotations q JOIN procurement_requests r ON r.id = q.request_id SET q.status = 'withdrawn'
                WHERE q.id = ? AND q.status = 'submitted' AND r.status = 'open' AND r.deadline_at > UTC_TIMESTAMP()""", id);
        if (changed == 0) throw ApiException.conflict("This quotation can no longer be withdrawn");
        events.audit(me.id(), "WITHDRAW_QUOTATION", "quotation", id);
        return Map.of("id", id);
    }

    /** Locks the request row so that two selections cannot run together. */
    private Map<String, Object> owned(Me me, int quotationId) {
        me.require("customer");
        var found = db.one("""
                SELECT q.request_id FROM quotations q JOIN procurement_requests r ON r.id = q.request_id
                WHERE q.id = ? AND r.customer_id = ?""", quotationId, me.id());
        var request = db.one("SELECT * FROM procurement_requests WHERE id = ? FOR UPDATE", found.get("request_id"));
        if (!request.get("status").equals("open")) throw ApiException.conflict("This request is not open");
        return request;
    }

    @PostMapping("/quotations/{id}/reject")
    @Transactional
    public Map<String, Object> reject(@RequestAttribute("me") Me me, @PathVariable int id) {
        var request = owned(me, id);
        var quote = db.one("SELECT seller_id FROM quotations WHERE id = ? AND status = 'submitted' FOR UPDATE", id);
        db.update("UPDATE quotations SET status = 'rejected' WHERE id = ?", id);
        events.notify(Db.num(quote, "seller_id"), "QUOTATION_REJECTED", Map.of("product", request.get("product_name")));
        events.audit(me.id(), "REJECT_QUOTATION", "quotation", id);
        return Map.of("id", id);
    }

    @PostMapping("/quotations/{id}/accept")
    @Transactional
    @SuppressWarnings("unchecked")
    public Map<String, Object> accept(@RequestAttribute("me") Me me, @PathVariable int id) {
        var request = owned(me, id);
        int requestId = Db.num(request, "id");
        var comparison = scoring.compare(request);
        // Partial-quantity, expired and withdrawn quotations are not in the ranking, so cannot be selected.
        var quote = ((List<Map<String, Object>>) comparison.get("ranked")).stream()
                .filter(q -> Db.num(q, "id") == id && q.get("status").equals("submitted")).findFirst()
                .orElseThrow(() -> ApiException.conflict("This quotation cannot be selected"));
        int orderId = db.insert("""
                INSERT INTO orders (request_id, quotation_id, customer_id, seller_id, total_price, promised_date,
                  score_snapshot) VALUES (?, ?, ?, ?, ?, UTC_DATE() + INTERVAL ? DAY, ?)""",
                requestId, id, me.id(), quote.get("seller_id"), quote.get("total_price"), quote.get("delivery_days"),
                json.writeValueAsString(comparison));
        for (var other : db.list("""
                SELECT seller_id FROM quotations WHERE request_id = ? AND id <> ? AND status = 'submitted'""",
                requestId, id))
            events.notify(Db.num(other, "seller_id"), "QUOTATION_REJECTED",
                    Map.of("product", request.get("product_name")));
        db.update("UPDATE quotations SET status = 'rejected' WHERE request_id = ? AND id <> ? AND status = 'submitted'",
                requestId, id);
        db.update("UPDATE quotations SET status = 'accepted' WHERE id = ?", id);
        db.update("UPDATE procurement_requests SET status = 'awarded' WHERE id = ?", requestId);
        db.update("INSERT INTO order_status_history (order_id, to_status, actor_id) VALUES (?, 'pending', ?)",
                orderId, me.id());
        events.notify(Db.num(quote, "seller_id"), "QUOTATION_ACCEPTED", Map.of("product", request.get("product_name")));
        events.audit(me.id(), "ACCEPT_QUOTATION", "quotation", id);
        return Map.of("order_id", orderId);
    }
}
