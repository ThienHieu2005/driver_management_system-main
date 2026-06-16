// src/pages/Alerts/Alerts.jsx
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  FileText,
  Search,
  ShieldAlert,
  Clock,
} from "lucide-react";
import { getAlertsApi } from "../../services/alertService";
import "./Alerts.css";

function Alerts() {
  const [activeTab, setActiveTab] = useState("ALL");
  const [keyword, setKeyword] = useState("");
  const [alertDocuments, setAlertDocuments] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchAlerts();
  }, []);

  const fetchAlerts = async () => {
    try {
      setLoading(true);

      const response = await getAlertsApi();

      const data = response.data || [];

      setAlertDocuments(
        data
          .map((doc) => ({
            ...doc,
            expiryDate: formatInputDate(doc.expiryDate),
            issueDate: formatInputDate(doc.issueDate),
            remainingDays:
              doc.remainingDays !== null && doc.remainingDays !== undefined
                ? Number(doc.remainingDays)
                : getRemainingDays(doc.expiryDate),
          }))
          .sort((a, b) => a.remainingDays - b.remainingDays)
      );
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "Không thể tải danh sách cảnh báo");
    } finally {
      setLoading(false);
    }
  };

  const expiredDocuments = alertDocuments.filter(
    (doc) => doc.status === "Hết hạn"
  );

  const expiringDocuments = alertDocuments.filter(
    (doc) => doc.status === "Sắp hết hạn"
  );

  const filteredDocuments = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLowerCase();

    return alertDocuments.filter((doc) => {
      const matchTab =
        activeTab === "ALL" ||
        (activeTab === "EXPIRED" && doc.status === "Hết hạn") ||
        (activeTab === "EXPIRING" && doc.status === "Sắp hết hạn");

      const matchKeyword =
        !normalizedKeyword ||
        doc.driverName?.toLowerCase().includes(normalizedKeyword) ||
        doc.typeName?.toLowerCase().includes(normalizedKeyword) ||
        doc.documentNumber?.toLowerCase().includes(normalizedKeyword);

      return matchTab && matchKeyword;
    });
  }, [alertDocuments, activeTab, keyword]);

  return (
    <div className="alerts-page">
      <div className="alerts-header">
        <div>
          <h1>Cảnh báo</h1>
          <p>Giám sát bằng lái và giấy khám sức khỏe của tài xế</p>
        </div>
      </div>

      <div className="alerts-stat-grid">
        <div className="alerts-stat-card danger">
          <div>
            <p>Đã hết hạn</p>
            <h2>{expiredDocuments.length}</h2>
            <span>Cần xử lý ngay</span>
          </div>

          <div className="alerts-stat-icon danger">
            <ShieldAlert size={32} />
          </div>
        </div>

        <div className="alerts-stat-card warning">
          <div>
            <p>Sắp hết hạn</p>
            <h2>{expiringDocuments.length}</h2>
            <span>Cần gia hạn sớm</span>
          </div>

          <div className="alerts-stat-icon warning">
            <CalendarDays size={32} />
          </div>
        </div>
      </div>

      <div className="alerts-toolbar">
        <div className="alert-tabs">
          <button
            className={activeTab === "ALL" ? "active" : ""}
            onClick={() => setActiveTab("ALL")}
          >
            Tất cả ({alertDocuments.length})
          </button>

          <button
            className={activeTab === "EXPIRED" ? "active" : ""}
            onClick={() => setActiveTab("EXPIRED")}
          >
            Hết hạn ({expiredDocuments.length})
          </button>

          <button
            className={activeTab === "EXPIRING" ? "active" : ""}
            onClick={() => setActiveTab("EXPIRING")}
          >
            Sắp hết hạn ({expiringDocuments.length})
          </button>
        </div>

        <div className="alerts-search-box">
          <Search size={20} />
          <input
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="Tìm theo tên tài xế, loại giấy tờ hoặc số giấy tờ..."
          />
        </div>
      </div>

      <div className="alerts-list">
        {loading && (
          <div className="alerts-empty">
            <Clock size={28} />
            <h3>Đang tải cảnh báo...</h3>
            <p>Vui lòng chờ trong giây lát.</p>
          </div>
        )}

        {!loading &&
          filteredDocuments.map((doc) => (
            <AlertCard key={doc.id} document={doc} />
          ))}

        {!loading && filteredDocuments.length === 0 && (
          <div className="alerts-empty">
            <FileText size={28} />
            <h3>Không có cảnh báo phù hợp</h3>
            <p>Không tìm thấy bằng lái hoặc giấy khám sức khỏe cần chú ý.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function AlertCard({ document }) {
  const isExpired = document.status === "Hết hạn";

  return (
    <div className={`alert-card ${isExpired ? "expired" : "expiring"}`}>
      <div className="alert-card-top">
        <div className="alert-title">
          <div className="alert-document-icon">
            {isExpired ? <AlertTriangle size={22} /> : <Clock size={22} />}
          </div>

          <div>
            <h2>{document.typeName}</h2>
            <p>{document.driverName}</p>
          </div>
        </div>

        <span
          className={isExpired ? "alert-badge expired" : "alert-badge expiring"}
        >
          {isExpired ? "Đã hết hạn" : "Sắp hết hạn"}
        </span>
      </div>

      <div className="alert-info-grid">
        <div>
          <span>Tài xế</span>
          <strong>{document.driverName}</strong>
        </div>

        <div>
          <span>Số giấy tờ</span>
          <strong>{document.documentNumber}</strong>
        </div>

        <div>
          <span>Ngày hết hạn</span>
          <strong>{formatDate(document.expiryDate)}</strong>
        </div>

        <div>
          <span>Tình trạng</span>
          <strong>
            {formatRemainingDays(document.remainingDays, isExpired)}
          </strong>
        </div>
      </div>

      <div className="alert-note">
        {isExpired
          ? "Giấy tờ đã hết hạn. Cần yêu cầu tài xế bổ sung hoặc gia hạn ngay."
          : "Giấy tờ sắp hết hạn. Nên nhắc tài xế chuẩn bị gia hạn sớm."}
      </div>
    </div>
  );
}

function formatRemainingDays(remainingDays, isExpired) {
  if (remainingDays === null || remainingDays === undefined) {
    return "Chưa cập nhật";
  }

  if (isExpired) {
    return `Quá ${Math.abs(remainingDays)} ngày`;
  }

  return `Còn ${remainingDays} ngày`;
}

function getRemainingDays(expiryDate) {
  if (!expiryDate) return null;

  const today = new Date();
  const expiry = new Date(expiryDate);

  today.setHours(0, 0, 0, 0);
  expiry.setHours(0, 0, 0, 0);

  const diffTime = expiry.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

function formatInputDate(dateString) {
  if (!dateString) return "";

  return new Date(dateString).toISOString().slice(0, 10);
}

function formatDate(dateString) {
  if (!dateString) return "Chưa cập nhật";

  const date = new Date(dateString);

  return date.toLocaleDateString("vi-VN");
}

export default Alerts;