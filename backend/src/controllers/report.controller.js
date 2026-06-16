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

const updateDriverStatuses = async () => {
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

const getOverviewReport = async (req, res) => {
  try {
    await updateDocumentStatuses();
    await updateDriverStatuses();

    const [[driverStats]] = await pool.query(`
      SELECT
        COUNT(*) AS totalDrivers,
        SUM(CASE WHEN trang_thai = 'Đang hoạt động' THEN 1 ELSE 0 END) AS activeDrivers,
        SUM(CASE WHEN trang_thai = 'Tạm ngưng' THEN 1 ELSE 0 END) AS pausedDrivers
      FROM tai_xe
    `);

    const [[documentStats]] = await pool.query(`
      SELECT
        COUNT(*) AS totalDocuments,
        SUM(CASE WHEN trang_thai = 'Còn hạn' THEN 1 ELSE 0 END) AS validDocuments,
        SUM(CASE WHEN trang_thai = 'Sắp hết hạn' THEN 1 ELSE 0 END) AS expiringDocuments,
        SUM(CASE WHEN trang_thai = 'Hết hạn' THEN 1 ELSE 0 END) AS expiredDocuments,
        SUM(CASE WHEN loai_giay_to = 'BANG_LAI' THEN 1 ELSE 0 END) AS licenseDocuments,
        SUM(CASE WHEN loai_giay_to = 'GIAY_KHAM_SUC_KHOE' THEN 1 ELSE 0 END) AS healthDocuments
      FROM giay_to
      WHERE loai_giay_to IN ('BANG_LAI', 'GIAY_KHAM_SUC_KHOE')
    `);

    const [[eventStats]] = await pool.query(`
      SELECT
        COUNT(*) AS totalEvents,
        SUM(CASE WHEN loai_su_kien = 'KHEN_THUONG' THEN 1 ELSE 0 END) AS rewards,
        SUM(CASE WHEN loai_su_kien = 'KY_LUAT' THEN 1 ELSE 0 END) AS disciplines
      FROM su_kien
      WHERE loai_su_kien IN ('KHEN_THUONG', 'KY_LUAT')
    `);

    const [driverStatusChart] = await pool.query(`
      SELECT
        trang_thai AS type,
        COUNT(*) AS value
      FROM tai_xe
      GROUP BY trang_thai
    `);

    const [documentStatusChart] = await pool.query(`
      SELECT
        trang_thai AS type,
        COUNT(*) AS value
      FROM giay_to
      WHERE loai_giay_to IN ('BANG_LAI', 'GIAY_KHAM_SUC_KHOE')
      GROUP BY trang_thai
    `);

    const [documentTypeChart] = await pool.query(`
      SELECT
        CASE
          WHEN loai_giay_to = 'BANG_LAI' THEN 'Bằng lái'
          WHEN loai_giay_to = 'GIAY_KHAM_SUC_KHOE' THEN 'Giấy khám sức khỏe'
        END AS type,
        COUNT(*) AS value
      FROM giay_to
      WHERE loai_giay_to IN ('BANG_LAI', 'GIAY_KHAM_SUC_KHOE')
      GROUP BY loai_giay_to
    `);

    const [eventTypeChart] = await pool.query(`
      SELECT
        CASE
          WHEN loai_su_kien = 'KHEN_THUONG' THEN 'Khen thưởng'
          WHEN loai_su_kien = 'KY_LUAT' THEN 'Kỷ luật'
        END AS type,
        COUNT(*) AS value
      FROM su_kien
      WHERE loai_su_kien IN ('KHEN_THUONG', 'KY_LUAT')
      GROUP BY loai_su_kien
    `);

    res.json({
      stats: {
        totalDrivers: Number(driverStats.totalDrivers || 0),
        activeDrivers: Number(driverStats.activeDrivers || 0),
        pausedDrivers: Number(driverStats.pausedDrivers || 0),
        totalDocuments: Number(documentStats.totalDocuments || 0),
        validDocuments: Number(documentStats.validDocuments || 0),
        expiringDocuments: Number(documentStats.expiringDocuments || 0),
        expiredDocuments: Number(documentStats.expiredDocuments || 0),
        licenseDocuments: Number(documentStats.licenseDocuments || 0),
        healthDocuments: Number(documentStats.healthDocuments || 0),

        totalEvents: Number(eventStats.totalEvents || 0),
        rewards: Number(eventStats.rewards || 0),
        disciplines: Number(eventStats.disciplines || 0),

        alertDocuments:
          Number(documentStats.expiringDocuments || 0) +
          Number(documentStats.expiredDocuments || 0),
      },

      charts: {
        driverStatus: driverStatusChart,
        documentStatus: documentStatusChart,
        documentType: documentTypeChart,
        eventType: eventTypeChart,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: "Lỗi khi lấy báo cáo tổng quan",
      error: error.message,
    });
  }
};

module.exports = {
  getOverviewReport,
};