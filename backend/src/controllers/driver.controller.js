const pool = require("../config/db");
const bcrypt = require("bcryptjs");

const DRIVER_DEFAULT_PASSWORD = "123456";

const getNextId = async (connection, tableName, columnName, prefix) => {
  const [rows] = await connection.query(
    `
    SELECT ${columnName} AS id
    FROM ${tableName}
    WHERE ${columnName} LIKE ?
    ORDER BY ${columnName} DESC
    LIMIT 1
    `,
    [`${prefix}%`]
  );

  if (rows.length === 0) {
    return `${prefix}001`;
  }

  const currentNumber = Number(String(rows[0].id).replace(prefix, ""));
  const nextNumber = currentNumber + 1;

  return `${prefix}${String(nextNumber).padStart(3, "0")}`;
};

const createUsernameFromEmail = (email) => {
  return email.split("@")[0].replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
};

const getUniqueUsername = async (connection, email) => {
  const baseUsername = createUsernameFromEmail(email);
  let username = baseUsername;
  let count = 1;

  while (true) {
    const [rows] = await connection.query(
      `
      SELECT ma_nguoi_dung
      FROM nguoi_dung_he_thong
      WHERE ten_dang_nhap = ?
      LIMIT 1
      `,
      [username]
    );

    if (rows.length === 0) {
      return username;
    }

    username = `${baseUsername}${count}`;
    count += 1;
  }
};

const isValidCccd = (value) => /^\d{12}$/.test(String(value || "").trim());

const isValidEmail = (value) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());

const isValidVietnamPhone = (value) =>
  /^(0|\+84)(3|5|7|8|9)[0-9]{8}$/.test(String(value || "").trim());

const isValidLicenseNumber = (value) =>
  /^[A-Z0-9-]{5,30}$/i.test(String(value || "").trim());

const getLicenseClassFromNumber = (licenseNumber) => {
  const value = String(licenseNumber || "").trim();
  const firstPart = value.split("-")[0];

  return firstPart || null;
};

const calculateDocumentStatus = (expiryDate) => {
  if (!expiryDate) return "Hết hạn";

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expiry = new Date(expiryDate);
  expiry.setHours(0, 0, 0, 0);

  const diffDays = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return "Hết hạn";
  if (diffDays <= 60) return "Sắp hết hạn";

  return "Còn hạn";
};

const isValidDateRange = (issueDate, expiryDate) => {
  if (!issueDate || !expiryDate) return false;

  const issue = new Date(issueDate);
  const expiry = new Date(expiryDate);

  if (Number.isNaN(issue.getTime()) || Number.isNaN(expiry.getTime())) {
    return false;
  }

  return expiry > issue;
};

const syncAllDriverStatuses = async () => {
  await pool.query(`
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
    END
  `);
};

const syncDriverStatus = async (connection, driverId) => {
  await connection.query(
    `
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
    END
    WHERE tx.ma_tai_xe = ?
    `,
    [driverId]
  );
};

const ensureUniqueDriverDocuments = async (
  connection,
  { driverId = null, licenseNumber, healthDocumentNumber }
) => {
  if (licenseNumber) {
    const [duplicateLicenseDrivers] = await connection.query(
      `
      SELECT ma_tai_xe
      FROM tai_xe
      WHERE so_bang_lai = ?
        AND (? IS NULL OR ma_tai_xe <> ?)
      LIMIT 1
      `,
      [licenseNumber, driverId, driverId]
    );

    if (duplicateLicenseDrivers.length > 0) {
      return "Số bằng lái đã tồn tại";
    }

    const [duplicateLicenseDocuments] = await connection.query(
      `
      SELECT ma_giay_to
      FROM giay_to
      WHERE loai_giay_to = 'BANG_LAI'
        AND so_giay_to = ?
        AND (? IS NULL OR ma_tai_xe <> ?)
      LIMIT 1
      `,
      [licenseNumber, driverId, driverId]
    );

    if (duplicateLicenseDocuments.length > 0) {
      return "Số bằng lái đã tồn tại";
    }
  }

  if (healthDocumentNumber) {
    const [duplicateHealthDocuments] = await connection.query(
      `
      SELECT ma_giay_to
      FROM giay_to
      WHERE loai_giay_to = 'GIAY_KHAM_SUC_KHOE'
        AND so_giay_to = ?
        AND (? IS NULL OR ma_tai_xe <> ?)
      LIMIT 1
      `,
      [healthDocumentNumber, driverId, driverId]
    );

    if (duplicateHealthDocuments.length > 0) {
      return "Số giấy khám sức khỏe đã tồn tại";
    }
  }

  return null;
};

