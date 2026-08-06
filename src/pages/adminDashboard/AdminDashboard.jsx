import React, { useState, useEffect } from "react";
import "./AdminDashboard.css";
import {
  ShieldAdminIcon,
  PatientsIcon,
  DoctorsIcon,
  BillingIcon,
  ActivityIcon,
  BedIcon,
  EmergencyIcon,
  TrendUpIcon,
  ChartBarIcon,
  UserGroupIcon,
  FileReportIcon,
  LabVialIcon,
  ClockIcon,
  CalendarIcon,
  PlusIcon,
} from "../../components/icons/HospitalIcons";
import { getDoctor } from "../../services/doctorService";
import {
  getDoctorScheduleByDoctorId,
  bulkSaveDoctorSchedules,
} from "../../services/doctorScheduleService";
import PatientFlowStatistics from "./PatientFlowStatistics";

export default function AdminDashboard({ sidebarTab = "overview" }) {
  const [selectedPeriod, setSelectedPeriod] = useState("today");
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);

  // State & handler cho Lịch làm việc bác sĩ (Bảng đăng ký ca trực tháng)
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [doctorSchedules, setDoctorSchedules] = useState([]);
  const [loadingSchedule, setLoadingSchedule] = useState(false);

  // Lịch trực theo tháng (mặc định Tháng 07/2026)
  const [scheduleMonth, setScheduleMonth] = useState(7); // 1 - 12
  const [scheduleYear, setScheduleYear] = useState(2026);
  const [selectedDays, setSelectedDays] = useState([]); // Mảng các ngày trực được chọn [1, 2, 5, 10...]
  const [selectedShift, setSelectedShift] = useState("08:00 - 17:00");

  // State cho Dropdown (Accordion) xem lịch làm việc trực tiếp tại từng dòng Bác sĩ
  const [expandedDoctorId, setExpandedDoctorId] = useState(null);
  const [expandedSchedules, setExpandedSchedules] = useState({});
  const [loadingExpanded, setLoadingExpanded] = useState({});

  const updateSelectedDaysForMonth = (month, year, schedulesList) => {
    const list = schedulesList || doctorSchedules;
    const existingDays = list
      .map((s) => {
        if (!s.work_date) return null;
        const d = new Date(s.work_date);
        if (d.getMonth() + 1 === month && d.getFullYear() === year) {
          return d.getDate();
        }
        return null;
      })
      .filter((day) => day !== null);
    setSelectedDays(existingDays);
  };

  const handleMonthChange = (newMonth) => {
    setScheduleMonth(newMonth);
    updateSelectedDaysForMonth(newMonth, scheduleYear, doctorSchedules);
  };

  const handleYearChange = (newYear) => {
    setScheduleYear(newYear);
    updateSelectedDaysForMonth(scheduleMonth, newYear, doctorSchedules);
  };

  const handlePrevMonth = () => {
    let m = scheduleMonth - 1;
    let y = scheduleYear;
    if (m < 1) {
      m = 12;
      y = y - 1;
    }
    setScheduleMonth(m);
    setScheduleYear(y);
    updateSelectedDaysForMonth(m, y, doctorSchedules);
  };

  const handleNextMonth = () => {
    let m = scheduleMonth + 1;
    let y = scheduleYear;
    if (m > 12) {
      m = 1;
      y = y + 1;
    }
    setScheduleMonth(m);
    setScheduleYear(y);
    updateSelectedDaysForMonth(m, y, doctorSchedules);
  };

  const handleResetToCurrentMonth = () => {
    setScheduleMonth(7);
    setScheduleYear(2026);
    updateSelectedDaysForMonth(7, 2026, doctorSchedules);
  };

  const handleViewSchedule = async (doc) => {
    setSelectedDoctor(doc);
    setLoadingSchedule(true);
    try {
      const data = await getDoctorScheduleByDoctorId(doc.id);
      const fetched = data || [];
      setDoctorSchedules(fetched);

      // Tự động load các ngày đã có trong cơ sở dữ liệu theo tháng/năm hiện tại
      updateSelectedDaysForMonth(scheduleMonth, scheduleYear, fetched);
    } catch (err) {
      console.error("Lỗi tải lịch làm việc:", err);
      setDoctorSchedules([]);
      setSelectedDays([]);
    } finally {
      setLoadingSchedule(false);
    }
  };

  const handleCloseScheduleModal = () => {
    setSelectedDoctor(null);
    setDoctorSchedules([]);
    setSelectedDays([]);
  };

  const handleToggleDoctorAccordion = async (docId) => {
    if (expandedDoctorId === docId) {
      setExpandedDoctorId(null);
      return;
    }
    setExpandedDoctorId(docId);
    if (!expandedSchedules[docId]) {
      setLoadingExpanded((prev) => ({ ...prev, [docId]: true }));
      try {
        const data = await getDoctorScheduleByDoctorId(docId);
        setExpandedSchedules((prev) => ({ ...prev, [docId]: data || [] }));
      } catch (err) {
        console.error("Lỗi tải lịch làm việc cho Accordion:", err);
        setExpandedSchedules((prev) => ({ ...prev, [docId]: [] }));
      } finally {
        setLoadingExpanded((prev) => ({ ...prev, [docId]: false }));
      }
    }
  };

  const formatWorkDateBadge = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    const dayNames = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
    const dayOfWeek = dayNames[d.getDay()];
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    return `${dayOfWeek}, ${dd}/${mm}/${yyyy}`;
  };

  // Các hàm tiện ích cho Bảng Lịch trực
  const getDaysInMonth = (month, year) => new Date(year, month, 0).getDate();
  const getFirstDayOfWeek = (month, year) =>
    new Date(year, month - 1, 1).getDay(); // 0 = CN, 1 = T2...

  const daysInMonth = getDaysInMonth(scheduleMonth, scheduleYear);
  const firstDayOfWeek = getFirstDayOfWeek(scheduleMonth, scheduleYear);
  const emptyOffsetCells = new Array(firstDayOfWeek).fill(null);
  const monthDaysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const handleToggleDay = (dayNum) => {
    setSelectedDays((prev) =>
      prev.includes(dayNum)
        ? prev.filter((d) => d !== dayNum)
        : [...prev, dayNum],
    );
  };

  const handleSelectAllWeekdays = () => {
    const weekdays = monthDaysArray.filter((dayNum) => {
      const dayOfWeek = (firstDayOfWeek + dayNum - 1) % 7;
      return dayOfWeek !== 0 && dayOfWeek !== 6; // Loại CN (0) và T7 (6)
    });
    setSelectedDays(weekdays);
  };

  const handleSelectAllMonth = () => {
    setSelectedDays(monthDaysArray);
  };

  const handleClearAllDays = () => {
    setSelectedDays([]);
  };

  const handleSaveScheduleToDB = async () => {
    const sortedDays = [...selectedDays].sort((a, b) => a - b);
    // Chuẩn bị danh sách ngày chuẩn ISO YYYY-MM-DD
    const workDates = sortedDays.map((day) => {
      const m = scheduleMonth < 10 ? `0${scheduleMonth}` : scheduleMonth;
      const d = day < 10 ? `0${day}` : day;
      return `${scheduleYear}-${m}-${d}`;
    });

    const payload = {
      doctorId: selectedDoctor.id,
      month: scheduleMonth,
      year: scheduleYear,
      shift: selectedShift,
      workDates: workDates,
    };

    try {
      // Gọi API thực tế gửi xuống Backend NestJS:
      await bulkSaveDoctorSchedules(payload);

      console.log(
        "=== PAYLOAD GỬI XUỐNG BACKEND (POST /doctor-schedules/bulk-save) ===",
        payload,
      );
      alert(
        `✅ Đã lưu Lịch làm việc thành công xuống Database!\n\n` +
          `👨‍⚕️ Bác sĩ: BS-${selectedDoctor.id} (${selectedDoctor.specialization})\n` +
          `📅 Lịch trực: Tháng ${scheduleMonth}/${scheduleYear}\n` +
          `⏰ Ca làm việc: ${selectedShift}\n` +
          `⚡ Số ngày đăng ký: ${workDates.length} ngày`,
      );
      // Tải lại lịch trực mới nhất và cập nhật trực tiếp vào accordion cache để UI hiển thị ngay lập tức
      try {
        const updatedData = await getDoctorScheduleByDoctorId(selectedDoctor.id);
        setExpandedSchedules((prev) => ({
          ...prev,
          [selectedDoctor.id]: updatedData || [],
        }));
      } catch (fetchErr) {
        console.error("Lỗi khi cập nhật lại danh sách lịch trực sau khi lưu:", fetchErr);
        // Fallback: xóa cache để lần sau nhấn sẽ load lại
        setExpandedSchedules((prev) => {
          const updated = { ...prev };
          delete updated[selectedDoctor.id];
          return updated;
        });
      }
      handleCloseScheduleModal();
    } catch (error) {
      console.error("Lỗi khi lưu lịch trực:", error);
      alert("Có lỗi xảy ra khi gọi API lưu lịch làm việc xuống Database!");
    }
  };

  useEffect(() => {
    getDoctor()
      .then((data) => {
        setDoctors(data || []);
        setLoading(false);
      })
      .catch((error) => {
        console.error("Lỗi khi tải danh sách Bác sĩ:", error);
        setLoading(false);
      });
  }, []);

  // Department Capacity Stats
  const departments = [
    {
      name: "Khoa Cấp cứu & Hồi sức Tim mạch (ICU)",
      headDoctor: "BS. CK2 Trần Hoàng Nam",
      occupancy: 96,
      beds: "23 / 24 Giường",
      waitingTime: "< 5 phút",
      status: "critical",
      statusLabel: "Tải cao (96%)",
    },
    {
      name: "Trung tâm Chẩn đoán Hình ảnh & MRI",
      headDoctor: "BS. Lê Diệu Linh",
      occupancy: 92,
      beds: "4 / 4 Máy MRI hoạt động",
      waitingTime: "15 phút",
      status: "warning",
      statusLabel: "Cao điểm (92%)",
    },
    {
      name: "Khoa Ngoại Thần kinh & Cột sống VIP",
      headDoctor: "BS. CK1 Phạm Mai Anh",
      occupancy: 85,
      beds: "34 / 40 Giường",
      waitingTime: "10 phút",
      status: "optimal",
      statusLabel: "Ổn định (85%)",
    },
    {
      name: "Khoa Nhi & Sơ sinh Chất lượng cao",
      headDoctor: "BS. Võ Minh Tuấn",
      occupancy: 72,
      beds: "28 / 40 Giường",
      waitingTime: "10 phút",
      status: "optimal",
      statusLabel: "Ổn định (72%)",
    },
    {
      name: "Khoa Khám Nội tổng quát VIP",
      headDoctor: "ThS. BS. Nguyễn Ngọc Anh",
      occupancy: 64,
      beds: "16 / 25 Phòng khám",
      waitingTime: "12 phút",
      status: "optimal",
      statusLabel: "Rất tốt (64%)",
    },
  ];

  // System & Resource Alert Feed
  const systemAlerts = [
    {
      id: "alert-1",
      type: "danger",
      title: "Báo động Code Blue tại Phòng Mổ OR-01",
      detail:
        "Ca phẫu thuật tim mạch cần bổ sung máu khẩn cấp từ Ngân hàng máu Trung tâm.",
      time: "10 phút trước",
    },
    {
      id: "alert-2",
      type: "warning",
      title: "Ngân hàng máu O+ sắp chạm ngưỡng tối thiểu",
      detail:
        "Dự trữ nhóm máu O+ hiện còn 18 đơn vị, khuyến nghị kích hoạt quy trình nhập viện trợ.",
      time: "45 phút trước",
    },
    {
      id: "alert-3",
      type: "info",
      title: "Bảo trì định kỳ Máy MRI 3 Tesla số 2",
      detail:
        "Đã hoàn tất hiệu chuẩn kỹ thuật, sẵn sàng phục vụ bệnh nhân từ 13:00.",
      time: "1 giờ trước",
    },
  ];

  // Financial Revenue Stream
  const revenueStreams = [
    {
      label: "Viện phí Trực tiếp VIP",
      value: "379.1 TR VNĐ",
      percent: 45,
      color: "#10B981",
    },
    {
      label: "Bảo lãnh BHYT & Medicare VIP",
      value: "320.1 TR VNĐ",
      percent: 38,
      color: "#0284C7",
    },
    {
      label: "Gói Khám Sức Khỏe Doanh Nghiệp",
      value: "143.3 TR VNĐ",
      percent: 17,
      color: "#F59E0B",
    },
  ];

  return (
    <div className="admin-dashboard-wrapper animate-slide-up">
      {sidebarTab === "doctors" ? (
        /* =========================================================
            A. MÀN HÌNH NHÂN SỰ & CA TRỰC Y TẾ (tab doctors)
            ========================================================= */
        <div
          className="admin-panel-card"
          style={{
            padding: "24px",
            background: "#fff",
            borderRadius: "16px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)",
          }}
        >
          <div
            className="admin-panel-header"
            style={{
              marginBottom: "24px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div>
              <h2
                style={{
                  fontSize: "1.35rem",
                  fontWeight: 700,
                  color: "#0f172a",
                  marginBottom: "4px",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <span>👨‍⚕️</span> Danh Sách Bác Sĩ & Nhân Sự Y Tế (
                {doctors.length} Bác sĩ)
              </h2>
              <p style={{ color: "#64748b", fontSize: "0.9rem", margin: 0 }}>
                Quản lý thông tin chứng chỉ hành nghề, thâm niên chuyên khoa và
                trạng thái trực
              </p>
            </div>
          </div>

          {loading ? (
            <div
              style={{
                padding: "48px 20px",
                textAlign: "center",
                color: "#64748b",
                fontSize: "1rem",
              }}
            >
              ⏳ Đang tải danh sách bác sĩ từ cơ sở dữ liệu...
            </div>
          ) : doctors.length === 0 ? (
            <div
              style={{
                padding: "48px 20px",
                textAlign: "center",
                color: "#64748b",
                fontSize: "1rem",
              }}
            >
              Không tìm thấy thông tin bác sĩ nào trong cơ sở dữ liệu.
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  textAlign: "left",
                }}
              >
                <thead>
                  <tr
                    style={{
                      background: "#f8fafc",
                      borderBottom: "2px solid #e2e8f0",
                      color: "#475569",
                      fontSize: "0.85rem",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    <th style={{ padding: "14px 16px" }}>Mã BS</th>
                    <th style={{ padding: "14px 16px" }}>Khoa / Phòng ban</th>
                    <th style={{ padding: "14px 16px" }}>Chuyên khoa</th>
                    <th style={{ padding: "14px 16px" }}>Giấy phép (CCHN)</th>
                    <th style={{ padding: "14px 16px" }}>Kinh nghiệm</th>
                    <th style={{ padding: "14px 16px" }}>Trạng thái</th>
                    <th style={{ padding: "14px 16px" }}>Lịch Làm Việc</th>
                  </tr>
                </thead>
                <tbody>
                  {doctors.map((doc) => (
                    <React.Fragment key={doc.id}>
                      <tr
                        style={{
                          borderBottom: "1px solid #f1f5f9",
                          background:
                            expandedDoctorId === doc.id
                              ? "#f0f9ff"
                              : "transparent",
                          transition: "background 0.2s",
                        }}
                      >
                        <td
                          style={{
                            padding: "16px",
                            fontWeight: 700,
                            color: "#0284c7",
                          }}
                        >
                          BS-{doc.id}
                        </td>
                        <td
                          style={{
                            padding: "16px",
                            fontWeight: 600,
                            color: "#1e293b",
                          }}
                        >
                          {doc.deparment_name ||
                            doc.department_name ||
                            "Chưa xếp khoa"}
                        </td>
                        <td
                          style={{
                            padding: "16px",
                            color: "#334155",
                            fontWeight: 500,
                          }}
                        >
                          {doc.specialization || "Đa khoa"}
                        </td>
                        <td style={{ padding: "16px" }}>
                          <code
                            style={{
                              background: "#f1f5f9",
                              padding: "4px 8px",
                              borderRadius: "6px",
                              color: "#334155",
                              fontSize: "0.85rem",
                            }}
                          >
                            {doc.license_number || "Chưa cập nhật"}
                          </code>
                        </td>
                        <td style={{ padding: "16px", color: "#475569" }}>
                          {doc.experience_years
                            ? `${doc.experience_years} năm`
                            : "N/A"}
                        </td>
                        <td style={{ padding: "16px" }}>
                          <span
                            style={{
                              background: "#ecfdf5",
                              color: "#059669",
                              padding: "6px 14px",
                              borderRadius: "20px",
                              fontWeight: 600,
                              fontSize: "0.82rem",
                              border: "1px solid #a7f3d0",
                            }}
                          >
                            {doc.status || "ACTIVE"}
                          </span>
                        </td>
                        <td style={{ padding: "16px" }}>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "8px",
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => handleViewSchedule(doc)}
                              style={{
                                background: "#f0fdf4",
                                color: "#16a34a",
                                border: "1px solid #bbf7d0",
                                padding: "7px 14px",
                                borderRadius: "10px",
                                fontWeight: 600,
                                fontSize: "0.82rem",
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px",
                                boxShadow: "0 1px 2px rgba(0, 0, 0, 0.05)",
                                transition: "all 0.2s",
                              }}
                            >
                              <span>📅</span> Cập Nhật lịch trực
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleDoctorAccordion(doc.id)}
                              title={
                                expandedDoctorId === doc.id
                                  ? "Thu gọn lịch làm việc"
                                  : "Xem nhanh lịch làm việc"
                              }
                              style={{
                                background:
                                  expandedDoctorId === doc.id
                                    ? "#e0f2fe"
                                    : "#f8fafc",
                                color:
                                  expandedDoctorId === doc.id
                                    ? "#0284c7"
                                    : "#475569",
                                border:
                                  expandedDoctorId === doc.id
                                    ? "1px solid #7dd3fc"
                                    : "1px solid #cbd5e1",
                                padding: "7px 12px",
                                borderRadius: "10px",
                                fontWeight: 700,
                                fontSize: "0.82rem",
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                                transition: "all 0.2s",
                              }}
                            >
                              <span>
                                {expandedDoctorId === doc.id ? "▲" : "▼"}
                              </span>{" "}
                              {expandedDoctorId === doc.id
                                ? "Ẩn lịch"
                                : "Xem lịch"}
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* DROPDOWN ACCORDION DRAWER ROW: HIỂN THỊ LỊCH LÀM VIỆC NGAY TRONG BẢNG */}
                      {expandedDoctorId === doc.id && (
                        <tr
                          style={{
                            background: "#f8fafc",
                            borderBottom: "2px solid #cbd5e1",
                          }}
                        >
                          <td
                            colSpan={7}
                            style={{
                              padding: "20px 24px",
                            }}
                          >
                            <div
                              style={{
                                background: "#ffffff",
                                border: "1px solid #e2e8f0",
                                borderRadius: "14px",
                                padding: "20px",
                                boxShadow: "0 4px 12px rgba(0, 0, 0, 0.04)",
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  flexWrap: "wrap",
                                  gap: "10px",
                                  borderBottom: "1px solid #f1f5f9",
                                  paddingBottom: "12px",
                                  marginBottom: "16px",
                                }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "10px",
                                  }}
                                >
                                  <span style={{ fontSize: "1.3rem" }}>👨‍⚕️</span>
                                  <div>
                                    <strong
                                      style={{
                                        color: "#0f172a",
                                        fontSize: "0.98rem",
                                      }}
                                    >
                                      Lịch Làm Việc Đã Đăng Ký — BS-{doc.id}:{" "}
                                      {doc.specialization || "Đa khoa"}
                                    </strong>
                                    <span
                                      style={{
                                        color: "#64748b",
                                        fontSize: "0.85rem",
                                        display: "block",
                                      }}
                                    >
                                      Khoa:{" "}
                                      {doc.deparment_name ||
                                        doc.department_name ||
                                        "N/A"}
                                    </span>
                                  </div>
                                </div>
                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "10px",
                                  }}
                                >
                                  <span
                                    style={{
                                      background: "#e0f2fe",
                                      color: "#0284c7",
                                      padding: "6px 14px",
                                      borderRadius: "20px",
                                      fontSize: "0.82rem",
                                      fontWeight: 700,
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "6px",
                                    }}
                                  >
                                    <ActivityIcon size={14} /> Tổng:{" "}
                                    {expandedSchedules[doc.id]
                                      ? expandedSchedules[doc.id].length
                                      : 0}{" "}
                                    ca trực
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleViewSchedule(doc)}
                                    style={{
                                      background: "#0284c7",
                                      color: "#ffffff",
                                      border: "none",
                                      padding: "7px 14px",
                                      borderRadius: "8px",
                                      fontSize: "0.82rem",
                                      fontWeight: 600,
                                      cursor: "pointer",
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "6px",
                                    }}
                                  >
                                    <PlusIcon size={14} /> Cập Nhật Lịch Trực Tháng
                                  </button>
                                </div>
                              </div>

                              {loadingExpanded[doc.id] ? (
                                <div
                                  style={{
                                    padding: "24px",
                                    textAlign: "center",
                                    color: "#64748b",
                                    fontSize: "0.92rem",
                                  }}
                                >
                                  <div style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                                    <svg className="spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ animation: "spin 1s linear infinite" }}><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
                                    Đang tải chi tiết ca trực từ cơ sở dữ liệu...
                                  </div>
                                </div>
                              ) : expandedSchedules[doc.id] &&
                                expandedSchedules[doc.id].length > 0 ? (
                                <div
                                  style={{
                                    display: "flex",
                                    flexWrap: "wrap",
                                    gap: "12px",
                                  }}
                                >
                                  {expandedSchedules[doc.id].map((s, idx) => (
                                    <div
                                      key={s.id || idx}
                                      style={{
                                        background: "#ecfdf5",
                                        border: "1px solid #a7f3d0",
                                        borderRadius: "12px",
                                        padding: "12px 16px",
                                        display: "flex",
                                        flexDirection: "column",
                                        gap: "6px",
                                        minWidth: "180px",
                                        boxShadow:
                                          "0 1px 2px rgba(5, 150, 105, 0.08)",
                                      }}
                                    >
                                      <div
                                        style={{
                                          display: "flex",
                                          justifyContent: "space-between",
                                          alignItems: "center",
                                          gap: "8px",
                                        }}
                                      >
                                        <strong
                                          style={{
                                            color: "#065f46",
                                            fontSize: "0.9rem",
                                            display: "inline-flex",
                                            alignItems: "center",
                                            gap: "6px",
                                          }}
                                        >
                                          <CalendarIcon size={14} /> {formatWorkDateBadge(s.work_date)}
                                        </strong>
                                        <span
                                          style={{
                                            background: "#10b981",
                                            color: "#ffffff",
                                            fontSize: "0.7rem",
                                            padding: "2px 8px",
                                            borderRadius: "10px",
                                            fontWeight: 700,
                                          }}
                                        >
                                          {s.status || "AVAILABLE"}
                                        </span>
                                      </div>
                                      <span
                                        style={{
                                          color: "#047857",
                                          fontSize: "0.82rem",
                                          fontWeight: 600,
                                          display: "inline-flex",
                                          alignItems: "center",
                                          gap: "6px",
                                        }}
                                      >
                                        <ClockIcon size={14} /> Ca: {s.start_time || "08:00"} -{" "}
                                        {s.end_time || "17:00"}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div
                                  style={{
                                    padding: "28px",
                                    textAlign: "center",
                                    color: "#64748b",
                                    fontSize: "0.92rem",
                                    background: "#f8fafc",
                                    borderRadius: "10px",
                                    border: "1px dashed #cbd5e1",
                                  }}
                                >
                                  <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                                    <CalendarIcon size={18} /> Bác sĩ này hiện chưa có lịch làm việc nào được đăng ký trong hệ thống.
                                  </span>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : sidebarTab === "patients" ? (
        <PatientFlowStatistics />
      ) : (
        /* =========================================================
            B. MÀN HÌNH TỔNG QUAN HIỆN TẠI (tab overview)
            ========================================================= */
        <>
          {/* =========================================================
              1. EXECUTIVE COMMAND HERO BANNER
              ========================================================= */}
          <div className="admin-hero-banner">
            <div className="admin-hero-left">
              <div className="admin-icon-glow-box">
                <ShieldAdminIcon size={36} />
              </div>
              <div>
                <div className="admin-hero-title-row">
                  <h1 className="admin-hero-title">
                    AuraHealth Executive Command Center
                  </h1>
                  <span className="admin-live-tag">REAL-TIME SYNC</span>
                </div>
                <p className="admin-hero-subtitle">
                  Trung tâm Điều hành Toàn viện • Dữ liệu tổng hợp từ 12 chuyên
                  khoa
                </p>
              </div>
            </div>

            {/* Quick Period Selector */}
            <div className="admin-period-switcher">
              <button
                type="button"
                className={`period-btn ${selectedPeriod === "today" ? "active" : ""}`}
                onClick={() => setSelectedPeriod("today")}
              >
                Hôm nay
              </button>
              <button
                type="button"
                className={`period-btn ${selectedPeriod === "week" ? "active" : ""}`}
                onClick={() => setSelectedPeriod("week")}
              >
                Tuần này
              </button>
              <button
                type="button"
                className={`period-btn ${
                  selectedPeriod === "month" ? "active" : ""
                }`}
                onClick={() => setSelectedPeriod("month")}
              >
                Tháng 07
              </button>
            </div>
          </div>

          {/* =========================================================
          2. HOSPITAL-WIDE EXECUTIVE KPI GRID (4 LUXURY CARDS)
          ========================================================= */}
          <div className="admin-kpi-grid">
            {/* KPI 1: Patient Traffic */}
            <div className="admin-kpi-card">
              <div className="admin-kpi-header">
                <span className="kpi-card-title">
                  TỔNG LƯỢT KHÁM & ĐIỀU TRỊ
                </span>
                <div className="kpi-icon-badge emerald">
                  <PatientsIcon size={22} />
                </div>
              </div>
              <div className="kpi-main-val">342 Lượt</div>
              <div className="kpi-footer-row up">
                <span className="kpi-trend">↑ +14.2%</span>
                <span className="kpi-compare">so với trung bình tuần</span>
              </div>
            </div>

            {/* KPI 2: Bed Occupancy Rate */}
            <div className="admin-kpi-card">
              <div className="admin-kpi-header">
                <span className="kpi-card-title">
                  CÔNG SUẤT GIƯỜNG BỆNH (OCCUPANCY)
                </span>
                <div className="kpi-icon-badge sky">
                  <BedIcon size={22} />
                </div>
              </div>
              <div className="kpi-main-val">91.0%</div>
              <div className="kpi-footer-row up">
                <span className="kpi-trend">● 182 / 200 Giường</span>
                <span className="kpi-compare">ICU: 23/24 Giường</span>
              </div>
            </div>

            {/* KPI 3: Revenue & Finance */}
            <div className="admin-kpi-card">
              <div className="admin-kpi-header">
                <span className="kpi-card-title">
                  DOANH THU & VIỆN PHÍ HÔM NAY
                </span>
                <div className="kpi-icon-badge amber">
                  <BillingIcon size={22} />
                </div>
              </div>
              <div className="kpi-main-val">842.5 TR</div>
              <div className="kpi-footer-row up">
                <span className="kpi-trend">↑ +8.2%</span>
                <span className="kpi-compare">Vượt chỉ tiêu ngày</span>
              </div>
            </div>

            {/* KPI 4: Staff & Doctors on Duty */}
            <div className="admin-kpi-card">
              <div className="admin-kpi-header">
                <span className="kpi-card-title">
                  Y BÁC SĨ & ĐIỀU DƯỠNG TRỰC
                </span>
                <div className="kpi-icon-badge slate">
                  <DoctorsIcon size={22} />
                </div>
              </div>
              <div className="kpi-main-val">42 / 48 BS</div>
              <div className="kpi-footer-row optimal">
                <span className="kpi-trend">● 95% Sẵn sàng</span>
                <span className="kpi-compare">124 Điều dưỡng trực</span>
              </div>
            </div>
          </div>

          {/* =========================================================
          3. MAIN ADMIN LAYOUT: DEPARTMENT LOAD + ALERT FEED & FINANCES
          ========================================================= */}
          <div className="admin-main-grid">
            {/* LEFT: DEPARTMENT CAPACITY & BOTTLENECKS */}
            <div className="admin-panel-card">
              <div className="panel-card-header">
                <div>
                  <h2 className="panel-heading">
                    <ChartBarIcon
                      size={20}
                      className="text-emerald-500 inline mr-2"
                    />
                    Phân Bổ Tải Trọng Các Chuyên Khoa
                  </h2>
                  <span className="panel-subheading">
                    Giám sát công suất theo thời gian thực để điều phối giường
                    bệnh
                  </span>
                </div>
                <button type="button" className="btn-link-luxury">
                  Báo cáo chi tiết (12 Khoa) →
                </button>
              </div>

              <div className="departments-load-list">
                {departments.map((dept, index) => (
                  <div key={index} className="dept-load-item">
                    <div className="dept-item-top">
                      <div>
                        <h3 className="dept-name">{dept.name}</h3>
                        <span className="dept-head-doctor">
                          Phụ trách: {dept.headDoctor}
                        </span>
                      </div>
                      <span className={`dept-status-badge ${dept.status}`}>
                        {dept.statusLabel}
                      </span>
                    </div>

                    {/* Animated Progress Bar */}
                    <div className="dept-progress-area">
                      <div className="dept-progress-info">
                        <span>
                          Sử dụng: <strong>{dept.beds}</strong>
                        </span>
                        <span>
                          Thời gian chờ: <strong>{dept.waitingTime}</strong>
                        </span>
                      </div>
                      <div className="dept-progress-bg">
                        <div
                          className={`dept-progress-fill ${dept.status}`}
                          style={{ width: `${dept.occupancy}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* RIGHT: REALTIME SYSTEM ALERTS & REVENUE BREAKDOWN */}
            <div className="admin-right-column">
              {/* 1. System Emergency & Resource Feed */}
              <div className="admin-panel-card">
                <div className="panel-card-header">
                  <div>
                    <h2 className="panel-heading">
                      <EmergencyIcon
                        size={20}
                        className="text-red-500 inline mr-2 animate-pulse-danger"
                      />
                      Cảnh Báo Khẩn & Tài Nguyên Y Tế
                    </h2>
                    <span className="panel-subheading">
                      Hệ thống ghi nhận 3 thông điệp điều hành ưu tiên
                    </span>
                  </div>
                </div>

                <div className="admin-alerts-list">
                  {systemAlerts.map((alertItem) => (
                    <div
                      key={alertItem.id}
                      className={`admin-alert-item ${alertItem.type}`}
                    >
                      <div className="alert-item-header">
                        <h4 className="alert-item-title">{alertItem.title}</h4>
                        <span className="alert-item-time">
                          {alertItem.time}
                        </span>
                      </div>
                      <p className="alert-item-detail">{alertItem.detail}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 2. Financial Revenue Breakdown Card */}
              <div className="admin-panel-card finance-breakdown-card">
                <div className="panel-card-header">
                  <div>
                    <h2 className="panel-heading">
                      <BillingIcon
                        size={18}
                        className="text-emerald-400 inline mr-2"
                      />
                      Cơ Cấu Doanh Thu Viện Phí
                    </h2>
                    <span className="panel-subheading">
                      Tổng thu: 842.5 Triệu VNĐ (Ngày 27/07/2026)
                    </span>
                  </div>
                </div>

                <div className="revenue-streams-list">
                  {revenueStreams.map((item, idx) => (
                    <div key={idx} className="revenue-stream-item">
                      <div className="revenue-stream-header">
                        <span className="revenue-label">
                          <span
                            className="revenue-dot"
                            style={{ backgroundColor: item.color }}
                          ></span>
                          {item.label}
                        </span>
                        <span className="revenue-value">{item.value}</span>
                      </div>
                      <div className="revenue-bar-bg">
                        <div
                          className="revenue-bar-fill"
                          style={{
                            width: `${item.percent}%`,
                            backgroundColor: item.color,
                          }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* =========================================================
          C. MODAL LUXURY: BẢNG LỊCH TRỰC THÁNG TƯƠNG TÁC (TICK CHỌN NGÀY)
          ========================================================= */}
      {selectedDoctor && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.7)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "20px",
            animation: "fadeIn 0.2s ease-out",
          }}
          onClick={handleCloseScheduleModal}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "24px",
              width: "100%",
              maxWidth: "860px",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
              overflow: "hidden",
              border: "1px solid #e2e8f0",
              display: "flex",
              flexDirection: "column",
              maxHeight: "90vh",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* MODAL HEADER */}
            <div
              style={{
                background: "#f8fafc",
                padding: "20px 28px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "12px",
              }}
            >
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    marginBottom: "4px",
                  }}
                >
                  <span
                    style={{
                      background: "#e0f2fe",
                      color: "#0284c7",
                      padding: "4px 12px",
                      borderRadius: "20px",
                      fontSize: "0.78rem",
                      fontWeight: 700,
                    }}
                  >
                    BS-{selectedDoctor.id}
                  </span>
                  <h3
                    style={{
                      margin: 0,
                      fontSize: "1.25rem",
                      fontWeight: 700,
                      color: "#0f172a",
                    }}
                  >
                    📅 Quản Lý & Đăng Ký Lịch Trực Tháng {scheduleMonth}/
                    {scheduleYear}
                  </h3>
                </div>
                <span
                  style={{
                    fontSize: "0.9rem",
                    color: "#475569",
                    display: "block",
                  }}
                >
                  Chuyên khoa:{" "}
                  <strong>{selectedDoctor.specialization || "N/A"}</strong> •
                  Khoa:{" "}
                  <strong>
                    {selectedDoctor.deparment_name ||
                      selectedDoctor.department_name ||
                      "N/A"}
                  </strong>
                </span>
              </div>
              <button
                type="button"
                onClick={handleCloseScheduleModal}
                style={{
                  background: "#f1f5f9",
                  border: "none",
                  width: "38px",
                  height: "38px",
                  borderRadius: "50%",
                  fontSize: "1.2rem",
                  cursor: "pointer",
                  color: "#64748b",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "all 0.2s",
                }}
              >
                ✕
              </button>
            </div>

            {/* THANH ĐIỀU HƯỚNG THÁNG/NĂM & THIẾT LẬP CA TRỰC */}
            <div
              style={{
                padding: "16px 28px",
                background: "#ffffff",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                flexDirection: "column",
                gap: "14px",
              }}
            >
              {/* ROW 1: BỘ LỌC THÁNG VÀ NĂM (+ NÚT ĐIỀU HƯỚNG NHANH) */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "12px",
                  background: "#f8fafc",
                  padding: "10px 16px",
                  borderRadius: "14px",
                  border: "1px solid #e2e8f0",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    flexWrap: "wrap",
                  }}
                >
                  <button
                    type="button"
                    onClick={handlePrevMonth}
                    title="Tháng trước"
                    style={{
                      background: "#ffffff",
                      border: "1px solid #cbd5e1",
                      padding: "6px 12px",
                      borderRadius: "8px",
                      cursor: "pointer",
                      fontWeight: 700,
                      color: "#334155",
                      transition: "all 0.15s",
                    }}
                  >
                    ◀
                  </button>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <span
                      style={{
                        fontWeight: 700,
                        color: "#0f172a",
                        fontSize: "0.88rem",
                      }}
                    >
                      🗓️ Chọn lịch:
                    </span>
                    <select
                      value={scheduleMonth}
                      onChange={(e) =>
                        handleMonthChange(Number(e.target.value))
                      }
                      style={{
                        padding: "6px 12px",
                        borderRadius: "8px",
                        border: "1px solid #0284c7",
                        background: "#e0f2fe",
                        color: "#0284c7",
                        fontWeight: 700,
                        fontSize: "0.88rem",
                        cursor: "pointer",
                      }}
                    >
                      {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                        <option key={m} value={m}>
                          Tháng {m < 10 ? `0${m}` : m}
                        </option>
                      ))}
                    </select>

                    <select
                      value={scheduleYear}
                      onChange={(e) => handleYearChange(Number(e.target.value))}
                      style={{
                        padding: "6px 12px",
                        borderRadius: "8px",
                        border: "1px solid #0284c7",
                        background: "#e0f2fe",
                        color: "#0284c7",
                        fontWeight: 700,
                        fontSize: "0.88rem",
                        cursor: "pointer",
                      }}
                    >
                      {[2025, 2026, 2027, 2028, 2029, 2030].map((y) => (
                        <option key={y} value={y}>
                          Năm {y}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={handleNextMonth}
                    title="Tháng sau"
                    style={{
                      background: "#ffffff",
                      border: "1px solid #cbd5e1",
                      padding: "6px 12px",
                      borderRadius: "8px",
                      cursor: "pointer",
                      fontWeight: 700,
                      color: "#334155",
                      transition: "all 0.15s",
                    }}
                  >
                    ▶
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleResetToCurrentMonth}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #cbd5e1",
                    padding: "6px 14px",
                    borderRadius: "8px",
                    fontSize: "0.82rem",
                    fontWeight: 600,
                    color: "#475569",
                    cursor: "pointer",
                    boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
                  }}
                >
                  📍 Hiện tại (07/2026)
                </button>
              </div>

              {/* ROW 2: CHỌN CA LÀM VIỆC & TICK NHANH */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "12px",
                }}
              >
                {/* CHỌN CA LÀM VIỆC */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "0.85rem",
                      fontWeight: 700,
                      color: "#334155",
                    }}
                  >
                    ⏰ Chọn Ca Trực:
                  </span>
                  <select
                    value={selectedShift}
                    onChange={(e) => setSelectedShift(e.target.value)}
                    style={{
                      padding: "8px 14px",
                      borderRadius: "10px",
                      border: "1px solid #cbd5e1",
                      background: "#f8fafc",
                      fontSize: "0.88rem",
                      fontWeight: 600,
                      color: "#0f172a",
                      cursor: "pointer",
                    }}
                  >
                    <option value="08:00 - 17:00">
                      08:00 - 17:00 (Hành chính)
                    </option>
                    <option value="07:30 - 11:30">
                      07:30 - 11:30 (Ca sáng)
                    </option>
                    <option value="13:00 - 17:00">
                      13:00 - 17:00 (Ca chiều)
                    </option>
                    <option value="19:00 - 07:00">
                      19:00 - 07:00 (Trực đêm)
                    </option>
                  </select>
                </div>

                {/* THAO TÁC TICK CHỌN NHANH */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    flexWrap: "wrap",
                  }}
                >
                  <button
                    type="button"
                    onClick={handleSelectAllWeekdays}
                    style={{
                      background: "#f0fdf4",
                      color: "#16a34a",
                      border: "1px solid #bbf7d0",
                      padding: "6px 12px",
                      borderRadius: "8px",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    ✓ Chọn T2 - T6
                  </button>
                  <button
                    type="button"
                    onClick={handleSelectAllMonth}
                    style={{
                      background: "#e0f2fe",
                      color: "#0284c7",
                      border: "1px solid #bae6fd",
                      padding: "6px 12px",
                      borderRadius: "8px",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    ✓ Cả tháng ({daysInMonth} ngày)
                  </button>
                  <button
                    type="button"
                    onClick={handleClearAllDays}
                    style={{
                      background: "#fef2f2",
                      color: "#dc2626",
                      border: "1px solid #fecaca",
                      padding: "6px 12px",
                      borderRadius: "8px",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    ✕ Bỏ chọn
                  </button>
                </div>
              </div>
            </div>

            {/* MODAL BODY: BẢNG LỊCH THÁNG (GRID 7 CỘT CN - T7) */}
            <div
              style={{
                padding: "24px 28px",
                overflowY: "auto",
                flex: 1,
              }}
            >
              {loadingSchedule ? (
                <div
                  style={{
                    padding: "60px",
                    textAlign: "center",
                    color: "#64748b",
                    fontSize: "1rem",
                  }}
                >
                  ⏳ Đang đồng bộ dữ liệu lịch làm việc từ hệ thống...
                </div>
              ) : (
                <div>
                  {/* HEADER CÁC NGÀY TRONG TUẦN */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(7, 1fr)",
                      gap: "8px",
                      marginBottom: "10px",
                      textAlign: "center",
                    }}
                  >
                    {["CN", "T2", "T3", "T4", "T5", "T6", "T7"].map(
                      (dayName, idx) => (
                        <div
                          key={dayName}
                          style={{
                            padding: "8px 4px",
                            fontWeight: 700,
                            fontSize: "0.85rem",
                            color:
                              idx === 0 || idx === 6 ? "#dc2626" : "#475569",
                            background: "#f8fafc",
                            borderRadius: "8px",
                          }}
                        >
                          {dayName}
                        </div>
                      ),
                    )}
                  </div>

                  {/* CÁC Ô NGÀY TRONG THÁNG (TICK CHỌN) */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(7, 1fr)",
                      gap: "10px",
                    }}
                  >
                    {/* Các ô trống trước ngày 1 */}
                    {emptyOffsetCells.map((_, idx) => (
                      <div
                        key={`empty-${idx}`}
                        style={{
                          background: "#f8fafc",
                          borderRadius: "12px",
                          opacity: 0.3,
                          minHeight: "76px",
                        }}
                      />
                    ))}

                    {/* Các ngày chính trong tháng (1 -> 31) */}
                    {monthDaysArray.map((dayNum) => {
                      const isSelected = selectedDays.includes(dayNum);
                      const dayOfWeek = (firstDayOfWeek + dayNum - 1) % 7;
                      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

                      return (
                        <div
                          key={dayNum}
                          onClick={() => handleToggleDay(dayNum)}
                          style={{
                            background: isSelected ? "#ecfdf5" : "#ffffff",
                            border: isSelected
                              ? "2px solid #10b981"
                              : "1px solid #e2e8f0",
                            borderRadius: "14px",
                            padding: "10px",
                            minHeight: "82px",
                            cursor: "pointer",
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "space-between",
                            transition: "all 0.15s ease",
                            boxShadow: isSelected
                              ? "0 4px 12px -2px rgba(16, 185, 129, 0.2)"
                              : "0 1px 2px rgba(0, 0, 0, 0.03)",
                            position: "relative",
                            userSelect: "none",
                          }}
                        >
                          {/* Top: Số ngày & ô tick checkbox */}
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                            }}
                          >
                            <span
                              style={{
                                fontSize: "1.1rem",
                                fontWeight: 700,
                                color: isSelected
                                  ? "#065f46"
                                  : isWeekend
                                    ? "#dc2626"
                                    : "#1e293b",
                              }}
                            >
                              {dayNum < 10 ? `0${dayNum}` : dayNum}
                            </span>

                            {/* Custom Checkbox Icon */}
                            <div
                              style={{
                                width: "22px",
                                height: "22px",
                                borderRadius: "6px",
                                background: isSelected ? "#10b981" : "#f1f5f9",
                                border: isSelected
                                  ? "none"
                                  : "1px solid #cbd5e1",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                color: "#ffffff",
                                fontSize: "0.85rem",
                                fontWeight: 700,
                                transition: "all 0.15s",
                              }}
                            >
                              {isSelected ? "✓" : ""}
                            </div>
                          </div>

                          {/* Bottom status badge */}
                          <div>
                            {isSelected ? (
                              <span
                                style={{
                                  display: "inline-block",
                                  background: "#d1fae5",
                                  color: "#047857",
                                  fontSize: "0.72rem",
                                  fontWeight: 700,
                                  padding: "2px 8px",
                                  borderRadius: "10px",
                                }}
                              >
                                ● Trực ca
                              </span>
                            ) : (
                              <span
                                style={{
                                  display: "inline-block",
                                  color: "#94a3b8",
                                  fontSize: "0.72rem",
                                  fontWeight: 500,
                                }}
                              >
                                Nghỉ
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* MODAL FOOTER */}
            <div
              style={{
                background: "#f8fafc",
                padding: "18px 28px",
                borderTop: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "12px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <span
                  style={{
                    background: "#e0f2fe",
                    color: "#0369a1",
                    padding: "6px 14px",
                    borderRadius: "20px",
                    fontSize: "0.85rem",
                    fontWeight: 700,
                  }}
                >
                  ⚡ Đã chọn: {selectedDays.length} / {daysInMonth} ngày trực
                </span>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                }}
              >
                <button
                  type="button"
                  onClick={handleCloseScheduleModal}
                  style={{
                    background: "#f1f5f9",
                    color: "#475569",
                    border: "none",
                    padding: "10px 20px",
                    borderRadius: "12px",
                    fontWeight: 600,
                    cursor: "pointer",
                    transition: "all 0.2s",
                  }}
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  onClick={handleSaveScheduleToDB}
                  style={{
                    background:
                      "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                    color: "#ffffff",
                    border: "none",
                    padding: "10px 24px",
                    borderRadius: "12px",
                    fontWeight: 700,
                    cursor: "pointer",
                    boxShadow: "0 4px 12px rgba(16, 185, 129, 0.3)",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    fontSize: "0.92rem",
                    transition: "all 0.2s",
                  }}
                >
                  <span>💾</span> Lưu Lịch Trực ({selectedDays.length} ngày)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
