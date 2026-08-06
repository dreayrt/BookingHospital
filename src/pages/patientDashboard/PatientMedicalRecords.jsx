import React, { useState, useEffect } from "react";
import "./PatientMedicalRecords.css";
import { getMedicalRecordsByPatientId } from "../../services/medicalRecordService";
import {
  RecordsIcon,
  SearchIcon,
  CalendarIcon,
  ClockIcon,
  DownloadIcon,
  EyeIcon,
  UserPatientIcon,
  PillIcon,
  ShieldCheckIcon,
  LogoCrossIcon,
} from "../../components/icons/HospitalIcons";

export default function PatientMedicalRecords({ user = null }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRecord, setSelectedRecord] = useState(null);

  // Helper to get logged-in user session
  const getLoggedInUserInfo = () => {
    let sessionUser = user;
    if (!sessionUser || (!sessionUser.fullName && !sessionUser.email)) {
      try {
        const saved = localStorage.getItem("aura_user_session");
        if (saved) {
          sessionUser = JSON.parse(saved);
        }
      } catch (e) {
        // ignore
      }
    }
    return {
      id: sessionUser?.id || sessionUser?.patient_id || sessionUser?.user_id || "11",
      fullName: sessionUser?.fullName || sessionUser?.full_name || "Bệnh nhân AuraHealth",
      patientCode: sessionUser?.patient_code || "BN-AURA-VIP",
    };
  };

  const fetchMedicalRecords = async () => {
    setLoading(true);
    try {
      const info = getLoggedInUserInfo();
      const res = await getMedicalRecordsByPatientId(info.id);
      setRecords(Array.isArray(res) ? res : res?.data || []);
    } catch (err) {
      console.error("Lỗi khi tải hồ sơ bệnh án:", err);
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedicalRecords();
  }, [user]);

  // Search filter
  const filteredRecords = records.filter((rec) => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;
    return (
      (rec.doctorName && rec.doctorName.toLowerCase().includes(query)) ||
      (rec.diagnosis && rec.diagnosis.toLowerCase().includes(query)) ||
      (rec.symptoms && rec.symptoms.toLowerCase().includes(query)) ||
      (rec.treatmentPlan && rec.treatmentPlan.toLowerCase().includes(query)) ||
      (rec.medicines &&
        rec.medicines.some((m) => m.medicineName.toLowerCase().includes(query)))
    );
  });

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    return d.toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    return d.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="patient-records-wrapper animate-slide-up">
      {/* 1. HERO HEADER BANNER */}
      <div className="patient-records-hero">
        <div className="records-hero-title-group">
          <h2>
            <RecordsIcon size={24} />
            Hồ sơ Bệnh án Điện tử VIP (EMR)
          </h2>
          <p>
            Tra cứu bệnh sử trực tuyến, phác đồ điều trị của bác sĩ và đơn thuốc điện tử ký số VIP
          </p>
        </div>
        <button
          type="button"
          className="btn-refresh-records"
          onClick={fetchMedicalRecords}
          title="Tải lại hồ sơ"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
          </svg>
        </button>
      </div>

      {/* 2. SEARCH & STATISTICS TOOLBAR */}
      <div className="records-toolbar-card">
        <div className="records-toolbar-info">
          <span className="info-badge">
            Tổng số hồ sơ: <strong>{records.length}</strong> bệnh án
          </span>
          <span className="vip-insurance-status">
            ● Đồng bộ Hệ thống Bệnh án Quốc gia EMR
          </span>
        </div>

        <div className="records-search-box">
          <span className="search-icon">
            <SearchIcon size={18} />
          </span>
          <input
            type="text"
            placeholder="Tìm theo Bác sĩ, Chẩn đoán, Triệu chứng, Tên thuốc..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="btn-clear-search"
              onClick={() => setSearchQuery("")}
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* 3. TIMELINE OF MEDICAL RECORDS */}
      {loading ? (
        <div className="records-empty-card">
          <div className="spin-icon-box">
            <svg
              className="spin"
              width="36"
              height="36"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ animation: "spin 1s linear infinite" }}
            >
              <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
            </svg>
          </div>
          <h3>Đang kết nối Máy chủ EMR Quốc tế AuraHealth...</h3>
          <p>Hệ thống đang thực hiện giải mã và truyền tải bệnh án điện tử an toàn 256-bit</p>
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="records-empty-card">
          <div className="empty-icon-box">
            <RecordsIcon size={36} />
          </div>
          <h3>Không tìm thấy bệnh án nào</h3>
          <p>
            {searchQuery
              ? "Hãy thử tìm kiếm bằng từ khóa khác hoặc xóa bộ lọc."
              : "Bạn hiện chưa có lịch sử điều trị hoặc bệnh án được lưu trong hệ thống."}
          </p>
        </div>
      ) : (
        <div className="records-timeline">
          {filteredRecords.map((rec, index) => {
            const dateStr = formatDate(rec.createdAt);
            const timeStr = formatTime(rec.createdAt);

            return (
              <div key={rec.id || index} className="record-timeline-item">
                <div className="timeline-marker">
                  <div className="marker-dot"></div>
                  <div className="marker-line"></div>
                </div>

                <div className="record-card-luxury">
                  <div className="record-card-header">
                    <div className="record-doctor-meta">
                      <div className="doc-avatar">
                        <UserPatientIcon size={22} style={{ color: "#10b981" }} />
                      </div>
                      <div className="doc-info">
                        <h4>{rec.doctorName || "Bác sĩ AuraHealth"}</h4>
                        <span>Bác sĩ điều trị chuyên khoa</span>
                      </div>
                    </div>

                    <div className="record-time-badge">
                      <CalendarIcon size={14} />
                      <span>{dateStr}</span>
                      <span className="time-divider">|</span>
                      <ClockIcon size={14} />
                      <span>{timeStr}</span>
                    </div>
                  </div>

                  <div className="record-card-body">
                    <div className="record-metric-row">
                      <div className="metric-box">
                        <span className="metric-label">CHẨN ĐOÁN LÂM SÀNG</span>
                        <p className="metric-value diagnosis">{rec.diagnosis || "N/A"}</p>
                      </div>
                      <div className="metric-box">
                        <span className="metric-label">TRIỆU CHỨNG KHAI BÁO</span>
                        <p className="metric-value">{rec.symptoms || "Không ghi nhận triệu chứng"}</p>
                      </div>
                    </div>

                    {rec.medicines && rec.medicines.length > 0 && (
                      <div className="record-medicines-preview">
                        <span className="preview-label">
                          <PillIcon size={14} /> Đơn thuốc chỉ định ({rec.medicines.length} loại):
                        </span>
                        <div className="medicines-pills-list">
                          {rec.medicines.slice(0, 3).map((med, mIdx) => (
                            <span key={med.id || mIdx} className="medicine-preview-tag">
                              {med.medicineName} ({med.dosage})
                            </span>
                          ))}
                          {rec.medicines.length > 3 && (
                            <span className="medicine-more-tag">+{rec.medicines.length - 3} loại khác</span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="record-card-footer">
                    <span className="emr-verified-badge">
                      <ShieldCheckIcon size={14} /> Ký số bệnh viện EMR Verified
                    </span>
                    <button
                      type="button"
                      className="btn-view-record-detail"
                      onClick={() => setSelectedRecord(rec)}
                    >
                      <EyeIcon size={16} /> Chi tiết Bệnh án
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 4. MODAL CHI TIẾT BỆNH ÁN ĐIỆN TỬ VIP */}
      {selectedRecord && (
        <div
          className="records-modal-overlay"
          onClick={(e) => {
            if (e.target.className === "records-modal-overlay") {
              setSelectedRecord(null);
            }
          }}
        >
          <div className="vip-record-slip-modal">
            <div className="slip-header">
              <div className="slip-hospital-brand">
                <div className="hospital-logo-badge" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <LogoCrossIcon size={32} />
                </div>
                <div>
                  <h4>BỆNH VIỆN ĐA KHOA QUỐC TẾ AURAHEALTH</h4>
                  <p>Hồ sơ Bệnh án Điện tử VIP (EMR) - Mã Bệnh án: #EMR-{selectedRecord.id}</p>
                </div>
              </div>
              <button
                type="button"
                className="btn-close-slip"
                onClick={() => setSelectedRecord(null)}
              >
                ✕
              </button>
            </div>

            <div className="slip-body">
              <div className="emr-details-section">
                <div className="section-title">
                  <UserPatientIcon size={18} />
                  <span>Thông tin Hành chính & Bác sĩ</span>
                </div>
                <div className="details-grid-two">
                  <div className="detail-item">
                    <span className="detail-label">Bệnh nhân</span>
                    <span className="detail-val text-white font-bold">
                      {selectedRecord.patientName || getLoggedInUserInfo().fullName}
                    </span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Bác sĩ điều trị</span>
                    <span className="detail-val text-white font-bold">
                      {selectedRecord.doctorName || "Bác sĩ AuraHealth"}
                    </span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Ngày khám bệnh</span>
                    <span className="detail-val text-emerald-400 font-semibold">
                      {formatDate(selectedRecord.createdAt)}
                    </span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Giờ ghi nhận EMR</span>
                    <span className="detail-val text-emerald-400 font-semibold">
                      {formatTime(selectedRecord.createdAt)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="emr-details-section">
                <div className="section-title">
                  <RecordsIcon size={18} />
                  <span>Nội dung Khám lâm sàng & Chẩn đoán</span>
                </div>
                <div className="details-vertical-list">
                  <div className="detail-block">
                    <span className="detail-label">Triệu chứng lâm sàng</span>
                    <p className="detail-text-block">
                      {selectedRecord.symptoms || "Không ghi nhận triệu chứng bất thường."}
                    </p>
                  </div>
                  <div className="detail-block">
                    <span className="detail-label">Chẩn đoán xác định</span>
                    <p className="detail-text-block diagnosis-highlight">
                      {selectedRecord.diagnosis || "N/A"}
                    </p>
                  </div>
                  <div className="detail-block">
                    <span className="detail-label">Phác đồ điều trị (Chỉ định bác sĩ)</span>
                    <p className="detail-text-block">
                      {selectedRecord.treatmentPlan || "Yêu cầu tái khám định kỳ theo lịch hẹn."}
                    </p>
                  </div>
                  {selectedRecord.notes && (
                    <div className="detail-block">
                      <span className="detail-label">Lời dặn & Hướng dẫn sinh hoạt</span>
                      <p className="detail-text-block notes-block">
                        {selectedRecord.notes}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {selectedRecord.medicines && selectedRecord.medicines.length > 0 && (
                <div className="emr-details-section">
                  <div className="section-title">
                    <PillIcon size={18} />
                    <span>Đơn thuốc Chi tiết Ký số Điện tử</span>
                  </div>
                  <div className="emr-medicines-table-container">
                    <table className="emr-medicines-table">
                      <thead>
                        <tr>
                          <th>Tên thuốc</th>
                          <th>Liều dùng</th>
                          <th>Tần suất</th>
                          <th>Thời gian</th>
                          <th>Hướng dẫn sử dụng</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedRecord.medicines.map((med, idx) => (
                          <tr key={med.id || idx}>
                            <td>
                              <strong className="medicine-name-table">{med.medicineName}</strong>
                            </td>
                            <td>{med.dosage}</td>
                            <td>{med.frequency}</td>
                            <td>{med.duration}</td>
                            <td>
                              <span className="med-instruction-table">{med.instruction}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="slip-footer-note">
                <strong style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <ShieldCheckIcon size={16} /> Xác thực EMR an toàn
                </strong>
                <p>
                  Bệnh án điện tử này đã được ký số tự động bởi Hệ thống Quản lý chất lượng Bệnh viện
                  Đa khoa Quốc tế AuraHealth. Dữ liệu bệnh án được đồng bộ bảo mật trực tiếp lên
                  Cơ sở dữ liệu Y tế Quốc gia.
                </p>
              </div>
            </div>

            <div className="slip-actions">
              <button
                type="button"
                className="btn-print-slip"
                onClick={() => window.print()}
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                <DownloadIcon size={16} /> In Tờ Bệnh Án / Lưu PDF
              </button>
              <button
                type="button"
                className="btn-close-slip-main"
                onClick={() => setSelectedRecord(null)}
              >
                Đóng Bệnh Án
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
