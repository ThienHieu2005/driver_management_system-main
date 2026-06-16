const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const router = express.Router();

const {
  getAllDrivers,
  getDriverById,
  createDriver,
  updateDriver,
  deleteDriver,
} = require("../controllers/driver.controller");

const { verifyToken } = require("../middlewares/auth.middleware");
const { allowRoles } = require("../middlewares/role.middleware");

const uploadDir = path.join(__dirname, "../../uploads/documents");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },

  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;

    cb(null, uniqueName);
  },
});

const fileFilter = (req, file, cb) => {
  if (!file.mimetype.startsWith("image/")) {
    cb(new Error("Chỉ cho phép tải lên file hình ảnh"), false);
    return;
  }

  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

const uploadDriverDocuments = upload.fields([
  { name: "licenseImage", maxCount: 1 },
  { name: "healthImage", maxCount: 1 },
]);

const attachDocumentImageUrls = (req, res, next) => {
  const licenseFile = req.files?.licenseImage?.[0];
  const healthFile = req.files?.healthImage?.[0];

  if (licenseFile) {
    req.body.licenseImageUrl = `/uploads/documents/${licenseFile.filename}`;
  }

  if (healthFile) {
    req.body.healthImageUrl = `/uploads/documents/${healthFile.filename}`;
  }

  next();
};

router.use(verifyToken);
router.use(allowRoles("MANAGER"));

router.get("/", getAllDrivers);
router.get("/:id", getDriverById);
router.post("/", uploadDriverDocuments, attachDocumentImageUrls, createDriver);
router.put("/:id", uploadDriverDocuments, attachDocumentImageUrls, updateDriver);
router.delete("/:id", deleteDriver);

module.exports = router;
