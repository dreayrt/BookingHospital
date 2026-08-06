import React, { useState, useEffect } from "react";
import "./DoctorDashboard.css";
import {
  StethoscopeIcon,
  HeartPulseIcon,
  PatientsIcon,
  BedIcon,
  EmergencyIcon,
  ClockIcon,
  SurgeryIcon,
  RecordsIcon,
  PillIcon,
  CheckCircleIcon,
  SearchIcon,
  EyeIcon,
  PlusIcon,
} from "../../components/icons/HospitalIcons";
import { getAppointment, confirmAppointment } from "../../services/appointmentService";
import { getMedicalRecords, createEmrPrescription } from "../../services/medicalRecordService";
import PrescriptionModal from "./PrescriptionModal";
import MedicalRecordOverviewModal from "./MedicalRecordOverviewModal";

export default function DoctorDashboard({ sidebarTab = "patients" }) {
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [appointments, setAppointments] = useState([]);
  const [medicalRecords, setMedicalRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPatientForPrescription, setSelectedPatientForPrescription] =
    useState(null);
  const [selectedAppointmentForOverview, setSelectedAppointmentForOverview] =
    useState(null);

  // fetch data tu backend
  useEffect(() => {
    const userSession = (() => {
      try {
        const saved = localStorage.getItem("aura_user_session");
        return saved ? JSON.parse(saved) : {};
      } catch (e) {
        return {};
      }
    })();
    const params = {};
    if (userSession.id) params.doctorId = userSession.id;
    else if (userSession.username) params.username = userSession.username;

    getAppointment(params)
      .then((data) => {
        setAppointments(data || []);
      })
      .catch((error) => {
        console.log(error);
      });
  }, []);

  useEffect(() => {
    getMedicalRecords()
      .then((data) => {
        setMedicalRecords(data || []);
        setLoading(false);
      })
      .catch((error) => {
        console.error(error);
        setLoading(false);
      });
  }, []);



  const handleCallPatient = (patientName) => {
    alert(`📢 Đã phát loa gọi bệnh nhân: ${patientName} vào Phòng Khám PK-102`);
  };

  const handleConfirmAppointment = async (id, patientName) => {
    setAppointments((prev) =>
      prev.map((item) =>
        String(item.id) === String(id)
          ? { ...item, status: "CONFIRMED" }
          : item
      )
    );

    try {
      await confirmAppointment(id);
    } catch (error) {
      console.error("Lỗi khi xác nhận lịch khám:", error);
      alert("⚠️ Lỗi từ máy chủ, đang đồng bộ lại danh sách!");
      getAppointment().then(setAppointments).catch(console.error);
    }
  };

  const filterAppointments = appointments.filter((p) => {
    const status = (p.status || "PENDING").toUpperCase();
    const MatchesTab =
      activeTab === "all" ||
      (activeTab === "pending" && status === "PENDING") ||
      (activeTab === "confirm" &&
        (status === "CONFIRM" || status === "CONFIRMED")) ||
      (activeTab === "completed" && status === "COMPLETED");

    const doctorName =
      p.doctor_name ||
      p.doctors?.user?.full_name ||
      p.doctors?.users?.full_name ||
      "";
    const patientName =
      p.patient_name ||
      p.patients?.user?.full_name ||
      p.patients?.users?.full_name ||
      "";
    const reason = p.reason || "";
    const id = p.id ? String(p.id) : "";

    const matchesSearch =
      patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      reason.toLowerCase().includes(searchQuery.toLowerCase()) ||
      id.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesDoctor = (() => {
      const userSession = (() => {
        try {
          const saved = localStorage.getItem("aura_user_session");
          return saved ? JSON.parse(saved) : {};
        } catch (e) {
          return {};
        }
      })();
      if (!userSession || Object.keys(userSession).length === 0) return true;
      if (userSession.role === "admin") return true; // Admin được xem toàn bộ

      const docId = String(userSession.id || userSession.doctorId || "");
      const docUname = String(userSession.username || "").toLowerCase();
      const docName = String(userSession.fullName || userSession.full_name || "")
        .toLowerCase()
        .replace(/^(bs\.\s*ck\d*\s*|bs\.\s*|bác sĩ\s*)/i, "")
        .trim();

      const itemDocId = String(p.doctor_id || p.doctor_user_id || "");
      const itemDocUname = String(p.doctor_username || "").toLowerCase();
      const itemDocName = String(doctorName || "")
        .toLowerCase()
        .replace(/^(bs\.\s*ck\d*\s*|bs\.\s*|bác sĩ\s*)/i, "")
        .trim();

      if (docId && itemDocId && itemDocId === docId) return true;
      if (docUname && itemDocUname && itemDocUname === docUname) return true;
      if (docName && itemDocName && (itemDocName.includes(docName) || docName.includes(itemDocName))) return true;

      // Nếu appointment trong DB chưa gán thông tin bác sĩ
      if (!itemDocId && !itemDocUname && !itemDocName) return true;

      return false;
    })();

    return MatchesTab && matchesSearch && matchesDoctor;
  });

  const formatDateTime = (dateStr, timeStr) => {
    if (!dateStr && !timeStr) {
      return "Chua xep lich";
    }
    const time = timeStr ? timeStr.split("T")[1]?.slice(0, 5) : "";
    const date = dateStr ? new Date(dateStr).toLocaleDateString("vi-VN") : "";
    return `${time} • ${date}`;
  };

  const filteredRecords = medicalRecords.filter((r) => {
    const patientName = r.patient_name || "";
    const doctorName = r.doctor_name || "";
    const diagnosis = r.diagnosis || "";
    const searchLower = searchQuery.toLowerCase();
    return (
      patientName.toLowerCase().includes(searchLower) ||
      doctorName.toLowerCase().includes(searchLower) ||
      diagnosis.toLowerCase().includes(searchLower)
    );
  });

  const formatDate = (isoString) => {
    if (!isoString) return "";
    const date = new Date(isoString);
    return date.toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };



  return (
    <div className="doctor-dashboard-wrapper animate-slide-up">
      {/* =========================================================
          1. DOCTOR WORKSTATION HEADER & KPI OVERVIEW
          ========================================================= */}
      <div className="doctor-header-card">
        <div className="doctor-profile-left">
          <div className="doctor-avatar-box">
            <span>BS</span>
            <div className="status-badge-online"></div>
          </div>
          <div className="doctor-profile-info">
            <div className="doctor-title-row">
              <h1 className="doctor-name">BS. CK2 Trần Hoàng Nam</h1>
              <span className="doctor-role-pill">
                Trưởng khoa Ngoại Tim Mạch
              </span>
            </div>
            <p className="doctor-duty-info">
              <span className="duty-dot"></span>
              Đang trực Ca Sáng (07:00 - 15:00) • Phòng Khám VIP Chuyên khoa
              PK-102
            </p>
          </div>
        </div>

        {/* 4 Clinical KPI Pills (Real Data from Backend - 3 Statuses) */}
        <div className="doctor-kpi-row">
          <div className="doctor-kpi-pill">
            <PatientsIcon size={18} className="text-emerald-500" />
            <div>
              <span className="kpi-num">{appointments.length} BN</span>
              <span className="kpi-label">Tổng ca khám</span>
            </div>
          </div>

          <div className="doctor-kpi-pill">
            <EmergencyIcon
              size={18}
              className="text-amber-500 animate-pulse-danger"
            />
            <div>
              <span className="kpi-num" style={{ color: "#d97706" }}>
                {
                  appointments.filter(
                    (p) => (p.status || "").toUpperCase() === "PENDING",
                  ).length
                }{" "}
                Ca
              </span>
              <span className="kpi-label">Chờ xác nhận (PENDING)</span>
            </div>
          </div>

          <div className="doctor-kpi-pill">
            <BedIcon size={18} className="text-sky-500" />
            <div>
              <span className="kpi-num" style={{ color: "#0284c7" }}>
                {
                  appointments.filter((p) => {
                    const s = (p.status || "").toUpperCase();
                    return s === "CONFIRM" || s === "CONFIRMED";
                  }).length
                }{" "}
                BN
              </span>
              <span className="kpi-label">Đã xác nhận (CONFIRM)</span>
            </div>
          </div>

          <div className="doctor-kpi-pill">
            <SurgeryIcon size={18} className="text-emerald-500" />
            <div>
              <span className="kpi-num" style={{ color: "#059669" }}>
                {
                  appointments.filter(
                    (p) => (p.status || "").toUpperCase() === "COMPLETED",
                  ).length
                }{" "}
                BN
              </span>
              <span className="kpi-label">Đã hoàn tất (COMPLETED)</span>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================
          2. MAIN CLINICAL SPLIT: QUEUE (LEFT) OR EMR RECORDS
          ========================================================= */}
      <div className="doctor-main-split">
        {sidebarTab === "records" ? (
          /* =========================================================
              2A. MEDICAL RECORDS (EMR) WORKSPACE
              ========================================================= */
          <div className="doctor-panel-card">
            <div className="doctor-panel-header">
              <div>
                <h2 className="panel-heading">
                  <RecordsIcon
                    size={20}
                    className="text-emerald-500 inline mr-2"
                  />
                  Hồ Sơ Bệnh Án Điện Tử (EMR)
                </h2>
                <span className="panel-subheading">
                  Quản lý chẩn đoán, phác đồ điều trị & lịch sử y bạ của bệnh
                  nhân
                </span>
              </div>

              {/* Quick Search inside Records */}
              <div className="queue-search-box">
                <SearchIcon size={16} />
                <input
                  type="text"
                  placeholder="Lọc BN, Bác sĩ, Chẩn đoán..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            {/* RECORDS LIST */}
            <div className="patient-queue-list">
              {loading ? (
                <div className="empty-queue-notice">
                  ⏳ Đang tải hồ sơ bệnh án từ hệ thống...
                </div>
              ) : filteredRecords.length === 0 ? (
                <div className="empty-queue-notice">
                  Không tìm thấy hồ sơ bệnh án nào phù hợp với từ khóa.
                </div>
              ) : (
                filteredRecords.map((r) => (
                  <div key={r.id} className="patient-queue-item completed">
                    <div className="queue-item-left" style={{ width: "100%" }}>
                      <div
                        className="queue-item-top"
                        style={{ justifyContent: "space-between" }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "10px",
                            flexWrap: "wrap",
                          }}
                        >
                          <h3 className="queue-patient-name">
                            {r.patient_name || `Bệnh nhân #${r.id}`}
                          </h3>
                          <span className="queue-patient-code">
                            Mã hồ sơ: EMR-{r.id}
                          </span>
                        </div>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                          }}
                        >
                          <span className="queue-status-tag confirmed">
                            👨‍⚕️ BS: {r.doctor_name || "BS. Điều trị"}
                          </span>
                          <span className="queue-status-tag completed">
                            📅 {formatDate(r.created_at)}
                          </span>
                        </div>
                      </div>

                      {/* CHẨN ĐOÁN & TRIỆU CHỨNG */}
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: "12px",
                          marginTop: "8px",
                          background: "#f8fafc",
                          padding: "12px 14px",
                          borderRadius: "12px",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <div>
                          <span
                            style={{
                              fontSize: "0.78rem",
                              color: "#64748b",
                              display: "block",
                              fontWeight: 600,
                              marginBottom: "2px",
                            }}
                          >
                            CHẨN ĐOÁN Y KHOA:
                          </span>
                          <strong
                            style={{ color: "#059669", fontSize: "1rem" }}
                          >
                            {r.diagnosis || "Chưa có chẩn đoán"}
                          </strong>
                        </div>

                        <div>
                          <span
                            style={{
                              fontSize: "0.78rem",
                              color: "#64748b",
                              display: "block",
                              fontWeight: 600,
                              marginBottom: "2px",
                            }}
                          >
                            TRIỆU CHỨNG LÂM SÀNG:
                          </span>
                          <span
                            style={{
                              color: "#334155",
                              fontSize: "0.92rem",
                              fontWeight: 500,
                            }}
                          >
                            {r.symptoms || "Không ghi nhận"}
                          </span>
                        </div>
                      </div>

                      {/* PHÁC ĐỒ & GHI CHÚ */}
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "6px",
                          marginTop: "8px",
                          fontSize: "0.85rem",
                          color: "#334155",
                        }}
                      >
                        <div>
                          <strong style={{ color: "#0f172a" }}>
                            💊 Phác đồ / Kế hoạch điều trị:{" "}
                          </strong>
                          <span>{r.treatment_plan || "Theo dõi thêm"}</span>
                        </div>
                        {r.notes && (
                          <div>
                            <strong style={{ color: "#0f172a" }}>
                              📌 Lời dặn / Ghi chú:{" "}
                            </strong>
                            <span
                              style={{
                                fontStyle: "italic",
                                color: "#64748b",
                              }}
                            >
                              {r.notes}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          /* =========================================================
              2B. REALTIME PATIENT QUEUE WORKSPACE (patients tab)
              ========================================================= */
          <div className="doctor-panel-card">
            <div className="doctor-panel-header">
              <div>
                <h2 className="panel-heading">
                  <StethoscopeIcon
                    size={20}
                    className="text-emerald-500 inline mr-2"
                  />
                  Hàng Đợi Khám Bệnh Thực Tế (Real-time Queue)
                </h2>
                <span className="panel-subheading">
                  Bệnh nhân được phân luồng tự động bởi Hệ thống Tiếp nhận VIP
                </span>
              </div>

              {/* Quick Search inside Queue */}
              <div className="queue-search-box">
                <SearchIcon size={16} />
                <input
                  type="text"
                  placeholder="Lọc BN, Mã, Triệu chứng..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            {/* FILTER TABS (3 STATUSES) */}
            <div className="queue-tabs-row">
              <button
                type="button"
                className={`queue-tab-btn ${activeTab === "all" ? "active" : ""}`}
                onClick={() => setActiveTab("all")}
              >
                Tất cả ({appointments.length})
              </button>
              <button
                type="button"
                className={`queue-tab-btn ${
                  activeTab === "pending" ? "active" : ""
                }`}
                onClick={() => setActiveTab("pending")}
              >
                ⏳ Chờ xác nhận (
                {
                  appointments.filter(
                    (p) => (p.status || "").toUpperCase() === "PENDING",
                  ).length
                }
                )
              </button>
              <button
                type="button"
                className={`queue-tab-btn ${
                  activeTab === "confirm" ? "active" : ""
                }`}
                onClick={() => setActiveTab("confirm")}
              >
                ✅ Đã xác nhận (
                {
                  appointments.filter((p) => {
                    const s = (p.status || "").toUpperCase();
                    return s === "CONFIRM" || s === "CONFIRMED";
                  }).length
                }
                )
              </button>
              <button
                type="button"
                className={`queue-tab-btn ${
                  activeTab === "completed" ? "active" : ""
                }`}
                onClick={() => setActiveTab("completed")}
              >
                🎉 Đã hoàn tất (
                {
                  appointments.filter(
                    (p) => (p.status || "").toUpperCase() === "COMPLETED",
                  ).length
                }
                )
              </button>
            </div>

            {/* PATIENTS QUEUE LIST */}
            <div className="patient-queue-list">
              {filterAppointments.map((p) => {
                const name =
                  p.patient_name ||
                  p.patients?.user?.full_name ||
                  p.patients?.users?.full_name ||
                  `Bệnh nhân #${p.id}`;
                const doctorName =
                  p.doctor_name ||
                  p.doctors?.user?.full_name ||
                  p.doctors?.users?.full_name ||
                  "BS. Điều trị";
                return (
                  <div key={p.id} className={`patient-queue-item ${p.status}`}>
                    <div className="queue-item-left">
                      <div className="queue-item-top">
                        <h3 className="queue-patient-name">{name}</h3>
                        <span className="queue-patient-code">
                          BN-{p.id} • {doctorName}
                        </span>
                        <span
                          className={`queue-status-tag ${(
                            p.status || "pending"
                          ).toLowerCase()}`}
                        >
                          {(p.status || "").toUpperCase() === "PENDING"
                            ? "⏳ Chờ xác nhận"
                            : (p.status || "").toUpperCase() === "CONFIRM" ||
                                (p.status || "").toUpperCase() === "CONFIRMED"
                              ? "✅ Đã xác nhận"
                              : (p.status || "").toUpperCase() === "COMPLETED"
                                ? "🎉 Đã hoàn tất"
                                : p.status}
                        </span>
                      </div>
                      <p className="queue-symptom-text">
                        {p.reason || "Khám tổng quát"}
                      </p>
                      <div className="queue-vitals-row">
                        <span>
                          <strong>Bác sĩ:</strong> {doctorName}
                        </span>
                        <span>
                          <strong>Lịch hẹn:</strong>{" "}
                          {formatDateTime(
                            p.appointment_date,
                            p.appointment_time,
                          )}
                        </span>
                      </div>
                    </div>

                      <div className="queue-item-actions">
                        {(p.status || "").toUpperCase() === "PENDING" && (
                          <button
                            type="button"
                            className="btn-call-patient"
                            title="Xác nhận lịch khám"
                            onClick={() => handleConfirmAppointment(p.id, name)}
                          >
                            <span>✓ Xác nhận</span>
                          </button>
                        )}

                        {((p.status || "").toUpperCase() === "CONFIRM" ||
                          (p.status || "").toUpperCase() === "CONFIRMED") && (
                          <button
                            type="button"
                            className="btn-call-patient"
                            style={{
                              background: "#0284c7",
                              borderColor: "#0284c7",
                            }}
                            title="Kê đơn thuốc cho bệnh nhân"
                            onClick={() => setSelectedPatientForPrescription(p)}
                          >
                            <PillIcon size={16} />
                            <span>Kê đơn thuốc</span>
                          </button>
                        )}

                        {(p.status || "").toUpperCase() === "COMPLETED" && (
                          <button
                            type="button"
                            className="btn-icon-medical"
                            style={{
                              background: "#ecfdf5",
                              color: "#059669",
                              borderColor: "#a7f3d0",
                              padding: "8px 14px",
                            }}
                            title="Xem chi tiết ca khám"
                            onClick={() => setSelectedAppointmentForOverview(p)}
                          >
                            <RecordsIcon size={16} />
                            <span>Xem chi tiết</span>
                          </button>
                        )}
                      </div>
                    </div>
                );
              })}
              {filterAppointments.length === 0 && (
                <div className="empty-queue-notice">
                  Không tìm thấy bệnh nhân phù hợp với bộ lọc hiện tại.
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODAL KÊ ĐƠN THUỐC VIP (UI/UX READY) */}
        {selectedPatientForPrescription && (
          <PrescriptionModal
            patient={selectedPatientForPrescription}
            onClose={() => setSelectedPatientForPrescription(null)}
            onSave={async (formData) => {
              try {
                console.log("Gửi DTO kê đơn thuốc sang Backend:", formData);
                const res = await createEmrPrescription(formData);
                console.log("Kết quả từ Backend:", res);
                alert(
                  `✅ ${res?.message || "Lưu hồ sơ khám bệnh và kê đơn thuốc thành công!"}`,
                );

                setAppointments((prev) =>
                  prev.map((item) =>
                    String(item.id) ===
                    String(selectedPatientForPrescription.id)
                      ? { ...item, status: "COMPLETED" }
                      : item,
                  ),
                );
                getAppointment().then(setAppointments).catch(console.error);
              } catch (error) {
                console.error("Lỗi khi gửi đơn thuốc:", error);
                alert(
                  `⚠️ Lỗi từ máy chủ: ${error.message || "Không thể lưu đơn thuốc"}`,
                );
              }
            }}
          />
        )}

        {/* MODAL XEM TỔNG QUAN HỒ SƠ & ĐƠN THUỐC (OVERVIEW READY) */}
        {selectedAppointmentForOverview && (
          <MedicalRecordOverviewModal
            appointment={selectedAppointmentForOverview}
            onClose={() => setSelectedAppointmentForOverview(null)}
          />
        )}
      </div>
    </div>
  );
}
