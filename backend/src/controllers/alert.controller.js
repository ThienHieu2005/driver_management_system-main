const pool = require("../config/db");

const DEADLOCK_ERROR_CODE = "ER_LOCK_DEADLOCK";
const MAX_RETRIES = 3;

let currentSyncPromise = null;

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

const syncDriverStatusesAndNotificationsOnce = async () => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    await connection.query(`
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

    const [expiredDocuments] = await connection.query(`
      SELECT 
        gt.ma_tai_xe AS driverId,
        gt.loai_giay_to AS type,
        gt.so_giay_to AS documentNumber
      FROM giay_to gt
      WHERE gt.ngay_het_han IS NOT NULL
        AND gt.ngay_het_han < CURDATE()
    `);

    for (const doc of expiredDocuments) {
      const typeName =
        doc.type === "BANG_LAI" ? "Bằng lái" : "Giấy khám sức khỏe";

      const content = `${typeName} số ${doc.documentNumber} đã hết hạn. Tài xế đã được chuyển sang trạng thái Tạm ngưng.`;

      const [existingNotifications] = await connection.query(
        `
        SELECT ma_thong_bao
        FROM thong_bao_phap_ly
        WHERE ma_tai_xe = ?
          AND noi_dung = ?
        LIMIT 1
        `,
        [doc.driverId, content]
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
          [notificationId, doc.driverId, content, "Chưa đọc"]
        );
      }
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

const syncDriverStatusesAndNotificationsWithRetry = async () => {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt += 1) {
    try {
      await syncDriverStatusesAndNotificationsOnce();
      return;
    } catch (error) {
      const isDeadlock = error.code === DEADLOCK_ERROR_CODE;

      if (!isDeadlock || attempt === MAX_RETRIES) {
        throw error;
      }

      console.warn(
        `Deadlock khi đồng bộ cảnh báo, thử lại lần ${attempt + 1}/${MAX_RETRIES}`
      );

      await wait(200 * attempt);
    }
  }
};

const syncDriverStatusesAndNotifications = async () => {
  if (currentSyncPromise) {
    return currentSyncPromise;
  }

  currentSyncPromise = syncDriverStatusesAndNotificationsWithRetry();

  try {
    await currentSyncPromise;
  } finally {
    currentSyncPromise = null;
  }
};

const getAlerts = async (req, res) => {
  try {
    await syncDriverStatusesAndNotifications();

    const [alerts] = await pool.query(`
      SELECT
        gt.ma_giay_to AS id,
        gt.ma_tai_xe AS driverId,
        tx.ho_ten AS driverName,
        gt.loai_giay_to AS type,
        CASE
          WHEN gt.loai_giay_to = 'BANG_LAI' THEN 'Bằng lái'
          WHEN gt.loai_giay_to = 'GIAY_KHAM_SUC_KHOE' THEN 'Giấy khám sức khỏe'
          ELSE gt.loai_giay_to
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
        DATEDIFF(gt.ngay_het_han, CURDATE()) AS remainingDays
      FROM giay_to gt
      INNER JOIN tai_xe tx ON gt.ma_tai_xe = tx.ma_tai_xe
      WHERE gt.loai_giay_to IN ('BANG_LAI', 'GIAY_KHAM_SUC_KHOE')
        AND (
          gt.ngay_het_han IS NULL
          OR gt.ngay_het_han < CURDATE()
          OR DATEDIFF(gt.ngay_het_han, CURDATE()) <= 60
        )
      ORDER BY gt.ngay_het_han ASC
    `);

    const expired = alerts.filter((item) => item.status === "Hết hạn");
    const expiring = alerts.filter((item) => item.status === "Sắp hết hạn");

    res.json({
      total: alerts.length,
      expired: expired.length,
      expiring: expiring.length,
      data: alerts,
    });
  } catch (error) {
    console.error("GET ALERTS ERROR:", error);

    res.status(500).json({
      message: "Lỗi khi lấy danh sách cảnh báo",
      error: error.message,
    });
  }
};

const wait = (ms) => {
  return new Promise((resolve) => setTimeout(resolve, ms));
};

module.exports = {
  getAlerts,
};