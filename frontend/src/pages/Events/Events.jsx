// src/pages/Events/Events.jsx
import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  TrendingUp,
  TrendingDown,
  ClipboardList,
  X,
  Pencil,
  Trash2,
  BadgeInfo,
} from "lucide-react";
import {
  getEventsApi,
  createEventApi,
  updateEventApi,
  deleteEventApi,
} from "../../services/eventService";
import { getDriversApi } from "../../services/driverService";
import "./Events.css";

function Events() {
  const [events, setEvents] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(false);

  const [keyword, setKeyword] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");

  const [modalType, setModalType] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);

  const [formData, setFormData] = useState({
    id: "",
    driverId: "",
    type: "KHEN_THUONG",
    form: "",
    reason: "",
    appliedDate: "",
  });

  useEffect(() => {
    fetchEvents();
    fetchDrivers();
  }, []);

  const fetchEvents = async () => {
    try {
      setLoading(true);

      const data = await getEventsApi();

      setEvents(
        data.map((event) => ({
          ...event,
          appliedDate: toApiDate(event.appliedDate),
        }))
      );
    } catch (error) {
      console.error("Lỗi khi lấy danh sách khen thưởng - kỷ luật:", error);
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchDrivers = async () => {
    try {
      const data = await getDriversApi();
      setDrivers(data);
    } catch (error) {
      console.error("Lỗi khi lấy danh sách tài xế:", error);
      setDrivers([]);
    }
  };

  const rewardEvents = events.filter((event) => event.type === "KHEN_THUONG");
  const disciplineEvents = events.filter((event) => event.type === "KY_LUAT");

  const filteredEvents = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLowerCase();

    return events.filter((event) => {
      const matchType = typeFilter === "ALL" || event.type === typeFilter;

      const matchKeyword =
        !normalizedKeyword ||
        event.driverName?.toLowerCase().includes(normalizedKeyword) ||
        event.form?.toLowerCase().includes(normalizedKeyword) ||
        event.reason?.toLowerCase().includes(normalizedKeyword);

      return matchType && matchKeyword;
    });
  }, [events, keyword, typeFilter]);

  const openAddModal = () => {
    setFormData({
      id: createNextEventId(events),
      driverId: drivers[0]?.id || "",
      type: "KHEN_THUONG",
      form: "",
      reason: "",
      appliedDate: formatDate(getTodayApiDate()),
    });

    setSelectedEvent(null);
    setModalType("ADD");
  };

  const openEditModal = (event) => {
    setSelectedEvent(event);

    setFormData({
      id: event.id,
      driverId: event.driverId,
      type: event.type,
      form: event.form || "",
      reason: event.reason || "",
      appliedDate: formatDate(event.appliedDate),
    });

    setModalType("EDIT");
  };

  const openDeleteModal = (event) => {
    setSelectedEvent(event);
    setModalType("DELETE");
  };

  const closeModal = () => {
    setModalType(null);
    setSelectedEvent(null);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleTypeChange = (type) => {
    setFormData({
      ...formData,
      type,
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!formData.id.trim()) {
      alert("Vui lòng nhập mã sự kiện");
      return;
    }

    if (!formData.driverId) {
      alert("Vui lòng chọn tài xế");
      return;
    }

    if (!formData.form.trim()) {
      alert("Vui lòng nhập hình thức");
      return;
    }

    if (!formData.appliedDate.trim()) {
      alert("Vui lòng nhập ngày áp dụng");
      return;
    }

    const appliedDate = parseDateLocal(formData.appliedDate);

    if (!appliedDate) {
      alert("Ngày áp dụng không hợp lệ. Vui lòng nhập dạng dd/mm/yyyy");
      return;
    }

    try {
      const payload = {
        id: formData.id.trim(),
        driverId: formData.driverId,
        type: formData.type,
        form: formData.form.trim(),
        reason: formData.reason.trim(),
        appliedDate: toApiDate(formData.appliedDate),
        note: "",
      };

      if (modalType === "ADD") {
        await createEventApi(payload);
        alert("Thêm khen thưởng - kỷ luật thành công");
      }

      if (modalType === "EDIT") {
        await updateEventApi(selectedEvent.id, payload);
        alert("Cập nhật khen thưởng - kỷ luật thành công");
      }

      closeModal();
      fetchEvents();
    } catch (error) {
      console.error("Lỗi khi lưu khen thưởng - kỷ luật:", error);
      alert(
        error.response?.data?.message || "Lưu khen thưởng - kỷ luật thất bại"
      );
    }
  };

  const handleDelete = async () => {
    try {
      await deleteEventApi(selectedEvent.id);

      alert("Xóa khen thưởng - kỷ luật thành công");

      closeModal();
      fetchEvents();
    } catch (error) {
      console.error("Lỗi khi xóa khen thưởng - kỷ luật:", error);
      alert(
        error.response?.data?.message || "Xóa khen thưởng - kỷ luật thất bại"
      );
    }
  };

  return (
    <div className="events-page">
      <div className="events-header">
        <div>
          <h1>Khen thưởng - Kỷ luật</h1>
          <p>Quản lý thông tin khen thưởng và kỷ luật của tài xế</p>
        </div>

        <button className="primary-button" onClick={openAddModal}>
          <Plus size={18} />
          Thêm mới
        </button>
      </div>

      <div className="event-stat-grid">
        <div className="event-stat-card">
          <div>
            <p>Tổng số hồ sơ</p>
            <h2>{events.length}</h2>
            <span>Hồ sơ</span>
          </div>

          <div className="event-stat-icon blue">
            <ClipboardList size={30} />
          </div>
        </div>

        <div className="event-stat-card">
          <div>
            <p>Tổng khen thưởng</p>
            <h2 className="green-text">{rewardEvents.length}</h2>
            <span>Trường hợp</span>
          </div>

          <div className="event-stat-icon green">
            <TrendingUp size={30} />
          </div>
        </div>

        <div className="event-stat-card">
          <div>
            <p>Tổng kỷ luật</p>
            <h2 className="red-text">{disciplineEvents.length}</h2>
            <span>Trường hợp</span>
          </div>

          <div className="event-stat-icon red">
            <TrendingDown size={30} />
          </div>
        </div>
      </div>

      <div className="event-toolbar">
        <div className="event-search-box">
          <Search size={22} />
          <input
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="Tìm kiếm tài xế, hình thức hoặc lý do..."
          />
        </div>

        <select
          className="event-filter"
          value={typeFilter}
          onChange={(event) => setTypeFilter(event.target.value)}
        >
          <option value="ALL">Tất cả</option>
          <option value="KHEN_THUONG">Khen thưởng</option>
          <option value="KY_LUAT">Kỷ luật</option>
        </select>
      </div>

      <div className="event-table-card">
        <table className="event-table">
          <thead>
            <tr>
              <th>Tài xế</th>
              <th>Ngày</th>
              <th>Loại</th>
              <th>Hình thức</th>
              <th>Lý do</th>
              <th>Thao tác</th>
            </tr>
          </thead>

          <tbody>
            {loading && (
              <tr>
                <td colSpan="6">
                  <div className="empty-state">
                    Đang tải danh sách khen thưởng - kỷ luật...
                  </div>
                </td>
              </tr>
            )}

            {!loading &&
              filteredEvents.map((event) => (
                <tr key={event.id}>
                  <td>
                    <strong>{event.driverName}</strong>
                  </td>

                  <td>{formatDate(event.appliedDate)}</td>

                  <td>
                    <EventTypeBadge type={event.type} />
                  </td>

                  <td>
                    <strong>{event.form}</strong>
                  </td>

                  <td>{event.reason || "Chưa cập nhật"}</td>

                  <td>
                    <div className="event-actions">
                      <button
                        className="event-action-button"
                        onClick={() => openEditModal(event)}
                      >
                        <Pencil size={17} />
                        Sửa
                      </button>

                      <button
                        className="event-action-button danger"
                        onClick={() => openDeleteModal(event)}
                      >
                        <Trash2 size={17} />
                        Xóa
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

            {!loading && filteredEvents.length === 0 && (
              <tr>
                <td colSpan="6">
                  <div className="empty-state">
                    <BadgeInfo size={24} />
                    Không tìm thấy hồ sơ khen thưởng hoặc kỷ luật phù hợp.
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {(modalType === "ADD" || modalType === "EDIT") && (
        <EventFormModal
          title={
            modalType === "ADD"
              ? "Thêm khen thưởng - Kỷ luật"
              : "Chỉnh sửa khen thưởng - Kỷ luật"
          }
          formData={formData}
          drivers={drivers}
          onChange={handleChange}
          onTypeChange={handleTypeChange}
          onSubmit={handleSubmit}
          onClose={closeModal}
        />
      )}

      {modalType === "DELETE" && selectedEvent && (
        <DeleteEventModal
          event={selectedEvent}
          onClose={closeModal}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}

function EventFormModal({
  title,
  formData,
  drivers,
  onChange,
  onTypeChange,
  onSubmit,
  onClose,
}) {
  return (
    <div className="modal-overlay">
      <div className="event-modal">
        <button className="modal-close" onClick={onClose}>
          <X size={22} />
        </button>

        <div className="modal-header">
          <h2>{title}</h2>
          <p>Nhập thông tin chi tiết về khen thưởng hoặc kỷ luật</p>
        </div>

        <form className="event-form" onSubmit={onSubmit}>
          <div className="event-form-full">
            <label>Loại</label>

            <div className="radio-group">
              <label className="radio-item">
                <input
                  type="radio"
                  checked={formData.type === "KHEN_THUONG"}
                  onChange={() => onTypeChange("KHEN_THUONG")}
                />
                <span>Khen thưởng</span>
              </label>

              <label className="radio-item">
                <input
                  type="radio"
                  checked={formData.type === "KY_LUAT"}
                  onChange={() => onTypeChange("KY_LUAT")}
                />
                <span>Kỷ luật</span>
              </label>
            </div>
          </div>

          <div>
            <label>
              Mã sự kiện <span>*</span>
            </label>
            <input
              name="id"
              value={formData.id}
              onChange={onChange}
              placeholder="VD: SK001"
            />
          </div>

          <div>
            <label>
              Tài xế <span>*</span>
            </label>
            <select
              name="driverId"
              value={formData.driverId}
              onChange={onChange}
            >
              <option value="">Chọn tài xế</option>
              {drivers.map((driver) => (
                <option key={driver.id} value={driver.id}>
                  {driver.fullName} - {driver.id}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>Ngày áp dụng</label>
            <input
              name="appliedDate"
              type="text"
              value={formData.appliedDate}
              onChange={onChange}
              placeholder="dd/mm/yyyy"
              inputMode="numeric"
            />
          </div>

          <div>
            <label>
              Hình thức <span>*</span>
            </label>
            <input
              name="form"
              value={formData.form}
              onChange={onChange}
              placeholder={
                formData.type === "KHEN_THUONG"
                  ? "VD: Thưởng tháng 6"
                  : "VD: Nhắc nhở"
              }
            />
          </div>

          <div className="event-form-full">
            <label>Lý do</label>
            <textarea
              name="reason"
              value={formData.reason}
              onChange={onChange}
              placeholder="Nhập lý do chi tiết"
            />
          </div>

          <div className="event-form-actions">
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

function DeleteEventModal({ event, onClose, onDelete }) {
  return (
    <div className="modal-overlay">
      <div className="delete-event-modal">
        <div className="modal-header">
          <h2>Xác nhận xóa</h2>
          <p>
            Bạn có chắc chắn muốn xóa hồ sơ <strong>{event.form}</strong> của
            tài xế <strong>{event.driverName}</strong> không?
          </p>
        </div>

        <div className="delete-actions">
          <button className="secondary-button" onClick={onClose}>
            Hủy bỏ
          </button>

          <button className="danger-button" onClick={onDelete}>
            Xóa
          </button>
        </div>
      </div>
    </div>
  );
}

function EventTypeBadge({ type }) {
  if (type === "KHEN_THUONG") {
    return <span className="event-badge reward">Khen thưởng</span>;
  }

  return <span className="event-badge discipline">Kỷ luật</span>;
}

function createNextEventId(events) {
  if (!events || events.length === 0) {
    return "SK001";
  }

  const maxNumber = events.reduce((max, event) => {
    const number = Number(String(event.id).replace("SK", ""));
    return number > max ? number : max;
  }, 0);

  return `SK${String(maxNumber + 1).padStart(3, "0")}`;
}

function getTodayApiDate() {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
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

  if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
    const [day, month, year] = value.split("/").map(Number);

    const date = new Date(year, month - 1, day);

    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return null;
    }

    return date;
  }

  const onlyDate = value.slice(0, 10);

  if (/^\d{4}-\d{2}-\d{2}$/.test(onlyDate)) {
    const [year, month, day] = onlyDate.split("-").map(Number);

    const date = new Date(year, month - 1, day);

    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return null;
    }

    return date;
  }

  return null;
}

export default Events;