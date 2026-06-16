import { useEffect, useState } from "react";
import {
  CalendarDays,
  IdCard,
  Mail,
  MapPin,
  Pencil,
  Phone,
  User,
  VenusAndMars,
  X,
} from "lucide-react";
import { getCurrentUserApi, updateCurrentUserApi } from "../../services/authService";
import "./Profile.css";

const emptyForm = {
  id: "",
  fullName: "",
  birthDate: "",
  gender: "Nam",
  phone: "",
  email: "",
  address: "",
};

function ManagerProfile() {
  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const data = await getCurrentUserApi();
      const normalized = {
        ...data,
        birthDate: formatInputDate(data.birthDate),
      };

      setProfile(normalized);
      localStorage.setItem("user", JSON.stringify(normalized));
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "Không thể tải thông tin cá nhân");
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = () => {
    setFormData({
      id: profile?.id || "",
      fullName: profile?.fullName || "",
      birthDate: profile?.birthDate || "",
      gender: profile?.gender || "Nam",
      phone: profile?.phone || "",
      email: profile?.email || "",
      address: profile?.address || "",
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
      const result = await updateCurrentUserApi({
        fullName: formData.fullName.trim(),
        birthDate: formData.birthDate || null,
        gender: formData.gender,
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        address: formData.address.trim(),
      });

      const updatedUser = {
        ...result.user,
        birthDate: formatInputDate(result.user?.birthDate),
      };

      setProfile(updatedUser);
      localStorage.setItem("user", JSON.stringify(updatedUser));
      window.dispatchEvent(new Event("storage"));
      alert("Cập nhật thông tin cá nhân thành công");
      closeEditModal();
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "Cập nhật thông tin cá nhân thất bại");
    }
  };

  if (loading) {
    return <div className="profile-empty-card">Đang tải thông tin cá nhân...</div>;
  }

  if (!profile) {
    return <div className="profile-empty-card">Không tìm thấy thông tin cá nhân.</div>;
  }

  return (
    <div className="profile-page">
      <div className="profile-header-row">
        <div>
          <h1>Thông tin cá nhân</h1>
          <p>Xem và cập nhật thông tin cá nhân của nhân viên quản lý</p>
        </div>

        <button className="primary-button" onClick={openEditModal}>
          <Pencil size={18} />
          Chỉnh sửa
        </button>
      </div>

      <div className="profile-layout">
        <section className="profile-summary-card">
          <div className="profile-cover">
            <div className="profile-avatar-large">
              {profile.fullName?.charAt(0)?.toUpperCase() || "N"}
            </div>
          </div>

          <div className="profile-summary-body">
            <h2>{profile.fullName || "Chưa cập nhật"}</h2>
            <span className="profile-role-pill">Nhân viên quản lý</span>

            <div className="profile-contact-list">
              <ProfileSmallItem icon={<Phone size={18} />} label="Số điện thoại" value={profile.phone} />
              <ProfileSmallItem icon={<Mail size={18} />} label="Email" value={profile.email} />
              <ProfileSmallItem icon={<MapPin size={18} />} label="Địa chỉ" value={profile.address} />
            </div>
          </div>
        </section>

        <section className="profile-detail-card">
          <div className="profile-card-title">
            <div className="profile-card-title-icon">
              <User size={22} />
            </div>

            <div>
              <h2>Thông tin hồ sơ</h2>
              <p>Các thông tin định danh và liên hệ của nhân viên</p>
            </div>
          </div>

          <div className="profile-info-grid">
            <ProfileInfoItem icon={<IdCard size={19} />} label="Mã nhân viên" value={profile.id} />
            <ProfileInfoItem icon={<User size={19} />} label="Họ và tên" value={profile.fullName} />
            <ProfileInfoItem icon={<CalendarDays size={19} />} label="Ngày sinh" value={formatDate(profile.birthDate)} />
            <ProfileInfoItem icon={<VenusAndMars size={19} />} label="Giới tính" value={profile.gender} />
            <ProfileInfoItem icon={<Phone size={19} />} label="Số điện thoại" value={profile.phone} />
            <ProfileInfoItem icon={<Mail size={19} />} label="Email" value={profile.email} />
            <ProfileInfoItem icon={<MapPin size={19} />} label="Địa chỉ" value={profile.address} wide />
          </div>
        </section>
      </div>

      {isEditOpen && (
        <EditProfileModal
          formData={formData}
          onChange={handleChange}
          onSubmit={handleSubmit}
          onClose={closeEditModal}
        />
      )}
    </div>
  );
}

function ProfileSmallItem({ icon, label, value }) {
  return (
    <div className="profile-contact-item">
      <div className="profile-contact-icon">{icon}</div>
      <div>
        <span>{label}</span>
        <strong>{value || "Chưa cập nhật"}</strong>
      </div>
    </div>
  );
}

function ProfileInfoItem({ icon, label, value, wide }) {
  return (
    <div className={`profile-info-item ${wide ? "wide" : ""}`}>
      <div className="profile-info-icon">{icon}</div>
      <div>
        <span>{label}</span>
        <strong>{value || "Chưa cập nhật"}</strong>
      </div>
    </div>
  );
}

function EditProfileModal({ formData, onChange, onSubmit, onClose }) {
  return (
    <div className="modal-overlay">
      <div className="admin-modal">
        <button className="modal-close" onClick={onClose}>
          <X size={22} />
        </button>

        <div className="modal-header">
          <h2>Chỉnh sửa thông tin cá nhân</h2>
          <p>Cập nhật thông tin nhân viên quản lý</p>
        </div>

        <form className="profile-form" onSubmit={onSubmit}>
          <div>
            <label>Mã nhân viên</label>
            <input name="id" value={formData.id} disabled />
          </div>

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
            <label>Số điện thoại</label>
            <input name="phone" value={formData.phone} onChange={onChange} placeholder="VD: 0901234567" />
          </div>

          <div>
            <label>Email</label>
            <input type="email" name="email" value={formData.email} onChange={onChange} placeholder="Nhập email" />
          </div>

          <div className="profile-form-full">
            <label>Địa chỉ</label>
            <textarea name="address" value={formData.address} onChange={onChange} placeholder="Nhập địa chỉ" />
          </div>

          <div className="profile-form-actions">
            <button type="button" className="secondary-button" onClick={onClose}>Hủy bỏ</button>
            <button type="submit" className="primary-button">Lưu thông tin</button>
          </div>
        </form>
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

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
}

function isValidVietnamPhone(value) {
  return /^(0|\+84)(3|5|7|8|9)[0-9]{8}$/.test(String(value || "").trim());
}

export default ManagerProfile;
