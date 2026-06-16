const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const router = express.Router();

const {
  getAllDocuments,
  getDocumentById,
  createDocument,
  updateDocument,
  deleteDocument,
} = require("../controllers/document.controller");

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

const attachImageUrl = (req, res, next) => {
  if (req.file) {
    req.body.imageUrl = `/uploads/documents/${req.file.filename}`;
  }

  next();
};

router.use(verifyToken);
router.use(allowRoles("MANAGER"));

router.get("/", getAllDocuments);
router.get("/:id", getDocumentById);
router.post("/", upload.single("documentImage"), attachImageUrl, createDocument);
router.put("/:id", upload.single("documentImage"), attachImageUrl, updateDocument);
router.delete("/:id", deleteDocument);

module.exports = router;