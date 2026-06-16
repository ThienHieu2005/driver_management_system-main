const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const pool = require("../config/db");

const isPasswordMatch = async (plainPassword, storedPassword) => {
  if (!storedPassword) return false;

  const password = String(storedPassword);

  const isHashed =
    password.startsWith("$2a$") ||
    password.startsWith("$2b$") ||
    password.startsWith("$2y$");

  if (isHashed) {
    return bcrypt.compare(plainPassword, password);
  }

  return plainPassword === password;
};

const isValidEmail = (value) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());

const isValidVietnamPhone = (value) =>
  !value || /^(0|\+84)(3|5|7|8|9)[0-9]{8}$/.test(String(value || "").trim());

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Vui lòng nhập email và mật khẩu",
      });
    }

    const [users] = await pool.query(
      `
      SELECT 
        nd.ma_nguoi_dung,
        nd.ten_dang_nhap,
        nd.email,
        nd.mat_khau,
        nd.vai_tro,
        nd.ho_ten,
        nd.ngay_sinh,
        nd.gioi_tinh,
        nd.so_dien_thoai,
        nd.dia_chi,
        nd.trang_thai,
        tx.ma_tai_xe
      FROM nguoi_dung_he_thong nd
      LEFT JOIN tai_xe tx 
        ON nd.ma_nguoi_dung = tx.ma_nguoi_dung
      WHERE nd.email = ?
      LIMIT 1
      `,
      [email]
    );

    if (users.length === 0) {
      return res.status(401).json({
        message: "Email hoặc mật khẩu không đúng",
      });
    }

    const user = users[0];

    if (user.trang_thai === "LOCKED") {
      return res.status(403).json({
        message: "Tài khoản đã bị khóa",
      });
    }

    const isValid = await isPasswordMatch(password, user.mat_khau);

    if (!isValid) {
      return res.status(401).json({
        message: "Email hoặc mật khẩu không đúng",
      });
    }

    const token = jwt.sign(
      {
        userId: user.ma_nguoi_dung,
        role: user.vai_tro,
        driverId: user.ma_tai_xe || null,
      },
      process.env.JWT_SECRET || "ttcs_driver_legal_secret",
      {
        expiresIn: "1d",
      }
    );

    res.json({
      message: "Đăng nhập thành công",
      token,
      user: {
        id: user.ma_nguoi_dung,
        username: user.ten_dang_nhap,
        email: user.email,
        fullName: user.ho_ten,
        birthDate: user.ngay_sinh,
        gender: user.gioi_tinh,
        phone: user.so_dien_thoai,
        address: user.dia_chi,
        role: user.vai_tro,
        status: user.trang_thai,
        driverId: user.ma_tai_xe || null,
      },
    });
  } catch (error) {
    console.error("LOGIN ERROR:", error);

    res.status(500).json({
      message: "Lỗi server khi đăng nhập",
      error: error.message,
    });
  }
};

const getCurrentUser = async (req, res) => {
  try {
    const userId = req.user.userId;

    const [users] = await pool.query(
      `
      SELECT 
        nd.ma_nguoi_dung,
        nd.ten_dang_nhap,
        nd.email,
        nd.vai_tro,
        nd.ho_ten,
        nd.ngay_sinh,
        nd.gioi_tinh,
        nd.so_dien_thoai,
        nd.dia_chi,
        nd.trang_thai,
        tx.ma_tai_xe
      FROM nguoi_dung_he_thong nd
      LEFT JOIN tai_xe tx 
        ON nd.ma_nguoi_dung = tx.ma_nguoi_dung
      WHERE nd.ma_nguoi_dung = ?
      LIMIT 1
      `,
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({
        message: "Không tìm thấy tài khoản",
      });
    }

    const user = users[0];

    res.json({
      id: user.ma_nguoi_dung,
      username: user.ten_dang_nhap,
      email: user.email,
      fullName: user.ho_ten,
      birthDate: user.ngay_sinh,
      gender: user.gioi_tinh,
      phone: user.so_dien_thoai,
      address: user.dia_chi,
      role: user.vai_tro,
      status: user.trang_thai,
      driverId: user.ma_tai_xe || null,
    });
  } catch (error) {
    console.error("GET CURRENT USER ERROR:", error);

    res.status(500).json({
      message: "Lỗi khi lấy thông tin tài khoản",
      error: error.message,
    });
  }
};


