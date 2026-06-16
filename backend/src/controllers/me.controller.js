const pool = require("../config/db");

const ensureOwnDriverProfile = (req, res, driverId) => {
  if (!req.user?.driverId) {
    res.status(403).json({
      message: "Tài khoản tài xế chưa được liên kết hồ sơ",
    });
    return false;
  }

  if (req.user.driverId !== driverId) {
    res.status(403).json({
      message: "Bạn chỉ được xem dữ liệu hồ sơ của chính mình",
    });
    return false;
  }

  return true;
};


const isValidCccd = (value) => /^\d{12}$/.test(String(value || "").trim());

const isValidEmail = (value) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());

const isValidVietnamPhone = (value) =>
  !value || /^(0|\+84)(3|5|7|8|9)[0-9]{8}$/.test(String(value || "").trim());

const getMyProfile = async (req, res) => {
  try {
    const { driverId } = req.params;

    if (!ensureOwnDriverProfile(req, res, driverId)) return;

    const [drivers] = await pool.query(
      `
      SELECT
        tx.ma_tai_xe AS id,
        tx.ma_nguoi_dung AS userId,
        tx.ho_ten AS fullName,
        tx.ngay_sinh AS birthDate,
        tx.gioi_tinh AS gender,
        tx.cccd AS identityNumber,
        tx.dia_chi AS address,
        tx.so_dien_thoai AS phone,
        tx.trang_thai AS status,
        tx.ngay_tao AS createdAt,
        nd.email AS email,
        nd.ten_dang_nhap AS username
      FROM tai_xe tx
      LEFT JOIN nguoi_dung_he_thong nd
        ON tx.ma_nguoi_dung = nd.ma_nguoi_dung
      WHERE tx.ma_tai_xe = ?
      LIMIT 1
      `,
      [driverId]
    );

    if (drivers.length === 0) {
      return res.status(404).json({
        message: "Không tìm thấy hồ sơ tài xế",
      });
    }

    res.json(drivers[0]);
  } catch (error) {
    res.status(500).json({
      message: "Lỗi khi lấy hồ sơ cá nhân",
      error: error.message,
    });
  }
};


const updateMyProfile = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const { driverId } = req.params;

    if (!ensureOwnDriverProfile(req, res, driverId)) {
      await connection.rollback();
      return;
    }

    const {
      fullName,
      birthDate,
      gender,
      identityNumber,
      address,
      phone,
      email,
    } = req.body;

    if (!String(fullName || "").trim()) {
      await connection.rollback();
      return res.status(400).json({
        message: "Vui lòng nhập họ và tên",
      });
    }

    if (!identityNumber || !isValidCccd(identityNumber)) {
      await connection.rollback();
      return res.status(400).json({
        message: "CCCD phải gồm đúng 12 chữ số",
      });
    }

    if (!email || !isValidEmail(email)) {
      await connection.rollback();
      return res.status(400).json({
        message: "Email không đúng định dạng",
      });
    }

    if (!isValidVietnamPhone(phone)) {
      await connection.rollback();
      return res.status(400).json({
        message: "Số điện thoại không đúng định dạng Việt Nam",
      });
    }

    const [drivers] = await connection.query(
      `
      SELECT ma_tai_xe, ma_nguoi_dung
      FROM tai_xe
      WHERE ma_tai_xe = ?
      LIMIT 1
      FOR UPDATE
      `,
      [driverId]
    );

    if (drivers.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        message: "Không tìm thấy hồ sơ tài xế",
      });
    }

    const linkedUserId = drivers[0].ma_nguoi_dung;

    const [duplicateDriverEmail] = await connection.query(
      `
      SELECT ma_tai_xe
      FROM tai_xe
      WHERE email = ? AND ma_tai_xe <> ?
      LIMIT 1
      `,
      [email, driverId]
    );

    if (duplicateDriverEmail.length > 0) {
      await connection.rollback();
      return res.status(409).json({
        message: "Email đã tồn tại trong hồ sơ tài xế khác",
      });
    }

    const [duplicateAccountEmail] = await connection.query(
      `
      SELECT ma_nguoi_dung
      FROM nguoi_dung_he_thong
      WHERE email = ? AND ma_nguoi_dung <> ?
      LIMIT 1
      `,
      [email, linkedUserId || ""]
    );

    if (duplicateAccountEmail.length > 0) {
      await connection.rollback();
      return res.status(409).json({
        message: "Email đã được sử dụng bởi tài khoản khác",
      });
    }

    await connection.query(
      `
      UPDATE tai_xe
      SET
        ho_ten = ?,
        ngay_sinh = ?,
        gioi_tinh = ?,
        cccd = ?,
        dia_chi = ?,
        so_dien_thoai = ?,
        email = ?
      WHERE ma_tai_xe = ?
      `,
      [
        fullName.trim(),
        birthDate || null,
        gender || null,
        identityNumber || null,
        address || null,
        phone || null,
        email.trim(),
        driverId,
      ]
    );

    if (linkedUserId) {
      await connection.query(
        `
        UPDATE nguoi_dung_he_thong
        SET
          ho_ten = ?,
          email = ?,
          ngay_sinh = ?,
          gioi_tinh = ?,
          so_dien_thoai = ?,
          dia_chi = ?
        WHERE ma_nguoi_dung = ?
        `,
        [
          fullName.trim(),
          email.trim(),
          birthDate || null,
          gender || null,
          phone || null,
          address || null,
          linkedUserId,
        ]
      );
    }

    await connection.commit();

    res.json({
      message: "Cập nhật thông tin cá nhân thành công",
    });
  } catch (error) {
    await connection.rollback();

    res.status(500).json({
      message: "Lỗi khi cập nhật hồ sơ cá nhân",
      error: error.message,
    });
  } finally {
    connection.release();
  }
};

