// src/pages/Drivers/Drivers.jsx
import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Phone,
  CalendarDays,
  Pencil,
  Trash2,
  X,
  User,
  FileText,
  MapPin,
  Mail,
  BadgeInfo,
  Upload,
} from "lucide-react";

import {
  getDriversApi,
  createDriverApi,
  updateDriverApi,
  deleteDriverApi,
} from "../../services/driverService";
import { getDocumentsApi } from "../../services/documentService";
import "./Drivers.css";

const emptyForm = {
  id: "",
  userId: "",
  fullName: "",
  birthDate: "",
  gender: "Nam",
  identityNumber: "",
  address: "",
  phone: "",
  email: "",
  licenseNumber: "",
  licenseIssueDate: "",
  licenseExpiryDate: "",
  licenseIssuePlace: "",
  licenseClass: "",
  healthDocumentNumber: "",
  healthIssueDate: "",
  healthExpiryDate: "",
  healthIssuePlace: "",
  healthResult: "Đủ sức khỏe",
  licenseImageFile: null,
  healthImageFile: null,
  createdAt: "",
};

function Drivers() {
  const [drivers, setDrivers] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);

  const [searchKeyword, setSearchKeyword] = useState("");
  const [modalType, setModalType] = useState(null);
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [formData, setFormData] = useState(emptyForm);

  useEffect(() => {
    fetchDrivers();
  }, []);

  const fetchDrivers = async () => {
    try {
      setLoading(true);

      let driversData = [];
      let documentsData = [];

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

      setDocuments(
        documentsData.map((doc) => ({
          ...doc,
          issueDate: formatInputDate(doc.issueDate),
          expiryDate: formatInputDate(doc.expiryDate),
        }))
      );

      setDrivers(
        driversData.map((driver) => ({
          ...driver,
          birthDate: formatInputDate(driver.birthDate),
          createdAt: formatInputDate(driver.createdAt),
          email:
            driver.email ||
            removeVietnameseTones(driver.fullName || "")
              .replaceAll(" ", "")
              .toLowerCase() + "@email.com",
          licenseNumber:
            driver.licenseNumber || getMainLicenseNumber(driver.id, documentsData),
        }))
      );
    } catch (error) {
      console.error("Lỗi không xác định khi tải trang tài xế:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredDrivers = useMemo(() => {
    const keyword = searchKeyword.trim().toLowerCase();

    if (!keyword) return drivers;

    return drivers.filter((driver) => {
      return (
        driver.fullName?.toLowerCase().includes(keyword) ||
        driver.phone?.toLowerCase().includes(keyword) ||
        driver.email?.toLowerCase().includes(keyword) ||
        driver.licenseNumber?.toLowerCase().includes(keyword)
      );
    });
  }, [drivers, searchKeyword]);

  const openAddModal = () => {
    setFormData({
      ...emptyForm,
      id: createNextDriverId(drivers),
      createdAt: getTodayInputDate(),
    });

    setSelectedDriver(null);
    setModalType("ADD");
  };

  const openEditModal = (driver) => {
    setSelectedDriver(driver);

    const licenseDocument = getDriverDocument(driver.id, documents, "BANG_LAI");
    const healthDocument = getDriverDocument(
      driver.id,
      documents,
      "GIAY_KHAM_SUC_KHOE"
    );

    setFormData({
      id: driver.id || "",
      userId: driver.userId || "",
      fullName: driver.fullName || "",
      birthDate: driver.birthDate || "",
      gender: driver.gender || "Nam",
      identityNumber: driver.identityNumber || "",
      address: driver.address || "",
      phone: driver.phone || "",
      email: driver.email || "",
      licenseNumber: driver.licenseNumber || licenseDocument?.documentNumber || "",
      licenseIssueDate: licenseDocument?.issueDate || "",
      licenseExpiryDate: licenseDocument?.expiryDate || "",
      licenseIssuePlace: licenseDocument?.issuePlace || "",
      licenseClass: licenseDocument?.licenseClass || "",
      healthDocumentNumber: healthDocument?.documentNumber || "",
      healthIssueDate: healthDocument?.issueDate || "",
      healthExpiryDate: healthDocument?.expiryDate || "",
      healthIssuePlace: healthDocument?.issuePlace || "",
      healthResult: healthDocument?.healthResult || "Đủ sức khỏe",
      licenseImageFile: null,
      healthImageFile: null,
      createdAt: driver.createdAt || "",
    });

    setModalType("EDIT");
  };

  const openDetailModal = (driver) => {
    setSelectedDriver(driver);
    setModalType("DETAIL");
  };

  const openDeleteModal = (driver) => {
    setSelectedDriver(driver);
    setModalType("DELETE");
  };

  const closeModal = () => {
    setModalType(null);
    setSelectedDriver(null);
    setFormData(emptyForm);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleFileChange = (event) => {
    const { name, files } = event.target;
    const file = files?.[0] || null;

    setFormData({
      ...formData,
      [name]: file,
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!formData.id.trim()) {
      alert("Vui lòng nhập mã tài xế");
      return;
    }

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

    if (!formData.phone.trim()) {
      alert("Vui lòng nhập số điện thoại");
      return;
    }

    if (!isValidVietnamPhone(formData.phone)) {
      alert("Số điện thoại không đúng định dạng Việt Nam");
      return;
    }

    if (!formData.licenseNumber.trim()) {
      alert("Vui lòng nhập số bằng lái");
      return;
    }

    if (!isValidLicenseNumber(formData.licenseNumber)) {
      alert("Số bằng lái chỉ nên gồm chữ, số hoặc dấu gạch ngang");
      return;
    }

    if (!formData.healthDocumentNumber.trim()) {
      alert("Vui lòng nhập số giấy khám sức khỏe");
      return;
    }

    if (!formData.licenseIssueDate || !formData.licenseExpiryDate) {
      alert("Vui lòng nhập ngày cấp và ngày hết hạn của bằng lái");
      return;
    }

    if (!isExpiryAfterIssue(formData.licenseIssueDate, formData.licenseExpiryDate)) {
      alert("Ngày hết hạn bằng lái phải sau ngày cấp");
      return;
    }

    if (!formData.healthIssueDate || !formData.healthExpiryDate) {
      alert("Vui lòng nhập ngày cấp và ngày hết hạn của giấy khám sức khỏe");
      return;
    }

    if (!isExpiryAfterIssue(formData.healthIssueDate, formData.healthExpiryDate)) {
      alert("Ngày hết hạn giấy khám sức khỏe phải sau ngày cấp");
      return;
    }

    if (modalType === "ADD" && !formData.licenseImageFile) {
      alert("Vui lòng chọn ảnh bằng lái");
      return;
    }

    if (modalType === "ADD" && !formData.healthImageFile) {
      alert("Vui lòng chọn ảnh giấy khám sức khỏe");
      return;
    }

    try {
      const payload = new FormData();

      payload.append("id", formData.id.trim());
      payload.append("userId", formData.userId || "");
      payload.append("fullName", formData.fullName.trim());
      payload.append("birthDate", formData.birthDate || "");
      payload.append("gender", formData.gender);
      payload.append("identityNumber", formData.identityNumber.trim());
      payload.append("address", formData.address.trim());
      payload.append("phone", formData.phone.trim());
      payload.append("email", formData.email.trim());
      payload.append("licenseNumber", formData.licenseNumber.trim());
      payload.append("licenseIssueDate", formData.licenseIssueDate || "");
      payload.append("licenseExpiryDate", formData.licenseExpiryDate || "");
      payload.append("licenseIssuePlace", formData.licenseIssuePlace.trim());
      payload.append("licenseClass", formData.licenseClass.trim());
      payload.append("healthDocumentNumber", formData.healthDocumentNumber.trim());
      payload.append("healthIssueDate", formData.healthIssueDate || "");
      payload.append("healthExpiryDate", formData.healthExpiryDate || "");
      payload.append("healthIssuePlace", formData.healthIssuePlace.trim());
      payload.append("healthResult", formData.healthResult.trim());
      payload.append("createdAt", formData.createdAt || "");

      if (formData.licenseImageFile) {
        payload.append("licenseImage", formData.licenseImageFile);
      }

      if (formData.healthImageFile) {
        payload.append("healthImage", formData.healthImageFile);
      }

      if (modalType === "ADD") {
        await createDriverApi(payload);
        alert("Thêm tài xế thành công");
      }

      if (modalType === "EDIT") {
        await updateDriverApi(selectedDriver.id, payload);
        alert("Cập nhật tài xế thành công");
      }

      closeModal();
      fetchDrivers();
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "Lưu thông tin tài xế thất bại");
    }
  };

  const handleDelete = async () => {
  try {
    await deleteDriverApi(selectedDriver.id);

    alert("Xóa tài xế thành công");

    closeModal();
    fetchDrivers();
  } catch (error) {
    console.error(error);
    alert(error.response?.data?.message || "Xóa tài xế thất bại");
  }
};

  return (
    <div className="drivers-page">
      <div className="drivers-header">
        <div>
          <h1>Quản lý Tài xế</h1>
          <p>Danh sách và thông tin chi tiết của {drivers.length} tài xế</p>
        </div>

        <button className="primary-button" onClick={openAddModal}>
          <Plus size={18} />
          Thêm tài xế
        </button>
      </div>

      <div className="driver-toolbar">
        <div className="search-box">
          <Search size={22} />
          <input
            value={searchKeyword}
            onChange={(event) => setSearchKeyword(event.target.value)}
            placeholder="Tìm kiếm theo tên, số bằng lái, email hoặc số điện thoại..."
          />
        </div>
      </div>

      <div className="driver-table-card">
        <table className="driver-table">
          <thead>
            <tr>
              <th>Tài xế</th>
              <th>Số bằng lái</th>
              <th>Liên hệ</th>
              <th>Ngày tham gia</th>
              <th>Trạng thái</th>
              <th className="text-right">Thao tác</th>
            </tr>
          </thead>

          <tbody>
            {loading && (
              <tr>
                <td colSpan="6">
                  <div className="empty-state">Đang tải danh sách tài xế...</div>
                </td>
              </tr>
            )}

            {!loading &&
              filteredDrivers.map((driver) => {

                return (
                  <tr key={driver.id}>
                    <td>
                      <button
                        className="driver-profile-button"
                        onClick={() => openDetailModal(driver)}
                      >
                        <div className="driver-avatar">
                          {getAvatarLetter(driver.fullName)}
                        </div>

                        <div>
                          <strong>{driver.fullName}</strong>
                          <span>{driver.email}</span>
                        </div>
                      </button>
                    </td>

                    <td>{driver.licenseNumber || "Chưa có"}</td>

                    <td>
                      <div className="table-icon-text">
                        <Phone size={17} />
                        {driver.phone || "Chưa cập nhật"}
                      </div>
                    </td>

                    <td>
                      <div className="table-icon-text">
                        <CalendarDays size={17} />
                        {formatDate(driver.createdAt)}
                      </div>
                    </td>

                    <td>
                      <StatusBadge status={driver.status} />
                    </td>

                    <td>
                      <div className="table-actions">
                        <button
                          className="icon-button"
                          title="Sửa"
                          onClick={() => openEditModal(driver)}
                        >
                          <Pencil size={19} />
                        </button>

                        <button
                          className="icon-button delete"
                          title="Xóa"
                          onClick={() => openDeleteModal(driver)}
                        >
                          <Trash2 size={19} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

            {!loading && filteredDrivers.length === 0 && (
              <tr>
                <td colSpan="6">
                  <div className="empty-state">
                    Không tìm thấy tài xế phù hợp.
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {(modalType === "ADD" || modalType === "EDIT") && (
        <DriverFormModal
          title={
            modalType === "ADD"
              ? "Thêm tài xế mới"
              : "Chỉnh sửa thông tin tài xế"
          }
          subtitle={
            modalType === "ADD"
              ? "Nhập thông tin chi tiết của tài xế mới"
              : "Cập nhật thông tin chi tiết của tài xế"
          }
          mode={modalType}
          formData={formData}
          onChange={handleChange}
          onFileChange={handleFileChange}
          onSubmit={handleSubmit}
          onClose={closeModal}
        />
      )}

      {modalType === "DETAIL" && selectedDriver && (
        <DriverDetailModal
          driver={selectedDriver}
          documents={documents}
          onClose={closeModal}
        />
      )}

      {modalType === "DELETE" && selectedDriver && (
        <ConfirmDeleteModal
          driver={selectedDriver}
          onClose={closeModal}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}

function DriverFormModal({
  title,
  subtitle,
  mode,
  formData,
  onChange,
  onFileChange,
  onSubmit,
  onClose,
}) {
  return (
    <div className="modal-overlay">
      <div className="driver-modal form-modal">
        <button className="modal-close" onClick={onClose}>
          <X size={22} />
        </button>

        <div className="modal-header">
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>

        <form onSubmit={onSubmit} className="driver-form">
          <div className="form-full">
            <label>
              Họ và tên <span>*</span>
            </label>
            <input
              name="fullName"
              value={formData.fullName}
              onChange={onChange}
              placeholder="Nhập họ và tên đầy đủ"
            />
          </div>

          <div>
            <label>Ngày sinh</label>
            <input
              name="birthDate"
              type="date"
              value={formData.birthDate}
              onChange={onChange}
            />
          </div>

          <div>
            <label>Giới tính</label>
            <select name="gender" value={formData.gender} onChange={onChange}>
              <option>Nam</option>
              <option>Nữ</option>
            </select>
          </div>

          <div>
            <label>
              Số CCCD <span>*</span>
            </label>
            <input
              name="identityNumber"
              value={formData.identityNumber}
              onChange={onChange}
              placeholder="Nhập số CCCD gồm 12 chữ số"
            />
          </div>

          <div>
            <label>
              Email <span>*</span>
            </label>
            <input
              name="email"
              value={formData.email}
              onChange={onChange}
              placeholder="Nhập email"
            />
          </div>

          <div>
            <label>
              Số điện thoại <span>*</span>
            </label>
            <input
              name="phone"
              value={formData.phone}
              onChange={onChange}
              placeholder="VD: 0901234567"
            />
          </div>

          <div className="form-section-title form-full">Thông tin bằng lái</div>

          <div>
            <label>
              Số bằng lái <span>*</span>
            </label>
            <input
              name="licenseNumber"
              value={formData.licenseNumber}
              onChange={onChange}
              placeholder="VD: B2-1234567"
            />
          </div>

          <div>
            <label>Hạng bằng</label>
            <input
              name="licenseClass"
              value={formData.licenseClass}
              onChange={onChange}
              placeholder="VD: B2, C, D"
            />
          </div>

          <div>
            <label>
              Ngày cấp bằng lái <span>*</span>
            </label>
            <input
              name="licenseIssueDate"
              type="date"
              value={formData.licenseIssueDate}
              onChange={onChange}
            />
          </div>

          <div>
            <label>
              Ngày hết hạn bằng lái <span>*</span>
            </label>
            <input
              name="licenseExpiryDate"
              type="date"
              value={formData.licenseExpiryDate}
              onChange={onChange}
            />
          </div>

          <div className="form-full">
            <label>Nơi cấp bằng lái</label>
            <input
              name="licenseIssuePlace"
              value={formData.licenseIssuePlace}
              onChange={onChange}
              placeholder="VD: Sở GTVT TP.HCM"
            />
          </div>

          <div className="form-section-title form-full">
            Thông tin giấy khám sức khỏe
          </div>

          <div>
            <label>
              Số giấy khám sức khỏe <span>*</span>
            </label>
            <input
              name="healthDocumentNumber"
              value={formData.healthDocumentNumber}
              onChange={onChange}
              placeholder="VD: Y-001234"
            />
          </div>

          <div>
            <label>Kết quả khám</label>
            <input
              name="healthResult"
              value={formData.healthResult}
              onChange={onChange}
              placeholder="VD: Đủ sức khỏe"
            />
          </div>

          <div>
            <label>
              Ngày cấp giấy khám <span>*</span>
            </label>
            <input
              name="healthIssueDate"
              type="date"
              value={formData.healthIssueDate}
              onChange={onChange}
            />
          </div>

          <div>
            <label>
              Ngày hết hạn giấy khám <span>*</span>
            </label>
            <input
              name="healthExpiryDate"
              type="date"
              value={formData.healthExpiryDate}
              onChange={onChange}
            />
          </div>

          <div className="form-full">
            <label>Nơi cấp giấy khám</label>
            <input
              name="healthIssuePlace"
              value={formData.healthIssuePlace}
              onChange={onChange}
              placeholder="VD: Bệnh viện Quận 1"
            />
          </div>

          <div className="form-full">
            <label>Địa chỉ</label>
            <textarea
              name="address"
              value={formData.address}
              onChange={onChange}
              placeholder="Nhập địa chỉ đầy đủ"
            />
          </div>

          <div>
            <label>
              Mã tài xế <span>*</span>
            </label>
            <input
              name="id"
              value={formData.id}
              onChange={onChange}
              placeholder="VD: TX001"
              disabled={Boolean(formData.userId) && formData.id}
            />
          </div>

          <div>
            <label>Ngày tham gia</label>
            <input
              name="createdAt"
              type="date"
              value={formData.createdAt}
              onChange={onChange}
            />
          </div>

          <div className="form-full driver-upload-grid">
            <DocumentUploadBox
              label={`Ảnh bằng lái ${mode === "ADD" ? "*" : ""}`}
              name="licenseImageFile"
              file={formData.licenseImageFile}
              onFileChange={onFileChange}
            />

            <DocumentUploadBox
              label={`Ảnh giấy khám sức khỏe ${mode === "ADD" ? "*" : ""}`}
              name="healthImageFile"
              file={formData.healthImageFile}
              onFileChange={onFileChange}
            />
          </div>

          <div className="form-actions">
            <button type="button" className="secondary-button" onClick={onClose}>
              Hủy bỏ
            </button>

            <button type="submit" className="primary-button">
              Lưu thông tin
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DocumentUploadBox({ label, name, file, onFileChange }) {
  return (
    <div>
      <label>{label}</label>
      <label className="driver-upload-box">
        <Upload size={22} />
        <div>
          <strong>{file ? file.name : "Chọn hình ảnh"}</strong>
          <p>Hỗ trợ ảnh JPG, PNG, JPEG</p>
        </div>
        <input
          type="file"
          name={name}
          accept="image/*"
          onChange={onFileChange}
          hidden
        />
      </label>
    </div>
  );
}

function DriverDetailModal({ driver, documents, onClose }) {
  const driverDocuments = documents.filter((doc) => doc.driverId === driver.id);

  return (
    <div className="modal-overlay">
      <div className="driver-modal detail-modal">
        <button className="modal-close" onClick={onClose}>
          <X size={22} />
        </button>

        <div className="modal-header">
          <h2>Thông tin chi tiết tài xế</h2>
          <p>Toàn bộ thông tin và hồ sơ của tài xế</p>
        </div>

        <div className="driver-hero">
          <div className="driver-avatar large">
            {getAvatarLetter(driver.fullName)}
          </div>

          <div className="driver-hero-info">
            <h2>{driver.fullName}</h2>
            <p>{driver.licenseNumber || "Chưa có số bằng lái"}</p>
            <StatusBadge status={driver.status} />
          </div>
        </div>

        <section className="detail-section">
          <h3>
            <User size={22} />
            Thông tin cá nhân
          </h3>

          <div className="detail-grid">
            <InfoItem label="Mã tài xế" value={driver.id} />
            <InfoItem label="Ngày sinh" value={formatDate(driver.birthDate)} />
            <InfoItem label="Giới tính" value={driver.gender} />
            <InfoItem label="Số CCCD" value={driver.identityNumber} />
            <InfoItem
              label="Số bằng lái"
              value={driver.licenseNumber || "Chưa có"}
            />
            <InfoItem label="Ngày tham gia" value={formatDate(driver.createdAt)} />
          </div>
        </section>

        <section className="detail-section">
          <h3>
            <Phone size={22} />
            Thông tin liên hệ
          </h3>

          <div className="contact-box">
            <InfoItem
              icon={<Phone size={18} />}
              label="Số điện thoại"
              value={driver.phone}
            />
            <InfoItem icon={<Mail size={18} />} label="Email" value={driver.email} />
            <InfoItem
              icon={<MapPin size={18} />}
              label="Địa chỉ"
              value={driver.address}
              full
            />
          </div>
        </section>

        <section className="detail-section">
          <h3>
            <FileText size={22} />
            Giấy tờ pháp lý
          </h3>

          <div className="document-list">
            {driverDocuments.map((doc) => (
              <div className="document-card" key={doc.id}>
                <div className="document-card-title">
                  <h4>{doc.typeName}</h4>
                  <DocumentSingleBadge status={doc.status} />
                </div>

                <div className="document-card-grid">
                  <p>
                    Số giấy tờ: <strong>{doc.documentNumber}</strong>
                  </p>
                  <p>
                    Ngày cấp: <strong>{formatDate(doc.issueDate)}</strong>
                  </p>
                  <p>
                    Ngày hết hạn: <strong>{formatDate(doc.expiryDate)}</strong>
                  </p>
                  <p>
                    Nơi cấp:{" "}
                    <strong>{doc.issuePlace || "Chưa cập nhật"}</strong>
                  </p>
                  {doc.type === "BANG_LAI" && (
                    <p>
                      Hạng bằng: {" "}
                      <strong>{doc.licenseClass || "Chưa cập nhật"}</strong>
                    </p>
                  )}
                  {doc.type === "GIAY_KHAM_SUC_KHOE" && (
                    <p>
                      Kết quả khám: {" "}
                      <strong>{doc.healthResult || "Chưa cập nhật"}</strong>
                    </p>
                  )}
                </div>
              </div>
            ))}

            {driverDocuments.length === 0 && (
              <div className="empty-documents">
                <BadgeInfo size={20} />
                Chưa có giấy tờ pháp lý cho tài xế này.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function ConfirmDeleteModal({ driver, onClose, onDelete }) {
  return (
    <div className="modal-overlay">
      <div className="delete-modal">
        <h2>Xác nhận xóa tài xế</h2>

        <p>
          Bạn có chắc chắn muốn xóa tài xế <strong>{driver.fullName}</strong>?
          Hành động này sẽ xóa cả tài khoản đăng nhập tài xế, giấy tờ pháp lý, thông báo và sự kiện liên quan. Không thể hoàn tác.
        </p>

        <div className="delete-actions">
          <button className="secondary-button" onClick={onClose}>
            Hủy bỏ
          </button>

          <button className="danger-button" onClick={onDelete}>
            Xóa tài xế
          </button>
        </div>
      </div>
    </div>
  );
}

function InfoItem({ label, value, icon, full }) {
  return (
    <div className={full ? "info-item full" : "info-item"}>
      <span>{label}</span>
      <strong>
        {icon}
        {value || "Chưa cập nhật"}
      </strong>
    </div>
  );
}

function StatusBadge({ status }) {
  const className =
    status === "Tạm ngưng" ? "status-pill paused" : "status-pill active";

  return <span className={className}>{status || "Đang hoạt động"}</span>;
}

function DocumentSingleBadge({ status }) {
  if (status === "Hết hạn") {
    return <span className="doc-badge danger">Hết hạn</span>;
  }

  if (status === "Sắp hết hạn") {
    return <span className="doc-badge warning">Sắp hết hạn</span>;
  }

  return <span className="doc-badge success">Còn hạn</span>;
}

function getDriverDocument(driverId, documents, type) {
  return documents.find((doc) => doc.driverId === driverId && doc.type === type);
}

function getMainLicenseNumber(driverId, documents) {
  const license = getDriverDocument(driverId, documents, "BANG_LAI");

  return license?.documentNumber || "";
}

function getAvatarLetter(fullName) {
  return fullName?.trim()?.charAt(0)?.toUpperCase() || "T";
}

function createNextDriverId(drivers) {
  const maxNumber = drivers.reduce((max, driver) => {
    const number = Number(String(driver.id || "").replace("TX", ""));
    return number > max ? number : max;
  }, 0);

  return `TX${String(maxNumber + 1).padStart(3, "0")}`;
}

function getTodayInputDate() {
  return new Date().toISOString().slice(0, 10);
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

function removeVietnameseTones(str) {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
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

function isValidLicenseNumber(value) {
  return /^[A-Z0-9-]{5,30}$/i.test(String(value || "").trim());
}

function isExpiryAfterIssue(issueDate, expiryDate) {
  if (!issueDate || !expiryDate) return false;

  const issue = new Date(issueDate);
  const expiry = new Date(expiryDate);

  if (Number.isNaN(issue.getTime()) || Number.isNaN(expiry.getTime())) {
    return false;
  }

  return expiry > issue;
}

export default Drivers;