import React, { useState } from "react";
import "./PrescriptionModal.css";
import { PillIcon } from "../../components/icons/HospitalIcons";

export default function PrescriptionModal({ patient, onClose, onSave }) {
  // Clinical Assessment state (4 fields)
  const [symptoms, setSymptoms] = useState(
    patient?.reason || "Đau đầu, chóng mặt, sốt nhẹ 38°C",
  );
  const [diagnosis, setDiagnosis] = useState("");
  const [treatmentPlan, setTreatmentPlan] = useState("");
  const [notes, setNotes] = useState("");

  // Medicine list state (5 fields per medicine item)
  const [medicines, setMedicines] = useState([
    {
      id: Date.now(),
      medicineName: "",
      dosage: "",
      frequency: "2 lần/ngày (Sáng - Tối)",
      duration: "7 ngày",
      instructions: "Uống sau khi ăn no 30 phút",
    },
  ]);

  // Demo auto-fill data for testing
  const handleAutoFillDemo = () => {
    setSymptoms(
      "Đau ngực trái từng cơn, hồi hộp, nhịp tim nhanh 96 l/p, huyết áp 145/95 mmHg",
    );
    setDiagnosis(
      "Tăng huyết áp vô căn (I10) - Theo dõi Rối loạn nhịp tim ngoại trú",
    );
    setTreatmentPlan(
      "Điều trị ngoại trú theo phác đồ hạ áp kết hợp nghỉ ngơi, giảm muối (ăn nhạt < 5g/ngày), kiểm soát huyết áp sáng-tối đều đặn",
    );
    setNotes(
      "Tái khám sau 14 ngày hoặc ngay lập tức nếu có dấu hiệu khó thở, đau ngực kéo dài > 15 phút",
    );
    setMedicines([
      {
        id: 101,
        medicineName: "Amlodipine 5mg",
        dosage: "1 viên/lần",
        frequency: "1 lần/ngày (8h00 Sáng)",
        duration: "14 ngày",
        instructions: "Uống cố định vào buổi sáng, không được tự ý ngưng thuốc",
      },
      {
        id: 102,
        medicineName: "Concor 2.5mg (Bisoprolol)",
        dosage: "1 viên/lần",
        frequency: "1 lần/ngày (Sáng sau ăn)",
        duration: "14 ngày",
        instructions: "Uống cùng Amlodipine sau bữa điểm tâm sáng",
      },
    ]);
  };

  // Add new blank medicine row
  const handleAddMedicine = () => {
    setMedicines((prev) => [
      ...prev,
      {
        id: Date.now() + Math.random(),
        medicineName: "",
        dosage: "",
        frequency: "2 lần/ngày (Sáng - Tối)",
        duration: "7 ngày",
        instructions: "Uống sau khi ăn no",
      },
    ]);
  };

  // Remove medicine row
  const handleRemoveMedicine = (id) => {
    if (medicines.length <= 1) {
      alert("⚠️ Đơn thuốc cần tối thiểu 1 loại thuốc!");
      return;
    }
    setMedicines((prev) => prev.filter((m) => m.id !== id));
  };

  // Update specific medicine field
  const handleMedicineChange = (id, field, value) => {
    setMedicines((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    );
  };

  // Submit Handler
  const handleSubmit = (e) => {
    e.preventDefault();

    // Validate required diagnosis and medicine name
    if (!diagnosis.trim()) {
      alert("⚠️ Vui lòng nhập Chẩn đoán bệnh cho bệnh nhân!");
      return;
    }

    for (let i = 0; i < medicines.length; i++) {
      if (!medicines[i].medicineName.trim()) {
        alert(`⚠️ Vui lòng nhập Tên thuốc cho thuốc số #${i + 1}!`);
        return;
      }
    }

    const prescriptionPayload = {
      appointmentId: Number(patient?.id || 0),
      symptoms: symptoms || "",
      diagnosis: diagnosis || "",
      treatmentPlan: treatmentPlan || "",
      notes: notes || "",
      medicines: medicines.map((m) => ({
        medicineName: m.medicineName,
        dosage: m.dosage || "",
        frequency: m.frequency || "",
        duration: m.duration || "",
        instruction: m.instruction || m.instructions || "",
      })),
    };

    if (onSave) {
      onSave(prescriptionPayload);
    }
    onClose();
  };

  const patientDisplayName =
    patient?.patient_name ||
    patient?.fullName ||
    patient?.name ||
    "Nguyễn Thị Hoa";

  return (
    <div
      className="prescription-modal-overlay"
      onClick={(e) => {
        if (e.target.className === "prescription-modal-overlay") {
          onClose();
        }
      }}
    >
      <div className="prescription-modal-container">
        {/* MODAL HEADER */}
        <div className="prescription-modal-header">
          <div className="prescription-modal-header-left">
            <div className="prescription-modal-icon-badge">💊</div>
            <div className="prescription-modal-header-title">
              <h2>Lập Hồ Sơ Khám & Kê Đơn Thuốc </h2>
              <p>
                Hệ thống Quản lý Y lệnh & Toa thuốc điện tử chuẩn Bộ Y Tế
              </p>
            </div>
          </div>
          <button
            type="button"
            className="prescription-modal-close-btn"
            onClick={onClose}
            title="Đóng cửa sổ"
          >
            ✕
          </button>
        </div>

        {/* PATIENT RIBBON BANNER */}
        <div className="prescription-patient-ribbon">
          <div className="prescription-patient-info-list">
            <span className="patient-info-badge">
              🧑 Bệnh nhân: <strong>{patientDisplayName}</strong>
            </span>
            <span className="patient-info-badge">
              🏷️ Mã hồ sơ: <strong>BN-{patient?.id || 6}</strong>
            </span>
            <span className="patient-info-badge">
              🩺 Bác sĩ điều trị:{" "}
              <strong>{patient?.doctor_name || "BS. CK2 Trần Hoàng Nam"}</strong>
            </span>
            <span className="patient-info-badge">
              📅 Lịch hẹn: <strong>08:00 • 15/6/2026</strong>
            </span>
          </div>
          
        </div>

        {/* MODAL BODY (SCROLLABLE FORM) */}
        <form className="prescription-modal-body" onSubmit={handleSubmit}>
          {/* SECTION 1: CHẨN ĐOÁN & LÂM SÀNG */}
          <div className="prescription-section">
            <div className="prescription-section-header">
              <div className="prescription-section-title">
                <span className="prescription-section-title-icon">🩺</span>
                <span>Chẩn Đoán Bệnh & Chỉ Định Lâm Sàng</span>
              </div>
            </div>

            <div className="prescription-form-grid-2">
              <div className="prescription-form-group">
                <label>
                  <span>Triệu chứng lâm sàng (Symptoms)</span>
                </label>
                <textarea
                  placeholder="Mô tả triệu chứng, dấu hiệu sinh tồn, tình trạng bệnh nhân..."
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  rows="3"
                />
              </div>

              <div className="prescription-form-group">
                <label>
                  <span>
                    Chẩn đoán bệnh (Diagnosis){" "}
                    <span className="label-required">*</span>
                  </span>
                </label>
                <textarea
                  placeholder="Mã ICD-10 hoặc mô tả chẩn đoán xác định..."
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  rows="3"
                  required
                />
              </div>
            </div>

            <div
              className="prescription-form-grid-2"
              style={{ marginTop: "18px" }}
            >
              <div className="prescription-form-group">
                <label>
                  <span>Phác đồ điều trị (Treatment Plan)</span>
                </label>
                <textarea
                  placeholder="Mô tả hướng điều trị, kiểm soát dinh dưỡng, chế độ nghỉ ngơi..."
                  value={treatmentPlan}
                  onChange={(e) => setTreatmentPlan(e.target.value)}
                  rows="2"
                />
              </div>

              <div className="prescription-form-group">
                <label>
                  <span>Ghi chú y lệnh / Lời dặn (Notes)</span>
                </label>
                <textarea
                  placeholder="Lời dặn cho bệnh nhân, lịch tái khám, theo dõi dấu hiệu bất thường..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows="2"
                />
              </div>
            </div>
          </div>

          {/* SECTION 2: ĐƠN THUỐC & LIỀU DÙNG (DYNAMIC LIST) */}
          <div className="prescription-section">
            <div className="prescription-section-header">
              <div className="prescription-section-title">
                <span className="prescription-section-title-icon">💊</span>
                <span>Danh Sách Thuốc & Hướng Dẫn Sử Dụng</span>
              </div>
              <span
                style={{
                  fontSize: "0.85rem",
                  color: "#0284c7",
                  fontWeight: "600",
                }}
              >
                Tổng {medicines.length} loại thuốc trong đơn
              </span>
            </div>

            <div className="medicines-list-container">
              {medicines.map((item, index) => (
                <div key={item.id} className="medicine-card-item">
                  <div className="medicine-card-header">
                    <span>
                      💊 Thuốc #{index + 1}:{" "}
                      {item.medicineName || "Chưa nhập tên thuốc"}
                    </span>
                    {medicines.length > 1 && (
                      <button
                        type="button"
                        className="btn-remove-medicine"
                        onClick={() => handleRemoveMedicine(item.id)}
                        title="Xóa thuốc này khỏi đơn"
                      >
                        🗑️ Xóa thuốc
                      </button>
                    )}
                  </div>

                  {/* ROW 1: TEN THUOC - LIEU LUONG - TAN SUAT */}
                  <div className="prescription-form-grid-3">
                    <div className="prescription-form-group">
                      <label>
                        <span>
                          Tên thuốc (Medicine Name){" "}
                          <span className="label-required">*</span>
                        </span>
                      </label>
                      <input
                        type="text"
                        placeholder="Ví dụ: Amlodipine 5mg, Paracetamol 500mg..."
                        value={item.medicineName}
                        onChange={(e) =>
                          handleMedicineChange(
                            item.id,
                            "medicineName",
                            e.target.value,
                          )
                        }
                        required
                      />
                    </div>

                    <div className="prescription-form-group">
                      <label>
                        <span>
                          Liều lượng (Dosage){" "}
                          <span className="label-required">*</span>
                        </span>
                      </label>
                      <input
                        type="text"
                        placeholder="Ví dụ: 1 viên/lần, 10ml/lần..."
                        value={item.dosage}
                        onChange={(e) =>
                          handleMedicineChange(
                            item.id,
                            "dosage",
                            e.target.value,
                          )
                        }
                        required
                      />
                    </div>

                    <div className="prescription-form-group">
                      <label>
                        <span>Tần suất uống (Frequency)</span>
                      </label>
                      <input
                        type="text"
                        placeholder="Ví dụ: 2 lần/ngày (Sáng - Tối)"
                        value={item.frequency}
                        onChange={(e) =>
                          handleMedicineChange(
                            item.id,
                            "frequency",
                            e.target.value,
                          )
                        }
                      />
                    </div>
                  </div>

                  {/* ROW 2: THOI GIAN DIEU TRI - LUU Y KHI DUNG */}
                  <div
                    className="prescription-form-grid-2"
                    style={{ marginTop: "14px" }}
                  >
                    <div className="prescription-form-group">
                      <label>
                        <span>Thời gian điều trị (Duration)</span>
                      </label>
                      <input
                        type="text"
                        placeholder="Ví dụ: 7 ngày, 10 ngày, 14 ngày..."
                        value={item.duration}
                        onChange={(e) =>
                          handleMedicineChange(
                            item.id,
                            "duration",
                            e.target.value,
                          )
                        }
                      />
                    </div>

                    <div className="prescription-form-group">
                      <label>
                        <span>Lưu ý khi dùng thuốc (Instructions)</span>
                      </label>
                      <input
                        type="text"
                        placeholder="Ví dụ: Uống sau khi ăn no, uống nhiều nước..."
                        value={item.instructions}
                        onChange={(e) =>
                          handleMedicineChange(
                            item.id,
                            "instructions",
                            e.target.value,
                          )
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}

              <button
                type="button"
                className="btn-add-medicine"
                onClick={handleAddMedicine}
              >
                <span>➕ Thêm Thuốc Khác Vào Đơn (Add Another Medicine)</span>
              </button>
            </div>
          </div>

          {/* MODAL FOOTER */}
          <div className="prescription-modal-footer">
            <div className="prescription-modal-footer-left">
              <span>🔒 Ký xác nhận bởi Bác sĩ điều trị theo chuẩn EMR</span>
            </div>
            <div className="prescription-modal-footer-right">
              <button
                type="button"
                className="btn-modal-cancel"
                onClick={onClose}
              >
                Hủy bỏ
              </button>
              <button type="submit" className="btn-modal-submit-prescription">
                <PillIcon size={18} />
                <span>Lưu Hồ Sơ & Phát Hành Đơn Thuốc</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
