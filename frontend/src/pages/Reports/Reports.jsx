// src/pages/Reports/Reports.jsx
import { useEffect, useMemo, useState } from "react";
import { Column, Pie } from "@ant-design/charts";
import {
  Download,
  FileSpreadsheet,
  X,
  Users,
  FileText,
  AlertTriangle,
  Award,
  BarChart3,
  PieChart,
} from "lucide-react";
import * as XLSX from "xlsx";
import { getOverviewReportApi } from "../../services/reportService";
import { getDriversApi } from "../../services/driverService";
import { getDocumentsApi } from "../../services/documentService";
import { getEventsApi } from "../../services/eventService";
import "./Reports.css";

function Reports() {
  const [activeTab, setActiveTab] = useState("OVERVIEW");
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [reportStats, setReportStats] = useState({
    totalDrivers: 0,
    activeDrivers: 0,
    pausedDrivers: 0,

    totalDocuments: 0,
    validDocuments: 0,
    expiringDocuments: 0,
    expiredDocuments: 0,
    licenseDocuments: 0,
    healthDocuments: 0,
    alertDocuments: 0,

    totalEvents: 0,
    rewards: 0,
    disciplines: 0,
  });

  const [charts, setCharts] = useState({
    driverStatus: [],
    documentStatus: [],
    documentType: [],
    eventType: [],
  });

  const [drivers, setDrivers] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [events, setEvents] = useState([]);

  const [exportRange, setExportRange] = useState({
    fromDate: "",
    toDate: "",
  });

  useEffect(() => {
    fetchReportData();
  }, []);

  const fetchReportData = async () => {
    try {
      setLoading(true);

      let overviewData = null;
      let driversData = [];
      let documentsData = [];
      let eventsData = [];

      try {
        overviewData = await getOverviewReportApi();
      } catch (error) {
        console.error("Lỗi khi lấy dữ liệu tổng quan báo cáo:", error);
      }

      try {
        driversData = await getDriversApi();
      } catch (error) {
        console.error("Lỗi khi lấy danh sách tài xế:", error);
        driversData = [];
      }

      try {
        documentsData = await getDocumentsApi();
      } catch (error) {
        console.error("Lỗi khi lấy danh sách giấy tờ:", error);
        documentsData = [];
      }

      try {
        eventsData = await getEventsApi();
      } catch (error) {
        console.error("Lỗi khi lấy danh sách khen thưởng - kỷ luật:", error);
        eventsData = [];
      }

      setReportStats(overviewData?.stats || {
        totalDrivers: driversData.length,
        activeDrivers: driversData.filter((driver) => driver.status === "Đang hoạt động").length,
        pausedDrivers: driversData.filter((driver) => driver.status === "Tạm ngưng").length,
        totalDocuments: documentsData.length,
        validDocuments: documentsData.filter((doc) => doc.status === "Còn hạn").length,
        expiringDocuments: documentsData.filter((doc) => doc.status === "Sắp hết hạn").length,
        expiredDocuments: documentsData.filter((doc) => doc.status === "Hết hạn").length,
        licenseDocuments: documentsData.filter((doc) => doc.type === "BANG_LAI").length,
        healthDocuments: documentsData.filter((doc) => doc.type === "GIAY_KHAM_SUC_KHOE").length,
        alertDocuments: documentsData.filter(
          (doc) => doc.status === "Sắp hết hạn" || doc.status === "Hết hạn"
        ).length,

        totalEvents: eventsData.length,
        rewards: eventsData.filter((event) => event.type === "KHEN_THUONG").length,
        disciplines: eventsData.filter((event) => event.type === "KY_LUAT").length,
      });

      setCharts(overviewData?.charts || {
        driverStatus: buildDriverStatusChart(driversData),
        documentStatus: buildDocumentStatusChart(documentsData),
        documentType: buildDocumentTypeChart(documentsData),
        eventType: buildEventTypeChart(eventsData),
      });

      setDrivers(
        driversData.map((driver) => ({
          ...driver,
          birthDate: toApiDate(driver.birthDate),
          createdAt: toApiDate(driver.createdAt),
        }))
      );

      setDocuments(
        documentsData.map((doc) => ({
          ...doc,
          issueDate: toApiDate(doc.issueDate),
          expiryDate: toApiDate(doc.expiryDate),
        }))
      );

      setEvents(
        eventsData.map((event) => ({
          ...event,
          appliedDate: toApiDate(event.appliedDate),
        }))
      );
    } catch (error) {
      console.error("Lỗi không xác định khi tải báo cáo:", error);
    } finally {
      setLoading(false);
    }
  };

  const driverStatusData = useMemo(() => {
    return normalizeChartData(charts.driverStatus);
  }, [charts.driverStatus]);

  const documentStatusData = useMemo(() => {
    return normalizeChartData(charts.documentStatus);
  }, [charts.documentStatus]);

  const eventTypeData = useMemo(() => {
    return normalizeChartData(charts.eventType);
  }, [charts.eventType]);

  const tabs = [
    { key: "OVERVIEW", label: "Tổng quan" },
    { key: "DRIVERS", label: "Tài xế" },
    { key: "DOCUMENTS", label: "Giấy tờ" },
    { key: "EVENTS", label: "Khen thưởng - Kỷ luật" },
  ];

  const driverStatusPieConfig = {
    data: driverStatusData,
    angleField: "value",
    colorField: "type",
    radius: 0.82,
    label: {
      text: "type",
      position: "outside",
    },
    legend: {
      color: {
        position: "bottom",
      },
    },
  };

  const driverStatusColumnConfig = {
    data: driverStatusData,
    xField: "type",
    yField: "value",
    columnWidthRatio: 0.22,
    style: {
      maxWidth: 170,
    },
    label: {
      text: "value",
      position: "top",
    },
    axis: {
      y: {
        title: "Số lượng",
      },
      x: {
        title: false,
      },
    },
  };

  const documentStatusConfig = {
    data: documentStatusData,
    xField: "type",
    yField: "value",
    columnWidthRatio: 0.22,
    style: {
      maxWidth: 170,
    },
    label: {
      text: "value",
      position: "top",
    },
    axis: {
      y: {
        title: "Số lượng",
      },
      x: {
        title: false,
      },
    },
  };

  const eventTypeConfig = {
    data: eventTypeData,
    angleField: "value",
    colorField: "type",
    radius: 0.8,
    label: {
      text: "type",
      position: "outside",
    },
    legend: {
      color: {
        position: "bottom",
      },
    },
  };

  const handleExportChange = (event) => {
    const { name, value } = event.target;

    setExportRange({
      ...exportRange,
      [name]: value,
    });
  };

  const handleExportExcel = () => {
    const workbook = XLSX.utils.book_new();

    const overviewSheet = XLSX.utils.json_to_sheet([
      {
        "Tổng tài xế": reportStats.totalDrivers,
        "Tài xế đang hoạt động": reportStats.activeDrivers,
        "Tài xế tạm ngưng": reportStats.pausedDrivers,
        "Tổng giấy tờ": reportStats.totalDocuments,
        "Giấy tờ còn hạn": reportStats.validDocuments,
        "Giấy tờ sắp hết hạn": reportStats.expiringDocuments,
        "Giấy tờ hết hạn": reportStats.expiredDocuments,
        "Bằng lái": reportStats.licenseDocuments,
        "Giấy khám sức khỏe": reportStats.healthDocuments,
        "Tổng khen thưởng": reportStats.rewards,
        "Tổng kỷ luật": reportStats.disciplines,
        "Tổng cảnh báo": reportStats.alertDocuments,
      },
    ]);

    const driversSheet = XLSX.utils.json_to_sheet(
      drivers.map((driver) => ({
        "Mã tài xế": driver.id,
        "Họ tên": driver.fullName,
        "Ngày sinh": formatDate(driver.birthDate),
        "Giới tính": driver.gender,
        "Số CCCD": driver.identityNumber,
        Email: driver.email || "",
        "Số điện thoại": driver.phone,
        "Số bằng lái": driver.licenseNumber || "",
        "Địa chỉ": driver.address,
        "Trạng thái": driver.status,
        "Ngày tạo": formatDate(driver.createdAt),
      }))
    );

    const documentsSheet = XLSX.utils.json_to_sheet(
      documents.map((doc) => ({
        "Mã giấy tờ": doc.id,
        "Mã tài xế": doc.driverId,
        "Tài xế": doc.driverName,
        "Loại giấy tờ": doc.typeName,
        "Số giấy tờ": doc.documentNumber,
        "Ngày cấp": formatDate(doc.issueDate),
        "Ngày hết hạn": formatDate(doc.expiryDate),
        "Nơi cấp": doc.issuePlace,
        "Trạng thái": doc.status,
        "Hạng bằng": doc.licenseClass || "",
        "Kết quả khám": doc.healthResult || "",
      }))
    );

    const eventsSheet = XLSX.utils.json_to_sheet(
      events.map((event) => ({
        "Mã sự kiện": event.id,
        "Mã tài xế": event.driverId,
        "Tài xế": event.driverName,
        "Loại": event.typeName,
        "Hình thức": event.form,
        "Lý do": event.reason || "",
        "Ngày áp dụng": formatDate(event.appliedDate),
      }))
    );

    XLSX.utils.book_append_sheet(workbook, overviewSheet, "Tong quan");
    XLSX.utils.book_append_sheet(workbook, driversSheet, "Tai xe");
    XLSX.utils.book_append_sheet(workbook, documentsSheet, "Giay to");
    XLSX.utils.book_append_sheet(workbook, eventsSheet, "Khen thuong ky luat");

    XLSX.writeFile(workbook, "bao-cao-quan-ly-tai-xe.xlsx");
    setIsExportModalOpen(false);
  };

  return (
    <div className="reports-page">
      <div className="reports-header">
        <div>
          <h1>Báo cáo - Thống kê</h1>
          <p>Tổng hợp và phân tích dữ liệu hệ thống</p>
        </div>

        <button
          className="primary-button"
          onClick={() => setIsExportModalOpen(true)}
        >
          <Download size={18} />
          Xuất báo cáo
        </button>
      </div>

      {loading && (
        <div className="report-section-card">
          <h2>Đang tải dữ liệu báo cáo...</h2>
        </div>
      )}

      {!loading && (
        <>
          <div className="report-tabs">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                className={activeTab === tab.key ? "active" : ""}
                onClick={() => setActiveTab(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === "OVERVIEW" && (
            <>
              <div className="report-stat-grid">
                <ReportStatCard
                  title="Tổng tài xế"
                  value={reportStats.totalDrivers}
                  subtitle={`${reportStats.activeDrivers} đang hoạt động`}
                  icon={<Users size={28} />}
                  tone="blue"
                />

                <ReportStatCard
                  title="Tổng giấy tờ"
                  value={reportStats.totalDocuments}
                  subtitle={`${getPercent(
                    reportStats.validDocuments,
                    reportStats.totalDocuments
                  )}% còn hạn`}
                  icon={<FileText size={28} />}
                  tone="green"
                />

                <ReportStatCard
                  title="Cảnh báo"
                  value={reportStats.alertDocuments}
                  subtitle={`${reportStats.expiredDocuments} hết hạn, ${reportStats.expiringDocuments} sắp hết hạn`}
                  icon={<AlertTriangle size={28} />}
                  tone="orange"
                />

                <ReportStatCard
                  title="Khen thưởng"
                  value={reportStats.rewards}
                  subtitle={`${reportStats.disciplines} kỷ luật`}
                  icon={<Award size={28} />}
                  tone="purple"
                />
              </div>

              <div className="report-chart-grid">
                <div className="report-chart-card">
                  <h2>
                    <PieChart size={22} />
                    Phân bố trạng thái tài xế
                  </h2>

                  <div className="chart-box">
                    {driverStatusData.length > 0 ? (
                      <Pie {...driverStatusPieConfig} />
                    ) : (
                      <div className="chart-empty">Chưa có dữ liệu</div>
                    )}
                  </div>
                </div>

                <div className="report-chart-card">
                  <h2>
                    <BarChart3 size={22} />
                    Phân bố trạng thái giấy tờ
                  </h2>

                  <div className="chart-box">
                    {documentStatusData.length > 0 ? (
                      <Column {...documentStatusConfig} />
                    ) : (
                      <div className="chart-empty">Chưa có dữ liệu</div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === "DRIVERS" && (
            <div className="report-section-card">
              <h2>
                <PieChart size={22} />
                Thống kê tài xế
              </h2>

              <div className="report-chart-card inner">
                <h3>Biểu đồ phân bố trạng thái tài xế</h3>

                <div className="chart-box wide">
                  {driverStatusData.length > 0 ? (
                    <Column {...driverStatusColumnConfig} />
                  ) : (
                    <div className="chart-empty">Chưa có dữ liệu</div>
                  )}
                </div>
              </div>

              <div className="table-card">
                <table className="report-table">
                  <thead>
                    <tr>
                      <th>Mã tài xế</th>
                      <th>Họ tên</th>
                      <th>Email</th>
                      <th>Số điện thoại</th>
                      <th>Số bằng lái</th>
                      <th>Trạng thái</th>
                    </tr>
                  </thead>

                  <tbody>
                    {drivers.map((driver) => (
                      <tr key={driver.id}>
                        <td>{driver.id}</td>
                        <td>
                          <strong>{driver.fullName}</strong>
                        </td>
                        <td>{driver.email || "Chưa cập nhật"}</td>
                        <td>{driver.phone}</td>
                        <td>{driver.licenseNumber || "Chưa cập nhật"}</td>
                        <td>{driver.status}</td>
                      </tr>
                    ))}

                    {drivers.length === 0 && (
                      <tr>
                        <td colSpan="6">Chưa có dữ liệu tài xế.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "DOCUMENTS" && (
            <div className="report-section-card">
              <h2>
                <BarChart3 size={22} />
                Thống kê giấy tờ pháp lý
              </h2>

              <div className="report-chart-card inner">
                <h3>Phân bố trạng thái giấy tờ</h3>

                <div className="chart-box wide">
                  {documentStatusData.length > 0 ? (
                    <Column {...documentStatusConfig} />
                  ) : (
                    <div className="chart-empty">Chưa có dữ liệu</div>
                  )}
                </div>
              </div>

              <div className="table-card">
                <table className="report-table">
                  <thead>
                    <tr>
                      <th>Tài xế</th>
                      <th>Loại giấy tờ</th>
                      <th>Số giấy tờ</th>
                      <th>Ngày hết hạn</th>
                      <th>Trạng thái</th>
                    </tr>
                  </thead>

                  <tbody>
                    {documents.map((doc) => (
                      <tr key={doc.id}>
                        <td>
                          <strong>{doc.driverName}</strong>
                        </td>
                        <td>{doc.typeName}</td>
                        <td>{doc.documentNumber}</td>
                        <td>{formatDate(doc.expiryDate)}</td>
                        <td>{doc.status}</td>
                      </tr>
                    ))}

                    {documents.length === 0 && (
                      <tr>
                        <td colSpan="5">Chưa có dữ liệu giấy tờ.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "EVENTS" && (
            <div className="report-section-card">
              <h2>
                <Award size={22} />
                Thống kê khen thưởng - kỷ luật
              </h2>

              <div className="report-chart-card inner">
                <h3>Phân bố khen thưởng và kỷ luật</h3>

                <div className="chart-box">
                  {eventTypeData.length > 0 ? (
                    <Pie {...eventTypeConfig} />
                  ) : (
                    <div className="chart-empty">Chưa có dữ liệu</div>
                  )}
                </div>
              </div>

              <div className="table-card">
                <table className="report-table">
                  <thead>
                    <tr>
                      <th>Ngày</th>
                      <th>Tài xế</th>
                      <th>Loại</th>
                      <th>Hình thức</th>
                      <th>Lý do</th>
                    </tr>
                  </thead>

                  <tbody>
                    {events.map((event) => (
                      <tr key={event.id}>
                        <td>{formatDate(event.appliedDate)}</td>
                        <td>
                          <strong>{event.driverName}</strong>
                        </td>
                        <td>{event.typeName}</td>
                        <td>{event.form}</td>
                        <td>{event.reason || "Chưa cập nhật"}</td>
                      </tr>
                    ))}

                    {events.length === 0 && (
                      <tr>
                        <td colSpan="5">
                          Chưa có dữ liệu khen thưởng - kỷ luật.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {isExportModalOpen && (
        <ExportReportModal
          exportRange={exportRange}
          onChange={handleExportChange}
          onClose={() => setIsExportModalOpen(false)}
          onExport={handleExportExcel}
        />
      )}
    </div>
  );
}

function ReportStatCard({ title, value, subtitle, icon, tone }) {
  return (
    <div className="report-stat-card">
      <div>
        <p>{title}</p>
        <h2>{value}</h2>
        <span>{subtitle}</span>
      </div>

      <div className={`report-stat-icon ${tone}`}>{icon}</div>
    </div>
  );
}

function ExportReportModal({ exportRange, onChange, onClose, onExport }) {
  return (
    <div className="modal-overlay">
      <div className="export-modal">
        <button className="modal-close" onClick={onClose}>
          <X size={22} />
        </button>

        <div className="modal-header">
          <h2>Xuất báo cáo tổng hợp</h2>
          <p>Xuất dữ liệu hệ thống ra file Excel để nộp hoặc lưu trữ</p>
        </div>

        <div className="export-format-box">
          <FileSpreadsheet size={54} />
          <h3>Excel (.xlsx)</h3>
          <p>Báo cáo tổng hợp toàn bộ dữ liệu</p>
        </div>

        <div className="export-content-box">
          <h3>Nội dung báo cáo bao gồm:</h3>
          <ul>
            <li>Danh sách và thông tin chi tiết tài xế</li>
            <li>Tình trạng giấy tờ pháp lý: Bằng lái, giấy khám sức khỏe</li>
            <li>Lịch sử khen thưởng và kỷ luật</li>
            <li>Thống kê và số liệu tổng hợp</li>
          </ul>
        </div>

        <div className="export-date-grid">
          <div>
            <label>Từ ngày</label>
            <input
              type="date"
              name="fromDate"
              value={exportRange.fromDate}
              onChange={onChange}
            />
          </div>

          <div>
            <label>Đến ngày</label>
            <input
              type="date"
              name="toDate"
              value={exportRange.toDate}
              onChange={onChange}
            />
          </div>
        </div>

        <div className="export-actions">
          <button className="secondary-button" onClick={onClose}>
            Hủy bỏ
          </button>

          <button className="success-button" onClick={onExport}>
            <Download size={18} />
            Xuất báo cáo Excel
          </button>
        </div>
      </div>
    </div>
  );
}

function buildDriverStatusChart(drivers) {
  return [
    {
      type: "Đang hoạt động",
      value: drivers.filter((driver) => driver.status === "Đang hoạt động").length,
    },
    {
      type: "Tạm ngưng",
      value: drivers.filter((driver) => driver.status === "Tạm ngưng").length,
    },
  ];
}

function buildDocumentStatusChart(documents) {
  return [
    {
      type: "Còn hạn",
      value: documents.filter((doc) => doc.status === "Còn hạn").length,
    },
    {
      type: "Sắp hết hạn",
      value: documents.filter((doc) => doc.status === "Sắp hết hạn").length,
    },
    {
      type: "Hết hạn",
      value: documents.filter((doc) => doc.status === "Hết hạn").length,
    },
  ];
}

function buildDocumentTypeChart(documents) {
  return [
    {
      type: "Bằng lái",
      value: documents.filter((doc) => doc.type === "BANG_LAI").length,
    },
    {
      type: "Giấy khám sức khỏe",
      value: documents.filter((doc) => doc.type === "GIAY_KHAM_SUC_KHOE").length,
    },
  ];
}

function buildEventTypeChart(events) {
  return [
    {
      type: "Khen thưởng",
      value: events.filter((event) => event.type === "KHEN_THUONG").length,
    },
    {
      type: "Kỷ luật",
      value: events.filter((event) => event.type === "KY_LUAT").length,
    },
  ];
}

function normalizeChartData(data) {
  if (!Array.isArray(data)) return [];

  return data
    .map((item) => ({
      type: item.type || "Không xác định",
      value: Number(item.value || 0),
    }))
    .filter((item) => item.value > 0);
}

function getPercent(value, total) {
  if (!total) return 0;

  return ((Number(value || 0) / Number(total || 0)) * 100).toFixed(1);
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
  const onlyDate = value.slice(0, 10);

  if (/^\d{4}-\d{2}-\d{2}$/.test(onlyDate)) {
    const [year, month, day] = onlyDate.split("-").map(Number);
    return new Date(year, month - 1, day);
  }

  if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
    const [day, month, year] = value.split("/").map(Number);
    return new Date(year, month - 1, day);
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export default Reports;