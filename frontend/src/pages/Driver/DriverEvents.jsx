// src/pages/Driver/DriverEvents.jsx
import { useEffect, useState } from "react";
import { Award } from "lucide-react";
import { getMyEventsApi } from "../../services/meService";
import "./Driver.css";

function DriverEvents() {
  const user = JSON.parse(localStorage.getItem("user"));
  const driverId = user?.driverId;

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    if (!driverId) return;

    try {
      setLoading(true);

      const data = await getMyEventsApi(driverId);

      setEvents(
        data.map((event) => ({
          ...event,
          appliedDate: formatInputDate(event.appliedDate),
        }))
      );
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "Không thể tải khen thưởng - kỷ luật");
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
        <h1>Khen thưởng - Kỷ luật</h1>
        <p>Lịch sử khen thưởng và kỷ luật của bạn</p>
      </div>

      <div className="driver-event-list">
        {loading && (
          <div className="driver-empty-card">
            Đang tải lịch sử khen thưởng - kỷ luật...
          </div>
        )}

        {!loading &&
          events.map((event) => (
            <div className="driver-event-card" key={event.id}>
              <div className="driver-event-icon">
                <Award size={26} />
              </div>

              <div className="driver-event-content">
                <div className="driver-event-title">
                  <h2>{event.form}</h2>
                  <EventBadge type={event.type} />
                </div>

                <p>{event.reason || "Chưa cập nhật lý do"}</p>

                <span>Ngày áp dụng: {formatDate(event.appliedDate)}</span>
                
              </div>
            </div>
          ))}

        {!loading && events.length === 0 && (
          <div className="driver-empty-card">
            Chưa có lịch sử khen thưởng hoặc kỷ luật.
          </div>
        )}
      </div>
    </div>
  );
}

function EventBadge({ type }) {
  if (type === "KHEN_THUONG") {
    return <span className="driver-event-badge reward">Khen thưởng</span>;
  }

  return <span className="driver-event-badge discipline">Kỷ luật</span>;
}

function formatInputDate(dateString) {
  if (!dateString) return "";

  return new Date(dateString).toISOString().slice(0, 10);
}

function formatDate(dateString) {
  if (!dateString) return "Chưa cập nhật";

  return new Date(dateString).toLocaleDateString("vi-VN");
}

export default DriverEvents;