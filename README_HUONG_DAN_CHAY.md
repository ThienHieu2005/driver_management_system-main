# Hướng dẫn chạy dự án

Dự án gồm 2 phần:

* `backend`: Node.js + Express + MySQL
* `frontend`: React + Vite

> Lưu ý: Thư mục `node_modules/` không được push lên GitHub vì đã được thêm vào `.gitignore`.
> Khi clone project về, cần chạy `npm install` ở cả backend và frontend để cài lại thư viện.

---

## 1. Import database

Mở **MySQL Workbench** hoặc **phpMyAdmin**, sau đó chạy file:

```sql
database.sql
```

Database mặc định:

```text
ttcs
```

---

## 2. Cấu hình file môi trường


```

mở file `.env` và sửa lại thông tin kết nối MySQL cho đúng với máy đang chạy, ví dụ:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=ttcs
PORT=5000
JWT_SECRET=your_secret_key
```

---

## 3. Chạy backend

Mở terminal tại thư mục project, sau đó chạy:

```bash
cd backend
npm install
npm run dev
```

Backend sẽ chạy theo port được cấu hình trong file `.env`, ví dụ:

```text
http://localhost:5000
```

---

## 4. Chạy frontend

Mở terminal khác, sau đó chạy:

```bash
cd frontend
npm install
npm run dev
```

Frontend sẽ chạy bằng Vite, thường là:

```text
http://localhost:5173
```

---

## 5. Tài khoản demo

Có thể đăng nhập bằng các tài khoản sau:

```text
Admin:   admin@example.com / admin123
Manager: manager@example.com / manager123
Driver:  nguyenvanan@email.com / 123456
```

Nếu đã chạy script mã hóa mật khẩu thì vẫn đăng nhập bằng các mật khẩu demo ở trên.

---

## 6. Luồng demo đề xuất

1. Đăng nhập bằng tài khoản Manager.
2. Xem Dashboard và cảnh báo giấy tờ.
3. Thêm tài xế mới trong chức năng Quản lý tài xế.
4. Vào Hồ sơ pháp lý để cập nhật bằng lái và giấy khám sức khỏe.
5. Cho một giấy tờ hết hạn hoặc xóa một trong hai giấy tờ bắt buộc để thấy tài xế chuyển sang trạng thái Tạm ngưng.
6. Cập nhật đủ Bằng lái + Giấy khám sức khỏe còn hạn để tài xế trở về trạng thái Đang hoạt động.
7. Xuất báo cáo Excel.
8. Đăng nhập bằng tài khoản Driver để xem hồ sơ cá nhân.
9. Đăng nhập bằng tài khoản Admin để quản lý tài khoản, khóa/mở khóa và reset mật khẩu.

---

## 7. Ghi chú khi clone project từ GitHub

Sau khi clone project về máy khác, cần chạy lại lệnh cài thư viện vì `node_modules/` không được đưa lên GitHub.

Backend:

```bash
cd backend
npm install
npm run dev
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

File `.env` cần được tạo từ `.env.example` và chỉnh lại cấu hình database cho đúng máy đang chạy.

---

## 8. Nội dung `.gitignore`

Project chỉ ignore thư mục `node_modules/`:

```gitignore
node_modules/
```
