const pool = require("../config/db");
const bcrypt = require("bcryptjs");

const getAllUsers = async (req, res) => {
  try {
    const [users] = await pool.query(`
  SELECT
    nd.ma_nguoi_dung AS id,
    nd.ten_dang_nhap AS username,
    nd.email,
    nd.vai_tro AS role,
    nd.ho_ten AS fullName,
    nd.trang_thai AS status,
    CASE
      WHEN nd.mat_khau LIKE '$2%' THEN 'Đã mã hóa'
      ELSE 'Chưa mã hóa'
    END AS passwordStatus,
    tx.ma_tai_xe AS driverId
  FROM nguoi_dung_he_thong nd
  LEFT JOIN tai_xe tx
    ON nd.ma_nguoi_dung = tx.ma_nguoi_dung
  WHERE nd.vai_tro <> 'ADMIN'
  ORDER BY nd.ma_nguoi_dung ASC
`);

    res.json(users);
  } catch (error) {
    res.status(500).json({
      message: "Lỗi khi lấy danh sách tài khoản",
      error: error.message,
    });
  }
};

const getUserById = async (req, res) => {
  try {
    const {
      id
    } = req.params;

    const [users] = await pool.query(
      `
      SELECT
        nd.ma_nguoi_dung AS id,
        nd.ten_dang_nhap AS username,
        nd.email,
        nd.vai_tro AS role,
        nd.ho_ten AS fullName,
        nd.trang_thai AS status,
        CASE
          WHEN nd.mat_khau LIKE '$2%' THEN 'Đã mã hóa'
          ELSE 'Chưa mã hóa'
        END AS passwordStatus,
        tx.ma_tai_xe AS driverId
      FROM nguoi_dung_he_thong nd
      LEFT JOIN tai_xe tx
        ON nd.ma_nguoi_dung = tx.ma_nguoi_dung
      WHERE nd.ma_nguoi_dung = ?
      LIMIT 1
      `,
      [id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        message: "Không tìm thấy tài khoản",
      });
    }

    res.json(users[0]);
  } catch (error) {
    res.status(500).json({
      message: "Lỗi khi lấy chi tiết tài khoản",
      error: error.message,
    });
  }
};

const getUserDetail = async (req, res) => {
  try {
    const {
      id
    } = req.params;

    const [users] = await pool.query(
      `
      SELECT
        nd.ma_nguoi_dung AS id,
        nd.ten_dang_nhap AS username,
        nd.email,
        nd.vai_tro AS role,
        nd.ho_ten AS fullName,
        nd.trang_thai AS status,
        CASE
          WHEN nd.mat_khau LIKE '$2%' THEN 'Đã mã hóa'
          ELSE 'Chưa mã hóa'
        END AS passwordStatus,
        tx.ma_tai_xe AS driverId,
        tx.ho_ten AS driverFullName,
        tx.ngay_sinh AS birthDate,
        tx.gioi_tinh AS gender,
        tx.cccd AS identityNumber,
        tx.dia_chi AS address,
        tx.so_dien_thoai AS phone,
        tx.email AS driverEmail,
        tx.so_bang_lai AS licenseNumber,
        tx.trang_thai AS driverStatus,
        tx.ngay_tao AS createdAt
      FROM nguoi_dung_he_thong nd
      LEFT JOIN tai_xe tx
        ON nd.ma_nguoi_dung = tx.ma_nguoi_dung
      WHERE nd.ma_nguoi_dung = ?
      LIMIT 1
      `,
      [id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        message: "Không tìm thấy tài khoản",
      });
    }

    const user = users[0];

    let driverProfile = null;
    let documents = [];
    let events = [];

    if (user.role === "DRIVER" && user.driverId) {
      driverProfile = {
        id: user.driverId,
        fullName: user.driverFullName,
        birthDate: user.birthDate,
        gender: user.gender,
        identityNumber: user.identityNumber,
        address: user.address,
        phone: user.phone,
        email: user.driverEmail,
        licenseNumber: user.licenseNumber,
        status: user.driverStatus,
        createdAt: user.createdAt,
      };

      const [documentRows] = await pool.query(
        `
        SELECT
          ma_giay_to AS id,
          ma_tai_xe AS driverId,
          loai_giay_to AS type,
          CASE
            WHEN loai_giay_to = 'BANG_LAI' THEN 'Bằng lái'
            WHEN loai_giay_to = 'GIAY_KHAM_SUC_KHOE' THEN 'Giấy khám sức khỏe'
            ELSE loai_giay_to
          END AS typeName,
          so_giay_to AS documentNumber,
          ngay_cap AS issueDate,
          ngay_het_han AS expiryDate,
          noi_cap AS issuePlace,
          trang_thai AS status,
          hang_bang AS licenseClass,
          ket_qua_kham AS healthResult
        FROM giay_to
        WHERE ma_tai_xe = ?
        ORDER BY ma_giay_to ASC
        `,
        [user.driverId]
      );

      const [eventRows] = await pool.query(
        `
        SELECT
          ma_su_kien AS id,
          ma_tai_xe AS driverId,
          loai_su_kien AS type,
          CASE
            WHEN loai_su_kien = 'KHEN_THUONG' THEN 'Khen thưởng'
            WHEN loai_su_kien = 'KY_LUAT' THEN 'Kỷ luật'
            ELSE loai_su_kien
          END AS typeName,
          hinh_thuc AS title,
          ly_do AS description,
          ngay_ap_dung AS eventDate,
          ghi_chu AS note
        FROM su_kien
        WHERE ma_tai_xe = ?
        ORDER BY ngay_ap_dung DESC, ma_su_kien DESC
        `,
        [user.driverId]
      );

      documents = documentRows;
      events = eventRows;
    }

    res.json({
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
      status: user.status,
      passwordStatus: user.passwordStatus,
      driverProfile,
      documents,
      events,
    });
  } catch (error) {
    res.status(500).json({
      message: "Lỗi khi lấy hồ sơ chi tiết tài khoản",
      error: error.message,
    });
  }
};

