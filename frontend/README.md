# Hệ thống quản lý hồ sơ và pháp lý tài xế

## 1. Giới thiệu đề tài

Đề tài: **Quản lý Hồ sơ & Pháp lý Tài xế**

Hệ thống hỗ trợ quản lý thông tin tài xế và các giấy tờ pháp lý liên quan như:

- Bằng lái xe
- Giấy khám sức khỏe
- Khen thưởng
- Kỷ luật
- Cảnh báo giấy tờ sắp hết hạn hoặc đã hết hạn
- Báo cáo thống kê

Phạm vi đề tài không quản lý thông tin vận chuyển hàng hóa.

---

## 2. Công nghệ sử dụng

### Frontend

- HTML
- CSS
- JavaScript
- ReactJS
- React Router DOM
- Axios
- Lucide React
- Ant Design Charts
- XLSX

### Backend

- Node.js
- Express.js
- MySQL
- JWT
- bcryptjs
- dotenv
- cors

### Database

- MySQL
- MySQL Workbench

---

## 3. Vai trò người dùng

Hệ thống có 3 vai trò chính:

### 3.1. Admin

Admin quản lý tài khoản và quyền truy cập:

- Xem danh sách tài khoản
- Thêm tài khoản
- Cập nhật tài khoản
- Khóa / mở khóa tài khoản
- Phân quyền Admin, Nhân viên quản lý, Tài xế

### 3.2. Nhân viên quản lý

Nhân viên quản lý là vai trò chính của hệ thống:

- Xem dashboard tổng quan
- Quản lý tài xế
- Quản lý hồ sơ pháp lý
- Quản lý khen thưởng - kỷ luật
- Xem cảnh báo giấy tờ
- Xem báo cáo thống kê
- Xuất báo cáo Excel

### 3.3. Tài xế

Tài xế chỉ xem thông tin của chính mình:

- Xem thông tin cá nhân
- Xem giấy tờ của mình
- Xem thông báo pháp lý
- Xem khen thưởng - kỷ luật của mình

---

## 4. Cấu trúc thư mục

```txt
TTCS
├── backend
│   ├── src
│   │   ├── config
│   │   ├── controllers
│   │   ├── middlewares
│   │   ├── routes
│   │   └── server.js
│   ├── package.json
│   └── .env
│
├── frontend
│   ├── src
│   │   ├── components
│   │   ├── data
│   │   ├── pages
│   │   ├── services
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
│
└── README.md