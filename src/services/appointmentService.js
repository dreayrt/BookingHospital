import { fetchAPI } from "./apiClient";
export async function getAppointment(params = {}) {
  const query = new URLSearchParams();
  if (params.userId) query.append("userId", params.userId);
  if (params.doctorId) query.append("doctorId", params.doctorId);
  if (params.patientId) query.append("patientId", params.patientId);
  if (params.username) query.append("username", params.username);
  const queryString = query.toString() ? `?${query.toString()}` : "";
  return fetchAPI(`appointment${queryString}`);
}

export async function createBooking(data) {
  return fetchAPI("appointment/booking", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
}

export async function confirmAppointment(id) {
  return fetchAPI(`appointment/${id}/confirm`, {
    method: "PATCH",
  });
}

export async function updateAppointmentStatus(id, status) {
  return fetchAPI(`appointment/${id}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ status }),
  });
}

export async function getAppointmentsByPatientId(patientId) {
  return fetchAPI(`appointment/patient/${patientId}`);
}

export async function getInvoiceStatus(invoiceCode) {
  return fetchAPI(`payment/invoice-status/${invoiceCode}`);
}

export async function getSepayConfig() {
  return fetchAPI(`payment/sepay-config`);
}
