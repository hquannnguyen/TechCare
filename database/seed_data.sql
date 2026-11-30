-- =============================================================================
-- Dữ liệu mẫu tham khảo (Backend DataInitializer.java cũng tự động seed khi DB trống)
-- Mật khẩu mẫu cho tất cả tài khoản demo: 123456
-- =============================================================================

INSERT INTO brands (name, description) VALUES
  ('Apple', 'Thiết bị di động, máy tính bảng và MacBook của Apple Inc.'),
  ('Samsung', 'Điện thoại thông minh, máy tính bảng và màn hình Samsung Electronics.'),
  ('Dell', 'Máy tính xách tay, máy trạm và màn hình Dell Technologies.'),
  ('HP', 'Máy tính cá nhân và máy in văn phòng HP Inc.'),
  ('Canon', 'Máy in laser, máy in phun và thiết bị văn phòng Canon.')
ON CONFLICT (name) DO NOTHING;

INSERT INTO device_categories (name, description, default_warranty_months, warranty_policy_note) VALUES
  ('Điện thoại thông minh', 'Smartphone các dòng iOS và Android', 12, 'Bảo hành 12 tháng lỗi phần cứng từ nhà sản xuất, không áp dụng rơi vỡ vào nước.'),
  ('Máy tính xách tay', 'Laptop văn phòng, lập trình và gaming', 24, 'Bảo hành 24 tháng thân máy, 12 tháng pin và bộ sạc chính hãng.'),
  ('Máy in văn phòng', 'Máy in laser, máy in phun màu, máy in đa năng', 12, 'Bảo hành 12 tháng linh kiện cơ học và bo mạch, không bao gồm mực in tiêu hao.'),
  ('Máy tính bảng', 'Tablet màn hình lớn phục vụ học tập và làm việc', 12, 'Bảo hành 12 tháng phần cứng và màn hình lỗi điểm chết theo quy chuẩn hãng.')
ON CONFLICT (name) DO NOTHING;
