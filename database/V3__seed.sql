-- Demo data. Every demo account uses the password Procure@123 (stored only as a BCrypt hash).
-- Dates are relative to the day you load this, so open requests stay open.

INSERT INTO users (id, name, email, password_hash, role, language) VALUES
  (1,'Admin','admin@procure.test','$2b$10$hImnxFRuFXqc..9jkKy.6evRQNHFMVz06iUKMqgDnMcvwqEK8t.gC','admin','en'),
  (2,'Meera Nair','customer@procure.test','$2b$10$hImnxFRuFXqc..9jkKy.6evRQNHFMVz06iUKMqgDnMcvwqEK8t.gC','customer','en'),
  (3,'Ravi Kumar','customer2@procure.test','$2b$10$hImnxFRuFXqc..9jkKy.6evRQNHFMVz06iUKMqgDnMcvwqEK8t.gC','customer','kn'),
  (4,'Asha Rao','seller.a@procure.test','$2b$10$hImnxFRuFXqc..9jkKy.6evRQNHFMVz06iUKMqgDnMcvwqEK8t.gC','seller','en'),
  (5,'Imran Sheikh','seller.b@procure.test','$2b$10$hImnxFRuFXqc..9jkKy.6evRQNHFMVz06iUKMqgDnMcvwqEK8t.gC','seller','hi'),
  (6,'Lakshmi Gowda','seller.c@procure.test','$2b$10$hImnxFRuFXqc..9jkKy.6evRQNHFMVz06iUKMqgDnMcvwqEK8t.gC','seller','kn'),
  (7,'John Dsouza','seller.d@procure.test','$2b$10$hImnxFRuFXqc..9jkKy.6evRQNHFMVz06iUKMqgDnMcvwqEK8t.gC','seller','en');

INSERT INTO customer_profiles (user_id, organisation, phone, city) VALUES
  (2,'Sunrise Public School','9000000002','Mysuru'),
  (3,'Kaveri Clinic','9000000003','Mandya');

INSERT INTO seller_profiles (user_id, company, phone, city) VALUES
  (4,'Rao Supplies','9000000004','Bengaluru'),
  (5,'Sheikh Traders','9000000005','Hubballi'),
  (6,'Gowda Furnishings','9000000006','Mysuru'),
  (7,'Dsouza Wholesale','9000000007','Mangaluru');

INSERT INTO categories (id, slug) VALUES
  (1,'it_equipment'),
  (2,'furniture'),
  (3,'stationery'),
  (4,'medical_supplies'),
  (5,'electrical');

INSERT INTO seller_categories (seller_id, category_id) VALUES
  (4,2),
  (4,3),
  (5,2),
  (5,5),
  (6,2),
  (6,1),
  (7,2),
  (7,4);

INSERT INTO scoring_weights (price, delivery, warranty, rating, set_by) VALUES
  (50,25,15,10,1);

