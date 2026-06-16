// src/pages/Driver/DriverDocuments.jsx
import { useEffect, useState } from "react";
import {
  FileText,
  CalendarDays,
  X,
  Image,
  MapPin,
  BadgeInfo,
  Clock,
  Award,
  Activity,
} from "lucide-react";
import { getMyDocumentsApi } from "../../services/meService";
import "./Driver.css";

const API_BASE_URL =
  import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

function DriverDocuments() {
  const user = JSON.parse(localStorage.getItem("user"));
  const driverId = user?.driverId;

  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState(null);

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    if (!driverId) return;

    try {
      setLoading(true);

      const data = await getMyDocumentsApi(driverId);

      setDocuments(
        data.map((doc) => ({
          ...doc,
          issueDate: formatInputDate(doc.issueDate),
          expiryDate: formatInputDate(doc.expiryDate),
          imageUrl: doc.imageUrl || doc.image || doc.hinhAnh || "",
        }))
      );
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "Không thể tải giấy tờ của bạn");
    } finally {
      setLoading(false);
    }
  };

  if (!driverId) {
    return (
      <div className="driver-self-page">
        <div className="driver-empty-card">
          Tài khoản này chưa được liên kết với hồ sơ tài xế.
        </div>
      </div>
    );
  }

  return (
    <div className="driver-self-page">
      <div className="driver-self-header">
        <h1>Giấy tờ của tôi</h1>
        <p>Theo dõi bằng lái và giấy khám sức khỏe của bạn</p>
      </div>

      <div className="my-document-grid">
        {loading && (
          <div className="driver-empty-card">Đang tải danh sách giấy tờ...</div>
        )}

        {!loading &&
          documents.map((doc) => (
            <button
              type="button"
              className="my-document-card my-document-clickable"
              key={doc.id}
              onClick={() => setSelectedDocument(doc)}
            >
              <div className="my-document-top">
                <div className="my-document-icon">
                  <FileText size={28} />
                </div>

                <StatusBadge status={doc.status} />
              </div>

              <h2>{doc.typeName}</h2>

              <div className="my-document-info">
                <p>
                  <span>Số giấy tờ</span>
                  <strong>{doc.documentNumber}</strong>
                </p>

                <p>
                  <span>Ngày cấp</span>
                  <strong>{formatDate(doc.issueDate)}</strong>
                </p>

                <p>
                  <span>Ngày hết hạn</span>
                  <strong>
                    <CalendarDays size={17} />
                    {formatDate(doc.expiryDate)}
                  </strong>
                </p>

                <p>
                  <span>Nơi cấp</span>
                  <strong>{doc.issuePlace || "Chưa cập nhật"}</strong>
                </p>

                {doc.licenseClass && (
                  <p>
                    <span>Hạng bằng</span>
                    <strong>{doc.licenseClass}</strong>
                  </p>
                )}

                {doc.healthResult && (
                  <p>
                    <span>Kết quả khám</span>
                    <strong>{doc.healthResult}</strong>
                  </p>
                )}

                {doc.remainingDays !== null && doc.remainingDays !== undefined && (
                  <p>
                    <span>Còn lại</span>
                    <strong>{formatRemainingDays(doc.remainingDays)}</strong>
                  </p>
                )}
              </div>

              <div className="my-document-view-more">
                Nhấn để xem chi tiết
              </div>
            </button>
          ))}

        {!loading && documents.length === 0 && (
          <div className="driver-empty-card">
            Chưa có giấy tờ nào được cập nhật.
          </div>
        )}
      </div>

      {selectedDocument && (
        <DocumentDetailModal
          document={selectedDocument}
          onClose={() => setSelectedDocument(null)}
        />
      )}
    </div>
  );
}

function DocumentDetailModal({ document, onClose }) {
  const imageUrl = getDocumentImageUrl(document);

  return (
    <div className="driver-document-modal-overlay" onClick={onClose}>
      <div
        className="driver-document-modal"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="driver-document-modal-close"
          onClick={onClose}
        >
          <X size={22} />
        </button>

        <div className="driver-document-modal-header">
          <div className="driver-document-modal-icon">
            <FileText size={28} />
          </div>

          <div>
            <h2>{document.typeName || "Chi tiết giấy tờ"}</h2>
            <p>Số giấy tờ: {document.documentNumber || "Chưa cập nhật"}</p>
          </div>

          <StatusBadge status={document.status} />
        </div>

        <div className="driver-document-modal-body">
          <div className="driver-document-image-box">
            {imageUrl ? (
              <img src={imageUrl} alt={document.typeName || "Ảnh giấy tờ"} />
            ) : (
              <div className="driver-document-no-image">
                <Image size={46} />
                <strong>Chưa có ảnh giấy tờ</strong>
                <span>Ảnh sẽ hiển thị tại đây khi hồ sơ được cập nhật.</span>
              </div>
            )}
          </div>

          <div className="driver-document-detail-panel">
            <h3>Thông tin chi tiết</h3>

            <div className="driver-document-detail-grid">
              <DetailItem
                icon={<BadgeInfo size={18} />}
                label="Số giấy tờ"
                value={document.documentNumber}
              />

              <DetailItem
                icon={<CalendarDays size={18} />}
                label="Ngày cấp"
                value={formatDate(document.issueDate)}
              />

              <DetailItem
                icon={<CalendarDays size={18} />}
                label="Ngày hết hạn"
                value={formatDate(document.expiryDate)}
              />

              <DetailItem
                icon={<MapPin size={18} />}
                label="Nơi cấp"
                value={document.issuePlace}
              />

              {document.licenseClass && (
                <DetailItem
                  icon={<Award size={18} />}
                  label="Hạng bằng"
                  value={document.licenseClass}
                />
              )}

              {document.healthResult && (
                <DetailItem
                  icon={<Activity size={18} />}
                  label="Kết quả khám"
                  value={document.healthResult}
                />
              )}

              {document.remainingDays !== null &&
                document.remainingDays !== undefined && (
                  <DetailItem
                    icon={<Clock size={18} />}
                    label="Thời hạn còn lại"
                    value={formatRemainingDays(document.remainingDays)}
                  />
                )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DetailItem({ icon, label, value }) {
  return (
    <div className="driver-document-detail-item">
      <div className="driver-document-detail-icon">{icon}</div>

      <div>
        <span>{label}</span>
        <strong>{value || "Chưa cập nhật"}</strong>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  if (status === "Hết hạn") {
    return <span className="self-status expired">Hết hạn</span>;
  }

  if (status === "Sắp hết hạn") {
    return <span className="self-status expiring">Sắp hết hạn</span>;
  }

  return <span className="self-status valid">Còn hạn</span>;
}

function getDocumentImageUrl(doc) {
  const imageUrl = doc.imageUrl || doc.image || doc.hinhAnh || "";

  if (!imageUrl) return "";

  if (imageUrl.startsWith("http://") || imageUrl.startsWith("https://")) {
    return imageUrl;
  }

  return `${API_BASE_URL}${imageUrl.startsWith("/") ? imageUrl : `/${imageUrl}`}`;
}

function formatRemainingDays(days) {
  const number = Number(days);

  if (number < 0) {
    return `Quá ${Math.abs(number)} ngày`;
  }

  return `Còn ${number} ngày`;
}

function formatInputDate(dateString) {
  if (!dateString) return "";

  return new Date(dateString).toISOString().slice(0, 10);
}

function formatDate(dateString) {
  if (!dateString) return "Chưa cập nhật";

  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return "Chưa cập nhật";
  }

  return date.toLocaleDateString("vi-VN");
}

export default DriverDocuments;