const getMyDocuments = async (req, res) => {
  try {
    const { driverId } = req.params;

    if (!ensureOwnDriverProfile(req, res, driverId)) return;

    const [documents] = await pool.query(
      `
      SELECT
        gt.ma_giay_to AS id,
        gt.ma_tai_xe AS driverId,
        tx.ho_ten AS driverName,
        gt.loai_giay_to AS type,
        CASE
          WHEN gt.loai_giay_to = 'BANG_LAI' THEN 'Bằng lái'
          WHEN gt.loai_giay_to = 'GIAY_KHAM_SUC_KHOE' THEN 'Giấy khám sức khỏe'
        END AS typeName,
        gt.so_giay_to AS documentNumber,
        gt.ngay_cap AS issueDate,
        gt.ngay_het_han AS expiryDate,
        gt.noi_cap AS issuePlace,
        CASE
          WHEN gt.ngay_het_han IS NULL THEN 'Hết hạn'
          WHEN gt.ngay_het_han < CURDATE() THEN 'Hết hạn'
          WHEN DATEDIFF(gt.ngay_het_han, CURDATE()) <= 60 THEN 'Sắp hết hạn'
          ELSE 'Còn hạn'
        END AS status,
        gt.hang_bang AS licenseClass,
        gt.ket_qua_kham AS healthResult,
        gt.hinh_anh AS imageUrl,
        DATEDIFF(gt.ngay_het_han, CURDATE()) AS remainingDays
      FROM giay_to gt
      INNER JOIN tai_xe tx ON gt.ma_tai_xe = tx.ma_tai_xe
      WHERE gt.ma_tai_xe = ?
        AND gt.loai_giay_to IN ('BANG_LAI', 'GIAY_KHAM_SUC_KHOE')
      ORDER BY gt.ma_giay_to ASC
      `,
      [driverId]
    );

    res.json(documents);
  } catch (error) {
    res.status(500).json({
      message: "Lỗi khi lấy giấy tờ của tài xế",
      error: error.message,
    });
  }
};

const getMyNotifications = async (req, res) => {
  try {
    const { driverId } = req.params;

    if (!ensureOwnDriverProfile(req, res, driverId)) return;

    const [notifications] = await pool.query(
      `
      SELECT
        ma_thong_bao AS id,
        ma_tai_xe AS driverId,
        noi_dung AS content,
        ngay_thong_bao AS notificationDate,
        trang_thai AS status
      FROM thong_bao_phap_ly
      WHERE ma_tai_xe = ?
      ORDER BY ngay_thong_bao DESC, ma_thong_bao DESC
      `,
      [driverId]
    );

    res.json(notifications);
  } catch (error) {
    res.status(500).json({
      message: "Lỗi khi lấy thông báo của tài xế",
      error: error.message,
    });
  }
};

const getMyEvents = async (req, res) => {
  try {
    const { driverId } = req.params;

    if (!ensureOwnDriverProfile(req, res, driverId)) return;

    const [events] = await pool.query(
      `
      SELECT
        sk.ma_su_kien AS id,
        sk.ma_tai_xe AS driverId,
        tx.ho_ten AS driverName,
        sk.loai_su_kien AS type,
        CASE
          WHEN sk.loai_su_kien = 'KHEN_THUONG' THEN 'Khen thưởng'
          WHEN sk.loai_su_kien = 'KY_LUAT' THEN 'Kỷ luật'
        END AS typeName,
        sk.hinh_thuc AS form,
        sk.ly_do AS reason,
        sk.ngay_ap_dung AS appliedDate,
        sk.ghi_chu AS note
      FROM su_kien sk
      INNER JOIN tai_xe tx ON sk.ma_tai_xe = tx.ma_tai_xe
      WHERE sk.ma_tai_xe = ?
      ORDER BY sk.ngay_ap_dung DESC, sk.ma_su_kien DESC
      `,
      [driverId]
    );

    res.json(events);
  } catch (error) {
    res.status(500).json({
      message: "Lỗi khi lấy khen thưởng - kỷ luật của tài xế",
      error: error.message,
    });
  }
};

module.exports = {
  getMyProfile,
  updateMyProfile,
  getMyDocuments,
  getMyNotifications,
  getMyEvents,
};