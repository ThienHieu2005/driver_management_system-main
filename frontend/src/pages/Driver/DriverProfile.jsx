// src/pages/Driver/DriverProfile.jsx
import { useEffect, useState } from "react";
import {
  User,
  Phone,
  MapPin,
  Mail,
  CalendarDays,
  BadgeCheck,
  IdCard,
  VenusAndMars,
  ShieldCheck,
  Pencil,
  X,
} from "lucide-react";
import { getMyProfileApi, updateMyProfileApi } from "../../services/meService";
import "./Driver.css";

const emptyForm = {
  fullName: "",
  birthDate: "",
  gender: "Nam",
  identityNumber: "",
  phone: "",
  email: "",
  address: "",
};

function DriverProfile() {
  const user = JSON.parse(localStorage.getItem("user"));
  const driverId = user?.driverId;

  const [driver, setDriver] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    if (!driverId) return;

    try {
      setLoading(true);

      const data = await getMyProfileApi(driverId);

      setDriver({
        ...data,
        birthDate: formatInputDate(data.birthDate),
        createdAt: formatInputDate(data.createdAt),
      });
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "Không thể tải thông tin cá nhân");
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = () => {
    setFormData({
      fullName: driver?.fullName || "",
      birthDate: driver?.birthDate || "",
      gender: driver?.gender || "Nam",
      identityNumber: driver?.identityNumber || "",
      phone: driver?.phone || "",
      email: driver?.email || "",
      address: driver?.address || "",
    });
    setIsEditOpen(true);
  };

  const closeEditModal = () => {
    setIsEditOpen(false);
    setFormData(emptyForm);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!formData.fullName.trim()) {
      alert("Vui lòng nhập họ và tên");
      return;
    }

    if (!formData.identityNumber.trim()) {
      alert("Vui lòng nhập số CCCD");
      return;
    }

    if (!isValidCccd(formData.identityNumber)) {
      alert("CCCD phải gồm đúng 12 chữ số");
      return;
    }

    if (!formData.email.trim()) {
      alert("Vui lòng nhập email");
      return;
    }

    if (!isValidEmail(formData.email)) {
      alert("Email không đúng định dạng");
      return;
    }

    if (formData.phone && !isValidVietnamPhone(formData.phone)) {
      alert("Số điện thoại không đúng định dạng Việt Nam");
      return;
    }

    try {
      await updateMyProfileApi(driverId, {
        fullName: formData.fullName.trim(),
        birthDate: formData.birthDate || null,
        gender: formData.gender,
        identityNumber: formData.identityNumber.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        address: formData.address.trim(),
      });

      const currentUser = JSON.parse(localStorage.getItem("user") || "null");
      if (currentUser) {
        localStorage.setItem(
          "user",
          JSON.stringify({
            ...currentUser,
            fullName: formData.fullName.trim(),
            email: formData.email.trim(),
          })
        );
      }

      alert("Cập nhật thông tin cá nhân thành công");
      closeEditModal();
      fetchProfile();
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "Cập nhật thông tin cá nhân thất bại");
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

  if (loading) {
    return (
      <div className="driver-self-page">
        <div className="driver-empty-card">Đang tải thông tin cá nhân...</div>
      </div>
    );
  }

  if (!driver) {
    return (
      <div className="driver-self-page">
        <div className="driver-empty-card">Không tìm thấy hồ sơ tài xế.</div>
      </div>
    );
  }

  return (
    <div className="driver-self-page">
      <div className="driver-self-header driver-header-actions">
        <div>
          <h1>Thông tin cá nhân</h1>
          <p>Xem và cập nhật thông tin hồ sơ cá nhân của tài xế</p>
        </div>

        <button className="primary-button" onClick={openEditModal}>
          <Pencil size={18} />
          Chỉnh sửa
        </button>
      </div>

      <div className="driver-profile-layout">
        <section className="driver-profile-summary-card">
          <div className="driver-profile-cover">
            <div className="driver-profile-avatar">
              {driver.fullName?.charAt(0)?.toUpperCase() || "T"}
            </div>
          </div>

          <div className="driver-profile-main">
            <h2>{driver.fullName || "Chưa cập nhật"}</h2>

            <div className="driver-profile-id">
              <IdCard size={18} />
              <span>Mã tài xế: {driver.id || "Chưa cập nhật"}</span>
            </div>

            <span className={`driver-profile-status ${getStatusClass(driver.status)}`}>
              <ShieldCheck size={16} />
              {formatStatus(driver.status)}
            </span>
          </div>

          <div className="driver-profile-contact-list">
            <SmallContactItem
              icon={<Phone size={18} />}
              label="Số điện thoại"
              value={driver.phone}
            />

            <SmallContactItem
              icon={<Mail size={18} />}
              label="Email"
              value={driver.email}
            />

            <SmallContactItem
              icon={<MapPin size={18} />}
              label="Địa chỉ"
              value={driver.address}
            />
          </div>
        </section>

        <section className="driver-profile-detail-card">
          <div className="driver-card-title">
            <div className="driver-card-title-icon">
              <User size={22} />
            </div>

            <div>
              <h2>Thông tin hồ sơ</h2>
              <p>Các thông tin định danh và liên hệ của tài xế</p>
            </div>
          </div>

          <div className="driver-detail-grid">
            <ProfileField
              icon={<User size={19} />}
              label="Họ tên"
              value={driver.fullName}
            />

            <ProfileField
              icon={<CalendarDays size={19} />}
              label="Ngày sinh"
              value={formatDate(driver.birthDate)}
            />

            <ProfileField
              icon={<VenusAndMars size={19} />}
              label="Giới tính"
              value={driver.gender}
            />

            <ProfileField
              icon={<BadgeCheck size={19} />}
              label="Số CCCD/CMND"
              value={driver.identityNumber}
            />

            <ProfileField
              icon={<Phone size={19} />}
              label="Số điện thoại"
              value={driver.phone}
            />

            <ProfileField
              icon={<Mail size={19} />}
              label="Email"
              value={driver.email}
            />

            <ProfileField
              icon={<MapPin size={19} />}
              label="Địa chỉ"
              value={driver.address}
              wide
            />
          </div>
        </section>
      </div>

      {isEditOpen && (
        <EditDriverProfileModal
          formData={formData}
          onChange={handleChange}
          onSubmit={handleSubmit}
          onClose={closeEditModal}
        />
      )}
    </div>
  );
}

