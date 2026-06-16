const pool = require("../config/db");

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

const syncDriverStatusAndNotify = async (connection, driverId) => {
  const [expiredDocuments] = await connection.query(
    `
    SELECT 
      ma_giay_to,
      loai_giay_to,
      so_giay_to,
      ngay_het_han
    FROM giay_to
    WHERE ma_tai_xe = ?
      AND ngay_het_han IS NOT NULL
      AND ngay_het_han < CURDATE()
    `,
    [driverId]
  );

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

  for (const doc of expiredDocuments) {
    const typeName =
      doc.loai_giay_to === "BANG_LAI"
        ? "Bằng lái"
        : "Giấy khám sức khỏe";

    const content = `${typeName} số ${doc.so_giay_to} đã hết hạn. Tài xế đã được chuyển sang trạng thái Tạm ngưng.`;

    const [existingNotifications] = await connection.query(
      `
      SELECT ma_thong_bao
      FROM thong_bao_phap_ly
      WHERE ma_tai_xe = ?
        AND noi_dung = ?
      LIMIT 1
      `,
      [driverId, content]
    );

    if (existingNotifications.length === 0) {
      const notificationId = await getNextId(
        connection,
        "thong_bao_phap_ly",
        "ma_thong_bao",
        "TB"
      );

      await connection.query(
        `
        INSERT INTO thong_bao_phap_ly
        (
          ma_thong_bao,
          ma_tai_xe,
          noi_dung,
          ngay_thong_bao,
          trang_thai
        )
        VALUES (?, ?, ?, CURDATE(), ?)
        `,
        [notificationId, driverId, content, "Chưa đọc"]
      );
    }
  }
};

const getAllDocuments = async (req, res) => {
  try {
    const [documents] = await pool.query(`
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
        gt.hinh_anh AS imageUrl
      FROM giay_to gt
      INNER JOIN tai_xe tx ON gt.ma_tai_xe = tx.ma_tai_xe
      ORDER BY gt.ma_giay_to ASC
    `);

    res.json(documents);
  } catch (error) {
    res.status(500).json({
      message: "Lỗi khi lấy danh sách giấy tờ",
      error: error.message,
    });
  }
};

