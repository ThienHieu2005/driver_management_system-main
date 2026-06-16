const express = require("express");
const router = express.Router();

const {
  login,
  getCurrentUser,
  updateCurrentUser,
  changePassword,
} = require("../controllers/auth.controller");

const { verifyToken } = require("../middlewares/auth.middleware");

router.post("/login", login);
router.get("/me", verifyToken, getCurrentUser);
router.put("/me", verifyToken, updateCurrentUser);
router.put("/change-password", verifyToken, changePassword);

module.exports = router;