function SmallContactItem({ icon, label, value }) {
  return (
    <div className="driver-small-contact-item">
      <div className="driver-small-contact-icon">{icon}</div>

      <div>
        <span>{label}</span>
        <strong>{value || "Chưa cập nhật"}</strong>
      </div>
    </div>
  );
}

function ProfileField({ icon, label, value, wide }) {
  return (
    <div className={`driver-profile-field ${wide ? "wide" : ""}`}>
      <div className="driver-profile-field-icon">{icon}</div>

      <div>
        <span>{label}</span>
        <strong>{value || "Chưa cập nhật"}</strong>
      </div>
    </div>
  );
}

function EditDriverProfileModal({ formData, onChange, onSubmit, onClose }) {
  return (
    <div className="modal-overlay">
      <div className="driver-profile-edit-modal">
        <button className="modal-close" onClick={onClose}>
          <X size={22} />
        </button>

        <div className="modal-header">
          <h2>Chỉnh sửa thông tin cá nhân</h2>
          <p>Tài xế có thể tự cập nhật thông tin liên hệ và định danh cá nhân</p>
        </div>

        <form className="driver-profile-edit-form" onSubmit={onSubmit}>
          <div>
            <label>Họ và tên</label>
            <input name="fullName" value={formData.fullName} onChange={onChange} placeholder="Nhập họ và tên" />
          </div>

          <div>
            <label>Ngày sinh</label>
            <input type="date" name="birthDate" value={formData.birthDate} onChange={onChange} />
          </div>

          <div>
            <label>Giới tính</label>
            <select name="gender" value={formData.gender} onChange={onChange}>
              <option>Nam</option>
              <option>Nữ</option>
            </select>
          </div>

          <div>
            <label>Số CCCD/CMND</label>
            <input name="identityNumber" value={formData.identityNumber} onChange={onChange} placeholder="Nhập số CCCD gồm 12 chữ số" />
          </div>

          <div>
            <label>Số điện thoại</label>
            <input name="phone" value={formData.phone} onChange={onChange} placeholder="VD: 0901234567" />
          </div>

          <div>
            <label>Email</label>
            <input type="email" name="email" value={formData.email} onChange={onChange} placeholder="Nhập email" />
          </div>

          <div className="driver-edit-form-full">
            <label>Địa chỉ</label>
            <textarea name="address" value={formData.address} onChange={onChange} placeholder="Nhập địa chỉ" />
          </div>

          <div className="driver-edit-actions">
            <button type="button" className="secondary-button" onClick={onClose}>Hủy bỏ</button>
            <button type="submit" className="primary-button">Lưu thông tin</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function getStatusClass(status) {
  if (status === "Đang hoạt động" || status === "ACTIVE") return "active";
  if (status === "Tạm ngưng" || status === "PAUSED") return "paused";
  return "active";
}

function formatStatus(status) {
  if (status === "ACTIVE") return "Đang hoạt động";
  if (status === "PAUSED") return "Tạm ngưng";
  return status || "Chưa cập nhật";
}

function formatInputDate(dateString) {
  if (!dateString) return "";

  return new Date(dateString).toISOString().slice(0, 10);
}

function formatDate(dateString) {
  if (!dateString) return "Chưa cập nhật";

  return new Date(dateString).toLocaleDateString("vi-VN");
}

function isValidCccd(value) {
  return /^\d{12}$/.test(String(value || "").trim());
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
}

function isValidVietnamPhone(value) {
  return /^(0|\+84)(3|5|7|8|9)[0-9]{8}$/.test(String(value || "").trim());
}

export default DriverProfile;
