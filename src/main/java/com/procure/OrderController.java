package com.procure;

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

@RestController
@RequestMapping("/api/v1/orders")
public class OrderController {
    private static final Map<String, String> NEXT =
            Map.of("pending", "accepted", "accepted", "processing", "processing", "shipped", "shipped", "delivered");
    private static final String SELECT = """
            SELECT o.id, o.request_id, o.customer_id, o.seller_id, o.total_price, o.promised_date, o.delivered_at,
                   o.status, o.created_at, r.product_name, p.company, u.name AS customer, s.rating
            FROM orders o JOIN procurement_requests r ON r.id = o.request_id
            JOIN seller_profiles p ON p.user_id = o.seller_id JOIN users u ON u.id = o.customer_id
            LEFT JOIN supplier_reviews s ON s.order_id = o.id
            """;
    private final Db db;
    private final Events events;

    OrderController(Db db, Events events) {
        this.db = db;
        this.events = events;
    }

    @GetMapping
    public List<Map<String, Object>> list(@RequestAttribute("me") Me me) {
        if (me.is("admin")) return db.list(SELECT + "ORDER BY o.id DESC LIMIT 200");
        String column = me.is("seller") ? "o.seller_id" : "o.customer_id";
        return db.list(SELECT + "WHERE " + column + " = ? ORDER BY o.id DESC", me.id());
    }

    private Map<String, Object> party(Me me, int id) {
        var order = db.one(SELECT + "WHERE o.id = ?", id);
        boolean mine = me.is("admin") || Db.num(order, me.is("seller") ? "seller_id" : "customer_id") == me.id();
        if (!mine) throw ApiException.notFound();
        return order;
    }

    @GetMapping("/{id}/history")
    public List<Map<String, Object>> history(@RequestAttribute("me") Me me, @PathVariable int id) {
        party(me, id);
        return db.list("SELECT from_status, to_status, note, created_at FROM order_status_history"
                + " WHERE order_id = ? ORDER BY id", id);
    }

    @PostMapping("/{id}/status")
    @Transactional
    public Map<String, Object> status(@RequestAttribute("me") Me me, @PathVariable int id,
            @RequestBody Map<String, Object> body) {
        party(me, id);
        var in = new Input(body);
        String to = in.text("status", 12);
        String note = in.optional("note", 500);
        var order = db.one("SELECT * FROM orders WHERE id = ? FOR UPDATE", id);
        String from = (String) order.get("status");
        boolean early = from.equals("pending") || from.equals("accepted");
        boolean allowed = to.equals("cancelled")
                ? (early && !me.is("admin")) || (me.is("admin") && !from.equals("delivered") && !from.equals("cancelled"))
                : me.is("seller") && to.equals(NEXT.get(from));
        if (!allowed) throw ApiException.conflict("You cannot change this order from " + from + " to " + to);
        if (to.equals("cancelled") && note == null) throw ApiException.invalid("note", "Give a reason");
        db.update("UPDATE orders SET status = ?, delivered_at = IF(? = 'delivered', UTC_TIMESTAMP(), NULL) WHERE id = ?",
                to, to, id);
        db.update("INSERT INTO order_status_history (order_id, from_status, to_status, actor_id, note)"
                + " VALUES (?, ?, ?, ?, ?)", id, from, to, me.id(), note);
        if (to.equals("delivered"))
            db.update("UPDATE procurement_requests SET status = 'completed' WHERE id = ?", order.get("request_id"));
        if (to.equals("cancelled")) {
            // The request can be awarded again; other quotations that are still valid come back.
            db.update("UPDATE procurement_requests SET status = 'open' WHERE id = ?", order.get("request_id"));
            db.update("""
                    UPDATE quotations SET status = IF(id = ?, 'rejected', 'submitted')
                    WHERE request_id = ? AND status IN ('accepted', 'rejected') AND (id = ? OR valid_until >= UTC_DATE())""",
                    order.get("quotation_id"), order.get("request_id"), order.get("quotation_id"));
        }
        for (String party : List.of("customer_id", "seller_id"))
            if (Db.num(order, party) != me.id())
                events.notify(Db.num(order, party), "ORDER_STATUS", Map.of("order_id", id, "status", to));
        events.audit(me.id(), "ORDER_" + to.toUpperCase(), "order", id);
        return Map.of("id", id, "status", to);
    }

    @PostMapping("/{id}/review")
    @Transactional
    public Map<String, Object> review(@RequestAttribute("me") Me me, @PathVariable int id,
            @RequestBody Map<String, Object> body) {
        me.require("customer");
        var order = party(me, id);
        if (!order.get("status").equals("delivered")) throw ApiException.conflict("Review after delivery");
        var in = new Input(body);
        db.update("INSERT INTO supplier_reviews (order_id, seller_id, customer_id, rating, comment) VALUES (?, ?, ?, ?, ?)",
                id, order.get("seller_id"), me.id(), in.whole("rating", 1, 5), in.optional("comment", 1000));
        events.audit(me.id(), "REVIEW", "order", id);
        return Map.of("id", id);
    }
}
