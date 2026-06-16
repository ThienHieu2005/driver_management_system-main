const express = require("express");
const router = express.Router();

const { getOverviewReport } = require("../controllers/report.controller");

const { verifyToken } = require("../middlewares/auth.middleware");
const { allowRoles } = require("../middlewares/role.middleware");

router.use(verifyToken);
router.use(allowRoles("MANAGER"));

router.get("/overview", getOverviewReport);

module.exports = router;