const getDocumentById = async (req, res) => {
  try {
    const { id } = req.params;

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
        gt.hinh_anh AS imageUrl
      FROM giay_to gt
      INNER JOIN tai_xe tx ON gt.ma_tai_xe = tx.ma_tai_xe
      WHERE gt.ma_giay_to = ?
      LIMIT 1
      `,
      [id]
    );

    if (documents.length === 0) {
      return res.status(404).json({
        message: "Không tìm thấy giấy tờ",
      });
    }

    res.json(documents[0]);
  } catch (error) {
    res.status(500).json({
      message: "Lỗi khi lấy chi tiết giấy tờ",
      error: error.message,
    });
  }
};

const createDocument = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const {
      id,
      driverId,
      type,
      documentNumber,
      issueDate,
      expiryDate,
      issuePlace,
      licenseClass,
      healthResult,
      imageUrl,
    } = req.body;

    if (!id || !driverId || !type || !documentNumber) {
      await connection.rollback();

      return res.status(400).json({
        message:
          "Mã giấy tờ, mã tài xế, loại giấy tờ và số giấy tờ không được bỏ trống",
      });
    }

    if (!issueDate || !expiryDate) {
      await connection.rollback();

      return res.status(400).json({
        message: "Ngày cấp và ngày hết hạn không được bỏ trống",
      });
    }

    if (new Date(expiryDate) <= new Date(issueDate)) {
      await connection.rollback();

      return res.status(400).json({
        message: "Ngày hết hạn phải sau ngày cấp",
      });
    }

    if (!imageUrl) {
      await connection.rollback();

      return res.status(400).json({
        message: "Vui lòng tải lên ảnh giấy tờ",
      });
    }

    if (!["BANG_LAI", "GIAY_KHAM_SUC_KHOE"].includes(type)) {
      await connection.rollback();

      return res.status(400).json({
        message: "Loại giấy tờ không hợp lệ",
      });
    }

    const [driver] = await connection.query(
      "SELECT ma_tai_xe FROM tai_xe WHERE ma_tai_xe = ?",
      [driverId]
    );

    if (driver.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Không tìm thấy tài xế",
      });
    }

    const [duplicatedType] = await connection.query(
      `
      SELECT ma_giay_to
      FROM giay_to
      WHERE ma_tai_xe = ?
        AND loai_giay_to = ?
      LIMIT 1
      `,
      [driverId, type]
    );

    if (duplicatedType.length > 0) {
      await connection.rollback();

      return res.status(409).json({
        message: "Tài xế đã có loại giấy tờ này",
      });
    }

    const [existed] = await connection.query(
      "SELECT ma_giay_to FROM giay_to WHERE ma_giay_to = ?",
      [id]
    );

    if (existed.length > 0) {
      await connection.rollback();

      return res.status(409).json({
        message: "Mã giấy tờ đã tồn tại",
      });
    }

    const finalStatus = calculateDocumentStatus(expiryDate);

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
        id,
        driverId,
        type,
        documentNumber,
        issueDate || null,
        expiryDate || null,
        issuePlace || null,
        finalStatus,
        type === "BANG_LAI" ? licenseClass || null : null,
        type === "GIAY_KHAM_SUC_KHOE" ? healthResult || null : null,
        imageUrl || null,
      ]
    );

    await syncDriverStatusAndNotify(connection, driverId);

    await connection.commit();

    res.status(201).json({
      message: "Thêm giấy tờ thành công",
      document: {
        id,
        driverId,
        type,
        documentNumber,
        issueDate,
        expiryDate,
        issuePlace,
        status: finalStatus,
        licenseClass,
        healthResult,
        imageUrl,
      },
    });
  } catch (error) {
    await connection.rollback();

    if (error?.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: String(error.sqlMessage || "").includes("uq_giay_to_tai_xe_loai")
          ? "Tài xế đã có loại giấy tờ này"
          : "Số giấy tờ đã tồn tại",
      });
    }

    res.status(500).json({
      message: "Lỗi khi thêm giấy tờ",
      error: error.message,
    });
  } finally {
    connection.release();
  }
};

const updateDocument = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const { id } = req.params;

    const {
      driverId,
      type,
      documentNumber,
      issueDate,
      expiryDate,
      issuePlace,
      licenseClass,
      healthResult,
      imageUrl,
    } = req.body;

    if (!driverId || !type || !documentNumber) {
      await connection.rollback();

      return res.status(400).json({
        message: "Mã tài xế, loại giấy tờ và số giấy tờ không được bỏ trống",
      });
    }

    if (!issueDate || !expiryDate) {
      await connection.rollback();

      return res.status(400).json({
        message: "Ngày cấp và ngày hết hạn không được bỏ trống",
      });
    }

    if (new Date(expiryDate) <= new Date(issueDate)) {
      await connection.rollback();

      return res.status(400).json({
        message: "Ngày hết hạn phải sau ngày cấp",
      });
    }

    if (!["BANG_LAI", "GIAY_KHAM_SUC_KHOE"].includes(type)) {
      await connection.rollback();

      return res.status(400).json({
        message: "Loại giấy tờ không hợp lệ",
      });
    }

    const [existed] = await connection.query(
      `
      SELECT ma_giay_to, hinh_anh
      FROM giay_to
      WHERE ma_giay_to = ?
      LIMIT 1
      `,
      [id]
    );

    if (existed.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Không tìm thấy giấy tờ",
      });
    }

    const [driver] = await connection.query(
      "SELECT ma_tai_xe FROM tai_xe WHERE ma_tai_xe = ?",
      [driverId]
    );

    if (driver.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Không tìm thấy tài xế",
      });
    }

    const [duplicatedType] = await connection.query(
      `
      SELECT ma_giay_to
      FROM giay_to
      WHERE ma_tai_xe = ?
        AND loai_giay_to = ?
        AND ma_giay_to <> ?
      LIMIT 1
      `,
      [driverId, type, id]
    );

    if (duplicatedType.length > 0) {
      await connection.rollback();

      return res.status(409).json({
        message: "Tài xế đã có loại giấy tờ này",
      });
    }

    const finalStatus = calculateDocumentStatus(expiryDate);
    const finalImageUrl = imageUrl || existed[0].hinh_anh || null;

    await connection.query(
      `
      UPDATE giay_to
      SET
        ma_tai_xe = ?,
        loai_giay_to = ?,
        so_giay_to = ?,
        ngay_cap = ?,
        ngay_het_han = ?,
        noi_cap = ?,
        trang_thai = ?,
        hang_bang = ?,
        ket_qua_kham = ?,
        hinh_anh = ?
      WHERE ma_giay_to = ?
      `,
      [
        driverId,
        type,
        documentNumber,
        issueDate || null,
        expiryDate || null,
        issuePlace || null,
        finalStatus,
        type === "BANG_LAI" ? licenseClass || null : null,
        type === "GIAY_KHAM_SUC_KHOE" ? healthResult || null : null,
        finalImageUrl,
        id,
      ]
    );

    await syncDriverStatusAndNotify(connection, driverId);

    await connection.commit();

    res.json({
      message: "Cập nhật giấy tờ thành công",
    });
  } catch (error) {
    await connection.rollback();

    if (error?.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: String(error.sqlMessage || "").includes("uq_giay_to_tai_xe_loai")
          ? "Tài xế đã có loại giấy tờ này"
          : "Số giấy tờ đã tồn tại",
      });
    }

    res.status(500).json({
      message: "Lỗi khi cập nhật giấy tờ",
      error: error.message,
    });
  } finally {
    connection.release();
  }
};

const deleteDocument = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const { id } = req.params;

    const [existed] = await connection.query(
      "SELECT ma_giay_to, ma_tai_xe FROM giay_to WHERE ma_giay_to = ?",
      [id]
    );

    if (existed.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Không tìm thấy giấy tờ",
      });
    }

    const driverId = existed[0].ma_tai_xe;

    await connection.query("DELETE FROM giay_to WHERE ma_giay_to = ?", [id]);

    await syncDriverStatusAndNotify(connection, driverId);

    await connection.commit();

    res.json({
      message: "Xóa giấy tờ thành công",
    });
  } catch (error) {
    await connection.rollback();

    res.status(500).json({
      message: "Lỗi khi xóa giấy tờ",
      error: error.message,
    });
  } finally {
    connection.release();
  }
};

module.exports = {
  getAllDocuments,
  getDocumentById,
  createDocument,
  updateDocument,
  deleteDocument,
};