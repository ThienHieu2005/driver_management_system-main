// src/components/Sidebar.jsx
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  FileText,
  Award,
  Bell,
  BarChart3,
  LogOut,
  User,
  ShieldCheck,
  Eye,
  EyeOff,
  KeyRound,
  X,
} from "lucide-react";

import { getAlertsApi } from "../services/alertService";
import { getMyNotificationsApi } from "../services/meService";
import {
  getCurrentUserApi,
  changePasswordApi,
} from "../services/authService";

import "./Sidebar.css";

function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();

  const user = JSON.parse(localStorage.getItem("user") || "null");

  const [alertCount, setAlertCount] = useState(0);
  const [driverNotificationCount, setDriverNotificationCount] = useState(0);

  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [accountInfo, setAccountInfo] = useState(user);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    fetchAlertCount();
    fetchDriverNotificationCount();
  }, [user?.role, user?.driverId, location.pathname]);

  useEffect(() => {
    if (!user || user.role !== "MANAGER") return;

    const refreshAlertCount = () => {
      fetchAlertCount();
    };

    const timer = setInterval(refreshAlertCount, 10000);

    window.addEventListener("focus", refreshAlertCount);
    window.addEventListener("alerts-updated", refreshAlertCount);

    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refreshAlertCount);
      window.removeEventListener("alerts-updated", refreshAlertCount);
    };
  }, [user?.role]);

  useEffect(() => {
    if (!user || user.role !== "DRIVER" || !user.driverId) return;

    const refreshDriverNotificationCount = () => {
      fetchDriverNotificationCount();
    };

    const timer = setInterval(refreshDriverNotificationCount, 10000);

    window.addEventListener("focus", refreshDriverNotificationCount);
    window.addEventListener(
      "driver-notifications-updated",
      refreshDriverNotificationCount
    );

    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refreshDriverNotificationCount);
      window.removeEventListener(
        "driver-notifications-updated",
        refreshDriverNotificationCount
      );
    };
  }, [user?.role, user?.driverId]);

  const fetchAlertCount = async () => {
    try {
      if (!user || user.role !== "MANAGER") {
        setAlertCount(0);
        return;
      }

      const alertsData = await getAlertsApi();

      const total = alertsData?.total || 0;
      const viewed = localStorage.getItem("alertsViewed");

      if (viewed === "true") {
        setAlertCount(0);
      } else {
        setAlertCount(total);
      }
    } catch (error) {
      console.error("Lỗi tải số lượng cảnh báo:", error);
      setAlertCount(0);
    }
  };

  const fetchDriverNotificationCount = async () => {
    try {
      if (!user || user.role !== "DRIVER" || !user.driverId) {
        setDriverNotificationCount(0);
        return;
      }

      const notificationsData = await getMyNotificationsApi(user.driverId);

      const viewed = localStorage.getItem("driverNotificationsViewed");

      if (viewed === "true") {
        setDriverNotificationCount(0);
      } else {
        setDriverNotificationCount(notificationsData?.length || 0);
      }
    } catch (error) {
      console.error("Lỗi tải số lượng thông báo tài xế:", error);
      setDriverNotificationCount(0);
    }
  };

  const openAccountModal = async () => {
    try {
      const data = await getCurrentUserApi();

      setAccountInfo(data);
      localStorage.setItem("user", JSON.stringify(data));

      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      setShowPassword(false);
      setIsAccountModalOpen(true);
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "Không thể tải thông tin tài khoản");
    }
  };

  const closeAccountModal = () => {
    setIsAccountModalOpen(false);
    setPasswordForm({
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });
    setShowPassword(false);
  };

  const handlePasswordChange = (event) => {
    const { name, value } = event.target;

    setPasswordForm({
      ...passwordForm,
      [name]: value,
    });
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();

    if (!passwordForm.currentPassword.trim()) {
      alert("Vui lòng nhập mật khẩu hiện tại");
      return;
    }

    if (!passwordForm.newPassword.trim()) {
      alert("Vui lòng nhập mật khẩu mới");
      return;
    }

    if (!passwordForm.confirmPassword.trim()) {
      alert("Vui lòng nhập xác nhận mật khẩu mới");
      return;
    }

    try {
      setChangingPassword(true);

      await changePasswordApi(passwordForm);

      alert("Đổi mật khẩu thành công. Vui lòng đăng nhập lại.");

      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("alertsViewed");
      localStorage.removeItem("driverNotificationsViewed");

      navigate("/login");
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "Đổi mật khẩu thất bại");
    } finally {
      setChangingPassword(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("alertsViewed");
    localStorage.removeItem("driverNotificationsViewed");

    navigate("/login");
  };

  const handleMenuClick = (item) => {
    if (item.path === "/alerts") {
      localStorage.setItem("alertsViewed", "true");
      setAlertCount(0);
    }

    if (item.path === "/driver/notifications") {
      localStorage.setItem("driverNotificationsViewed", "true");
      setDriverNotificationCount(0);
    }

    navigate(item.path);
  };

  const managerMenu = [
    {
      title: "Tổng quan",
      path: "/dashboard",
      icon: LayoutDashboard,
    },
    {
      title: "Thông tin cá nhân",
      path: "/profile",
      icon: User,
    },
    {
      title: "Quản lý tài xế",
      path: "/drivers",
      icon: Users,
    },
    {
      title: "Hồ sơ pháp lý",
      path: "/documents",
      icon: FileText,
    },
    {
      title: "Khen thưởng - Kỷ luật",
      path: "/events",
      icon: Award,
    },
    {
      title: "Cảnh báo",
      path: "/alerts",
      icon: Bell,
      badge: alertCount,
    },
    {
      title: "Báo cáo - Thống kê",
      path: "/reports",
      icon: BarChart3,
    },
  ];

  const adminMenu = [
    {
      title: "Quản lý tài khoản",
      path: "/admin/users",
      icon: ShieldCheck,
    },
  ];

  const driverMenu = [
    {
      title: "Thông tin cá nhân",
      path: "/driver/profile",
      icon: User,
    },
    {
      title: "Giấy tờ của tôi",
      path: "/driver/documents",
      icon: FileText,
    },
    {
      title: "Thông báo",
      path: "/driver/notifications",
      icon: Bell,
      badge: driverNotificationCount,
    },
    {
      title: "Khen thưởng - Kỷ luật",
      path: "/driver/events",
      icon: Award,
    },
  ];

  let menuItems = managerMenu;
  let roleLabel = "Nhân viên quản lý";
  let systemName = "Quản lý Tài xế";

  if (user?.role === "ADMIN") {
    menuItems = adminMenu;
    roleLabel = "Quản trị viên";
    systemName = "Quản trị hệ thống";
  }

  if (user?.role === "DRIVER") {
    menuItems = driverMenu;
    roleLabel = "Tài xế";
    systemName = "Hồ sơ Tài xế";
  }

  const accountModal = isAccountModalOpen
    ? createPortal(
      <div className="account-modal-overlay">
        <div className="account-modal">
          <button
            type="button"
            className="account-modal-close"
            onClick={closeAccountModal}
          >
            <X size={22} />
          </button>

          <div className="account-modal-header">
            <div className="account-large-avatar">
              {accountInfo?.fullName?.charAt(0)?.toUpperCase() || "U"}
            </div>

            <div>
              <h2>Thông tin tài khoản</h2>
              <p>Xem thông tin tài khoản và đổi mật khẩu đăng nhập</p>
            </div>
          </div>

          <div className="account-info-box">
            <div>
              <span>Mã người dùng</span>
              <strong>{accountInfo?.id || "Chưa cập nhật"}</strong>
            </div>

            <div>
              <span>Email</span>
              <strong>{accountInfo?.email || "Chưa cập nhật"}</strong>
            </div>

            <div>
              <span>Vai trò</span>
              <strong>{formatAccountRole(accountInfo?.role)}</strong>
            </div>

            <div>
              <span>Trạng thái</span>
              <strong>
                {accountInfo?.status === "ACTIVE" ? "Hoạt động" : "Bị khóa"}
              </strong>
            </div>
          </div>

          <form className="change-password-form" onSubmit={handleChangePassword}>
            <h3>
              <KeyRound size={20} />
              Đổi mật khẩu
            </h3>

            <div>
              <label>Mật khẩu hiện tại</label>
              <input
                type={showPassword ? "text" : "password"}
                name="currentPassword"
                value={passwordForm.currentPassword}
                onChange={handlePasswordChange}
                placeholder="Nhập mật khẩu hiện tại"
              />
            </div>

            <div>
              <label>Mật khẩu mới</label>
              <input
                type={showPassword ? "text" : "password"}
                name="newPassword"
                value={passwordForm.newPassword}
                onChange={handlePasswordChange}
                placeholder="Nhập mật khẩu mới"
              />
            </div>

            <div>
              <label>Xác nhận mật khẩu mới</label>
              <input
                type={showPassword ? "text" : "password"}
                name="confirmPassword"
                value={passwordForm.confirmPassword}
                onChange={handlePasswordChange}
                placeholder="Nhập lại mật khẩu mới"
              />
            </div>

            <button
              type="button"
              className="show-password-button"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              {showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            </button>

            <div className="account-modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={closeAccountModal}
              >
                Đóng
              </button>

              <button
                type="submit"
                className="primary-button"
                disabled={changingPassword}
              >
                {changingPassword ? "Đang đổi..." : "Đổi mật khẩu"}
              </button>
            </div>
          </form>
        </div>
      </div>,
      document.body
    )
    : null;

  return (
    <>
      <aside className="sidebar">
        <div>
          <div className="sidebar-header">
            <h2>{systemName}</h2>
            <p>Hệ thống quản lý hồ sơ</p>
          </div>

          <nav className="sidebar-menu">
            {menuItems.map((item) => {
              const isActive = location.pathname === item.path;
              const Icon = item.icon;

              return (
                <button
                  key={item.path}
                  className={`sidebar-item ${isActive ? "active" : ""}`}
                  onClick={() => handleMenuClick(item)}
                >
                  <Icon size={22} />

                  <span className="sidebar-title">{item.title}</span>

                  {item.badge > 0 && (
                    <span className="sidebar-badge">{item.badge}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-user">
          <button
            type="button"
            className="user-info user-info-button"
            onClick={openAccountModal}
          >
            <div className="user-avatar">
              {user?.fullName?.charAt(0)?.toUpperCase() || "U"}
            </div>

            <div className="user-text">
              <h4>{roleLabel}</h4>
              <p>{user?.email}</p>
            </div>
          </button>

          <button className="logout-button" onClick={handleLogout}>
            <LogOut size={18} />
            Đăng xuất
          </button>
        </div>
      </aside>

      {accountModal}
    </>
  );
}

function formatAccountRole(role) {
  if (role === "ADMIN") return "Quản trị viên";
  if (role === "MANAGER") return "Nhân viên quản lý";
  if (role === "DRIVER") return "Tài xế";
  return "Người dùng";
}

export default Sidebar;