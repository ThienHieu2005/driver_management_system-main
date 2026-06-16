// src/pages/Documents/Documents.jsx
import { useEffect, useMemo, useState } from "react";
import {
  FileText,
  CheckCircle,
  Clock,
  XCircle,
  Search,
  Eye,
  CalendarDays,
  X,
  BadgeInfo,
  Upload,
  Image as ImageIcon,
} from "lucide-react";
import {
  getDocumentsApi,
  updateDocumentApi,
} from "../../services/documentService";
import { getDriversApi } from "../../services/driverService";
import "./Documents.css";

const API_BASE_URL =
  import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

const emptyForm = {
  id: "",
  driverId: "",
  type: "BANG_LAI",
  documentNumber: "",
  issueDate: "",
  expiryDate: "",
  issuePlace: "",
  licenseClass: "",
  healthResult: "",
  imageFile: null,
  imageUrl: "",
};

function Documents() {
  const [activeType, setActiveType] = useState("ALL");
  const [keyword, setKeyword] = useState("");
  const [selectedDocument, setSelectedDocument] = useState(null);

  const [documents, setDocuments] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(false);

  const [modalType, setModalType] = useState(null);
  const [formData, setFormData] = useState(emptyForm);

  useEffect(() => {
    fetchDocuments();
    fetchDrivers();
  }, []);

  const fetchDocuments = async () => {
    try {
      setLoading(true);

      const data = await getDocumentsApi();

      setDocuments(
        data.map((doc) => ({
          ...doc,
          issueDate: toApiDate(doc.issueDate),
          expiryDate: toApiDate(doc.expiryDate),
          imageUrl: doc.imageUrl || doc.image || doc.hinhAnh || "",
        }))
      );
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "Không thể tải danh sách giấy tờ");
    } finally {
      setLoading(false);
    }
  };

  const fetchDrivers = async () => {
    try {
      const data = await getDriversApi();
      setDrivers(data);
    } catch (error) {
      console.error(error);
    }
  };

  const legalDocuments = useMemo(() => {
    return documents.filter(
      (doc) => doc.type === "BANG_LAI" || doc.type === "GIAY_KHAM_SUC_KHOE"
    );
  }, [documents]);

  const licenseDocuments = legalDocuments.filter(
    (doc) => doc.type === "BANG_LAI"
  );

  const healthDocuments = legalDocuments.filter(
    (doc) => doc.type === "GIAY_KHAM_SUC_KHOE"
  );

  const validDocuments = legalDocuments.filter((doc) => doc.status === "Còn hạn");

  const expiringDocuments = legalDocuments.filter(
    (doc) => doc.status === "Sắp hết hạn"
  );

  const expiredDocuments = legalDocuments.filter(
    (doc) => doc.status === "Hết hạn"
  );

  const filteredDocuments = legalDocuments.filter((doc) => {
    const matchType =
      activeType === "ALL" ||
      (activeType === "BANG_LAI" && doc.type === "BANG_LAI") ||
      (activeType === "GIAY_KHAM_SUC_KHOE" &&
        doc.type === "GIAY_KHAM_SUC_KHOE");

    const normalizedKeyword = keyword.trim().toLowerCase();

    const matchKeyword =
      !normalizedKeyword ||
      doc.driverName?.toLowerCase().includes(normalizedKeyword) ||
      doc.documentNumber?.toLowerCase().includes(normalizedKeyword) ||
      doc.typeName?.toLowerCase().includes(normalizedKeyword) ||
      doc.status?.toLowerCase().includes(normalizedKeyword);

    return matchType && matchKeyword;
  });

  const openEditModal = (doc) => {
    setSelectedDocument(doc);

    setFormData({
      id: doc.id,
      driverId: doc.driverId,
      type: doc.type,
      documentNumber: doc.documentNumber || "",
      issueDate: formatDate(doc.issueDate),
      expiryDate: formatDate(doc.expiryDate),
      issuePlace: doc.issuePlace || "",
      licenseClass: doc.licenseClass || "",
      healthResult: doc.healthResult || "",
      imageFile: null,
      imageUrl: doc.imageUrl || "",
    });

    setModalType("EDIT");
  };

  const closeModal = () => {
    setModalType(null);
    setSelectedDocument(null);
    setFormData(emptyForm);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] || null;

    setFormData({
      ...formData,
      imageFile: file,
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!formData.id.trim()) {
      alert("Vui lòng nhập mã giấy tờ");
      return;
    }

    if (!formData.driverId) {
      alert("Vui lòng chọn tài xế");
      return;
    }

    if (!formData.documentNumber.trim()) {
      alert("Vui lòng nhập số giấy tờ");
      return;
    }

    if (!formData.issueDate.trim()) {
      alert("Vui lòng nhập ngày cấp");
      return;
    }

    if (!formData.expiryDate.trim()) {
      alert("Vui lòng nhập ngày hết hạn");
      return;
    }

    const issueDate = parseDateLocal(formData.issueDate);
    const expiryDate = parseDateLocal(formData.expiryDate);

    if (!issueDate || !expiryDate) {
      alert("Ngày cấp hoặc ngày hết hạn không hợp lệ. Vui lòng nhập dạng dd/mm/yyyy");
      return;
    }

    if (expiryDate <= issueDate) {
      alert("Ngày hết hạn phải sau ngày cấp");
      return;
    }

    try {
      const payload = new FormData();

      payload.append("id", formData.id.trim());
      payload.append("driverId", formData.driverId);
      payload.append("type", formData.type);
      payload.append("documentNumber", formData.documentNumber.trim());
      payload.append("issueDate", toApiDate(formData.issueDate));
      payload.append("expiryDate", toApiDate(formData.expiryDate));
      payload.append("issuePlace", formData.issuePlace.trim());

      payload.append(
        "licenseClass",
        formData.type === "BANG_LAI" ? formData.licenseClass.trim() : ""
      );

      payload.append(
        "healthResult",
        formData.type === "GIAY_KHAM_SUC_KHOE"
          ? formData.healthResult.trim()
          : ""
      );

      if (formData.imageFile) {
        payload.append("documentImage", formData.imageFile);
      }

      await updateDocumentApi(selectedDocument.id, payload);
      alert("Cập nhật giấy tờ thành công");

      closeModal();
      fetchDocuments();
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "Lưu giấy tờ thất bại");
    }
  };

  return (
    <div className="documents-page">
      <div className="documents-header-row">
        <div>
          <h1>Hồ sơ Pháp lý</h1>
          <p>Theo dõi và quản lý bằng lái, giấy khám sức khỏe của tài xế</p>
        </div>

      </div>

      <div className="document-stat-grid">
        <DocumentStatCard
          title="Tổng giấy tờ"
          value={legalDocuments.length}
          icon={<FileText size={30} />}
          tone="blue"
        />

        <DocumentStatCard
          title="Còn hạn"
          value={validDocuments.length}
          icon={<CheckCircle size={30} />}
          tone="green"
        />

        <DocumentStatCard
          title="Sắp hết hạn"
          value={expiringDocuments.length}
          icon={<Clock size={30} />}
          tone="yellow"
        />

        <DocumentStatCard
          title="Đã hết hạn"
          value={expiredDocuments.length}
          icon={<XCircle size={30} />}
          tone="red"
        />
      </div>

      <div className="documents-toolbar">
        <div className="document-tabs">
          <button
            className={activeType === "ALL" ? "active" : ""}
            onClick={() => setActiveType("ALL")}
          >
            Tất cả ({legalDocuments.length})
          </button>

          <button
            className={activeType === "BANG_LAI" ? "active" : ""}
            onClick={() => setActiveType("BANG_LAI")}
          >
            Bằng lái xe ({licenseDocuments.length})
          </button>

          <button
            className={activeType === "GIAY_KHAM_SUC_KHOE" ? "active" : ""}
            onClick={() => setActiveType("GIAY_KHAM_SUC_KHOE")}
          >
            Giấy khám sức khỏe ({healthDocuments.length})
          </button>
        </div>

        <div className="document-search-box">
          <Search size={22} />
          <input
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="Tìm kiếm theo tài xế, số giấy tờ, loại giấy tờ hoặc trạng thái..."
          />
        </div>
      </div>

      <div className="document-table-card">
        <table className="document-table">
          <thead>
            <tr>
              <th>Tài xế</th>
              <th>Loại giấy tờ</th>
              <th>Số giấy tờ</th>
              <th>Ngày cấp</th>
              <th>Ngày hết hạn</th>
              <th>Còn lại</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>

          <tbody>
            {loading && (
              <tr>
                <td colSpan="8">
                  <div className="documents-empty">
                    Đang tải danh sách giấy tờ...
                  </div>
                </td>
              </tr>
            )}

            {!loading &&
              filteredDocuments.map((doc) => (
                <tr key={doc.id}>
                  <td>
                    <strong>{doc.driverName}</strong>
                  </td>

                  <td>
                    <DocumentTypeBadge type={doc.type} />
                  </td>

                  <td>
                    <span className="document-number">{doc.documentNumber}</span>
                  </td>

                  <td>{formatDate(doc.issueDate)}</td>

                  <td>
                    <div className="document-date">
                      <CalendarDays size={17} />
                      {formatDate(doc.expiryDate)}
                    </div>
                  </td>

                  <td>
                    <RemainingDays expiryDate={doc.expiryDate} />
                  </td>

                  <td>
                    <DocumentStatusBadge status={doc.status} />
                  </td>

                  <td>
                    <div className="document-actions">
                      <button
                        className="view-document-button"
                        onClick={() => setSelectedDocument(doc)}
                      >
                        <Eye size={18} />
                        Xem
                      </button>

                      <button
                        className="view-document-button"
                        onClick={() => openEditModal(doc)}
                      >
                        Sửa
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

            {!loading && filteredDocuments.length === 0 && (
              <tr>
                <td colSpan="8">
                  <div className="documents-empty">
                    <BadgeInfo size={24} />
                    Không tìm thấy giấy tờ phù hợp.
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selectedDocument && !modalType && (
        <DocumentDetailModal
          document={selectedDocument}
          onClose={() => setSelectedDocument(null)}
        />
      )}

      {modalType === "EDIT" && (
        <DocumentFormModal
          title="Chỉnh sửa giấy tờ"
          mode={modalType}
          formData={formData}
          drivers={drivers}
          onChange={handleChange}
          onFileChange={handleFileChange}
          onSubmit={handleSubmit}
          onClose={closeModal}
        />
      )}
    </div>
  );
}

function DocumentStatCard({ title, value, icon, tone }) {
  return (
    <div className="document-stat-card">
      <div>
        <p>{title}</p>
        <h2>{value}</h2>
      </div>

      <div className={`document-stat-icon ${tone}`}>{icon}</div>
    </div>
  );
}

function DocumentTypeBadge({ type }) {
  if (type === "BANG_LAI") {
    return <span className="doc-type-badge license">Bằng lái xe</span>;
  }

  return <span className="doc-type-badge health">Giấy khám sức khỏe</span>;
}

function DocumentStatusBadge({ status }) {
  if (status === "Hết hạn") {
    return <span className="doc-status-badge expired">Hết hạn</span>;
  }

  if (status === "Sắp hết hạn") {
    return <span className="doc-status-badge expiring">Sắp hết hạn</span>;
  }

  return <span className="doc-status-badge valid">Còn hạn</span>;
}

function DocumentDetailModal({ document, onClose }) {
  const isLicense = document.type === "BANG_LAI";
  const imageSrc = getDocumentImageSrc(document.imageUrl);

  return (
    <div className="modal-overlay">
      <div className="document-detail-modal">
        <button className="modal-close" onClick={onClose}>
          <X size={22} />
        </button>

        <div className="modal-header">
          <h2>{isLicense ? "Bằng lái xe" : "Giấy khám sức khỏe"}</h2>
          <p>Xem chi tiết giấy tờ pháp lý của tài xế</p>
        </div>

        <div className="document-detail-box">
          <InfoItem label="Tài xế" value={document.driverName} />
          <InfoItem label="Số giấy tờ" value={document.documentNumber} />
          <InfoItem label="Ngày cấp" value={formatDate(document.issueDate)} />
          <InfoItem
            label="Ngày hết hạn"
            value={formatDate(document.expiryDate)}
          />
          <InfoItem label="Nơi cấp" value={document.issuePlace} />
          <InfoItem label="Trạng thái" value={document.status} />

          {isLicense && (
            <InfoItem
              label="Hạng bằng"
              value={document.licenseClass || "Chưa cập nhật"}
            />
          )}

          {!isLicense && (
            <InfoItem
              label="Kết quả khám"
              value={document.healthResult || "Chưa cập nhật"}
            />
          )}
        </div>

        <div className="document-preview-box">
          {imageSrc ? (
            <img src={imageSrc} alt="Ảnh giấy tờ" className="document-image" />
          ) : (
            <>
              <ImageIcon size={64} />
              <h3>{isLicense ? "Ảnh bằng lái" : "Ảnh giấy khám sức khỏe"}</h3>
              <p>Chưa có ảnh giấy tờ trong hệ thống.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function DocumentFormModal({
  title,
  mode,
  formData,
  drivers,
  onChange,
  onFileChange,
  onSubmit,
  onClose,
}) {
  const isLicense = formData.type === "BANG_LAI";

  return (
    <div className="modal-overlay">
      <div className="document-form-modal">
        <button className="modal-close" onClick={onClose}>
          <X size={22} />
        </button>

        <div className="modal-header">
          <h2>{title}</h2>
          <p>Nhập thông tin bằng lái hoặc giấy khám sức khỏe của tài xế</p>
        </div>

        <form className="document-form" onSubmit={onSubmit}>
          <div className="form-group">
            <label>Mã giấy tờ *</label>
            <input
              name="id"
              value={formData.id}
              onChange={onChange}
              placeholder="VD: GT001"
              disabled={mode === "EDIT"}
            />
          </div>

          <div className="form-group">
            <label>Tài xế *</label>
            <select
              name="driverId"
              value={formData.driverId}
              onChange={onChange}
            >
              <option value="">Chọn tài xế</option>
              {drivers.map((driver) => (
                <option key={driver.id} value={driver.id}>
                  {driver.fullName} - {driver.id}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Loại giấy tờ *</label>
            <select name="type" value={formData.type} onChange={onChange}>
              <option value="BANG_LAI">Bằng lái xe</option>
              <option value="GIAY_KHAM_SUC_KHOE">Giấy khám sức khỏe</option>
            </select>
          </div>

          <div className="form-group">
            <label>Số giấy tờ *</label>
            <input
              name="documentNumber"
              value={formData.documentNumber}
              onChange={onChange}
              placeholder={isLicense ? "VD: B2-1234567" : "VD: Y-001234"}
            />
          </div>

          <div className="form-group">
            <label>Ngày cấp *</label>
            <input
              type="text"
              name="issueDate"
              value={formData.issueDate}
              onChange={onChange}
              placeholder="dd/mm/yyyy"
              inputMode="numeric"
            />
          </div>

          <div className="form-group">
            <label>Ngày hết hạn *</label>
            <input
              type="text"
              name="expiryDate"
              value={formData.expiryDate}
              onChange={onChange}
              placeholder="dd/mm/yyyy"
              inputMode="numeric"
            />
          </div>

          <div className="form-group">
            <label>Nơi cấp</label>
            <input
              name="issuePlace"
              value={formData.issuePlace}
              onChange={onChange}
              placeholder="Nhập nơi cấp"
            />
          </div>

          {isLicense && (
            <div className="form-group">
              <label>Hạng bằng</label>
              <input
                name="licenseClass"
                value={formData.licenseClass}
                onChange={onChange}
                placeholder="VD: B2, C, D"
              />
            </div>
          )}

          {!isLicense && (
            <div className="form-group">
              <label>Kết quả khám</label>
              <input
                name="healthResult"
                value={formData.healthResult}
                onChange={onChange}
                placeholder="VD: Đủ sức khỏe"
              />
            </div>
          )}

          <div className="form-group form-full">
            <label>
              Ảnh giấy tờ {mode === "ADD" && <span>*</span>}
            </label>

            <label className="document-upload-box">
              <Upload size={22} />
              <div>
                <strong>
                  {formData.imageFile
                    ? formData.imageFile.name
                    : "Chọn ảnh giấy tờ"}
                </strong>
                <p>Hỗ trợ ảnh JPG, PNG, JPEG</p>
              </div>

              <input
                type="file"
                accept="image/*"
                onChange={onFileChange}
                hidden
              />
            </label>
          </div>

          <div className="document-form-actions">
            <button type="button" className="secondary-button" onClick={onClose}>
              Hủy bỏ
            </button>

            <button type="submit" className="primary-button">
              Lưu
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function InfoItem({ label, value }) {
  return (
    <div className="document-info-item">
      <span>{label}</span>
      <strong>{value || "Chưa cập nhật"}</strong>
    </div>
  );
}

function RemainingDays({ expiryDate }) {
  const remainingDays = getRemainingDays(expiryDate);

  if (remainingDays === null) {
    return <span className="remaining-days">Chưa cập nhật</span>;
  }

  if (remainingDays < 0) {
    return (
      <span className="remaining-days expired">
        Đã quá {Math.abs(remainingDays)} ngày
      </span>
    );
  }

  if (remainingDays <= 60) {
    return (
      <span className="remaining-days expiring">Còn {remainingDays} ngày</span>
    );
  }

  return <span className="remaining-days valid">{remainingDays} ngày</span>;
}

function getRemainingDays(expiryDate) {
  if (!expiryDate) return null;

  const today = new Date();
  const expiry = parseDateLocal(expiryDate);

  if (!expiry) return null;

  today.setHours(0, 0, 0, 0);
  expiry.setHours(0, 0, 0, 0);

  const diffTime = expiry.getTime() - today.getTime();

  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

function getDocumentImageSrc(imageUrl) {
  if (!imageUrl) return "";

  if (imageUrl.startsWith("http://") || imageUrl.startsWith("https://")) {
    return imageUrl;
  }

  return `${API_BASE_URL}${imageUrl.startsWith("/") ? imageUrl : `/${imageUrl}`}`;
}

function formatDate(dateString) {
  if (!dateString) return "Chưa cập nhật";

  const date = parseDateLocal(dateString);

  if (!date) return "Chưa cập nhật";

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();

  return `${day}/${month}/${year}`;
}

function toApiDate(dateString) {
  const date = parseDateLocal(dateString);

  if (!date) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function parseDateLocal(dateString) {
  if (!dateString) return null;

  const value = String(dateString).trim();

  if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
    const [day, month, year] = value.split("/").map(Number);

    const date = new Date(year, month - 1, day);

    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return null;
    }

    return date;
  }

  const onlyDate = value.slice(0, 10);

  if (/^\d{4}-\d{2}-\d{2}$/.test(onlyDate)) {
    const [year, month, day] = onlyDate.split("-").map(Number);

    const date = new Date(year, month - 1, day);

    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return null;
    }

    return date;
  }

  return null;
}

export default Documents;