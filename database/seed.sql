USE parkflow;

INSERT IGNORE INTO roles (role_id, role_name) VALUES
  (1, 'Parking Owner'),
  (2, 'Manager'),
  (3, 'Attendant'),
  (4, 'Cashier');

-- Development-only accounts. Replace these credentials before deployment.
INSERT IGNORE INTO users (role_id, full_name, email, phone, password, status) VALUES
  (1, 'ParkFlow Owner', 'owner@parkflow.local', '+250780000001', '$2a$12$YaI3bGEDibVZgpcuXVIA4uMu1M6gRI0lOUMFaBty/AbslJVdvVLtm', 'ACTIVE'),
  (2, 'ParkFlow Manager', 'manager@parkflow.local', '+250780000002', '$2a$12$YaI3bGEDibVZgpcuXVIA4uMu1M6gRI0lOUMFaBty/AbslJVdvVLtm', 'ACTIVE'),
  (3, 'ParkFlow Attendant', 'attendant@parkflow.local', '+250780000003', '$2a$12$YaI3bGEDibVZgpcuXVIA4uMu1M6gRI0lOUMFaBty/AbslJVdvVLtm', 'ACTIVE'),
  (4, 'ParkFlow Cashier', 'cashier@parkflow.local', '+250780000004', '$2a$12$YaI3bGEDibVZgpcuXVIA4uMu1M6gRI0lOUMFaBty/AbslJVdvVLtm', 'ACTIVE');

INSERT IGNORE INTO parking_floors (floor_id, floor_name, description) VALUES
  (1, 'Ground', 'Main entrance parking floor'),
  (2, 'First Floor', 'Covered parking floor');

INSERT IGNORE INTO parking_slots (slot_id, floor_id, slot_number, slot_type, slot_status) VALUES
  (1, 1, 'G-01', 'CAR', 'AVAILABLE'),
  (2, 1, 'G-02', 'CAR', 'AVAILABLE'),
  (3, 1, 'G-03', 'DISABLED', 'AVAILABLE'),
  (4, 1, 'G-M1', 'MOTORCYCLE', 'AVAILABLE'),
  (5, 2, 'F-01', 'CAR', 'AVAILABLE'),
  (6, 2, 'F-02', 'CAR', 'AVAILABLE');

INSERT IGNORE INTO pricing_rules (vehicle_type, hourly_rate, grace_minutes, daily_max, is_active) VALUES
  ('CAR', 500.00, 15, 5000.00, 1),
  ('MOTORCYCLE', 300.00, 15, 3000.00, 1),
  ('VAN', 800.00, 15, 8000.00, 1),
  ('TRUCK', 1000.00, 15, 10000.00, 1),
  ('OTHER', 500.00, 15, 5000.00, 1);