const upsertDriverDocument = async (
  connection,
  {
    driverId,
    type,
    documentNumber,
    issueDate = null,
    expiryDate = null,
    issuePlace = null,
    licenseClass = null,
    healthResult = null,
    imageUrl = null,
  }
) => {
  const finalStatus = calculateDocumentStatus(expiryDate);

  const [documents] = await connection.query(
    `
    SELECT ma_giay_to, hinh_anh
    FROM giay_to
    WHERE ma_tai_xe = ?
      AND loai_giay_to = ?
    LIMIT 1
    `,
    [driverId, type]
  );

  if (documents.length > 0) {
    await connection.query(
      `
      UPDATE giay_to
      SET
        so_giay_to = ?,
        ngay_cap = ?,
        ngay_het_han = ?,
        noi_cap = ?,
        trang_thai = ?,
        hang_bang = ?,
        ket_qua_kham = ?,
        hinh_anh = COALESCE(?, hinh_anh)
      WHERE ma_giay_to = ?
      `,
      [
        documentNumber,
        issueDate || null,
        expiryDate || null,
        issuePlace || null,
        finalStatus,
        type === "BANG_LAI" ? licenseClass : null,
        type === "GIAY_KHAM_SUC_KHOE" ? healthResult : null,
        imageUrl || null,
        documents[0].ma_giay_to,
      ]
    );

    return documents[0].ma_giay_to;
  }

  const documentId = await getNextId(connection, "giay_to", "ma_giay_to", "GT");

  await connection.query(
    `
    INSERT INTO giay_to
    (
      ma_giay_to,
      ma_tai_xe,
      loai_giay_to,
      so_giay_to,
      ngay_cap,
      ngay_het_han,
      noi_cap,
      trang_thai,
      hang_bang,
      ket_qua_kham,
      hinh_anh
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      documentId,
      driverId,
      type,
      documentNumber,
      issueDate || null,
      expiryDate || null,
      issuePlace || null,
      finalStatus,
      type === "BANG_LAI" ? licenseClass : null,
      type === "GIAY_KHAM_SUC_KHOE" ? healthResult : null,
      imageUrl || null,
    ]
  );

  return documentId;
};

const getAllDrivers = async (req, res) => {
  try {
    await syncAllDriverStatuses();

    const [drivers] = await pool.query(`
      SELECT 
        tx.ma_tai_xe AS id,
        tx.ma_nguoi_dung AS userId,
        tx.ho_ten AS fullName,
        tx.ngay_sinh AS birthDate,
        tx.gioi_tinh AS gender,
        tx.cccd AS identityNumber,
        tx.dia_chi AS address,
        tx.so_dien_thoai AS phone,
        tx.email AS email,
        tx.so_bang_lai AS licenseNumber,
        tx.trang_thai AS status,
        tx.ngay_tao AS createdAt
      FROM tai_xe tx
      ORDER BY tx.ma_tai_xe ASC
    `);

    res.json(drivers);
  } catch (error) {
    res.status(500).json({
      message: "Lỗi khi lấy danh sách tài xế",
      error: error.message,
    });
  }
};

const getDriverById = async (req, res) => {
  try {
    await syncAllDriverStatuses();

    const { id } = req.params;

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
        tx.email AS email,
        tx.so_bang_lai AS licenseNumber,
        tx.trang_thai AS status,
        tx.ngay_tao AS createdAt
      FROM tai_xe tx
      WHERE tx.ma_tai_xe = ?
      LIMIT 1
      `,
      [id]
    );

    if (drivers.length === 0) {
      return res.status(404).json({
        message: "Không tìm thấy tài xế",
      });
    }

    const [documents] = await pool.query(
      `
      SELECT 
        ma_giay_to AS id,
        ma_tai_xe AS driverId,
        loai_giay_to AS type,
        CASE 
          WHEN loai_giay_to = 'BANG_LAI' THEN 'Bằng lái'
          WHEN loai_giay_to = 'GIAY_KHAM_SUC_KHOE' THEN 'Giấy khám sức khỏe'
        END AS typeName,
        so_giay_to AS documentNumber,
        ngay_cap AS issueDate,
        ngay_het_han AS expiryDate,
        noi_cap AS issuePlace,
        CASE
          WHEN ngay_het_han IS NULL THEN 'Hết hạn'
          WHEN ngay_het_han < CURDATE() THEN 'Hết hạn'
          WHEN DATEDIFF(ngay_het_han, CURDATE()) <= 60 THEN 'Sắp hết hạn'
          ELSE 'Còn hạn'
        END AS status,
        hang_bang AS licenseClass,
        ket_qua_kham AS healthResult,
        hinh_anh AS imageUrl
      FROM giay_to
      WHERE ma_tai_xe = ?
      ORDER BY ma_giay_to ASC
      `,
      [id]
    );

    res.json({
      ...drivers[0],
      documents,
    });
  } catch (error) {
    res.status(500).json({
      message: "Lỗi khi lấy chi tiết tài xế",
      error: error.message,
    });
  }
};

