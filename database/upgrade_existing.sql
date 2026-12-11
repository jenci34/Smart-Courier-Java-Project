-- Run ONCE against an existing jenx_courier database (MySQL 8, MySQL Workbench).
-- MySQL 8 has no ADD COLUMN IF NOT EXISTS. If a column already exists (Hibernate added it on a previous start), delete that line before running.
-- Fresh installs can use jenx_schema.sql instead, which already includes everything below.
-- Hibernate ddl-auto=update also adds these columns on backend start; this script makes the change explicit
-- and sets safe defaults for rows that already exist.
USE jenx_courier;

-- Allows admin/partner availability values such as READY_TO_WORK and BUSY.
ALTER TABLE delivery_partners MODIFY availability VARCHAR(30) NOT NULL DEFAULT 'AVAILABLE';

-- Partner verification and profile documents
ALTER TABLE delivery_partners
  ADD COLUMN verification_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  ADD COLUMN verification_note VARCHAR(255) NULL,
  ADD COLUMN profile_photo_path VARCHAR(500) NULL,
  ADD COLUMN identity_proof_path VARCHAR(500) NULL,
  ADD COLUMN work_verification_path VARCHAR(500) NULL,
  ADD COLUMN expected_monthly_earnings DECIMAL(10,2) NULL;

-- Existing partners must be reviewed once before they can receive assignments.
UPDATE delivery_partners SET verification_status = 'PENDING' WHERE verification_status IS NULL OR verification_status = '';

-- Parcel details (previously appended to the description text) and partner payouts
ALTER TABLE shipments
  ADD COLUMN photo_path VARCHAR(500) NULL,
  ADD COLUMN material VARCHAR(30) NOT NULL DEFAULT 'Others',
  ADD COLUMN length_cm DECIMAL(8,2) NULL,
  ADD COLUMN width_cm DECIMAL(8,2) NULL,
  ADD COLUMN height_cm DECIMAL(8,2) NULL,
  ADD COLUMN fragile TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN partner_payout DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN payout_status VARCHAR(20) NOT NULL DEFAULT 'NONE',
  ADD COLUMN delivered_at DATETIME NULL;

-- Customer reviews. One per delivered shipment.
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
  FOREIGN KEY (shipment_id) REFERENCES shipments(id) ON DELETE CASCADE,
  INDEX idx_feedback_customer (customer_id)
);

-- International bookings (same booking form, extra destination and customs fields)
ALTER TABLE shipments
  ADD COLUMN international TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN destination_country VARCHAR(60) NULL,
  ADD COLUMN declared_value DECIMAL(12,2) NULL,
  ADD COLUMN contents_description VARCHAR(300) NULL;
