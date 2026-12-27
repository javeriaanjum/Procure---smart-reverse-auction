package com.procure;

import java.util.Map;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

/** Audit trail and notifications. */
@Component
public class Events {
    private final Db db;
    private final ObjectMapper json;

    Events(Db db, ObjectMapper json) {
        this.db = db;
        this.json = json;
    }

    void audit(Integer actor, String action, String entity, Integer entityId) {
        db.update("INSERT INTO audit_logs (actor_id, action, entity, entity_id) VALUES (?, ?, ?, ?)",
                actor, action, entity, entityId);
    }

    void notify(int userId, String type, Map<String, ?> params) {
        db.update("INSERT INTO notifications (user_id, type, params) VALUES (?, ?, ?)",
                userId, type, json.writeValueAsString(params));
    }

    /** Reminds customers of deadlines in the next 24 hours, once per request. */
    @Scheduled(initialDelay = 10_000, fixedDelay = 3_600_000)
    void deadlines() {
        db.update("""
                INSERT IGNORE INTO notifications (user_id, type, params, dedupe_key)
                SELECT customer_id, 'DEADLINE_SOON', JSON_OBJECT('product', product_name), CONCAT('deadline:', id)
                FROM procurement_requests
                WHERE status = 'open' AND deadline_at > UTC_TIMESTAMP()
                  AND deadline_at <= UTC_TIMESTAMP() + INTERVAL 24 HOUR""");
    }
}