const createDriver = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const {
      id,
      userId,
      fullName,
      birthDate,
      gender,
      identityNumber,
      address,
      phone,
      email,
      licenseNumber,
      healthDocumentNumber,
      licenseIssueDate,
      licenseExpiryDate,
      licenseIssuePlace,
      licenseClass,
      healthIssueDate,
      healthExpiryDate,
      healthIssuePlace,
      healthResult,
      createdAt,
      licenseImageUrl,
      healthImageUrl,
    } = req.body;

    if (!id || !fullName) {
      await connection.rollback();
      return res.status(400).json({
        message: "Mã tài xế và họ tên không được bỏ trống",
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

    if (!phone || !isValidVietnamPhone(phone)) {
      await connection.rollback();
      return res.status(400).json({
        message: "Số điện thoại không đúng định dạng Việt Nam",
      });
    }

    if (!licenseNumber || !isValidLicenseNumber(licenseNumber)) {
      await connection.rollback();
      return res.status(400).json({
        message: "Số bằng lái không hợp lệ",
      });
    }

    if (!String(healthDocumentNumber || "").trim()) {
      await connection.rollback();
      return res.status(400).json({
        message: "Vui lòng nhập số giấy khám sức khỏe",
      });
    }

    if (!isValidDateRange(licenseIssueDate, licenseExpiryDate)) {
      await connection.rollback();
      return res.status(400).json({
        message: "Ngày hết hạn bằng lái phải sau ngày cấp",
      });
    }

    if (!isValidDateRange(healthIssueDate, healthExpiryDate)) {
      await connection.rollback();
      return res.status(400).json({
        message: "Ngày hết hạn giấy khám sức khỏe phải sau ngày cấp",
      });
    }

    if (!licenseImageUrl) {
      await connection.rollback();
      return res.status(400).json({
        message: "Vui lòng tải lên ảnh bằng lái",
      });
    }

    if (!healthImageUrl) {
      await connection.rollback();
      return res.status(400).json({
        message: "Vui lòng tải lên ảnh giấy khám sức khỏe",
      });
    }

    const [existedDriver] = await connection.query(
      `
      SELECT ma_tai_xe
      FROM tai_xe
      WHERE ma_tai_xe = ?
      LIMIT 1
      `,
      [id]
    );

    if (existedDriver.length > 0) {
      await connection.rollback();
      return res.status(409).json({
        message: "Mã tài xế đã tồn tại",
      });
    }

    const [duplicateDriverPhone] = await connection.query(
      `
      SELECT ma_tai_xe
      FROM tai_xe
      WHERE so_dien_thoai = ?
      LIMIT 1
      `,
      [phone]
    );

    if (duplicateDriverPhone.length > 0) {
      await connection.rollback();
      return res.status(409).json({
        message: "Số điện thoại đã tồn tại trong hồ sơ tài xế",
      });
    }

    const duplicateDocumentMessage = await ensureUniqueDriverDocuments(
      connection,
      {
        driverId: null,
        licenseNumber,
        healthDocumentNumber,
      }
    );

    if (duplicateDocumentMessage) {
      await connection.rollback();
      return res.status(409).json({
        message: duplicateDocumentMessage,
      });
    }

    const [duplicateDriverEmail] = await connection.query(
      `
      SELECT ma_tai_xe
      FROM tai_xe
      WHERE email = ?
      LIMIT 1
      `,
      [email]
    );

    if (duplicateDriverEmail.length > 0) {
      await connection.rollback();
      return res.status(409).json({
        message: "Email đã tồn tại trong hồ sơ tài xế",
      });
    }

    let finalUserId = userId || null;
    let defaultPassword = null;

    if (email && !finalUserId) {
      const [duplicateAccountEmail] = await connection.query(
        `
        SELECT ma_nguoi_dung
        FROM nguoi_dung_he_thong
        WHERE email = ?
        LIMIT 1
        `,
        [email]
      );

      if (duplicateAccountEmail.length > 0) {
        await connection.rollback();
        return res.status(409).json({
          message: "Email đã tồn tại trong tài khoản hệ thống",
        });
      }

      finalUserId = await getNextId(
        connection,
        "nguoi_dung_he_thong",
        "ma_nguoi_dung",
        "ND"
      );

      const username = await getUniqueUsername(connection, email);
      defaultPassword = DRIVER_DEFAULT_PASSWORD;
      const hashedPassword = await bcrypt.hash(defaultPassword, 10);

      await connection.query(
        `
        INSERT INTO nguoi_dung_he_thong
        (
          ma_nguoi_dung,
          ten_dang_nhap,
          email,
          mat_khau,
          vai_tro,
          ho_ten,
          ngay_sinh,
          gioi_tinh,
          so_dien_thoai,
          dia_chi,
          trang_thai
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          finalUserId,
          username,
          email,
          hashedPassword,
          "DRIVER",
          fullName,
          birthDate || null,
          gender || null,
          phone || null,
          address || null,
          "ACTIVE",
        ]
      );
    }

    if (email && finalUserId) {
      await connection.query(
        `
        UPDATE nguoi_dung_he_thong
        SET
          email = ?,
          ho_ten = ?,
          ngay_sinh = ?,
          gioi_tinh = ?,
          so_dien_thoai = ?,
          dia_chi = ?
        WHERE ma_nguoi_dung = ?
        `,
        [
          email,
          fullName,
          birthDate || null,
          gender || null,
          phone || null,
          address || null,
          finalUserId,
        ]
      );
    }

    await connection.query(
      `
      INSERT INTO tai_xe
      (
        ma_tai_xe,
        ma_nguoi_dung,
        ho_ten,
        ngay_sinh,
        gioi_tinh,
        cccd,
        dia_chi,
        so_dien_thoai,
        email,
        so_bang_lai,
        trang_thai,
        ngay_tao
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        id,
        finalUserId,
        fullName,
        birthDate || null,
        gender || null,
        identityNumber || null,
        address || null,
        phone || null,
        email || null,
        licenseNumber || null,
        "Tạm ngưng",
        createdAt || new Date(),
      ]
    );

    await upsertDriverDocument(connection, {
      driverId: id,
      type: "BANG_LAI",
      documentNumber: licenseNumber,
      issueDate: licenseIssueDate,
      expiryDate: licenseExpiryDate,
      issuePlace: licenseIssuePlace,
      licenseClass: licenseClass || getLicenseClassFromNumber(licenseNumber),
      imageUrl: licenseImageUrl,
    });

    await upsertDriverDocument(connection, {
      driverId: id,
      type: "GIAY_KHAM_SUC_KHOE",
      documentNumber: healthDocumentNumber,
      issueDate: healthIssueDate,
      expiryDate: healthExpiryDate,
      issuePlace: healthIssuePlace,
      healthResult: healthResult || "Đủ sức khỏe",
      imageUrl: healthImageUrl,
    });

    await syncDriverStatus(connection, id);

    const [[syncedDriver]] = await connection.query(
      "SELECT trang_thai AS status FROM tai_xe WHERE ma_tai_xe = ? LIMIT 1",
      [id]
    );

    await connection.commit();

    res.status(201).json({
      message: "Thêm tài xế thành công",
      driver: {
        id,
        userId: finalUserId,
        fullName,
        birthDate,
        gender,
        identityNumber,
        address,
        phone,
        email,
        licenseNumber,
        status: syncedDriver?.status || "Tạm ngưng",
        createdAt,
      },
      defaultPassword,
    });
  } catch (error) {
    await connection.rollback();

    if (error?.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: String(error.sqlMessage || "").includes("uq_giay_to_loai_so")
          ? "Số giấy tờ đã tồn tại"
          : String(error.sqlMessage || "").includes("uq_giay_to_tai_xe_loai")
          ? "Tài xế đã có loại giấy tờ này"
          : String(error.sqlMessage || "").includes("uq_tai_xe_so_dien_thoai")
          ? "Số điện thoại đã tồn tại trong hồ sơ tài xế"
          : String(error.sqlMessage || "").includes("uq_tai_xe_nguoi_dung")
          ? "Tài khoản này đã được gắn với một hồ sơ tài xế khác"
          : "Dữ liệu đã tồn tại",
      });
    }

    res.status(500).json({
      message: "Lỗi khi thêm tài xế",
      error: error.message,
    });
  } finally {
    connection.release();
  }
};

