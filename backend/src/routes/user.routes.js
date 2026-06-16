const express = require("express");
const router = express.Router();

const {
  getAllUsers,
  getUserById,
  getUserDetail,
  createUser,
  updateUser,
  updateUserStatus,
  resetUserPassword,
  deleteUser,
} = require("../controllers/user.controller");

const { verifyToken } = require("../middlewares/auth.middleware");
const { allowRoles } = require("../middlewares/role.middleware");

router.use(verifyToken);
router.use(allowRoles("ADMIN"));

router.get("/", getAllUsers);

// Đặt route /:id/detail trước /:id để tránh bị nhầm detail là id
router.get("/:id/detail", getUserDetail);

router.get("/:id", getUserById);
router.post("/", createUser);
router.put("/:id", updateUser);
router.patch("/:id/status", updateUserStatus);
router.patch("/:id/reset-password", resetUserPassword);
router.delete("/:id", deleteUser);

module.exports = router;