import { fetchAPI } from "./apiClient";

export async function getDoctorScheduleByDoctorId(doctorId) {
  return fetchAPI(`doctor-schedules/doctor/${doctorId}`);
}

// Hàm gửi API Backend để lưu danh sách ca trực theo tháng cho bác sĩ
export async function bulkSaveDoctorSchedules(payload) {
  return fetchAPI(`doctor-schedules/bulk-save`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}
