USE parkflow;

INSERT IGNORE INTO roles (role_id, role_name) VALUES
  (1, 'Parking Owner'),
  (2, 'Manager'),
  (3, 'Attendant'),
  (4, 'Cashier');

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