INSERT INTO procurement_requests (id, customer_id, category_id, product_name, description, quantity, unit, budget, delivery_location, expected_date, deadline_at, status, created_at) VALUES
  (101,2,3,'Past purchase 1','Completed demo purchase',10,'pieces',22500.00,'Mysuru',DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 167 DAY)),DATE_SUB(UTC_TIMESTAMP(), INTERVAL 189 DAY),'completed',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 197 DAY)),
  (102,2,3,'Past purchase 2','Completed demo purchase',10,'pieces',25000.00,'Mysuru',DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 154 DAY)),DATE_SUB(UTC_TIMESTAMP(), INTERVAL 176 DAY),'completed',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 184 DAY)),
  (103,3,2,'Past purchase 3','Completed demo purchase',10,'pieces',27500.00,'Mysuru',DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 141 DAY)),DATE_SUB(UTC_TIMESTAMP(), INTERVAL 163 DAY),'completed',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 171 DAY)),
  (104,2,2,'Past purchase 4','Completed demo purchase',10,'pieces',30000.00,'Mysuru',DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 128 DAY)),DATE_SUB(UTC_TIMESTAMP(), INTERVAL 150 DAY),'completed',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 158 DAY)),
  (105,2,2,'Past purchase 5','Completed demo purchase',10,'pieces',32500.00,'Mysuru',DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 115 DAY)),DATE_SUB(UTC_TIMESTAMP(), INTERVAL 137 DAY),'completed',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 145 DAY)),
  (106,3,2,'Past purchase 6','Completed demo purchase',10,'pieces',35000.00,'Mysuru',DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 102 DAY)),DATE_SUB(UTC_TIMESTAMP(), INTERVAL 124 DAY),'completed',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 132 DAY)),
  (107,2,2,'Past purchase 7','Completed demo purchase',10,'pieces',37500.00,'Mysuru',DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 89 DAY)),DATE_SUB(UTC_TIMESTAMP(), INTERVAL 111 DAY),'completed',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 119 DAY)),
  (108,2,2,'Past purchase 8','Completed demo purchase',10,'pieces',40000.00,'Mysuru',DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 76 DAY)),DATE_SUB(UTC_TIMESTAMP(), INTERVAL 98 DAY),'completed',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 106 DAY)),
  (109,3,2,'Past purchase 9','Completed demo purchase',10,'pieces',42500.00,'Mysuru',DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 63 DAY)),DATE_SUB(UTC_TIMESTAMP(), INTERVAL 85 DAY),'completed',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 93 DAY)),
  (110,2,2,'Past purchase 10','Completed demo purchase',10,'pieces',45000.00,'Mysuru',DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 50 DAY)),DATE_SUB(UTC_TIMESTAMP(), INTERVAL 72 DAY),'completed',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 80 DAY)),
  (111,2,2,'Past purchase 11','Completed demo purchase',10,'pieces',47500.00,'Mysuru',DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 37 DAY)),DATE_SUB(UTC_TIMESTAMP(), INTERVAL 59 DAY),'completed',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 67 DAY)),
  (112,3,2,'Past purchase 12','Completed demo purchase',10,'pieces',50000.00,'Mysuru',DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 24 DAY)),DATE_SUB(UTC_TIMESTAMP(), INTERVAL 46 DAY),'completed',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 54 DAY)),
  (1,2,2,'Office chair','Ergonomic chairs for the staff room',100,'pieces',250000.00,'Mysuru',DATE(DATE_ADD(UTC_TIMESTAMP(), INTERVAL 45 DAY)),DATE_ADD(UTC_TIMESTAMP(), INTERVAL 20 DAY),'open',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 3 DAY)),
  (2,2,3,'A4 paper','75 GSM white paper for exams',200,'reams',60000.00,'Mysuru',DATE(DATE_ADD(UTC_TIMESTAMP(), INTERVAL 30 DAY)),DATE_ADD(UTC_TIMESTAMP(), INTERVAL 10 DAY),'open',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 2 DAY)),
  (3,3,4,'Examination gloves','Nitrile, medium size',500,'boxes',175000.00,'Mandya',DATE(DATE_ADD(UTC_TIMESTAMP(), INTERVAL 25 DAY)),DATE_ADD(UTC_TIMESTAMP(), INTERVAL 2 DAY),'open',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 6 DAY));

INSERT INTO request_specs (request_id, name, value, position) VALUES
  (1,'Material','Mesh or fabric back',0),
  (1,'Height','Adjustable',1),
  (2,'GSM','75',0),
  (3,'Material','Nitrile, powder free',0);

