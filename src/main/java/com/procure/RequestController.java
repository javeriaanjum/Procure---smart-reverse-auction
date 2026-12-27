package com.procure;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/requests")
public class RequestController {
    private static final String SELECT = """
            SELECT r.*, c.slug AS category FROM v_requests r JOIN categories c ON c.id = r.category_id
            """;
    // A seller sees open requests in their categories, plus requests they have quoted on.
    private static final String SELLER = """
             ((r.effective_status = 'open' AND r.category_id IN
                 (SELECT category_id FROM seller_categories WHERE seller_id = ?))
              OR r.id IN (SELECT request_id FROM quotations WHERE seller_id = ?))""";
    private final Db db;
    private final Events events;
    private final Scoring scoring;

    RequestController(Db db, Events events, Scoring scoring) {
        this.db = db;
        this.events = events;
        this.scoring = scoring;
    }

    @GetMapping
    public List<Map<String, Object>> list(@RequestAttribute("me") Me me) {
        if (me.is("customer"))
            return db.list("""
                    SELECT r.*, c.slug AS category,
                      (SELECT COUNT(*) FROM quotations q WHERE q.request_id = r.id AND q.status <> 'withdrawn') AS quote_count
                    FROM v_requests r JOIN categories c ON c.id = r.category_id
                    WHERE r.customer_id = ? ORDER BY r.id DESC""", me.id());
        if (me.is("seller")) return db.list(SELECT + "WHERE" + SELLER + " ORDER BY r.id DESC", me.id(), me.id());
        return db.list(SELECT + "ORDER BY r.id DESC LIMIT 200");
    }

    Map<String, Object> visible(Me me, int id) {
        if (me.is("customer")) return db.one(SELECT + "WHERE r.id = ? AND r.customer_id = ?", id, me.id());
        if (me.is("seller")) return db.one(SELECT + "WHERE r.id = ? AND" + SELLER, id, me.id(), me.id());
        return db.one(SELECT + "WHERE r.id = ?", id);
    }

    @GetMapping("/{id}")
    public Map<String, Object> get(@RequestAttribute("me") Me me, @PathVariable int id) {
        return visible(me, id);
    }

    private record Fields(int category, String product, String description, int quantity, String unit,
            java.math.BigDecimal budget, String location, LocalDate expected, LocalDateTime deadline) {}

    private Fields read(Map<String, Object> body) {
        var in = new Input(body);
        var f = new Fields(in.whole("category_id", 1, Integer.MAX_VALUE), in.text("product_name", 160),
                in.text("description", 4000), in.whole("quantity", 1, 1_000_000), in.text("unit", 30),
                in.money("budget"), in.text("delivery_location", 200), in.date("expected_date"),
                in.instant("deadline_at"));
        db.one("SELECT id FROM categories WHERE id = ?", f.category());
        if (!f.deadline().isAfter(LocalDateTime.now(ZoneOffset.UTC)))
            throw ApiException.invalid("deadline_at", "The quotation deadline must be in the future");
        if (f.expected().isBefore(f.deadline().toLocalDate()))
            throw ApiException.invalid("expected_date", "Delivery date cannot be before the deadline");
        return f;
    }

    @PostMapping
    @Transactional
    public Map<String, Object> create(@RequestAttribute("me") Me me, @RequestBody Map<String, Object> body) {
        me.require("customer");
        var f = read(body);
        int id = db.insert("""
                INSERT INTO procurement_requests (customer_id, category_id, product_name, description, quantity, unit,
                  budget, delivery_location, expected_date, deadline_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                me.id(), f.category(), f.product(), f.description(), f.quantity(), f.unit(), f.budget(),
                f.location(), f.expected(), f.deadline());
        events.audit(me.id(), "CREATE_REQUEST", "request", id);
        return Map.of("id", id);
    }

    @PutMapping("/{id}")
    @Transactional
    public Map<String, Object> edit(@RequestAttribute("me") Me me, @PathVariable int id,
            @RequestBody Map<String, Object> body) {
        me.require("customer");
        var old = db.one("SELECT * FROM procurement_requests WHERE id = ? AND customer_id = ? FOR UPDATE", id, me.id());
        if (!old.get("status").equals("open")) throw ApiException.conflict("Only open requests can be edited");
        var f = read(body);
        if (db.count("SELECT COUNT(*) FROM quotations WHERE request_id = ? AND status <> 'withdrawn'", id) > 0) {
            boolean unchanged = f.category() == Db.num(old, "category_id") && f.quantity() == Db.num(old, "quantity")
                    && f.product().equals(old.get("product_name")) && f.unit().equals(old.get("unit"))
                    && f.location().equals(old.get("delivery_location"))
                    && f.expected().toString().equals(old.get("expected_date"))
                    && f.budget().compareTo((java.math.BigDecimal) old.get("budget")) == 0
                    && f.description().startsWith((String) old.get("description"));
            if (!unchanged)
                throw ApiException.conflict("Quotations exist: you can only add notes or extend the deadline");
        }
        db.update("""
                UPDATE procurement_requests SET category_id = ?, product_name = ?, description = ?, quantity = ?,
                  unit = ?, budget = ?, delivery_location = ?, expected_date = ?, deadline_at = ? WHERE id = ?""",
                f.category(), f.product(), f.description(), f.quantity(), f.unit(), f.budget(), f.location(),
                f.expected(), f.deadline(), id);
        events.audit(me.id(), "EDIT_REQUEST", "request", id);
        return Map.of("id", id);
    }

    @PostMapping("/{id}/cancel")
    @Transactional
    public Map<String, Object> cancel(@RequestAttribute("me") Me me, @PathVariable int id) {
        me.require("customer", "admin");
        var request = visible(me, id);
        if (db.update("UPDATE procurement_requests SET status = 'cancelled' WHERE id = ? AND status = 'open'", id) == 0)
            throw ApiException.conflict("Only a request without an order can be cancelled");
        for (var q : db.list("SELECT seller_id FROM quotations WHERE request_id = ? AND status = 'submitted'", id))
            events.notify(Db.num(q, "seller_id"), "REQUEST_CANCELLED", Map.of("product", request.get("product_name")));
        db.update("UPDATE quotations SET status = 'rejected' WHERE request_id = ? AND status = 'submitted'", id);
        events.audit(me.id(), "CANCEL_REQUEST", "request", id);
        return Map.of("id", id);
    }

    @GetMapping("/{id}/comparison")
    public Map<String, Object> comparison(@RequestAttribute("me") Me me, @PathVariable int id) {
        me.require("customer", "admin");
        var request = visible(me, id);
        var result = new LinkedHashMap<String, Object>();
        result.put("request", request);
        result.putAll(scoring.compare(request));
        return result;
    }
}
