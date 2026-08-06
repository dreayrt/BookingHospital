import { fetchAPI } from "./apiClient";
export async function getDoctor() {
  return fetchAPI("doctor");
}

export async function getDepartments() {
  return fetchAPI("department");
}

export async function getDoctorsByDepartment(departmentId) {
  if (!departmentId) return [];
  return fetchAPI(`doctor/by-department/${departmentId}`);
}

