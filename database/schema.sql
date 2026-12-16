CREATE DATABASE IF NOT EXISTS parkflow
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE parkflow;

CREATE TABLE IF NOT EXISTS roles (
  role_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  role_name VARCHAR(50) NOT NULL UNIQUE,
  PRIMARY KEY (role_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS users (
  user_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  role_id INT UNSIGNED NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  phone VARCHAR(30) NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  INDEX idx_users_role_status (role_id, status),
  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(role_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS parking_floors (
  floor_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  floor_name VARCHAR(50) NOT NULL UNIQUE,
  description VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (floor_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS parking_slots (
  slot_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  floor_id INT UNSIGNED NOT NULL,
  slot_number VARCHAR(20) NOT NULL,
  slot_type ENUM('CAR', 'MOTORCYCLE', 'DISABLED') NOT NULL DEFAULT 'CAR',
  slot_status ENUM('AVAILABLE', 'OCCUPIED', 'RESERVED', 'MAINTENANCE') NOT NULL DEFAULT 'AVAILABLE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (slot_id),
  UNIQUE KEY uq_floor_slot (floor_id, slot_number),
  INDEX idx_slots_status (slot_status),
  CONSTRAINT fk_slots_floor FOREIGN KEY (floor_id) REFERENCES parking_floors(floor_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS vehicles (
  vehicle_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  plate_number VARCHAR(30) NOT NULL UNIQUE,
  vehicle_type ENUM('CAR', 'MOTORCYCLE', 'VAN', 'TRUCK', 'OTHER') NOT NULL,
  brand VARCHAR(50) NULL,
  color VARCHAR(50) NULL,
  driver_name VARCHAR(100) NOT NULL,
  driver_phone VARCHAR(30) NULL,
  photo_reference VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (vehicle_id),
  INDEX idx_vehicles_plate (plate_number),
  INDEX idx_vehicles_type (vehicle_type)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pricing_rules (
  pricing_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  vehicle_type ENUM('CAR', 'MOTORCYCLE', 'VAN', 'TRUCK', 'OTHER') NOT NULL,
  hourly_rate DECIMAL(12,2) UNSIGNED NOT NULL,
  grace_minutes INT UNSIGNED NOT NULL DEFAULT 0,
  daily_max DECIMAL(12,2) UNSIGNED NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (pricing_id),
  INDEX idx_pricing_type_active (vehicle_type, is_active)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS parking_sessions (
  session_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  ticket_number VARCHAR(50) NOT NULL UNIQUE,
  vehicle_id INT UNSIGNED NOT NULL,
  slot_id INT UNSIGNED NOT NULL,
  pricing_id INT UNSIGNED NOT NULL,
  attendant_id INT UNSIGNED NULL,
  hourly_rate DECIMAL(12,2) UNSIGNED NOT NULL,
  entry_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  exit_time TIMESTAMP NULL,
  duration_minutes INT UNSIGNED NOT NULL DEFAULT 0,
  amount_due DECIMAL(12,2) UNSIGNED NOT NULL DEFAULT 0,
  session_status ENUM('ACTIVE', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (session_id),
  INDEX idx_sessions_slot_status (slot_id, session_status),
  INDEX idx_sessions_entry_status (entry_time, session_status),
  CONSTRAINT fk_sessions_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id),
  CONSTRAINT fk_sessions_slot FOREIGN KEY (slot_id) REFERENCES parking_slots(slot_id),
  CONSTRAINT fk_sessions_pricing FOREIGN KEY (pricing_id) REFERENCES pricing_rules(pricing_id),
  CONSTRAINT fk_sessions_attendant FOREIGN KEY (attendant_id) REFERENCES users(user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS payments (
  payment_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  session_id INT UNSIGNED NOT NULL,
  received_by INT UNSIGNED NOT NULL,
  amount DECIMAL(12,2) UNSIGNED NOT NULL,
  payment_method ENUM('CASH', 'MOBILE_MONEY') NOT NULL,
  transaction_reference VARCHAR(100) NULL,
  payment_status ENUM('PENDING', 'SUCCESS', 'FAILED') NOT NULL DEFAULT 'PENDING',
  payment_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (payment_id),
  INDEX idx_payments_session_status (session_id, payment_status),
  INDEX idx_payments_status_date (payment_status, payment_date),
  CONSTRAINT fk_payments_session FOREIGN KEY (session_id) REFERENCES parking_sessions(session_id),
  CONSTRAINT fk_payments_user FOREIGN KEY (received_by) REFERENCES users(user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS audit_logs (
  log_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(100) NOT NULL,
  entity_id BIGINT UNSIGNED NULL,
  details JSON NULL,
  ip_address VARCHAR(45) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (log_id),
  INDEX idx_audit_action_date (action, created_at),
  INDEX idx_audit_user_date (user_id, created_at),
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users(user_id)
) ENGINE=InnoDB;

