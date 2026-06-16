// src/pages/Driver/DriverNotifications.jsx
import { useEffect, useState } from "react";
import { Bell, CheckCircle } from "lucide-react";
import { getMyNotificationsApi } from "../../services/meService";
import "./Driver.css";

function DriverNotifications() {
  const user = JSON.parse(localStorage.getItem("user"));
  const driverId = user?.driverId;

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    localStorage.setItem("driverNotificationsViewed", "true");
    window.dispatchEvent(new Event("driver-notifications-updated"));

    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    if (!driverId) return;

    try {
      setLoading(true);

      const data = await getMyNotificationsApi(driverId);

      setNotifications(
        data.map((item) => ({
          ...item,
          notificationDate: formatInputDate(item.notificationDate),
        }))
      );
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "Không thể tải thông báo");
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
        <h1>Thông báo</h1>
        <p>Các thông báo liên quan đến hồ sơ pháp lý của bạn</p>
      </div>

      <div className="notification-list">
        {loading && (
          <div className="notification-card warning">
            <div className="notification-icon">
              <Bell size={26} />
            </div>

            <div>
              <h2>Đang tải thông báo...</h2>
              <p>Vui lòng chờ trong giây lát.</p>
            </div>
          </div>
        )}

        {!loading &&
          notifications.map((item) => (
            <div key={item.id} className="notification-card warning">
              <div className="notification-icon">
                <Bell size={26} />
              </div>

              <div>
                <h2>Thông báo pháp lý</h2>
                <p>{item.content}</p>
                <span>Ngày thông báo: {formatDate(item.notificationDate)}</span>
              </div>
            </div>
          ))}

        {!loading && notifications.length === 0 && (
          <div className="notification-card success">
            <div className="notification-icon">
              <CheckCircle size={26} />
            </div>

            <div>
              <h2>Không có thông báo</h2>
              <p>Hiện tại bạn chưa có thông báo pháp lý nào cần xử lý.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function formatInputDate(dateString) {
  if (!dateString) return "";

  return new Date(dateString).toISOString().slice(0, 10);
}

function formatDate(dateString) {
  if (!dateString) return "Chưa cập nhật";

  return new Date(dateString).toLocaleDateString("vi-VN");
}

export default DriverNotifications;