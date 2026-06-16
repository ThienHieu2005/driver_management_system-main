const pool = require("../config/db");

const updateDocumentStatuses = async () => {
  await pool.query(`
    UPDATE giay_to
    SET trang_thai = CASE
      WHEN ngay_het_han IS NULL THEN 'Hết hạn'
      WHEN ngay_het_han < CURDATE() THEN 'Hết hạn'
      WHEN DATEDIFF(ngay_het_han, CURDATE()) <= 60 THEN 'Sắp hết hạn'
      ELSE 'Còn hạn'
    END
  `);
};

const getNextNotificationId = async () => {
  const [rows] = await pool.query(`
    SELECT ma_thong_bao AS id
    FROM thong_bao_phap_ly
    WHERE ma_thong_bao LIKE 'TB%'
    ORDER BY ma_thong_bao DESC
    LIMIT 1
  `);

  if (rows.length === 0) {
    return "TB001";
  }

  const currentNumber = Number(String(rows[0].id).replace("TB", ""));
  const nextNumber = currentNumber + 1;

  return `TB${String(nextNumber).padStart(3, "0")}`;
};

const generateLegalNotifications = async (req, res) => {
  try {
    await updateDocumentStatuses();

    const [documents] = await pool.query(`
      SELECT
        gt.ma_giay_to AS documentId,
        gt.ma_tai_xe AS driverId,
        tx.ho_ten AS driverName,
        gt.loai_giay_to AS documentType,
        CASE
          WHEN gt.loai_giay_to = 'BANG_LAI' THEN 'Bằng lái'
          WHEN gt.loai_giay_to = 'GIAY_KHAM_SUC_KHOE' THEN 'Giấy khám sức khỏe'
        END AS documentTypeName,
        gt.so_giay_to AS documentNumber,
        gt.ngay_het_han AS expiryDate,
        gt.trang_thai AS status,
        DATEDIFF(gt.ngay_het_han, CURDATE()) AS remainingDays
      FROM giay_to gt
      INNER JOIN tai_xe tx ON gt.ma_tai_xe = tx.ma_tai_xe
      WHERE gt.loai_giay_to IN ('BANG_LAI', 'GIAY_KHAM_SUC_KHOE')
        AND gt.trang_thai IN ('Hết hạn', 'Sắp hết hạn')
      ORDER BY gt.ngay_het_han ASC
    `);

    let createdCount = 0;

    for (const document of documents) {
      const content =
        document.status === "Hết hạn"
          ? `${document.documentTypeName} ${document.documentNumber} đã hết hạn hoặc chưa có ngày hết hạn hợp lệ. Vui lòng bổ sung hoặc gia hạn sớm.`
          : `${document.documentTypeName} ${document.documentNumber} sắp hết hạn trong ${document.remainingDays} ngày. Vui lòng chuẩn bị gia hạn.`;

      const [existed] = await pool.query(
        `
        SELECT ma_thong_bao
        FROM thong_bao_phap_ly
        WHERE ma_tai_xe = ?
          AND noi_dung = ?
        LIMIT 1
        `,
        [document.driverId, content]
      );

      if (existed.length > 0) {
        continue;
      }

      const notificationId = await getNextNotificationId();

      await pool.query(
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
        [notificationId, document.driverId, content, "Chưa đọc"]
      );

      createdCount += 1;
    }

    res.json({
      message: "Tạo thông báo pháp lý thành công",
      totalWarningDocuments: documents.length,
      createdNotifications: createdCount,
    });
  } catch (error) {
    res.status(500).json({
      message: "Lỗi khi tạo thông báo pháp lý",
      error: error.message,
    });
  }
};

const getAllNotifications = async (req, res) => {
  try {
    const [notifications] = await pool.query(`
      SELECT
        tb.ma_thong_bao AS id,
        tb.ma_tai_xe AS driverId,
        tx.ho_ten AS driverName,
        tb.noi_dung AS content,
        tb.ngay_thong_bao AS notificationDate,
        tb.trang_thai AS status
      FROM thong_bao_phap_ly tb
      INNER JOIN tai_xe tx ON tb.ma_tai_xe = tx.ma_tai_xe
      ORDER BY tb.ngay_thong_bao DESC, tb.ma_thong_bao DESC
    `);

    res.json(notifications);
  } catch (error) {
    res.status(500).json({
      message: "Lỗi khi lấy danh sách thông báo",
      error: error.message,
    });
  }
};

module.exports = {
  generateLegalNotifications,
  getAllNotifications,
};