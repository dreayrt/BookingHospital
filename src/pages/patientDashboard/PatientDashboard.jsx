import React, { useState } from "react";
import "./PatientDashboard.css";
import {
  HeartRateIcon,
  BloodPressureIcon,
  BloodSugarIcon,
  PillIcon,
  CalendarIcon,
  RecordsIcon,
  BillingIcon,
  ShieldCheckIcon,
  CheckCircleIcon,
  ClockIcon,
  DownloadIcon,
  EyeIcon,
  ActivityIcon,
} from "../../components/icons/HospitalIcons";
import PatientAppointmentBooking from "./PatientAppointmentBooking";
import PatientMedicalRecords from "./PatientMedicalRecords";

export default function PatientDashboard({ sidebarTab = "overview", user = null }) {
  if (sidebarTab === "appointments") {
    return <PatientAppointmentBooking user={user} />;
  }
  if (sidebarTab === "records") {
    return <PatientMedicalRecords user={user} />;
  }

  // Medication list state so user can interactively check off pills
  const [medications, setMedications] = useState([
    {
      id: "med-1",
      time: "Sáng • 08:00",
      name: "Amlodipine 5mg + Aspirin 81mg",
      instruction: "Uống sau bữa ăn sáng 15 phút, với nước ấm",
      taken: true,
      category: "Tim mạch & Huyết áp",
    },
    {
      id: "med-2",
      time: "Trưa • 12:30",
      name: "Omega-3 Gold 1000mg + Vitamin D3",
      instruction: "Uống ngay trong bữa ăn trưa",
      taken: false,
      category: "Bảo vệ mạch máu",
    },
    {
      id: "med-3",
      time: "Tối • 20:00",
      name: "Atorvastatin 20mg",
      instruction: "Uống trước khi đi ngủ 30 phút",
      taken: false,
      category: "Kiểm soát mỡ máu",
    },
  ]);

  const toggleMedication = (id) => {
    setMedications((prev) =>
      prev.map((med) =>
        med.id === id ? { ...med, taken: !med.taken } : med
      )
    );
  };

  const labResults = [
    {
      id: "lab-101",
      title: "Điện tâm đồ ECG 12 Chuyển Đạo",
      date: "26/07/2026 - 09:15",
      doctor: "BS. CK2 Trần Hoàng Nam",
      status: "normal",
      statusLabel: "Bình thường",
      department: "Trung tâm Tim mạch VIP",
    },
    {
      id: "lab-102",
      title: "Chụp MRI Tim Mạch 3 Tesla (Có tiêm thuốc)",
      date: "24/07/2026 - 14:00",
      doctor: "BS. Lê Diệu Linh",
      status: "optimal",
      statusLabel: "Chức năng thất trái tốt",
      department: "Chẩn đoán Hình ảnh",
    },
    {
      id: "lab-103",
      title: "Xét nghiệm Sinh hóa & Huyết học Toàn phần",
      date: "24/07/2026 - 08:30",
      doctor: "BS. CK1 Phạm Mai Anh",
      status: "normal",
      statusLabel: "Các chỉ số ổn định",
      department: "Khoa Xét nghiệm Trung tâm",
    },
  ];

  return (
    <div className="patient-dashboard-wrapper animate-slide-up">
      {/* =========================================================
          1. VIP PATIENT HERO BANNER
          ========================================================= */}
      <div className="patient-hero-banner">
        <div className="hero-patient-profile">
          <div className="hero-avatar-wrapper">
            <span className="hero-avatar-letters">HN</span>
            <span className="hero-vip-badge">VIP GOLD</span>
          </div>

          <div className="hero-patient-info">
            <div className="hero-patient-title-row">
              <h1 className="hero-patient-name">Nguyễn Văn Hùng</h1>
              <span className="patient-id-pill">Mã BN: BN-2026-0891</span>
              <span className="patient-age-pill">45 Tuổi • Nam</span>
            </div>
            <p className="hero-patient-subtext">
              <ShieldCheckIcon size={16} className="text-emerald-300 inline mr-1" />
              Thành viên AuraHealth Gold VIP • Bảo lãnh viện phí nội dung BHYT 100%
            </p>
          </div>
        </div>

        {/* Next Appointment Card right inside banner */}
        <div className="hero-appointment-card">
          <div className="appointment-card-header">
            <span className="appointment-badge">LỊCH HẸN TÁI KHÁM</span>
            <span className="appointment-time-badge">
              <ClockIcon size={14} style={{ display: "inline", marginRight: 4 }} />
              14:30 - Hôm nay
            </span>
          </div>
          <div className="appointment-doctor-info">
            <strong>BS. CK2 Trần Hoàng Nam</strong>
            <span>Khám nội Tim mạch chuyên sâu • Phòng khám VIP PK-102</span>
          </div>
          <div className="appointment-actions">
            <button type="button" className="btn-vip-checkin">
              <span>Xác nhận đến khám</span>
            </button>
            <button type="button" className="btn-vip-outline">
              <span>Đổi giờ hẹn</span>
            </button>
          </div>
        </div>
      </div>

      {/* =========================================================
          2. VITAL SIGNS LUXURY GRID (4 CARDS)
          ========================================================= */}
      <div className="patient-vitals-grid">
        {/* Vital 1: Blood Pressure */}
        <div className="vital-card-luxury">
          <div className="vital-card-header">
            <span className="vital-title">HUYẾT ÁP TÂM THU / TRƯƠNG</span>
            <div className="vital-icon-badge bp">
              <BloodPressureIcon size={20} />
            </div>
          </div>
          <div className="vital-value-row">
            <span className="vital-value">120 / 80</span>
            <span className="vital-unit">mmHg</span>
          </div>
          <div className="vital-footer">
            <span className="vital-status optimal">● Tối ưu chuẩn chuẩn y tế</span>
            <span className="vital-time">Đo lúc 07:15 sáng</span>
          </div>
        </div>

        {/* Vital 2: Heart Rate with Pulse Wave */}
        <div className="vital-card-luxury pulse-card">
          <div className="vital-card-header">
            <span className="vital-title">NHỊP TIM THỜI GIAN THỰC</span>
            <div className="vital-icon-badge hr animate-pulse-danger">
              <HeartRateIcon size={20} />
            </div>
          </div>
          <div className="vital-value-row">
            <span className="vital-value">74</span>
            <span className="vital-unit">BPM</span>
            {/* SVG mini heart wave */}
            <svg
              className="heart-wave-svg"
              width="80"
              height="24"
              viewBox="0 0 80 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M1 12H15L20 4L26 20L31 8L36 15L41 12H79"
                stroke="#10B981"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="vital-footer">
            <span className="vital-status optimal">● Nhịp xoang đều, ổn định</span>
            <span className="vital-time">Smartwatch Sync</span>
          </div>
        </div>

        {/* Vital 3: SpO2 Blood Oxygen */}
        <div className="vital-card-luxury">
          <div className="vital-card-header">
            <span className="vital-title">NỒNG ĐỘ OXY TRONG MÁU (SPO2)</span>
            <div className="vital-icon-badge oxy">
              <ActivityIcon size={20} />
            </div>
          </div>
          <div className="vital-value-row">
            <span className="vital-value">99%</span>
            <span className="vital-unit">SpO2</span>
          </div>
          <div className="vital-footer">
            <span className="vital-status optimal">● Rất tốt (trên 98%)</span>
            <span className="vital-time">Đo lúc 07:15 sáng</span>
          </div>
        </div>

        {/* Vital 4: Blood Sugar */}
        <div className="vital-card-luxury">
          <div className="vital-card-header">
            <span className="vital-title">ĐƯỜNG HUYẾT LÚC ĐÓI</span>
            <div className="vital-icon-badge glu">
              <BloodSugarIcon size={20} />
            </div>
          </div>
          <div className="vital-value-row">
            <span className="vital-value">5.4</span>
            <span className="vital-unit">mmol/L</span>
          </div>
          <div className="vital-footer">
            <span className="vital-status optimal">● Trong ngưỡng chuẩn</span>
            <span className="vital-time">Xét nghiệm 26/07</span>
          </div>
        </div>
      </div>

      {/* =========================================================
          3. MAIN SECTION: MEDICATION TRACKER & LAB REPORTS
          ========================================================= */}
      <div className="patient-main-split">
        {/* LEFT: MEDICATION REMINDER TRACKER */}
        <div className="patient-panel-card">
          <div className="panel-card-header">
            <div>
              <h2 className="panel-heading">
                <PillIcon size={20} className="text-emerald-500 inline mr-2" />
                Lịch Uống Thuốc & Nhắc Nhở Hôm Nay
              </h2>
              <span className="panel-subheading">
                Đánh dấu để gửi nhật ký tuân thủ phác đồ đến Bác sĩ điều trị
              </span>
            </div>
            <span className="med-progress-pill">
              Đã hoàn thành{" "}
              <strong>
                {medications.filter((m) => m.taken).length}/{medications.length}
              </strong>
            </span>
          </div>

          <div className="medications-list">
            {medications.map((med) => (
              <div
                key={med.id}
                className={`medication-item-card ${med.taken ? "taken" : ""}`}
                onClick={() => toggleMedication(med.id)}
                title="Nhấp để xác nhận đã uống / chưa uống"
              >
                <div className="med-checkbox-circle">
                  {med.taken ? (
                    <CheckCircleIcon size={22} className="text-emerald-600" />
                  ) : (
                    <div className="empty-circle"></div>
                  )}
                </div>

                <div className="med-info-area">
                  <div className="med-time-tag">{med.time}</div>
                  <h3 className="med-name">{med.name}</h3>
                  <p className="med-instruction">{med.instruction}</p>
                </div>

                <div className="med-category-badge">{med.category}</div>
              </div>
            ))}
          </div>

          <div className="med-bottom-notice">
            <span>
              💡 <strong>Lưu ý:</strong> Vui lòng không tự ý ngừng thuốc chống
              đông và huyết áp mà không có chỉ định từ BS. Hoàng Nam.
            </span>
          </div>
        </div>

        {/* RIGHT: RECENT LAB REPORTS & VIP INSURANCE STATUS */}
        <div className="patient-right-column">
          {/* Lab Results Table / List */}
          <div className="patient-panel-card">
            <div className="panel-card-header">
              <div>
                <h2 className="panel-heading">
                  <RecordsIcon size={20} className="text-sky-500 inline mr-2" />
                  Kết Quả Xét Nghiệm & Chẩn Đoán
                </h2>
                <span className="panel-subheading">
                  Hồ sơ bệnh án điện tử VIP EMR được đồng bộ tức thì
                </span>
              </div>
              <button type="button" className="btn-link-luxury">
                Xem tất cả (14) →
              </button>
            </div>

            <div className="lab-results-list">
              {labResults.map((lab) => (
                <div key={lab.id} className="lab-result-item">
                  <div className="lab-item-main">
                    <span className="lab-department-tag">{lab.department}</span>
                    <h4 className="lab-title">{lab.title}</h4>
                    <span className="lab-meta">
                      {lab.date} • {lab.doctor}
                    </span>
                  </div>

                  <div className="lab-item-actions">
                    <span className="lab-status-badge">{lab.statusLabel}</span>
                    <div className="lab-buttons">
                      <button
                        type="button"
                        className="btn-icon-small"
                        title="Xem chi tiết báo cáo"
                      >
                        <EyeIcon size={16} />
                      </button>
                      <button
                        type="button"
                        className="btn-icon-small"
                        title="Tải về bản PDF ký số"
                      >
                        <DownloadIcon size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Insurance / Billing Summary VIP Card */}
          <div className="patient-panel-card vip-billing-card">
            <div className="panel-card-header" style={{ marginBottom: 12 }}>
              <h3 className="panel-heading">
                <BillingIcon size={18} className="text-emerald-400 inline mr-2" />
                Quyền Lợi Bảo Hiểm VIP Medicare
              </h3>
              <span className="vip-coverage-tag">100% COVERED</span>
            </div>

            <div className="billing-summary-grid">
              <div className="billing-metric">
                <span>Hạn mức viện phí VIP</span>
                <strong>500,000,000 VNĐ</strong>
              </div>
              <div className="billing-metric">
                <span>Đã sử dụng năm 2026</span>
                <strong>24,500,000 VNĐ</strong>
              </div>
              <div className="billing-metric">
                <span>Số dư bảo lãnh trực tiếp</span>
                <strong style={{ color: "#10b981" }}>475,500,000 VNĐ</strong>
              </div>
            </div>

            <div className="billing-action-row">
              <span className="billing-note">
                ● Hợp đồng BH-AURA-2026-VIP có giá trị đến 31/12/2026
              </span>
              <button type="button" className="btn-vip-billing">
                Chi tiết sao kê →
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