const updateDriver = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const { id } = req.params;

    const {
      userId,
      fullName,
      birthDate,
      gender,
      identityNumber,
      address,
      phone,
      email,
      licenseNumber,
      healthDocumentNumber,
      licenseIssueDate,
      licenseExpiryDate,
      licenseIssuePlace,
      licenseClass,
      healthIssueDate,
      healthExpiryDate,
      healthIssuePlace,
      healthResult,
      createdAt,
      licenseImageUrl,
      healthImageUrl,
    } = req.body;

    const [drivers] = await connection.query(
      `
      SELECT ma_tai_xe, ma_nguoi_dung
      FROM tai_xe
      WHERE ma_tai_xe = ?
      LIMIT 1
      `,
      [id]
    );

    if (drivers.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        message: "Không tìm thấy tài xế",
      });
    }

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

    if (!phone || !isValidVietnamPhone(phone)) {
      await connection.rollback();
      return res.status(400).json({
        message: "Số điện thoại không đúng định dạng Việt Nam",
      });
    }

    if (!licenseNumber || !isValidLicenseNumber(licenseNumber)) {
      await connection.rollback();
      return res.status(400).json({
        message: "Số bằng lái không hợp lệ",
      });
    }

    if (!String(healthDocumentNumber || "").trim()) {
      await connection.rollback();
      return res.status(400).json({
        message: "Vui lòng nhập số giấy khám sức khỏe",
      });
    }

    if (!isValidDateRange(licenseIssueDate, licenseExpiryDate)) {
      await connection.rollback();
      return res.status(400).json({
        message: "Ngày hết hạn bằng lái phải sau ngày cấp",
      });
    }

    if (!isValidDateRange(healthIssueDate, healthExpiryDate)) {
      await connection.rollback();
      return res.status(400).json({
        message: "Ngày hết hạn giấy khám sức khỏe phải sau ngày cấp",
      });
    }

    const duplicateDocumentMessage = await ensureUniqueDriverDocuments(
      connection,
      {
        driverId: id,
        licenseNumber,
        healthDocumentNumber,
      }
    );

    if (duplicateDocumentMessage) {
      await connection.rollback();
      return res.status(409).json({
        message: duplicateDocumentMessage,
      });
    }

    let finalUserId = userId || drivers[0].ma_nguoi_dung || null;

    const [duplicateDriverEmail] = await connection.query(
      `
      SELECT ma_tai_xe
      FROM tai_xe
      WHERE email = ? AND ma_tai_xe <> ?
      LIMIT 1
      `,
      [email, id]
    );

    if (duplicateDriverEmail.length > 0) {
      await connection.rollback();
      return res.status(409).json({
        message: "Email đã tồn tại trong hồ sơ tài xế khác",
      });
    }

    const [duplicateDriverPhone] = await connection.query(
      `
      SELECT ma_tai_xe
      FROM tai_xe
      WHERE so_dien_thoai = ? AND ma_tai_xe <> ?
      LIMIT 1
      `,
      [phone, id]
    );

    if (duplicateDriverPhone.length > 0) {
      await connection.rollback();
      return res.status(409).json({
        message: "Số điện thoại đã tồn tại trong hồ sơ tài xế khác",
      });
    }

    const [duplicateAccountEmail] = await connection.query(
      `
      SELECT ma_nguoi_dung
      FROM nguoi_dung_he_thong
      WHERE email = ? AND ma_nguoi_dung <> ?
      LIMIT 1
      `,
      [email, finalUserId || ""]
    );

    if (duplicateAccountEmail.length > 0) {
      await connection.rollback();
      return res.status(409).json({
        message: "Email đã tồn tại trong tài khoản hệ thống khác",
      });
    }

    if (!finalUserId) {
      finalUserId = await getNextId(
        connection,
        "nguoi_dung_he_thong",
        "ma_nguoi_dung",
        "ND"
      );

      const username = await getUniqueUsername(connection, email);
      const hashedPassword = await bcrypt.hash(DRIVER_DEFAULT_PASSWORD, 10);

      await connection.query(
        `
        INSERT INTO nguoi_dung_he_thong
        (
          ma_nguoi_dung,
          ten_dang_nhap,
          email,
          mat_khau,
          vai_tro,
          ho_ten,
          ngay_sinh,
          gioi_tinh,
          so_dien_thoai,
          dia_chi,
          trang_thai
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          finalUserId,
          username,
          email,
          hashedPassword,
          "DRIVER",
          fullName,
          birthDate || null,
          gender || null,
          phone || null,
          address || null,
          "ACTIVE",
        ]
      );
    } else {
      await connection.query(
        `
        UPDATE nguoi_dung_he_thong
        SET
          email = ?,
          ho_ten = ?,
          ngay_sinh = ?,
          gioi_tinh = ?,
          so_dien_thoai = ?,
          dia_chi = ?
        WHERE ma_nguoi_dung = ?
        `,
        [
          email,
          fullName,
          birthDate || null,
          gender || null,
          phone || null,
          address || null,
          finalUserId,
        ]
      );
    }

    await connection.query(
      `
      UPDATE tai_xe
      SET 
        ma_nguoi_dung = ?,
        ho_ten = ?,
        ngay_sinh = ?,
        gioi_tinh = ?,
        cccd = ?,
        dia_chi = ?,
        so_dien_thoai = ?,
        email = ?,
        so_bang_lai = ?,
        ngay_tao = ?
      WHERE ma_tai_xe = ?
      `,
      [
        finalUserId,
        fullName,
        birthDate || null,
        gender || null,
        identityNumber || null,
        address || null,
        phone || null,
        email || null,
        licenseNumber || null,
        createdAt || null,
        id,
      ]
    );

    await upsertDriverDocument(connection, {
      driverId: id,
      type: "BANG_LAI",
      documentNumber: licenseNumber,
      issueDate: licenseIssueDate,
      expiryDate: licenseExpiryDate,
      issuePlace: licenseIssuePlace,
      licenseClass: licenseClass || getLicenseClassFromNumber(licenseNumber),
      imageUrl: licenseImageUrl || null,
    });

    await upsertDriverDocument(connection, {
      driverId: id,
      type: "GIAY_KHAM_SUC_KHOE",
      documentNumber: healthDocumentNumber,
      issueDate: healthIssueDate,
      expiryDate: healthExpiryDate,
      issuePlace: healthIssuePlace,
      healthResult: healthResult || "Đủ sức khỏe",
      imageUrl: healthImageUrl || null,
    });

    await syncDriverStatus(connection, id);

    await connection.commit();

    res.json({
      message: "Cập nhật tài xế thành công",
    });
  } catch (error) {
    await connection.rollback();

    if (error?.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: String(error.sqlMessage || "").includes("uq_giay_to_loai_so")
          ? "Số giấy tờ đã tồn tại"
          : String(error.sqlMessage || "").includes("uq_giay_to_tai_xe_loai")
          ? "Tài xế đã có loại giấy tờ này"
          : String(error.sqlMessage || "").includes("uq_tai_xe_so_dien_thoai")
          ? "Số điện thoại đã tồn tại trong hồ sơ tài xế"
          : String(error.sqlMessage || "").includes("uq_tai_xe_nguoi_dung")
          ? "Tài khoản này đã được gắn với một hồ sơ tài xế khác"
          : "Dữ liệu đã tồn tại",
      });
    }

    res.status(500).json({
      message: "Lỗi khi cập nhật tài xế",
      error: error.message,
    });
  } finally {
    connection.release();
  }
};

const deleteDriver = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const { id } = req.params;

    const [drivers] = await connection.query(
      `
      SELECT ma_tai_xe, ma_nguoi_dung
      FROM tai_xe
      WHERE ma_tai_xe = ?
      LIMIT 1
      FOR UPDATE
      `,
      [id]
    );

    if (drivers.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        message: "Không tìm thấy tài xế",
      });
    }

    const linkedUserId = drivers[0].ma_nguoi_dung;

    await connection.query("DELETE FROM tai_xe WHERE ma_tai_xe = ?", [id]);

    if (linkedUserId) {
      await connection.query(
        `
        DELETE FROM nguoi_dung_he_thong
        WHERE ma_nguoi_dung = ?
          AND vai_tro = 'DRIVER'
        `,
        [linkedUserId]
      );
    }

    await connection.commit();

    res.json({
      message: linkedUserId
        ? "Xóa tài xế và tài khoản đăng nhập liên quan thành công"
        : "Xóa tài xế thành công",
    });
  } catch (error) {
    await connection.rollback();

    res.status(500).json({
      message: "Lỗi khi xóa tài xế",
      error: error.message,
    });
  } finally {
    connection.release();
  }
};

module.exports = {
  getAllDrivers,
  getDriverById,
  createDriver,
  updateDriver,
  deleteDriver,
};
