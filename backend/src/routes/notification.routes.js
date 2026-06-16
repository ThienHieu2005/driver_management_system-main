const express = require("express");
const router = express.Router();

const {
  generateLegalNotifications,
  getAllNotifications,
} = require("../controllers/notification.controller");

const { verifyToken } = require("../middlewares/auth.middleware");
const { allowRoles } = require("../middlewares/role.middleware");

router.use(verifyToken);

router.get("/", allowRoles("MANAGER"), getAllNotifications);
router.post("/generate", allowRoles("MANAGER"), generateLegalNotifications);

module.exports = router;