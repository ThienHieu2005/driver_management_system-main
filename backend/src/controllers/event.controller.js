const pool = require("../config/db");

const getAllEvents = async (req, res) => {
  try {
    const [events] = await pool.query(`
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
      ORDER BY sk.ngay_ap_dung DESC, sk.ma_su_kien DESC
    `);

    res.json(events);
  } catch (error) {
    res.status(500).json({
      message: "Lỗi khi lấy danh sách khen thưởng - kỷ luật",
      error: error.message,
    });
  }
};

const getEventById = async (req, res) => {
  try {
    const { id } = req.params;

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
      WHERE sk.ma_su_kien = ?
      LIMIT 1
      `,
      [id]
    );

    if (events.length === 0) {
      return res.status(404).json({
        message: "Không tìm thấy sự kiện",
      });
    }

    res.json(events[0]);
  } catch (error) {
    res.status(500).json({
      message: "Lỗi khi lấy chi tiết sự kiện",
      error: error.message,
    });
  }
};

const createEvent = async (req, res) => {
  try {
    const {
      id,
      driverId,
      type,
      form,
      reason,
      appliedDate,
      note,
    } = req.body;

    if (!id || !driverId || !type || !form) {
      return res.status(400).json({
        message: "Mã sự kiện, mã tài xế, loại sự kiện và hình thức không được bỏ trống",
      });
    }

    if (!["KHEN_THUONG", "KY_LUAT"].includes(type)) {
      return res.status(400).json({
        message: "Loại sự kiện không hợp lệ",
      });
    }

    const [driver] = await pool.query(
      "SELECT ma_tai_xe FROM tai_xe WHERE ma_tai_xe = ?",
      [driverId]
    );

    if (driver.length === 0) {
      return res.status(404).json({
        message: "Không tìm thấy tài xế",
      });
    }

    const [existed] = await pool.query(
      "SELECT ma_su_kien FROM su_kien WHERE ma_su_kien = ?",
      [id]
    );

    if (existed.length > 0) {
      return res.status(409).json({
        message: "Mã sự kiện đã tồn tại",
      });
    }

    await pool.query(
      `
      INSERT INTO su_kien
      (
        ma_su_kien,
        ma_tai_xe,
        loai_su_kien,
        hinh_thuc,
        ly_do,
        ngay_ap_dung,
        ghi_chu
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      [
        id,
        driverId,
        type,
        form,
        reason || null,
        appliedDate || null,
        note || null,
      ]
    );

    res.status(201).json({
      message: "Thêm khen thưởng - kỷ luật thành công",
      event: {
        id,
        driverId,
        type,
        form,
        reason,
        appliedDate,
        note,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: "Lỗi khi thêm khen thưởng - kỷ luật",
      error: error.message,
    });
  }
};

const updateEvent = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      driverId,
      type,
      form,
      reason,
      appliedDate,
      note,
    } = req.body;

    if (!driverId || !type || !form) {
      return res.status(400).json({
        message: "Mã tài xế, loại sự kiện và hình thức không được bỏ trống",
      });
    }

    if (!["KHEN_THUONG", "KY_LUAT"].includes(type)) {
      return res.status(400).json({
        message: "Loại sự kiện không hợp lệ",
      });
    }

    const [existed] = await pool.query(
      "SELECT ma_su_kien FROM su_kien WHERE ma_su_kien = ?",
      [id]
    );

    if (existed.length === 0) {
      return res.status(404).json({
        message: "Không tìm thấy sự kiện",
      });
    }

    const [driver] = await pool.query(
      "SELECT ma_tai_xe FROM tai_xe WHERE ma_tai_xe = ?",
      [driverId]
    );

    if (driver.length === 0) {
      return res.status(404).json({
        message: "Không tìm thấy tài xế",
      });
    }

    await pool.query(
      `
      UPDATE su_kien
      SET
        ma_tai_xe = ?,
        loai_su_kien = ?,
        hinh_thuc = ?,
        ly_do = ?,
        ngay_ap_dung = ?,
        ghi_chu = ?
      WHERE ma_su_kien = ?
      `,
      [
        driverId,
        type,
        form,
        reason || null,
        appliedDate || null,
        note || null,
        id,
      ]
    );

    res.json({
      message: "Cập nhật khen thưởng - kỷ luật thành công",
    });
  } catch (error) {
    res.status(500).json({
      message: "Lỗi khi cập nhật khen thưởng - kỷ luật",
      error: error.message,
    });
  }
};

const deleteEvent = async (req, res) => {
  try {
    const { id } = req.params;

    const [existed] = await pool.query(
      "SELECT ma_su_kien FROM su_kien WHERE ma_su_kien = ?",
      [id]
    );

    if (existed.length === 0) {
      return res.status(404).json({
        message: "Không tìm thấy sự kiện",
      });
    }

    await pool.query("DELETE FROM su_kien WHERE ma_su_kien = ?", [id]);

    res.json({
      message: "Xóa khen thưởng - kỷ luật thành công",
    });
  } catch (error) {
    res.status(500).json({
      message: "Lỗi khi xóa khen thưởng - kỷ luật",
      error: error.message,
    });
  }
};

module.exports = {
  getAllEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
};