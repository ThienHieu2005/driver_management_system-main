const jwt = require("jsonwebtoken");

const verifyToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        message: "Bạn chưa đăng nhập",
      });
    }

    const [scheme, token] = authHeader.split(" ");

    if (scheme !== "Bearer") {
      return res.status(401).json({
        message: "Token không hợp lệ",
      });
    }

    if (!token) {
      return res.status(401).json({
        message: "Token không hợp lệ",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || "ttcs_driver_legal_secret");

    req.user = decoded;

    next();
  } catch (error) {
    return res.status(401).json({
      message: "Token không hợp lệ hoặc đã hết hạn",
      error: error.message,
    });
  }
};

module.exports = {
  verifyToken,
};