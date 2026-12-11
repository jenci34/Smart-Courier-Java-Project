CREATE DATABASE IF NOT EXISTS jenx_courier CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE jenx_courier;

CREATE TABLE IF NOT EXISTS app_users (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  phone VARCHAR(20) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('CUSTOMER','ADMIN','PARTNER') NOT NULL DEFAULT 'CUSTOMER',
  preferred_language VARCHAR(10) NOT NULL DEFAULT 'en',
  session_token VARCHAR(80) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS delivery_partners (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT UNIQUE,
  partner_code VARCHAR(30) NOT NULL UNIQUE,
  vehicle_type VARCHAR(50),
  vehicle_number VARCHAR(30),
  service_area VARCHAR(120),
  availability VARCHAR(30) NOT NULL DEFAULT 'AVAILABLE',
  verification_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  verification_note VARCHAR(255) NULL,
  profile_photo_path VARCHAR(500) NULL,
  identity_proof_path VARCHAR(500) NULL,
  work_verification_path VARCHAR(500) NULL,
  expected_monthly_earnings DECIMAL(10,2) NULL,
  rating DECIMAL(3,2) DEFAULT 5.00,
  FOREIGN KEY (user_id) REFERENCES app_users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS shipments (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  tracking_number VARCHAR(32) NOT NULL UNIQUE,
  customer_id BIGINT NULL,
  photo_path VARCHAR(500) NULL,
  sender_name VARCHAR(120) NOT NULL,
  sender_phone VARCHAR(20) NOT NULL,
  sender_address TEXT NOT NULL,
  sender_city VARCHAR(80) NOT NULL,
  receiver_name VARCHAR(120) NOT NULL,
  receiver_phone VARCHAR(20) NOT NULL,
  receiver_address TEXT NOT NULL,
  receiver_city VARCHAR(80) NOT NULL,
  parcel_type VARCHAR(60) NOT NULL,
  weight_kg DECIMAL(8,2) NOT NULL,
  description VARCHAR(500),
  material VARCHAR(30) NOT NULL DEFAULT 'Others',
  length_cm DECIMAL(8,2) NULL,
  width_cm DECIMAL(8,2) NULL,
  height_cm DECIMAL(8,2) NULL,
  fragile TINYINT(1) NOT NULL DEFAULT 0,
  international TINYINT(1) NOT NULL DEFAULT 0,
  destination_country VARCHAR(60) NULL,
  declared_value DECIMAL(12,2) NULL,
  contents_description VARCHAR(300) NULL,
  delivery_type VARCHAR(30) NOT NULL DEFAULT 'STANDARD',
  status ENUM('BOOKED','PICKED_UP','IN_TRANSIT','OUT_FOR_DELIVERY','DELIVERED','CANCELLED') NOT NULL DEFAULT 'BOOKED',
  estimated_days INT NOT NULL DEFAULT 3,
  estimated_delivery DATE NULL,
  partner_id BIGINT NULL,
  amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  partner_payout DECIMAL(10,2) NOT NULL DEFAULT 0,
  payout_status VARCHAR(20) NOT NULL DEFAULT 'NONE',
  delivered_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES app_users(id) ON DELETE SET NULL,
  FOREIGN KEY (partner_id) REFERENCES delivery_partners(id) ON DELETE SET NULL,
  INDEX idx_shipments_tracking (tracking_number),
  INDEX idx_shipments_status (status),
  INDEX idx_shipments_customer (customer_id)
);

CREATE TABLE IF NOT EXISTS feedback (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  customer_id BIGINT NOT NULL,
  shipment_id BIGINT NOT NULL UNIQUE,
  rating INT NOT NULL,
  review_text TEXT NULL,
  photo_path VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES app_users(id) ON DELETE CASCADE,
  FOREIGN KEY (shipment_id) REFERENCES shipments(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tracking_events (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  shipment_id BIGINT NOT NULL,
  status VARCHAR(40) NOT NULL,
  location VARCHAR(120) NOT NULL,
  note VARCHAR(500),
  event_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (shipment_id) REFERENCES shipments(id) ON DELETE CASCADE,
  INDEX idx_tracking_shipment_time (shipment_id, event_time)
);

CREATE TABLE IF NOT EXISTS notifications (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id BIGINT NULL,
  shipment_id BIGINT NULL,
  channel ENUM('IN_APP','EMAIL','SMS','WHATSAPP') NOT NULL DEFAULT 'IN_APP',
  title VARCHAR(160) NOT NULL,
  message VARCHAR(500) NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES app_users(id) ON DELETE CASCADE,
  FOREIGN KEY (shipment_id) REFERENCES shipments(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS service_zones (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  city VARCHAR(80) NOT NULL,
  state VARCHAR(80) NOT NULL,
  postal_prefix VARCHAR(12),
  active BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO service_zones(city,state,postal_prefix) VALUES
('Chennai','Tamil Nadu','60'),('Madurai','Tamil Nadu','62'),
('Coimbatore','Tamil Nadu','64'),('Bengaluru','Karnataka','56'),
('Kochi','Kerala','68')
ON DUPLICATE KEY UPDATE active=VALUES(active);