INSERT INTO quotations (id, request_id, seller_id, unit_price, total_price, available_qty, delivery_days, warranty_months, description, valid_until, status, created_at) VALUES
  (101,101,4,2050.00,20500.00,10,10,12,'Demo quotation',DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 157 DAY)),'accepted',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 192 DAY)),
  (102,102,4,2300.00,23000.00,10,10,12,'Demo quotation',DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 144 DAY)),'accepted',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 179 DAY)),
  (103,103,5,2550.00,25500.00,10,10,12,'Demo quotation',DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 131 DAY)),'accepted',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 166 DAY)),
  (104,104,5,2800.00,28000.00,10,10,12,'Demo quotation',DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 118 DAY)),'accepted',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 153 DAY)),
  (105,105,5,3050.00,30500.00,10,10,12,'Demo quotation',DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 105 DAY)),'accepted',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 140 DAY)),
  (106,106,5,3300.00,33000.00,10,10,12,'Demo quotation',DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 92 DAY)),'accepted',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 127 DAY)),
  (107,107,5,3550.00,35500.00,10,10,12,'Demo quotation',DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 79 DAY)),'accepted',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 114 DAY)),
  (108,108,6,3800.00,38000.00,10,10,12,'Demo quotation',DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 66 DAY)),'accepted',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 101 DAY)),
  (109,109,6,4050.00,40500.00,10,10,12,'Demo quotation',DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 53 DAY)),'accepted',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 88 DAY)),
  (110,110,6,4300.00,43000.00,10,10,12,'Demo quotation',DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 40 DAY)),'accepted',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 75 DAY)),
  (111,111,6,4550.00,45500.00,10,10,12,'Demo quotation',DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 27 DAY)),'accepted',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 62 DAY)),
  (112,112,6,4800.00,48000.00,10,10,12,'Demo quotation',DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 14 DAY)),'accepted',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 49 DAY)),
  (1,1,4,2300.00,230000.00,100,10,12,'Mesh-back chair with adjustable height',DATE(DATE_ADD(UTC_TIMESTAMP(), INTERVAL 40 DAY)),'submitted',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY)),
  (2,1,5,2150.00,215000.00,100,18,24,'Cushioned chair with armrests',DATE(DATE_ADD(UTC_TIMESTAMP(), INTERVAL 40 DAY)),'submitted',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY)),
  (3,1,6,2600.00,260000.00,100,7,36,'Premium ergonomic chair with lumbar support',DATE(DATE_ADD(UTC_TIMESTAMP(), INTERVAL 40 DAY)),'submitted',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY)),
  (4,1,7,2100.00,126000.00,60,12,12,'Basic office chair, limited stock',DATE(DATE_ADD(UTC_TIMESTAMP(), INTERVAL 40 DAY)),'submitted',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY)),
  (5,2,4,280.00,56000.00,200,6,0,'75 GSM A4, 500 sheets per ream',DATE(DATE_ADD(UTC_TIMESTAMP(), INTERVAL 40 DAY)),'submitted',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY));

UPDATE quotations SET offers = 'Free installation' WHERE id = 1;
UPDATE quotations SET offers = 'Free spare castors' WHERE id = 3;
UPDATE quotations SET offers = 'Free delivery' WHERE id = 5;

INSERT INTO orders (id, request_id, quotation_id, customer_id, seller_id, total_price, promised_date, delivered_at, status, created_at) VALUES
  (101,101,101,2,4,20500.00,DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 177 DAY)),DATE_SUB(UTC_TIMESTAMP(), INTERVAL 178 DAY),'delivered',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 187 DAY)),
  (102,102,102,2,4,23000.00,DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 164 DAY)),DATE_SUB(UTC_TIMESTAMP(), INTERVAL 165 DAY),'delivered',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 174 DAY)),
  (103,103,103,3,5,25500.00,DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 151 DAY)),DATE_SUB(UTC_TIMESTAMP(), INTERVAL 152 DAY),'delivered',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 161 DAY)),
  (104,104,104,2,5,28000.00,DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 138 DAY)),DATE_SUB(UTC_TIMESTAMP(), INTERVAL 139 DAY),'delivered',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 148 DAY)),
  (105,105,105,2,5,30500.00,DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 125 DAY)),DATE_SUB(UTC_TIMESTAMP(), INTERVAL 126 DAY),'delivered',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 135 DAY)),
  (106,106,106,3,5,33000.00,DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 112 DAY)),DATE_SUB(UTC_TIMESTAMP(), INTERVAL 113 DAY),'delivered',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 122 DAY)),
  (107,107,107,2,5,35500.00,DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 99 DAY)),DATE_SUB(UTC_TIMESTAMP(), INTERVAL 93 DAY),'delivered',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 109 DAY)),
  (108,108,108,2,6,38000.00,DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 86 DAY)),DATE_SUB(UTC_TIMESTAMP(), INTERVAL 87 DAY),'delivered',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 96 DAY)),
  (109,109,109,3,6,40500.00,DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 73 DAY)),DATE_SUB(UTC_TIMESTAMP(), INTERVAL 74 DAY),'delivered',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 83 DAY)),
  (110,110,110,2,6,43000.00,DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 60 DAY)),DATE_SUB(UTC_TIMESTAMP(), INTERVAL 61 DAY),'delivered',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 70 DAY)),
  (111,111,111,2,6,45500.00,DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 47 DAY)),DATE_SUB(UTC_TIMESTAMP(), INTERVAL 48 DAY),'delivered',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 57 DAY)),
  (112,112,112,3,6,48000.00,DATE(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 34 DAY)),DATE_SUB(UTC_TIMESTAMP(), INTERVAL 35 DAY),'delivered',DATE_SUB(UTC_TIMESTAMP(), INTERVAL 44 DAY));

