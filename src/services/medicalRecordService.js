import { fetchAPI } from "./apiClient";
export async function getMedicalRecords() {
  return fetchAPI("medical-records");
}

export async function getPatientFlowSummary(startDate, type = "month") {
  const query = new URLSearchParams({
    startDate: startDate,
    type: type,
  }).toString();
  return fetchAPI(`medical-records/statistics/patient-flow?${query}`);
}

export async function createEmrPrescription(payload) {
  return fetchAPI("medical-records/emr-prescription", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}

export async function getEmrByAppointmentId(appointmentId) {
  return fetchAPI(`medical-records/appointment/${appointmentId}`);
}

export async function getMedicalRecordsByPatientId(patientId) {
  return fetchAPI(`medical-records/patient/${patientId}`);
}