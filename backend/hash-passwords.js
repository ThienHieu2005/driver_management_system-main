require("dotenv").config();
const bcrypt = require("bcryptjs");
const pool = require("./src/config/db");

async function hashOldPasswords() {
  try {
    const [users] = await pool.query(`
      SELECT 
        ma_nguoi_dung,
        email,
        mat_khau
      FROM nguoi_dung_he_thong
    `);

    for (const user of users) {
      if (!user.mat_khau) {
        console.log(`Bỏ qua ${user.email} vì không có mật khẩu`);
        continue;
      }

      const password = String(user.mat_khau);

      if (password.startsWith("$2a$") || password.startsWith("$2b$")) {
        console.log(`Bỏ qua ${user.email} vì đã mã hóa rồi`);
        continue;
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      await pool.query(
        `
        UPDATE nguoi_dung_he_thong
        SET mat_khau = ?
        WHERE ma_nguoi_dung = ?
        `,
        [hashedPassword, user.ma_nguoi_dung]
      );

      console.log(`Đã mã hóa mật khẩu cho ${user.email}`);
    }

    console.log("Hoàn tất mã hóa mật khẩu.");
    process.exit(0);
  } catch (error) {
    console.error("Lỗi mã hóa mật khẩu:", error);
    process.exit(1);
  }
}

hashOldPasswords();