INSERT INTO order_status_history (order_id, from_status, to_status, actor_id, created_at) VALUES
  (101,NULL,'pending',2,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 187 DAY)),
  (101,'pending','accepted',4,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 185 DAY)),
  (101,'accepted','processing',4,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 183 DAY)),
  (101,'processing','shipped',4,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 181 DAY)),
  (101,'shipped','delivered',4,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 178 DAY)),
  (102,NULL,'pending',2,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 174 DAY)),
  (102,'pending','accepted',4,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 172 DAY)),
  (102,'accepted','processing',4,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 170 DAY)),
  (102,'processing','shipped',4,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 168 DAY)),
  (102,'shipped','delivered',4,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 165 DAY)),
  (103,NULL,'pending',3,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 161 DAY)),
  (103,'pending','accepted',5,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 159 DAY)),
  (103,'accepted','processing',5,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 157 DAY)),
  (103,'processing','shipped',5,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 155 DAY)),
  (103,'shipped','delivered',5,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 152 DAY)),
  (104,NULL,'pending',2,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 148 DAY)),
  (104,'pending','accepted',5,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 146 DAY)),
  (104,'accepted','processing',5,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 144 DAY)),
  (104,'processing','shipped',5,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 142 DAY)),
  (104,'shipped','delivered',5,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 139 DAY)),
  (105,NULL,'pending',2,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 135 DAY)),
  (105,'pending','accepted',5,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 133 DAY)),
  (105,'accepted','processing',5,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 131 DAY)),
  (105,'processing','shipped',5,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 129 DAY)),
  (105,'shipped','delivered',5,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 126 DAY)),
  (106,NULL,'pending',3,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 122 DAY)),
  (106,'pending','accepted',5,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 120 DAY)),
  (106,'accepted','processing',5,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 118 DAY)),
  (106,'processing','shipped',5,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 116 DAY)),
  (106,'shipped','delivered',5,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 113 DAY)),
  (107,NULL,'pending',2,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 109 DAY)),
  (107,'pending','accepted',5,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 107 DAY)),
  (107,'accepted','processing',5,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 105 DAY)),
  (107,'processing','shipped',5,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 103 DAY)),
  (107,'shipped','delivered',5,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 93 DAY)),
  (108,NULL,'pending',2,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 96 DAY)),
  (108,'pending','accepted',6,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 94 DAY)),
  (108,'accepted','processing',6,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 92 DAY)),
  (108,'processing','shipped',6,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 90 DAY)),
  (108,'shipped','delivered',6,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 87 DAY)),
  (109,NULL,'pending',3,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 83 DAY)),
  (109,'pending','accepted',6,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 81 DAY)),
  (109,'accepted','processing',6,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 79 DAY)),
  (109,'processing','shipped',6,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 77 DAY)),
  (109,'shipped','delivered',6,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 74 DAY)),
  (110,NULL,'pending',2,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 70 DAY)),
  (110,'pending','accepted',6,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 68 DAY)),
  (110,'accepted','processing',6,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 66 DAY)),
  (110,'processing','shipped',6,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 64 DAY)),
  (110,'shipped','delivered',6,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 61 DAY)),
  (111,NULL,'pending',2,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 57 DAY)),
  (111,'pending','accepted',6,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 55 DAY)),
  (111,'accepted','processing',6,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 53 DAY)),
  (111,'processing','shipped',6,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 51 DAY)),
  (111,'shipped','delivered',6,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 48 DAY)),
  (112,NULL,'pending',3,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 44 DAY)),
  (112,'pending','accepted',6,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 42 DAY)),
  (112,'accepted','processing',6,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 40 DAY)),
  (112,'processing','shipped',6,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 38 DAY)),
  (112,'shipped','delivered',6,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 35 DAY));

INSERT INTO supplier_reviews (order_id, seller_id, customer_id, rating, created_at) VALUES
  (101,4,2,4,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 177 DAY)),
  (102,4,2,5,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 164 DAY)),
  (103,5,3,4,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 151 DAY)),
  (104,5,2,4,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 138 DAY)),
  (105,5,2,4,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 125 DAY)),
  (106,5,3,4,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 112 DAY)),
  (107,5,2,3,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 92 DAY)),
  (108,6,2,5,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 86 DAY)),
  (109,6,3,5,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 73 DAY)),
  (110,6,2,5,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 60 DAY)),
  (111,6,2,5,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 47 DAY)),
  (112,6,3,4,DATE_SUB(UTC_TIMESTAMP(), INTERVAL 34 DAY));
