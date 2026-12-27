-- Reporting views used by the dashboards and analytics.

CREATE VIEW v_requests AS
SELECT r.*,
       CASE WHEN r.status = 'open' AND r.deadline_at <= UTC_TIMESTAMP() THEN 'closed'
            ELSE r.status END AS effective_status
FROM procurement_requests r;

CREATE VIEW v_supplier_performance AS
SELECT u.id AS seller_id,
       p.company,
       (SELECT ROUND(AVG(rating), 2) FROM supplier_reviews s WHERE s.seller_id = u.id) AS avg_rating,
       (SELECT COUNT(*) FROM supplier_reviews s WHERE s.seller_id = u.id) AS review_count,
       (SELECT COUNT(*) FROM orders o WHERE o.seller_id = u.id AND o.status = 'delivered') AS completed_orders,
       (SELECT ROUND(100 * AVG(DATE(o.delivered_at) <= o.promised_date), 1)
          FROM orders o WHERE o.seller_id = u.id AND o.status = 'delivered') AS on_time_pct,
       (SELECT ROUND(100 * AVG(q.status = 'accepted'), 1)
          FROM quotations q WHERE q.seller_id = u.id AND q.status IN ('accepted','rejected')) AS acceptance_pct
FROM users u
JOIN seller_profiles p ON p.user_id = u.id
WHERE u.role = 'seller';

CREATE VIEW v_monthly_spending AS
SELECT customer_id,
       DATE_FORMAT(created_at, '%Y-%m') AS month,
       COUNT(*) AS order_count,
       SUM(total_price) AS spent
FROM orders
WHERE status <> 'cancelled'
GROUP BY customer_id, DATE_FORMAT(created_at, '%Y-%m');

-- Negative savings mean the order cost more than the budget.
CREATE VIEW v_savings AS
SELECT o.customer_id, o.id AS order_id, r.budget, o.total_price,
       r.budget - o.total_price AS savings
FROM orders o
JOIN procurement_requests r ON r.id = o.request_id
WHERE o.status <> 'cancelled';
