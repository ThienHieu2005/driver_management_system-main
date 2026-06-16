-- =========================================================
-- DATABASE: TTCS1 - DRIVER LEGAL MANAGEMENT
-- Đề tài: Quản lý Hồ sơ & Pháp lý Tài xế
-- Bản demo: 5 tài xế đầy đủ dữ liệu để thuyết trình
-- =========================================================

DROP DATABASE IF EXISTS ttcs;
CREATE DATABASE ttcs
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE ttcs;

-- =========================================================
-- 1. BẢNG NGƯỜI DÙNG HỆ THỐNG
-- Vai trò: ADMIN / MANAGER / DRIVER
-- =========================================================

CREATE TABLE nguoi_dung_he_thong (
  ma_nguoi_dung VARCHAR(20) PRIMARY KEY,
  ten_dang_nhap VARCHAR(50) NOT NULL UNIQUE,
  email VARCHAR(100) NOT NULL UNIQUE,
  mat_khau VARCHAR(255) NOT NULL,
  vai_tro ENUM('ADMIN', 'MANAGER', 'DRIVER') NOT NULL,
  ho_ten VARCHAR(100),
  ngay_sinh DATE,
  gioi_tinh VARCHAR(10),
  so_dien_thoai VARCHAR(20),
  dia_chi VARCHAR(255),
  trang_thai ENUM('ACTIVE', 'LOCKED') DEFAULT 'ACTIVE'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================================
-- 2. BẢNG TÀI XẾ
-- Chỉ dùng 2 trạng thái: Đang hoạt động / Tạm ngưng
-- =========================================================

CREATE TABLE tai_xe (
  ma_tai_xe VARCHAR(20) PRIMARY KEY,
  ma_nguoi_dung VARCHAR(20),
  ho_ten VARCHAR(100) NOT NULL,
  ngay_sinh DATE,
  gioi_tinh VARCHAR(10),
  cccd VARCHAR(20) UNIQUE,
  dia_chi VARCHAR(255),
  so_dien_thoai VARCHAR(20),
  email VARCHAR(100) UNIQUE,
  so_bang_lai VARCHAR(50) UNIQUE,
  trang_thai ENUM('Đang hoạt động', 'Tạm ngưng') DEFAULT 'Đang hoạt động',
  ngay_tao DATE,

  UNIQUE KEY uq_tai_xe_nguoi_dung (ma_nguoi_dung),
  UNIQUE KEY uq_tai_xe_so_dien_thoai (so_dien_thoai),

  CONSTRAINT fk_tai_xe_nguoi_dung
    FOREIGN KEY (ma_nguoi_dung)
    REFERENCES nguoi_dung_he_thong(ma_nguoi_dung)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================================
-- 3. BẢNG GIẤY TỜ
-- Chỉ quản lý: Bằng lái và Giấy khám sức khỏe
-- =========================================================

CREATE TABLE giay_to (
  ma_giay_to VARCHAR(20) PRIMARY KEY,
  ma_tai_xe VARCHAR(20) NOT NULL,
  loai_giay_to ENUM('BANG_LAI', 'GIAY_KHAM_SUC_KHOE') NOT NULL,
  so_giay_to VARCHAR(100) NOT NULL,
  ngay_cap DATE,
  ngay_het_han DATE,
  noi_cap VARCHAR(255),
  trang_thai ENUM('Còn hạn', 'Sắp hết hạn', 'Hết hạn') DEFAULT 'Còn hạn',
  hang_bang VARCHAR(20),
  ket_qua_kham VARCHAR(100),
  hinh_anh VARCHAR(255),

  UNIQUE KEY uq_giay_to_loai_so (loai_giay_to, so_giay_to),
  UNIQUE KEY uq_giay_to_tai_xe_loai (ma_tai_xe, loai_giay_to),

  CONSTRAINT fk_giay_to_tai_xe
    FOREIGN KEY (ma_tai_xe)
    REFERENCES tai_xe(ma_tai_xe)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================================
-- 4. BẢNG SỰ KIỆN
-- Khen thưởng / Kỷ luật
-- =========================================================

CREATE TABLE su_kien (
  ma_su_kien VARCHAR(20) PRIMARY KEY,
  ma_tai_xe VARCHAR(20) NOT NULL,
  loai_su_kien ENUM('KHEN_THUONG', 'KY_LUAT') NOT NULL,
  hinh_thuc VARCHAR(100) NOT NULL,
  ly_do TEXT,
  ngay_ap_dung DATE,
  ghi_chu TEXT,

  CONSTRAINT fk_su_kien_tai_xe
    FOREIGN KEY (ma_tai_xe)
    REFERENCES tai_xe(ma_tai_xe)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================================
-- 5. BẢNG THÔNG BÁO PHÁP LÝ
-- Dùng cho tài xế xem thông báo giấy tờ
-- =========================================================

CREATE TABLE thong_bao_phap_ly (
  ma_thong_bao VARCHAR(20) PRIMARY KEY,
  ma_tai_xe VARCHAR(20) NOT NULL,
  noi_dung TEXT NOT NULL,
  ngay_thong_bao DATE,
  trang_thai ENUM('Chưa đọc', 'Đã đọc') DEFAULT 'Chưa đọc',

  CONSTRAINT fk_thong_bao_tai_xe
    FOREIGN KEY (ma_tai_xe)
    REFERENCES tai_xe(ma_tai_xe)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================================
-- 6. BẢNG BÁO CÁO
-- Có thể dùng để lưu lịch sử xuất báo cáo nếu cần
-- =========================================================

CREATE TABLE bao_cao (
  ma_bao_cao VARCHAR(20) PRIMARY KEY,
  tieu_de VARCHAR(255),
  loai_bao_cao VARCHAR(100),
  ngay_tao DATE,
  nguoi_tao VARCHAR(20),
  ghi_chu TEXT,

  CONSTRAINT fk_bao_cao_nguoi_dung
    FOREIGN KEY (nguoi_tao)
    REFERENCES nguoi_dung_he_thong(ma_nguoi_dung)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================================
-- DỮ LIỆU MẪU
-- Tài khoản demo:
-- admin / admin123
-- manager / manager123
-- nguyenvanan / 123456
-- leminhcuong / 123456
-- hoangvanem / 123456
-- tranquochuy / 123456
-- phamminhtuan / 123456
-- Hệ thống không có chức năng đăng ký tự do.
-- Admin tạo tài khoản MANAGER; tài khoản DRIVER được tạo tự động khi Manager thêm hồ sơ tài xế.
-- Sau khi import có thể chạy backend/hash-passwords.js để mã hóa mật khẩu.
-- =========================================================

INSERT INTO nguoi_dung_he_thong
(ma_nguoi_dung, ten_dang_nhap, email, mat_khau, vai_tro, ho_ten, ngay_sinh, gioi_tinh, so_dien_thoai, dia_chi, trang_thai)
VALUES
('ND001', 'admin', 'admin@example.com', 'admin123', 'ADMIN', 'Quản trị viên', NULL, NULL, NULL, NULL, 'ACTIVE'),
('ND002', 'manager', 'manager@example.com', 'manager123', 'MANAGER', 'Nhân viên quản lý', '1998-01-01', 'Nam', '0987654321', 'TP. Hồ Chí Minh', 'ACTIVE'),
('ND003', 'nguyenvanan', 'nguyenvanan@email.com', '123456', 'DRIVER', 'Nguyễn Văn An', '1995-03-12', 'Nam', '0901234567', 'TP. Hồ Chí Minh', 'ACTIVE'),
('ND004', 'leminhcuong', 'leminhcuong@email.com', '123456', 'DRIVER', 'Lê Minh Cường', '1990-07-22', 'Nam', '0912345678', 'Bình Dương', 'ACTIVE'),
('ND005', 'hoangvanem', 'hoangvanem@email.com', '123456', 'DRIVER', 'Hoàng Văn Em', '1988-11-05', 'Nam', '0923456789', 'Đồng Nai', 'ACTIVE'),
('ND006', 'tranquochuy', 'tranquochuy@email.com', '123456', 'DRIVER', 'Trần Quốc Huy', '1997-09-18', 'Nam', '0934567890', 'Long An', 'ACTIVE'),
('ND007', 'phamminhtuan', 'phamminhtuan@email.com', '123456', 'DRIVER', 'Phạm Minh Tuấn', '1992-01-30', 'Nam', '0945678901', 'TP. Hồ Chí Minh', 'ACTIVE');

-- =========================================================
-- 5 TÀI XẾ ĐẦY ĐỦ THÔNG TIN
-- =========================================================

INSERT INTO tai_xe
(ma_tai_xe, ma_nguoi_dung, ho_ten, ngay_sinh, gioi_tinh, cccd, dia_chi, so_dien_thoai, email, so_bang_lai, trang_thai, ngay_tao)
VALUES
('TX001', 'ND003', 'Nguyễn Văn An', '1995-03-12', 'Nam', '079095001234', 'TP. Hồ Chí Minh', '0901234567', 'nguyenvanan@email.com', 'B2-1234567', 'Đang hoạt động', '2024-01-10'),
('TX002', 'ND004', 'Lê Minh Cường', '1990-07-22', 'Nam', '079090002345', 'Bình Dương', '0912345678', 'leminhcuong@email.com', 'B2-3456789', 'Tạm ngưng', '2024-02-15'),
('TX003', 'ND005', 'Hoàng Văn Em', '1988-11-05', 'Nam', '079088003456', 'Đồng Nai', '0923456789', 'hoangvanem@email.com', 'B2-9876543', 'Tạm ngưng', '2024-03-01'),
('TX004', 'ND006', 'Trần Quốc Huy', '1997-09-18', 'Nam', '079097004567', 'Long An', '0934567890', 'tranquochuy@email.com', 'C-5678901', 'Đang hoạt động', '2024-03-20'),
('TX005', 'ND007', 'Phạm Minh Tuấn', '1992-01-30', 'Nam', '079092005678', 'TP. Hồ Chí Minh', '0945678901', 'phamminhtuan@email.com', 'B2-7654321', 'Đang hoạt động', '2024-04-05');

-- =========================================================
-- GIẤY TỜ: Mỗi tài xế có đủ Bằng lái và Giấy khám sức khỏe
-- Có đủ trạng thái demo: Còn hạn / Sắp hết hạn / Hết hạn
-- Trạng thái sẽ được cập nhật lại tự động ở cuối file theo ngày import.
-- =========================================================

INSERT INTO giay_to
(ma_giay_to, ma_tai_xe, loai_giay_to, so_giay_to, ngay_cap, ngay_het_han, noi_cap, trang_thai, hang_bang, ket_qua_kham, hinh_anh)
VALUES
('GT001', 'TX001', 'BANG_LAI', 'B2-1234567', DATE_SUB(CURDATE(), INTERVAL 900 DAY), DATE_ADD(CURDATE(), INTERVAL 2400 DAY), 'Sở GTVT TP.HCM', 'Còn hạn', 'B2', NULL, NULL),
('GT002', 'TX001', 'GIAY_KHAM_SUC_KHOE', 'Y-001234', DATE_SUB(CURDATE(), INTERVAL 330 DAY), DATE_ADD(CURDATE(), INTERVAL 30 DAY), 'Bệnh viện Quận 1', 'Sắp hết hạn', NULL, 'Đủ sức khỏe', NULL),

('GT003', 'TX002', 'BANG_LAI', 'B2-3456789', DATE_SUB(CURDATE(), INTERVAL 2600 DAY), DATE_SUB(CURDATE(), INTERVAL 20 DAY), 'Sở GTVT TP.HCM', 'Hết hạn', 'B2', NULL, NULL),
('GT004', 'TX002', 'GIAY_KHAM_SUC_KHOE', 'Y-002345', DATE_SUB(CURDATE(), INTERVAL 130 DAY), DATE_ADD(CURDATE(), INTERVAL 230 DAY), 'Bệnh viện Quận 7', 'Còn hạn', NULL, 'Đủ sức khỏe', NULL),

('GT005', 'TX003', 'BANG_LAI', 'B2-9876543', DATE_SUB(CURDATE(), INTERVAL 1600 DAY), DATE_ADD(CURDATE(), INTERVAL 1600 DAY), 'Sở GTVT Đồng Nai', 'Còn hạn', 'B2', NULL, NULL),
('GT006', 'TX003', 'GIAY_KHAM_SUC_KHOE', 'Y-003456', DATE_SUB(CURDATE(), INTERVAL 450 DAY), DATE_SUB(CURDATE(), INTERVAL 45 DAY), 'Bệnh viện Đồng Nai', 'Hết hạn', NULL, 'Đủ sức khỏe', NULL),

('GT007', 'TX004', 'BANG_LAI', 'C-5678901', DATE_SUB(CURDATE(), INTERVAL 1000 DAY), DATE_ADD(CURDATE(), INTERVAL 2100 DAY), 'Sở GTVT Long An', 'Còn hạn', 'C', NULL, NULL),
('GT008', 'TX004', 'GIAY_KHAM_SUC_KHOE', 'Y-004567', DATE_SUB(CURDATE(), INTERVAL 120 DAY), DATE_ADD(CURDATE(), INTERVAL 260 DAY), 'Bệnh viện Long An', 'Còn hạn', NULL, 'Đủ sức khỏe', NULL),

('GT009', 'TX005', 'BANG_LAI', 'B2-7654321', DATE_SUB(CURDATE(), INTERVAL 1200 DAY), DATE_ADD(CURDATE(), INTERVAL 1800 DAY), 'Sở GTVT TP.HCM', 'Còn hạn', 'B2', NULL, NULL),
('GT010', 'TX005', 'GIAY_KHAM_SUC_KHOE', 'Y-005678', DATE_SUB(CURDATE(), INTERVAL 335 DAY), DATE_ADD(CURDATE(), INTERVAL 45 DAY), 'Bệnh viện Bình Tân', 'Sắp hết hạn', NULL, 'Đủ sức khỏe', NULL);

-- =========================================================
-- KHEN THƯỞNG - KỶ LUẬT: Mỗi tài xế có ít nhất 1 sự kiện
-- =========================================================

INSERT INTO su_kien
(ma_su_kien, ma_tai_xe, loai_su_kien, hinh_thuc, ly_do, ngay_ap_dung, ghi_chu)
VALUES
('SK001', 'TX001', 'KHEN_THUONG', 'Giấy khen', 'Chấp hành tốt quy định an toàn giao thông và cập nhật hồ sơ đúng hạn', '2025-01-20', 'Thưởng 500.000 VNĐ'),
('SK002', 'TX002', 'KY_LUAT', 'Nhắc nhở', 'Chậm cập nhật bằng lái đã hết hạn', '2026-04-15', 'Yêu cầu bổ sung hồ sơ trong thời gian sớm nhất'),
('SK003', 'TX003', 'KY_LUAT', 'Tạm ngưng phân công', 'Giấy khám sức khỏe đã hết hạn', '2026-03-05', 'Tạm ngưng cho đến khi bổ sung giấy khám sức khỏe mới'),
('SK004', 'TX004', 'KHEN_THUONG', 'Thưởng tháng', 'Không có vi phạm trong tháng và hồ sơ đầy đủ', '2025-02-28', 'Thưởng 500.000 VNĐ'),
('SK005', 'TX005', 'KHEN_THUONG', 'Biểu dương', 'Hoàn thành công việc đúng hạn, thái độ làm việc tốt', '2025-04-30', 'Ghi nhận trong báo cáo tháng');

-- =========================================================
-- THÔNG BÁO PHÁP LÝ: Có dữ liệu cho cảnh báo sắp hết hạn / hết hạn
-- =========================================================

INSERT INTO thong_bao_phap_ly
(ma_thong_bao, ma_tai_xe, noi_dung, ngay_thong_bao, trang_thai)
VALUES
('TB001', 'TX001', 'Giấy khám sức khỏe Y-001234 sắp hết hạn. Vui lòng chuẩn bị gia hạn sớm.', '2026-05-01', 'Chưa đọc'),
('TB002', 'TX002', 'Bằng lái B2-3456789 đã hết hạn. Vui lòng bổ sung hoặc gia hạn ngay.', '2026-04-11', 'Chưa đọc'),
('TB003', 'TX003', 'Giấy khám sức khỏe Y-003456 đã hết hạn. Tài xế cần cập nhật hồ sơ mới.', '2026-03-02', 'Đã đọc'),
('TB004', 'TX005', 'Giấy khám sức khỏe Y-005678 sắp hết hạn. Vui lòng chuẩn bị gia hạn.', '2026-05-10', 'Chưa đọc');

-- =========================================================
-- BÁO CÁO MẪU
-- =========================================================

INSERT INTO bao_cao
(ma_bao_cao, tieu_de, loai_bao_cao, ngay_tao, nguoi_tao, ghi_chu)
VALUES
('BC001', 'Báo cáo tổng quan hồ sơ tài xế', 'TONG_QUAN', '2026-05-01', 'ND002', 'Báo cáo dữ liệu mẫu gồm 5 tài xế'),
('BC002', 'Báo cáo giấy tờ hết hạn và sắp hết hạn', 'GIAY_TO', '2026-05-02', 'ND002', 'Theo dõi bằng lái và giấy khám sức khỏe cần xử lý'),
('BC003', 'Báo cáo khen thưởng - kỷ luật', 'SU_KIEN', '2026-05-03', 'ND002', 'Tổng hợp sự kiện của tài xế');

-- =========================================================
-- CẬP NHẬT TRẠNG THÁI GIẤY TỜ THEO NGÀY HIỆN TẠI
-- =========================================================

UPDATE giay_to
SET trang_thai = CASE
  WHEN ngay_het_han IS NULL THEN 'Hết hạn'
  WHEN ngay_het_han < CURDATE() THEN 'Hết hạn'
  WHEN DATEDIFF(ngay_het_han, CURDATE()) <= 60 THEN 'Sắp hết hạn'
  ELSE 'Còn hạn'
END;

-- =========================================================
-- ĐỒNG BỘ SỐ BẰNG LÁI VỀ BẢNG TÀI XẾ
-- =========================================================

UPDATE tai_xe tx
LEFT JOIN giay_to gt
  ON tx.ma_tai_xe = gt.ma_tai_xe
  AND gt.loai_giay_to = 'BANG_LAI'
SET tx.so_bang_lai = gt.so_giay_to
WHERE gt.so_giay_to IS NOT NULL;
-- =========================================================
-- CẬP NHẬT TRẠNG THÁI TÀI XẾ THEO ĐỦ 2 GIẤY TỜ BẮT BUỘC
-- Đang hoạt động: có Bằng lái + Giấy khám sức khỏe và cả hai còn hạn
-- Tạm ngưng: thiếu giấy tờ, thiếu ngày hết hạn hoặc có giấy tờ hết hạn
-- =========================================================

UPDATE tai_xe tx
SET tx.trang_thai = CASE
  WHEN EXISTS (
    SELECT 1
    FROM giay_to gt
    WHERE gt.ma_tai_xe = tx.ma_tai_xe
      AND gt.loai_giay_to = 'BANG_LAI'
      AND gt.ngay_het_han IS NOT NULL
      AND gt.ngay_het_han >= CURDATE()
  )
  AND EXISTS (
    SELECT 1
    FROM giay_to gt
    WHERE gt.ma_tai_xe = tx.ma_tai_xe
      AND gt.loai_giay_to = 'GIAY_KHAM_SUC_KHOE'
      AND gt.ngay_het_han IS NOT NULL
      AND gt.ngay_het_han >= CURDATE()
  )
  THEN 'Đang hoạt động'
  ELSE 'Tạm ngưng'
END;

