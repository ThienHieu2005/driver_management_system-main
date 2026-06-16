// src/pages/Dashboard/Dashboard.jsx
import { useEffect, useState } from "react";
import { Users, CheckCircle, AlertTriangle, FileWarning } from "lucide-react";
import { getOverviewReportApi } from "../../services/reportService";
import { getAlertsApi } from "../../services/alertService";
import "./Dashboard.css";

function Dashboard() {
  const [stats, setStats] = useState({
    totalDrivers: 0,
    activeDrivers: 0,
    totalDocuments: 0,
    validDocuments: 0,
    expiringDocuments: 0,
    expiredDocuments: 0,
  });

  const [warningDocuments, setWarningDocuments] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      const [reportData, alertData] = await Promise.all([
        getOverviewReportApi(),
        getAlertsApi(),
      ]);

      setStats(reportData.stats || {});

      const alerts = alertData.data || [];

      setWarningDocuments(
        alerts.map((doc) => ({
          ...doc,
          issueDate: formatInputDate(doc.issueDate),
          expiryDate: formatInputDate(doc.expiryDate),
        }))
      );
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "Không thể tải dữ liệu tổng quan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <h1>Tổng quan</h1>
        <p>Thống kê tổng hợp về tài xế và hồ sơ pháp lý</p>
      </div>

      {loading && (
        <div className="attention-card">
          <h2>Đang tải dữ liệu tổng quan...</h2>
        </div>
      )}

      {!loading && (
        <>
          <div className="stat-grid">
            <div className="stat-card">
              <div>
                <p>Tổng số tài xế</p>
                <h2>{stats.totalDrivers || 0}</h2>
                <span>{stats.activeDrivers || 0} đang hoạt động</span>
              </div>

              <div className="stat-icon blue">
                <Users size={30} />
              </div>
            </div>

            <div className="stat-card">
              <div>
                <p>Giấy tờ còn hạn</p>
                <h2>{stats.validDocuments || 0}</h2>
                <span>{stats.totalDocuments || 0} tổng số</span>
              </div>

              <div className="stat-icon green">
                <CheckCircle size={30} />
              </div>
            </div>

            <div className="stat-card">
              <div>
                <p>Sắp hết hạn</p>
                <h2>{stats.expiringDocuments || 0}</h2>
                <span>Cần gia hạn sớm</span>
              </div>

              <div className="stat-icon yellow">
                <AlertTriangle size={30} />
              </div>
            </div>

            <div className="stat-card">
              <div>
                <p>Đã hết hạn</p>
                <h2>{stats.expiredDocuments || 0}</h2>
                <span>Cần xử lý ngay</span>
              </div>

              <div className="stat-icon red">
                <FileWarning size={30} />
              </div>
            </div>
          </div>

          <div className="attention-card">
            <h2>Giấy tờ cần chú ý</h2>

            <div className="attention-list">
              {warningDocuments.map((doc) => (
                <div className="attention-item" key={doc.id}>
                  <div>
                    <div className="driver-line">
                      <h3>{doc.driverName}</h3>
                      <span
                        className={
                          doc.status === "Hết hạn"
                            ? "status-badge expired"
                            : "status-badge expiring"
                        }
                      >
                        {doc.status}
                      </span>
                    </div>

                    <p>{doc.typeName}</p>
                  </div>

                  <div className="document-info">
                    <strong>{doc.documentNumber}</strong>
                    <span>Hết hạn: {formatDate(doc.expiryDate)}</span>
                  </div>
                </div>
              ))}

              {warningDocuments.length === 0 && (
                <div className="dashboard-empty">
                  Hiện tại không có giấy tờ nào cần cảnh báo.
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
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

export default Dashboard;