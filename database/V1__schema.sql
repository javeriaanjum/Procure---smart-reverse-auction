-- ProCure schema (MySQL 8). Money is DECIMAL(15,2) in rupees. All times are UTC.

CREATE TABLE users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(120) NOT NULL,
  email         VARCHAR(190) NOT NULL,
  password_hash VARCHAR(100) NOT NULL,
  role          ENUM('customer','seller','admin') NOT NULL,
  status        ENUM('active','suspended') NOT NULL DEFAULT 'active',
  language      ENUM('en','kn','hi') NOT NULL DEFAULT 'en',
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_users_email UNIQUE (email),
  KEY ix_users_role_status (role, status)
);

CREATE TABLE sessions (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT NOT NULL,
  token_hash CHAR(64) NOT NULL,
  csrf_token CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_sessions_token UNIQUE (token_hash),
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE customer_profiles (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  user_id      INT NOT NULL,
  organisation VARCHAR(160),
  phone        VARCHAR(20),
  city         VARCHAR(80),
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_customer_user UNIQUE (user_id),
  CONSTRAINT fk_customer_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE seller_profiles (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT NOT NULL,
  company    VARCHAR(160) NOT NULL,
  phone      VARCHAR(20),
  city       VARCHAR(80),
  gstin      VARCHAR(15),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_seller_user UNIQUE (user_id),
  CONSTRAINT fk_seller_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE categories (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  slug       VARCHAR(60) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_categories_slug UNIQUE (slug)
);

CREATE TABLE seller_categories (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  seller_id   INT NOT NULL,
  category_id INT NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_seller_category UNIQUE (seller_id, category_id),
  CONSTRAINT fk_sc_seller FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_sc_category FOREIGN KEY (category_id) REFERENCES categories(id)
);

-- 'closed' is not stored: it is an open request whose deadline has passed (see v_requests).
CREATE TABLE procurement_requests (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  customer_id       INT NOT NULL,
  category_id       INT NOT NULL,
  product_name      VARCHAR(160) NOT NULL,
  description       TEXT NOT NULL,
  quantity          INT NOT NULL,
  unit              VARCHAR(30) NOT NULL,
  budget            DECIMAL(15,2) NOT NULL,
  delivery_location VARCHAR(200) NOT NULL,
  expected_date     DATE NOT NULL,
  deadline_at       DATETIME NOT NULL,
  status            ENUM('open','awarded','completed','cancelled') NOT NULL DEFAULT 'open',
  created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT ck_request_quantity CHECK (quantity > 0),
  CONSTRAINT ck_request_budget CHECK (budget > 0),
  CONSTRAINT fk_request_customer FOREIGN KEY (customer_id) REFERENCES users(id),
  CONSTRAINT fk_request_category FOREIGN KEY (category_id) REFERENCES categories(id),
  KEY ix_request_customer (customer_id, status),
  KEY ix_request_category (category_id, status),
  KEY ix_request_deadline (deadline_at)
);

CREATE TABLE request_specs (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  request_id INT NOT NULL,
  name       VARCHAR(80) NOT NULL,
  value      VARCHAR(300) NOT NULL,
  position   INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_spec_request FOREIGN KEY (request_id) REFERENCES procurement_requests(id) ON DELETE CASCADE
);

CREATE TABLE quotations (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  request_id      INT NOT NULL,
  seller_id       INT NOT NULL,
  unit_price      DECIMAL(15,2) NOT NULL,
  total_price     DECIMAL(15,2) NOT NULL,
  available_qty   INT NOT NULL,
  delivery_days   INT NOT NULL,
  warranty_months INT NOT NULL DEFAULT 0,
  warranty_terms  VARCHAR(500),
  description     TEXT NOT NULL,
  offers          VARCHAR(500),
  valid_until     DATE NOT NULL,
  status          ENUM('submitted','accepted','rejected','withdrawn') NOT NULL DEFAULT 'submitted',
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_quote_request_seller UNIQUE (request_id, seller_id),
  CONSTRAINT uq_quote_id_request UNIQUE (id, request_id),
  CONSTRAINT ck_quote_price CHECK (unit_price > 0 AND total_price > 0),
  CONSTRAINT ck_quote_qty CHECK (available_qty > 0),
  CONSTRAINT ck_quote_days CHECK (delivery_days >= 1),
  CONSTRAINT ck_quote_warranty CHECK (warranty_months >= 0),
  CONSTRAINT fk_quote_request FOREIGN KEY (request_id) REFERENCES procurement_requests(id),
  CONSTRAINT fk_quote_seller FOREIGN KEY (seller_id) REFERENCES users(id),
  KEY ix_quote_seller (seller_id, status)
);

CREATE TABLE orders (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  request_id     INT NOT NULL,
  quotation_id   INT NOT NULL,
  customer_id    INT NOT NULL,
  seller_id      INT NOT NULL,
  total_price    DECIMAL(15,2) NOT NULL,
  promised_date  DATE NOT NULL,
  delivered_at   DATETIME,
  status         ENUM('pending','accepted','processing','shipped','delivered','cancelled') NOT NULL DEFAULT 'pending',
  score_snapshot JSON,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  -- NULL for cancelled orders, so a request can have only one order that is not cancelled
  active_request_id INT GENERATED ALWAYS AS (IF(status = 'cancelled', NULL, request_id)) VIRTUAL,
  CONSTRAINT uq_order_active_request UNIQUE (active_request_id),
  CONSTRAINT ck_order_delivered CHECK ((status = 'delivered') = (delivered_at IS NOT NULL)),
  CONSTRAINT fk_order_quote FOREIGN KEY (quotation_id, request_id) REFERENCES quotations(id, request_id),
  CONSTRAINT fk_order_customer FOREIGN KEY (customer_id) REFERENCES users(id),
  CONSTRAINT fk_order_seller FOREIGN KEY (seller_id) REFERENCES users(id),
  KEY ix_order_customer (customer_id, status),
  KEY ix_order_seller (seller_id, status)
);

CREATE TABLE order_status_history (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  order_id    INT NOT NULL,
  from_status VARCHAR(12),
  to_status   VARCHAR(12) NOT NULL,
  actor_id    INT NOT NULL,
  note        VARCHAR(500),
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_history_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_history_actor FOREIGN KEY (actor_id) REFERENCES users(id)
);

CREATE TABLE supplier_reviews (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  order_id    INT NOT NULL,
  seller_id   INT NOT NULL,
  customer_id INT NOT NULL,
  rating      TINYINT NOT NULL,
  comment     VARCHAR(1000),
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_review_order UNIQUE (order_id),
  CONSTRAINT ck_review_rating CHECK (rating BETWEEN 1 AND 5),
  CONSTRAINT fk_review_order FOREIGN KEY (order_id) REFERENCES orders(id),
  CONSTRAINT fk_review_seller FOREIGN KEY (seller_id) REFERENCES users(id),
  CONSTRAINT fk_review_customer FOREIGN KEY (customer_id) REFERENCES users(id)
);

CREATE TABLE attachments (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  owner_id     INT NOT NULL,
  request_id   INT,
  quotation_id INT,
  filename     VARCHAR(200) NOT NULL,
  stored_name  CHAR(36) NOT NULL,
  mime         VARCHAR(80) NOT NULL,
  size_bytes   INT NOT NULL,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_attachment_stored UNIQUE (stored_name),
  CONSTRAINT ck_attachment_parent CHECK ((request_id IS NULL) <> (quotation_id IS NULL)),
  CONSTRAINT ck_attachment_size CHECK (size_bytes BETWEEN 1 AND 5242880),
  CONSTRAINT ck_attachment_mime CHECK (mime IN ('application/pdf','image/png','image/jpeg')),
  CONSTRAINT fk_attachment_owner FOREIGN KEY (owner_id) REFERENCES users(id),
  CONSTRAINT fk_attachment_request FOREIGN KEY (request_id) REFERENCES procurement_requests(id),
  CONSTRAINT fk_attachment_quote FOREIGN KEY (quotation_id) REFERENCES quotations(id)
);

CREATE TABLE notifications (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT NOT NULL,
  type       VARCHAR(40) NOT NULL,
  params     JSON NOT NULL,
  link       VARCHAR(200),
  read_at    DATETIME,
  dedupe_key VARCHAR(100),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_notification_dedupe UNIQUE (dedupe_key),
  CONSTRAINT fk_notification_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  KEY ix_notification_user (user_id, read_at)
);

CREATE TABLE complaints (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  raised_by  INT NOT NULL,
  order_id   INT,
  subject    VARCHAR(160) NOT NULL,
  body       TEXT NOT NULL,
  status     ENUM('open','in_review','resolved') NOT NULL DEFAULT 'open',
  resolution VARCHAR(1000),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_complaint_user FOREIGN KEY (raised_by) REFERENCES users(id),
  CONSTRAINT fk_complaint_order FOREIGN KEY (order_id) REFERENCES orders(id),
  KEY ix_complaint_status (status)
);

-- The newest row is the one in force.
CREATE TABLE scoring_weights (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  price      INT NOT NULL,
  delivery   INT NOT NULL,
  warranty   INT NOT NULL,
  rating     INT NOT NULL,
  set_by     INT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT ck_weights_range CHECK (price >= 0 AND delivery >= 0 AND warranty >= 0 AND rating >= 0),
  CONSTRAINT ck_weights_total CHECK (price + delivery + warranty + rating = 100),
  CONSTRAINT fk_weights_user FOREIGN KEY (set_by) REFERENCES users(id)
);

CREATE TABLE audit_logs (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  actor_id   INT,
  action     VARCHAR(60) NOT NULL,
  entity     VARCHAR(40) NOT NULL,
  entity_id  INT,
  details    JSON,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_actor FOREIGN KEY (actor_id) REFERENCES users(id),
  KEY ix_audit_entity (entity, entity_id),
  KEY ix_audit_actor (actor_id)
);

CREATE TRIGGER trg_audit_no_update BEFORE UPDATE ON audit_logs
FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_logs is append only';

CREATE TRIGGER trg_audit_no_delete BEFORE DELETE ON audit_logs
FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_logs is append only';
