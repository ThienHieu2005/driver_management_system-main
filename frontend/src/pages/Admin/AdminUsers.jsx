// src/pages/Admin/AdminUsers.jsx
import { useEffect, useState } from "react";
import {
  Plus,
  Pencil,
  Lock,
  Unlock,
  X,
  BadgeInfo,
  Trash2,
  KeyRound,
  Eye,
  EyeOff,
} from "lucide-react";
import {
  getUsersApi,
  createUserApi,
  updateUserApi,
  updateUserStatusApi,
  resetUserPasswordApi,
  deleteUserApi,
} from "../../services/userService";
import "./Admin.css";

const emptyForm = {
  id: "",
  fullName: "",
  email: "",
  password: "",
  role: "MANAGER",
  status: "ACTIVE",
};

function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("ALL");

  const filteredUsers = users.filter((user) => {
    if (activeTab === "MANAGER") return user.role === "MANAGER";
    if (activeTab === "DRIVER") return user.role === "DRIVER";
    return true;
  });

  const [modalType, setModalType] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [resetPassword, setResetPassword] = useState("123456");

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const data = await getUsersApi();
      setUsers(data);
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "Không thể tải danh sách tài khoản");
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setFormData({
      ...emptyForm,
      id: createNextUserId(users),
    });

    setSelectedUser(null);
    setModalType("ADD");
  };

  const openEditModal = (user) => {
    setSelectedUser(user);

    setFormData({
      id: user.id,
      fullName: user.fullName || "",
      email: user.email || "",
      password: "",
      role: user.role || "MANAGER",
      status: user.status || "ACTIVE",
    });

    setModalType("EDIT");
  };

  const openResetPasswordModal = (user) => {
    setSelectedUser(user);
    setResetPassword("123456");
    setModalType("RESET_PASSWORD");
  };

  const openDeleteModal = (user) => {
    setSelectedUser(user);
    setModalType("DELETE");
  };

  const closeModal = () => {
    setModalType(null);
    setSelectedUser(null);
    setFormData(emptyForm);
    setResetPassword("123456");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!formData.id.trim()) {
      alert("Vui lòng nhập mã người dùng");
      return;
    }

    if (!formData.fullName.trim()) {
      alert("Vui lòng nhập họ tên");
      return;
    }

    if (!formData.email.trim()) {
      alert("Vui lòng nhập email");
      return;
    }

    if (modalType === "ADD" && !formData.password.trim()) {
      alert("Vui lòng nhập mật khẩu");
      return;
    }

    try {
      const payload = {
        id: formData.id,
        username: createUsernameFromEmail(formData.email),
        fullName: formData.fullName,
        email: formData.email,
        password: formData.password,
        role: formData.role,
        status: formData.status,
      };

      if (modalType === "ADD") {
        await createUserApi(payload);
        alert("Thêm tài khoản thành công");
      }

      if (modalType === "EDIT") {
        await updateUserApi(selectedUser.id, payload);
        alert("Cập nhật tài khoản thành công");
      }

      closeModal();
      fetchUsers();
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "Lưu tài khoản thất bại");
    }
  };

  const toggleLockUser = async (user) => {
    const nextStatus = user.status === "ACTIVE" ? "LOCKED" : "ACTIVE";

    try {
      await updateUserStatusApi(user.id, nextStatus);

      alert(
        nextStatus === "ACTIVE"
          ? "Mở khóa tài khoản thành công"
          : "Khóa tài khoản thành công"
      );

      fetchUsers();
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "Cập nhật trạng thái thất bại");
    }
  };

  const handleResetPassword = async (event) => {
    event.preventDefault();

    if (!resetPassword.trim()) {
      alert("Vui lòng nhập mật khẩu mới");
      return;
    }

    if (resetPassword.trim().length < 6) {
      alert("Mật khẩu mới phải có ít nhất 6 ký tự");
      return;
    }

    try {
      await resetUserPasswordApi(selectedUser.id, resetPassword.trim());

      alert("Đặt lại mật khẩu thành công");

      closeModal();
      fetchUsers();
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "Đặt lại mật khẩu thất bại");
    }
  };

  const handleDelete = async () => {
    try {
      await deleteUserApi(selectedUser.id);

      alert("Xóa tài khoản thành công");

      closeModal();
      fetchUsers();
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "Xóa tài khoản thất bại");
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-header-row">
        <div>
          <h1>Quản lý tài khoản</h1>
          <p>Quản lý tài khoản, khóa/mở khóa và đặt lại mật khẩu</p>
        </div>

        <button className="primary-button" onClick={openAddModal}>
          <Plus size={18} />
          Thêm tài khoản
        </button>
      </div>

      <div className="admin-summary-card">
        <div>
          <span>Tổng tài khoản</span>
          <strong>{users.length}</strong>
        </div>

        <div>
          <span>Đang hoạt động</span>
          <strong className="text-green">
            {users.filter((user) => user.status === "ACTIVE").length}
          </strong>
        </div>

        <div>
          <span>Bị khóa</span>
          <strong className="text-red">
            {users.filter((user) => user.status === "LOCKED").length}
          </strong>
        </div>
      </div>

      <div className="admin-table-card">
        <div className="admin-table-title">
          <h2>Danh sách tài khoản</h2>
          <p>Hiển thị tài khoản theo từng nhóm vai trò trong hệ thống</p>
        </div>

        <div className="admin-tabs">
          <button
            className={activeTab === "ALL" ? "active" : ""}
            onClick={() => setActiveTab("ALL")}
          >
            Tất cả ({users.length})
          </button>

          <button
            className={activeTab === "MANAGER" ? "active" : ""}
            onClick={() => setActiveTab("MANAGER")}
          >
            Nhân viên ({users.filter((user) => user.role === "MANAGER").length})
          </button>

          <button
            className={activeTab === "DRIVER" ? "active" : ""}
            onClick={() => setActiveTab("DRIVER")}
          >
            Tài xế ({users.filter((user) => user.role === "DRIVER").length})
          </button>
        </div>

        <table className="admin-table">
          <thead>
            <tr>
              <th>Người dùng</th>
              <th>Email</th>
              <th>Vai trò</th>
              <th>Trạng thái</th>
              <th className="text-right">Thao tác</th>
            </tr>
          </thead>

          <tbody>
            {loading && (
              <tr>
                <td colSpan="5">
                  <div className="admin-empty">
                    Đang tải danh sách tài khoản...
                  </div>
                </td>
              </tr>
            )}

            {!loading &&
              filteredUsers.map((user) => (
                <tr key={user.id}>
                  <td>
                    <div className="admin-user-cell">
                      <div className="admin-avatar">
                        {user.fullName?.charAt(0)?.toUpperCase() || "U"}
                      </div>

                      <div>
                        <strong>{user.fullName || "Chưa cập nhật"}</strong>
                        <span>{user.id}</span>
                      </div>
                    </div>
                  </td>

                  <td className="admin-email-cell">{user.email}</td>

                  <td>
                    <RoleBadge role={user.role} />
                  </td>

                  <td>
                    <StatusBadge status={user.status} />
                  </td>

                  <td>
                    <div className="admin-actions">
                      {user.role !== "DRIVER" && (
                        <button
                          className="icon-button"
                          onClick={() => openEditModal(user)}
                          title="Chỉnh sửa"
                        >
                          <Pencil size={18} />
                        </button>
                      )}

                      <button
                        className="icon-button warning"
                        onClick={() => openResetPasswordModal(user)}
                        title="Đặt lại mật khẩu"
                      >
                        <KeyRound size={18} />
                      </button>

                      <button
                        className={
                          user.status === "ACTIVE"
                            ? "icon-button success"
                            : "icon-button danger"
                        }
                        onClick={() => toggleLockUser(user)}
                        title={
                          user.status === "ACTIVE"
                            ? "Tài khoản đang mở - bấm để khóa"
                            : "Tài khoản đang bị khóa - bấm để mở khóa"
                        }
                      >
                        {user.status === "ACTIVE" ? (
                          <Unlock size={18} />
                        ) : (
                          <Lock size={18} />
                        )}
                      </button>

                      <button
                        className="icon-button delete"
                        onClick={() => openDeleteModal(user)}
                        title="Xóa tài khoản"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

            {!loading && filteredUsers.length === 0 && (
              <tr>
                <td colSpan="5">
                  <div className="admin-empty">
                    <BadgeInfo size={24} />
                    Chưa có tài khoản nào.
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {(modalType === "ADD" || modalType === "EDIT") && (
        <UserModal
          title={modalType === "ADD" ? "Thêm tài khoản" : "Chỉnh sửa tài khoản"}
          mode={modalType}
          formData={formData}
          onChange={handleChange}
          onSubmit={handleSubmit}
          onClose={closeModal}
        />
      )}

      {modalType === "RESET_PASSWORD" && selectedUser && (
        <ResetPasswordModal
          user={selectedUser}
          resetPassword={resetPassword}
          setResetPassword={setResetPassword}
          onSubmit={handleResetPassword}
          onClose={closeModal}
        />
      )}

      {modalType === "DELETE" && selectedUser && (
        <DeleteUserModal
          user={selectedUser}
          onClose={closeModal}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}

function UserModal({ title, mode, formData, onChange, onSubmit, onClose }) {
  const [showPassword, setShowPassword] = useState(false);
  const isDriverAccount = formData.role === "DRIVER";

  return (
    <div className="modal-overlay">
      <div className="admin-modal">
        <button className="modal-close" onClick={onClose}>
          <X size={22} />
        </button>

        <div className="modal-header">
          <h2>{title}</h2>
          <p>Nhập thông tin tài khoản và vai trò người dùng</p>
        </div>

        <form className="admin-form" onSubmit={onSubmit}>
          <div>
            <label>Mã người dùng</label>
            <input
              name="id"
              value={formData.id}
              onChange={onChange}
              placeholder="VD: ND001"
              disabled={mode === "EDIT"}
            />
          </div>

          <div>
            <label>Họ tên</label>
            <input
              name="fullName"
              value={formData.fullName}
              onChange={onChange}
              placeholder="Nhập họ tên"
            />
          </div>

          <div>
            <label>Email</label>
            <input
              name="email"
              type="email"
              value={formData.email}
              onChange={onChange}
              placeholder="Nhập email"
            />
          </div>

          <div>
            <label>
              Mật khẩu{" "}
              {mode === "EDIT" && (
                <span className="muted-text">(để trống nếu không đổi)</span>
              )}
            </label>
            <div className="admin-password-wrapper">
              <input
                name="password"
                type={showPassword ? "text" : "password"}
                value={formData.password}
                onChange={onChange}
                placeholder={
                  mode === "ADD"
                    ? "Nhập mật khẩu"
                    : "Nhập mật khẩu mới nếu muốn đổi"
                }
              />
              <button
                type="button"
                className="admin-toggle-password"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <div>
            <label>Vai trò</label>
            <select
              name="role"
              value={formData.role}
              onChange={onChange}
              disabled={mode === "ADD" || isDriverAccount}
            >
              <option value="MANAGER">Nhân viên quản lý</option>
              {isDriverAccount && <option value="DRIVER">Tài xế</option>}
            </select>
          </div>

          <div>
            <label>Trạng thái</label>
            <select name="status" value={formData.status} onChange={onChange}>
              <option value="ACTIVE">Hoạt động</option>
              <option value="LOCKED">Bị khóa</option>
            </select>
          </div>

          <div className="admin-form-actions">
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

function ResetPasswordModal({
  user,
  resetPassword,
  setResetPassword,
  onSubmit,
  onClose,
}) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="modal-overlay">
      <div className="admin-confirm-modal">
        <button className="modal-close" onClick={onClose}>
          <X size={22} />
        </button>

        <div className="modal-header">
          <h2>Đặt lại mật khẩu</h2>
          <p>
            Đặt mật khẩu mới cho tài khoản <strong>{user.fullName}</strong>
          </p>
        </div>

        <form onSubmit={onSubmit} className="reset-password-form">
          <label>Mật khẩu mới</label>
          <div className="admin-password-wrapper">
            <input
              type={showPassword ? "text" : "password"}
              value={resetPassword}
              onChange={(event) => setResetPassword(event.target.value)}
              placeholder="Nhập mật khẩu mới"
            />
            <button
              type="button"
              className="admin-toggle-password"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>

          <div className="delete-actions">
            <button type="button" className="secondary-button" onClick={onClose}>
              Hủy bỏ
            </button>

            <button type="submit" className="primary-button">
              Đặt lại mật khẩu
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DeleteUserModal({ user, onClose, onDelete }) {
  return (
    <div className="modal-overlay">
      <div className="admin-confirm-modal">
        <div className="modal-header">
          <h2>Xác nhận xóa tài khoản</h2>
          <p>
            Bạn có chắc chắn muốn xóa tài khoản{" "}
            <strong>{user.fullName}</strong> không?
          </p>
        </div>

        <div className="admin-warning-box">
          Hành động này sẽ xóa tài khoản khỏi hệ thống và không thể hoàn tác.
          Nếu đây là tài khoản tài xế, hồ sơ tài xế, giấy tờ, thông báo và sự kiện liên quan cũng sẽ bị xóa khỏi hệ thống.
        </div>

        <div className="delete-actions">
          <button className="secondary-button" onClick={onClose}>
            Hủy bỏ
          </button>

          <button className="danger-button" onClick={onDelete}>
            Xóa tài khoản
          </button>
        </div>
      </div>
    </div>
  );
}

function RoleBadge({ role }) {
  if (role === "ADMIN") {
    return <span className="role-badge admin">Admin</span>;
  }

  if (role === "MANAGER") {
    return <span className="role-badge manager">Nhân viên quản lý</span>;
  }

  return <span className="role-badge driver">Tài xế</span>;
}

function StatusBadge({ status }) {
  if (status === "ACTIVE") {
    return <span className="admin-status active">Hoạt động</span>;
  }

  return <span className="admin-status locked">Bị khóa</span>;
}

function createUsernameFromEmail(email) {
  return String(email || "")
    .split("@")[0]
    .trim()
    .toLowerCase();
}

function createNextUserId(users) {
  if (!users || users.length === 0) {
    return "ND001";
  }

  const maxNumber = users.reduce((max, user) => {
    const number = Number(String(user.id).replace("ND", ""));
    return number > max ? number : max;
  }, 0);

  return `ND${String(maxNumber + 1).padStart(3, "0")}`;
}

export default AdminUsers;