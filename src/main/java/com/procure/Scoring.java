package com.procure;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

/** Weighted comparison of independent quotations. Sellers never see each other's offers. */
@Component
public class Scoring {
    private final Db db;

    Scoring(Db db) { this.db = db; }

    Map<String, Object> weights() {
        return db.one("SELECT price, delivery, warranty, rating FROM scoring_weights ORDER BY id DESC LIMIT 1");
    }

    Map<String, Object> compare(Map<String, Object> request) {
        var weights = weights();
        var quotes = db.list("""
                SELECT q.*, p.company, s.avg_rating, s.review_count, (q.valid_until < UTC_DATE()) AS expired
                FROM quotations q JOIN seller_profiles p ON p.user_id = q.seller_id
                JOIN v_supplier_performance s ON s.seller_id = q.seller_id
                WHERE q.request_id = ? ORDER BY q.id""", request.get("id"));
        var average = db.list("SELECT AVG(rating) AS a FROM supplier_reviews").get(0).get("a");
        double fallback = average == null ? 3 : ((Number) average).doubleValue();

        List<Map<String, Object>> eligible = new ArrayList<>();
        List<Map<String, Object>> excluded = new ArrayList<>();
        for (var q : quotes) {
            String reason = null;
            if (q.get("status").equals("withdrawn")) reason = "Withdrawn";
            else if (q.get("status").equals("rejected")) reason = "Rejected";
            else if (((Number) q.get("expired")).intValue() == 1) reason = "Expired";
            else if (Db.num(q, "available_qty") < Db.num(request, "quantity")) reason = "Partial quantity";
            if (reason == null) eligible.add(new LinkedHashMap<>(q));
            else excluded.add(Map.of("quotation_id", q.get("id"), "company", q.get("company"),
                    "total_price", q.get("total_price"), "reason", reason));
        }

        double bestPrice = eligible.stream().mapToDouble(q -> value(q, "total_price")).min().orElse(0);
        double bestDays = eligible.stream().mapToDouble(q -> value(q, "delivery_days")).min().orElse(0);
        double bestWarranty = eligible.stream().mapToDouble(q -> value(q, "warranty_months")).max().orElse(0);
        BigDecimal budget = (BigDecimal) request.get("budget");

        for (var q : eligible) {
            double price = 100 * bestPrice / value(q, "total_price");
            double delivery = 100 * bestDays / value(q, "delivery_days");
            double warranty = bestWarranty == 0 ? 0 : 100 * value(q, "warranty_months") / bestWarranty;
            double rating = 100 * (q.get("avg_rating") == null ? fallback : value(q, "avg_rating")) / 5;
            double total = (value(weights, "price") * price + value(weights, "delivery") * delivery
                    + value(weights, "warranty") * warranty + value(weights, "rating") * rating) / 100;
            q.put("scores", Map.of("price", round(price), "delivery", round(delivery),
                    "warranty", round(warranty), "rating", round(rating)));
            q.put("total_score", round(total));
            BigDecimal over = ((BigDecimal) q.get("total_price")).subtract(budget);
            q.put("over_budget_amount", over.signum() > 0 ? over : BigDecimal.ZERO);
            List<String> reasons = new ArrayList<>();
            if (value(q, "total_price") == bestPrice) reasons.add("Lowest price");
            if (value(q, "delivery_days") == bestDays) reasons.add("Fastest delivery");
            if (bestWarranty > 0 && value(q, "warranty_months") == bestWarranty) reasons.add("Longest warranty");
            if (q.get("avg_rating") == null) reasons.add("No reviews yet: average rating assumed");
            if (over.signum() > 0) reasons.add("Over budget");
            q.put("reasons", reasons);
        }
        eligible.sort(Comparator.<Map<String, Object>>comparingDouble(q -> -value(q, "total_score"))
                .thenComparingDouble(q -> value(q, "total_price"))
                .thenComparingDouble(q -> value(q, "delivery_days")));
        for (int i = 0; i < eligible.size(); i++) eligible.get(i).put("rank", i + 1);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("weights", weights);
        result.put("ranked", eligible);
        result.put("excluded", excluded);
        result.put("best_within_budget_id", eligible.stream()
                .filter(q -> ((BigDecimal) q.get("over_budget_amount")).signum() == 0)
                .map(q -> q.get("id")).findFirst().orElse(null));
        return result;
    }

    private static double value(Map<String, Object> row, String key) {
        return ((Number) row.get(key)).doubleValue();
    }

    private static BigDecimal round(double v) {
        return BigDecimal.valueOf(v).setScale(2, RoundingMode.HALF_UP);
    }
}