const createUser = async (req, res) => {
  try {
    const {
      id,
      username,
      email,
      password,
      role,
      fullName,
      status
    } = req.body;

    if (!id || !username || !email || !password || !role) {
      return res.status(400).json({
        message: "Vui lòng nhập đầy đủ mã, tên đăng nhập, email, mật khẩu và vai trò",
      });
    }

    if (role !== "MANAGER") {
      return res.status(400).json({
        message: "Admin chỉ được tạo tài khoản nhân viên quản lý.",
      });
    }

    const [existedId] = await pool.query(
      "SELECT ma_nguoi_dung FROM nguoi_dung_he_thong WHERE ma_nguoi_dung = ?",
      [id]
    );

    if (existedId.length > 0) {
      return res.status(409).json({
        message: "Mã người dùng đã tồn tại",
      });
    }

    const [existedEmail] = await pool.query(
      "SELECT email FROM nguoi_dung_he_thong WHERE email = ?",
      [email]
    );

    if (existedEmail.length > 0) {
      return res.status(409).json({
        message: "Email đã tồn tại",
      });
    }

    const [existedUsername] = await pool.query(
      "SELECT ten_dang_nhap FROM nguoi_dung_he_thong WHERE ten_dang_nhap = ?",
      [username]
    );

    if (existedUsername.length > 0) {
      return res.status(409).json({
        message: "Tên đăng nhập đã tồn tại",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await pool.query(
      `
      INSERT INTO nguoi_dung_he_thong
      (
        ma_nguoi_dung,
        ten_dang_nhap,
        email,
        mat_khau,
        vai_tro,
        ho_ten,
        trang_thai
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      [
        id,
        username,
        email,
        hashedPassword,
        role,
        fullName || null,
        status || "ACTIVE",
      ]
    );

    res.status(201).json({
      message: "Thêm tài khoản thành công",
      user: {
        id,
        username,
        email,
        role,
        fullName,
        status: status || "ACTIVE",
        passwordStatus: "Đã mã hóa",
      },
    });
  } catch (error) {
    res.status(500).json({
      message: "Lỗi khi thêm tài khoản",
      error: error.message,
    });
  }
};

const updateUser = async (req, res) => {
  try {
    const {
      id
    } = req.params;

    const {
      username,
      email,
      password,
      role,
      fullName,
      status
    } = req.body;

    if (!username || !email || !role) {
      return res.status(400).json({
        message: "Tên đăng nhập, email và vai trò không được bỏ trống",
      });
    }

    if (!["MANAGER", "DRIVER"].includes(role)) {
      return res.status(400).json({
        message: "Vai trò không hợp lệ",
      });
    }

    const [existed] = await pool.query(
      "SELECT ma_nguoi_dung, vai_tro FROM nguoi_dung_he_thong WHERE ma_nguoi_dung = ?",
      [id]
    );

    if (existed.length === 0) {
      return res.status(404).json({
        message: "Không tìm thấy tài khoản",
      });
    }

    if (role !== existed[0].vai_tro) {
      return res.status(400).json({
        message: "Không được đổi vai trò tài khoản. Tài khoản tài xế được quản lý thông qua hồ sơ tài xế.",
      });
    }

    const [duplicateEmail] = await pool.query(
      `
      SELECT ma_nguoi_dung 
      FROM nguoi_dung_he_thong 
      WHERE email = ? AND ma_nguoi_dung <> ?
      `,
      [email, id]
    );

    if (duplicateEmail.length > 0) {
      return res.status(409).json({
        message: "Email đã được sử dụng bởi tài khoản khác",
      });
    }

    const [duplicateUsername] = await pool.query(
      `
      SELECT ma_nguoi_dung 
      FROM nguoi_dung_he_thong 
      WHERE ten_dang_nhap = ? AND ma_nguoi_dung <> ?
      `,
      [username, id]
    );

    if (duplicateUsername.length > 0) {
      return res.status(409).json({
        message: "Tên đăng nhập đã được sử dụng bởi tài khoản khác",
      });
    }

    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);

      await pool.query(
        `
        UPDATE nguoi_dung_he_thong
        SET
          ten_dang_nhap = ?,
          email = ?,
          mat_khau = ?,
          vai_tro = ?,
          ho_ten = ?,
          trang_thai = ?
        WHERE ma_nguoi_dung = ?
        `,
        [
          username,
          email,
          hashedPassword,
          role,
          fullName || null,
          status || "ACTIVE",
          id,
        ]
      );
    } else {
      await pool.query(
        `
        UPDATE nguoi_dung_he_thong
        SET
          ten_dang_nhap = ?,
          email = ?,
          vai_tro = ?,
          ho_ten = ?,
          trang_thai = ?
        WHERE ma_nguoi_dung = ?
        `,
        [
          username,
          email,
          role,
          fullName || null,
          status || "ACTIVE",
          id,
        ]
      );
    }

    res.json({
      message: "Cập nhật tài khoản thành công",
    });
  } catch (error) {
    res.status(500).json({
      message: "Lỗi khi cập nhật tài khoản",
      error: error.message,
    });
  }
};

const updateUserStatus = async (req, res) => {
  try {
    const {
      id
    } = req.params;
    const {
      status
    } = req.body;

    if (!["ACTIVE", "LOCKED"].includes(status)) {
      return res.status(400).json({
        message: "Trạng thái không hợp lệ",
      });
    }

    const [existed] = await pool.query(
      "SELECT ma_nguoi_dung FROM nguoi_dung_he_thong WHERE ma_nguoi_dung = ?",
      [id]
    );

    if (existed.length === 0) {
      return res.status(404).json({
        message: "Không tìm thấy tài khoản",
      });
    }

    await pool.query(
      `
      UPDATE nguoi_dung_he_thong
      SET trang_thai = ?
      WHERE ma_nguoi_dung = ?
      `,
      [status, id]
    );

    res.json({
      message: status === "ACTIVE" ?
        "Mở khóa tài khoản thành công" : "Khóa tài khoản thành công",
    });
  } catch (error) {
    res.status(500).json({
      message: "Lỗi khi cập nhật trạng thái tài khoản",
      error: error.message,
    });
  }
};

const resetUserPassword = async (req, res) => {
  try {
    const {
      id
    } = req.params;
    const {
      newPassword
    } = req.body;

    if (!newPassword || newPassword.trim().length < 6) {
      return res.status(400).json({
        message: "Mật khẩu mới phải có ít nhất 6 ký tự",
      });
    }

    const [existed] = await pool.query(
      "SELECT ma_nguoi_dung FROM nguoi_dung_he_thong WHERE ma_nguoi_dung = ?",
      [id]
    );

    if (existed.length === 0) {
      return res.status(404).json({
        message: "Không tìm thấy tài khoản",
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword.trim(), 10);

    await pool.query(
      `
      UPDATE nguoi_dung_he_thong
      SET mat_khau = ?
      WHERE ma_nguoi_dung = ?
      `,
      [hashedPassword, id]
    );

    res.json({
      message: "Đặt lại mật khẩu thành công",
    });
  } catch (error) {
    res.status(500).json({
      message: "Lỗi khi đặt lại mật khẩu",
      error: error.message,
    });
  }
};

const deleteUser = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const { id } = req.params;

    const [users] = await connection.query(
      `
      SELECT ma_nguoi_dung, vai_tro
      FROM nguoi_dung_he_thong
      WHERE ma_nguoi_dung = ?
      LIMIT 1
      FOR UPDATE
      `,
      [id]
    );

    if (users.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        message: "Không tìm thấy tài khoản",
      });
    }

    if (req.user?.userId === id) {
      await connection.rollback();
      return res.status(400).json({
        message: "Không thể xóa tài khoản đang đăng nhập",
      });
    }

    if (users[0].vai_tro === "ADMIN") {
      await connection.rollback();
      return res.status(403).json({
        message: "Không được xóa tài khoản admin",
      });
    }

    if (users[0].vai_tro === "DRIVER") {
      const [driverProfiles] = await connection.query(
        `
        SELECT ma_tai_xe
        FROM tai_xe
        WHERE ma_nguoi_dung = ?
        `,
        [id]
      );

      if (driverProfiles.length > 0) {
        await connection.query("DELETE FROM tai_xe WHERE ma_nguoi_dung = ?", [
          id,
        ]);
      }
    }

    await connection.query(
      "DELETE FROM nguoi_dung_he_thong WHERE ma_nguoi_dung = ?",
      [id]
    );

    await connection.commit();

    res.json({
      message:
        users[0].vai_tro === "DRIVER"
          ? "Xóa tài khoản tài xế và hồ sơ liên quan thành công"
          : "Xóa tài khoản thành công",
    });
  } catch (error) {
    await connection.rollback();

    res.status(500).json({
      message: "Lỗi khi xóa tài khoản",
      error: error.message,
    });
  } finally {
    connection.release();
  }
};

module.exports = {
  getAllUsers,
  getUserById,
  getUserDetail,
  createUser,
  updateUser,
  updateUserStatus,
  resetUserPassword,
  deleteUser,
};