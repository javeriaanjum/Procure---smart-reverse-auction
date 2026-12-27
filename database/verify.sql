-- Run after loading V1 to V3. Shows that the demo data is in place.
SELECT role, COUNT(*) AS users FROM users GROUP BY role;
SELECT effective_status, COUNT(*) AS requests FROM v_requests GROUP BY effective_status;
SELECT company, avg_rating, review_count, completed_orders, on_time_pct, acceptance_pct
FROM v_supplier_performance ORDER BY company;

-- Scores for the office chair request (id 1) with the current weights.
-- Partial-quantity quotes are excluded. Expected: 90.95, 78.24, 77.32
WITH eligible AS (
  SELECT q.seller_id, p.company, q.total_price, q.delivery_days, q.warranty_months, s.avg_rating
  FROM quotations q
  JOIN procurement_requests r ON r.id = q.request_id
  JOIN seller_profiles p ON p.user_id = q.seller_id
  JOIN v_supplier_performance s ON s.seller_id = q.seller_id
  WHERE q.request_id = 1 AND q.status = 'submitted' AND q.available_qty >= r.quantity
    AND q.valid_until >= UTC_DATE()
),
best AS (
  SELECT MIN(total_price) AS price, MIN(delivery_days) AS days, MAX(warranty_months) AS warranty FROM eligible
),
w AS (SELECT * FROM scoring_weights ORDER BY id DESC LIMIT 1)
SELECT e.company, e.total_price,
       ROUND((w.price * b.price / e.total_price
            + w.delivery * b.days / e.delivery_days
            + w.warranty * COALESCE(e.warranty_months / NULLIF(b.warranty, 0), 0)
            + w.rating * e.avg_rating / 5), 2) AS score
FROM eligible e CROSS JOIN best b CROSS JOIN w
ORDER BY score DESC;
