const express = require("express");
const router = express.Router();

const {
  getMyProfile,
  updateMyProfile,
  getMyDocuments,
  getMyNotifications,
  getMyEvents,
} = require("../controllers/me.controller");

const { verifyToken } = require("../middlewares/auth.middleware");
const { allowRoles } = require("../middlewares/role.middleware");

router.use(verifyToken);
router.use(allowRoles("DRIVER"));

router.get("/profile/:driverId", getMyProfile);
router.put("/profile/:driverId", updateMyProfile);
router.get("/documents/:driverId", getMyDocuments);
router.get("/notifications/:driverId", getMyNotifications);
router.get("/events/:driverId", getMyEvents);

module.exports = router;
