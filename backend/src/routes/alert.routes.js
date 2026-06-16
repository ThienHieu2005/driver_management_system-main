const express = require("express");
const router = express.Router();

const { getAlerts } = require("../controllers/alert.controller");

const { verifyToken } = require("../middlewares/auth.middleware");
const { allowRoles } = require("../middlewares/role.middleware");

router.use(verifyToken);

router.get("/", allowRoles("MANAGER"), getAlerts);

module.exports = router;