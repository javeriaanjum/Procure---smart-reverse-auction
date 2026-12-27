package com.procure;

import java.util.LinkedHashMap;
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

/** Dashboard, notifications, complaints and administration. */
@RestController
@RequestMapping("/api/v1")
public class PortalController {
    private final Db db;
    private final Events events;
    private final Scoring scoring;

    PortalController(Db db, Events events, Scoring scoring) {
        this.db = db;
        this.events = events;
        this.scoring = scoring;
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard(@RequestAttribute("me") Me me) {
        var out = new LinkedHashMap<String, Object>();
        if (me.is("customer")) {
            out.put("monthly", db.list("SELECT month, order_count, spent FROM v_monthly_spending"
                    + " WHERE customer_id = ? ORDER BY month", me.id()));
            out.put("savings", db.list("SELECT COALESCE(SUM(savings), 0) AS total FROM v_savings WHERE customer_id = ?",
                    me.id()).get(0).get("total"));
        } else if (me.is("seller")) {
            out.put("performance", db.one("SELECT * FROM v_supplier_performance WHERE seller_id = ?", me.id()));
            out.put("revenue", db.list("SELECT COALESCE(SUM(total_price), 0) AS total FROM orders"
                    + " WHERE seller_id = ? AND status = 'delivered'", me.id()).get(0).get("total"));
        } else {
            out.put("counts", db.one("""
                    SELECT (SELECT COUNT(*) FROM users WHERE role = 'customer') AS customers,
                           (SELECT COUNT(*) FROM users WHERE role = 'seller') AS sellers,
                           (SELECT COUNT(*) FROM procurement_requests) AS requests,
                           (SELECT COUNT(*) FROM quotations) AS quotations,
                           (SELECT COUNT(*) FROM orders) AS orders,
                           (SELECT COUNT(*) FROM complaints WHERE status <> 'resolved') AS open_complaints"""));
        }
        return out;
    }

    @GetMapping("/notifications")
    public List<Map<String, Object>> notifications(@RequestAttribute("me") Me me) {
        return db.list("SELECT id, type, params, read_at, created_at FROM notifications WHERE user_id = ?"
                + " ORDER BY id DESC LIMIT 30", me.id());
    }

    @PostMapping("/notifications/read-all")
    public Map<String, Object> read(@RequestAttribute("me") Me me) {
        db.update("UPDATE notifications SET read_at = UTC_TIMESTAMP() WHERE user_id = ? AND read_at IS NULL", me.id());
        return Map.of("ok", true);
    }

    @GetMapping("/complaints")
    public List<Map<String, Object>> complaints(@RequestAttribute("me") Me me) {
        String sql = "SELECT c.*, u.name, u.role FROM complaints c JOIN users u ON u.id = c.raised_by ";
        if (me.is("admin")) return db.list(sql + "ORDER BY c.id DESC LIMIT 200");
        return db.list(sql + "WHERE c.raised_by = ? ORDER BY c.id DESC", me.id());
    }

    @PostMapping("/complaints")
    @Transactional
    public Map<String, Object> complain(@RequestAttribute("me") Me me, @RequestBody Map<String, Object> body) {
        me.require("customer", "seller");
        var in = new Input(body);
        Integer order = null;
        if (in.optional("order_id", 10) != null) {
            order = in.whole("order_id", 1, Integer.MAX_VALUE);
            db.one("SELECT id FROM orders WHERE id = ? AND (customer_id = ? OR seller_id = ?)", order, me.id(), me.id());
        }
        int id = db.insert("INSERT INTO complaints (raised_by, order_id, subject, body) VALUES (?, ?, ?, ?)",
                me.id(), order, in.text("subject", 160), in.text("body", 4000));
        events.audit(me.id(), "COMPLAINT", "complaint", id);
        return Map.of("id", id);
    }

    @PostMapping("/admin/complaints/{id}/resolve")
    @Transactional
    public Map<String, Object> resolve(@RequestAttribute("me") Me me, @PathVariable int id,
            @RequestBody Map<String, Object> body) {
        me.require("admin");
        var complaint = db.one("SELECT raised_by, subject FROM complaints WHERE id = ?", id);
        db.update("UPDATE complaints SET status = 'resolved', resolution = ? WHERE id = ?",
                new Input(body).text("resolution", 1000), id);
        events.notify(Db.num(complaint, "raised_by"), "COMPLAINT_RESOLVED", Map.of("subject", complaint.get("subject")));
        events.audit(me.id(), "RESOLVE_COMPLAINT", "complaint", id);
        return Map.of("id", id);
    }

    @GetMapping("/admin/users")
    public List<Map<String, Object>> users(@RequestAttribute("me") Me me) {
        me.require("admin");
        return db.list("SELECT id, name, email, role, status, created_at FROM users ORDER BY id");
    }

    @PostMapping("/admin/users/{id}/status")
    @Transactional
    public Map<String, Object> userStatus(@RequestAttribute("me") Me me, @PathVariable int id,
            @RequestBody Map<String, Object> body) {
        me.require("admin");
        String status = new Input(body).text("status", 10);
        if (!status.equals("active") && !status.equals("suspended"))
            throw ApiException.invalid("status", "Use active or suspended");
        if (id == me.id()) throw ApiException.conflict("You cannot change your own account");
        db.one("SELECT id FROM users WHERE id = ?", id);
        db.update("UPDATE users SET status = ? WHERE id = ?", status, id);
        if (status.equals("suspended")) db.update("DELETE FROM sessions WHERE user_id = ?", id);
        events.audit(me.id(), status.equals("suspended") ? "SUSPEND_USER" : "ACTIVATE_USER", "user", id);
        return Map.of("id", id);
    }

    @GetMapping("/admin/weights")
    public Map<String, Object> weights(@RequestAttribute("me") Me me) {
        me.require("admin");
        return scoring.weights();
    }

    @PostMapping("/admin/weights")
    @Transactional
    public Map<String, Object> setWeights(@RequestAttribute("me") Me me, @RequestBody Map<String, Object> body) {
        me.require("admin");
        var in = new Input(body);
        int price = in.whole("price", 0, 100), delivery = in.whole("delivery", 0, 100),
                warranty = in.whole("warranty", 0, 100), rating = in.whole("rating", 0, 100);
        if (price + delivery + warranty + rating != 100)
            throw ApiException.invalid("price", "The four weights must total 100");
        int id = db.insert("INSERT INTO scoring_weights (price, delivery, warranty, rating, set_by) VALUES (?, ?, ?, ?, ?)",
                price, delivery, warranty, rating, me.id());
        events.audit(me.id(), "SET_WEIGHTS", "weights", id);
        return scoring.weights();
    }

    @GetMapping("/admin/audit-logs")
    public List<Map<String, Object>> audit(@RequestAttribute("me") Me me) {
        me.require("admin");
        return db.list("SELECT a.id, u.name, a.action, a.entity, a.entity_id, a.created_at FROM audit_logs a"
                + " LEFT JOIN users u ON u.id = a.actor_id ORDER BY a.id DESC LIMIT 200");
    }
}