const updateCurrentUser = async (req, res) => {
  try {
    const userId = req.user.userId;
    const {
      fullName,
      birthDate,
      gender,
      phone,
      email,
      address,
    } = req.body;

    if (!String(fullName || "").trim()) {
      return res.status(400).json({
        message: "Vui lòng nhập họ và tên",
      });
    }

    if (!email || !isValidEmail(email)) {
      return res.status(400).json({
        message: "Email không đúng định dạng",
      });
    }

    if (!isValidVietnamPhone(phone)) {
      return res.status(400).json({
        message: "Số điện thoại không đúng định dạng Việt Nam",
      });
    }

    const [users] = await pool.query(
      `
      SELECT ma_nguoi_dung, vai_tro
      FROM nguoi_dung_he_thong
      WHERE ma_nguoi_dung = ?
      LIMIT 1
      `,
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({
        message: "Không tìm thấy tài khoản",
      });
    }

    if (users[0].vai_tro !== "MANAGER") {
      return res.status(403).json({
        message: "Chỉ nhân viên quản lý được cập nhật thông tin cá nhân tại chức năng này",
      });
    }

    const [duplicateEmail] = await pool.query(
      `
      SELECT ma_nguoi_dung
      FROM nguoi_dung_he_thong
      WHERE email = ? AND ma_nguoi_dung <> ?
      LIMIT 1
      `,
      [email, userId]
    );

    if (duplicateEmail.length > 0) {
      return res.status(409).json({
        message: "Email đã được sử dụng bởi tài khoản khác",
      });
    }

    await pool.query(
      `
      UPDATE nguoi_dung_he_thong
      SET
        ho_ten = ?,
        ngay_sinh = ?,
        gioi_tinh = ?,
        so_dien_thoai = ?,
        email = ?,
        dia_chi = ?
      WHERE ma_nguoi_dung = ?
      `,
      [
        fullName.trim(),
        birthDate || null,
        gender || null,
        phone || null,
        email.trim(),
        address || null,
        userId,
      ]
    );

    const [updatedUsers] = await pool.query(
      `
      SELECT
        ma_nguoi_dung,
        ten_dang_nhap,
        email,
        vai_tro,
        ho_ten,
        ngay_sinh,
        gioi_tinh,
        so_dien_thoai,
        dia_chi,
        trang_thai
      FROM nguoi_dung_he_thong
      WHERE ma_nguoi_dung = ?
      LIMIT 1
      `,
      [userId]
    );

    const updatedUser = updatedUsers[0];

    res.json({
      message: "Cập nhật thông tin cá nhân thành công",
      user: {
        id: updatedUser.ma_nguoi_dung,
        username: updatedUser.ten_dang_nhap,
        email: updatedUser.email,
        fullName: updatedUser.ho_ten,
        birthDate: updatedUser.ngay_sinh,
        gender: updatedUser.gioi_tinh,
        phone: updatedUser.so_dien_thoai,
        address: updatedUser.dia_chi,
        role: updatedUser.vai_tro,
        status: updatedUser.trang_thai,
        driverId: null,
      },
    });
  } catch (error) {
    console.error("UPDATE CURRENT USER ERROR:", error);

    res.status(500).json({
      message: "Lỗi khi cập nhật thông tin cá nhân",
      error: error.message,
    });
  }
};

const changePassword = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        message: "Vui lòng nhập đầy đủ thông tin mật khẩu",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        message: "Mật khẩu mới phải có ít nhất 6 ký tự",
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        message: "Mật khẩu xác nhận không khớp",
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        message: "Mật khẩu mới không được trùng mật khẩu hiện tại",
      });
    }

    const [users] = await pool.query(
      `
      SELECT ma_nguoi_dung, mat_khau
      FROM nguoi_dung_he_thong
      WHERE ma_nguoi_dung = ?
      LIMIT 1
      `,
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({
        message: "Không tìm thấy tài khoản",
      });
    }

    const user = users[0];

    const isValid = await isPasswordMatch(currentPassword, user.mat_khau);

    if (!isValid) {
      return res.status(401).json({
        message: "Mật khẩu hiện tại không đúng",
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await pool.query(
      `
      UPDATE nguoi_dung_he_thong
      SET mat_khau = ?
      WHERE ma_nguoi_dung = ?
      `,
      [hashedPassword, userId]
    );

    res.json({
      message: "Đổi mật khẩu thành công",
    });
  } catch (error) {
    console.error("CHANGE PASSWORD ERROR:", error);

    res.status(500).json({
      message: "Lỗi khi đổi mật khẩu",
      error: error.message,
    });
  }
};

module.exports = {
  login,
  getCurrentUser,
  updateCurrentUser,
  changePassword,
};