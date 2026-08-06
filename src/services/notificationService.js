import { fetchAPI } from "./apiClient";

const LOCAL_KEY_PREFIX = "aura_notifications_";

// Helper để lấy danh sách từ localStorage (fallback / offline)
const getLocalNotifications = (role = "patient") => {
  try {
    const raw = localStorage.getItem(`${LOCAL_KEY_PREFIX}${role}`);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    return [];
  }
};

const saveLocalNotifications = (role = "patient", list = []) => {
  try {
    localStorage.setItem(`${LOCAL_KEY_PREFIX}${role}`, JSON.stringify(list));
  } catch (e) {
    // Ignore
  }
};

/**
 * Thêm thông báo local (fallback & tức thì cho demo/offline)
 */
export const addLocalNotification = (notif) => {
  const role = notif.role || "patient";
  const currentList = getLocalNotifications(role);
  const newItem = {
    id: notif.id || `${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title: notif.title || "Thông báo mới",
    message: notif.message || "",
    role: role,
    targetId: notif.targetId || "ALL",
    email: notif.email || "",
    phone: notif.phone || "",
    type: notif.type || "INFO",
    isRead: false,
    createdAt: notif.createdAt || new Date().toISOString(),
  };

  currentList.unshift(newItem);
  const trimmed = currentList.slice(0, 100);
  saveLocalNotifications(role, trimmed);
  return newItem;
};

/**
 * Lấy danh sách thông báo theo role và thông tin user
 */
export async function getNotifications(params = {}) {
  const role = params.role || "patient";
  const queryParams = new URLSearchParams();
  if (params.role) queryParams.append("role", params.role);
  if (params.userId) queryParams.append("userId", String(params.userId));
  if (params.doctorId) queryParams.append("doctorId", String(params.doctorId));
  if (params.patientId) queryParams.append("patientId", String(params.patientId));
  if (params.email) queryParams.append("email", params.email);
  if (params.username) queryParams.append("username", params.username);
  if (params.phone) queryParams.append("phone", params.phone);

  const queryStr = queryParams.toString();
  const endpoint = queryStr ? `notification?${queryStr}` : `notification`;

  try {
    const serverList = await fetchAPI(endpoint, {
      method: "GET",
    });

    // Merge với local fallback và deduplicate theo ID hoặc title+message
    const localList = getLocalNotifications(role);
    const combined = Array.isArray(serverList) ? [...serverList, ...localList] : localList;

    const seen = new Set();
    const result = [];
    for (const item of combined) {
      const key = item.id || `${item.title}-${item.createdAt}`;
      if (!seen.has(key)) {
        seen.add(key);
        result.push(item);
      }
    }

    // Sắp xếp theo thời gian mới nhất
    result.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    return result;
  } catch (error) {
    // Fallback sang localStorage nếu Server offline
    return getLocalNotifications(role);
  }
}

/**
 * Đánh dấu 1 thông báo đã đọc
 */
export async function markNotificationAsRead(id, role = "patient") {
  // Cập nhật local trước
  const list = getLocalNotifications(role);
  const item = list.find((n) => String(n.id) === String(id));
  if (item) {
    item.isRead = true;
    saveLocalNotifications(role, list);
  }

  try {
    await fetchAPI(`notification/${id}/read`, {
      method: "PATCH",
    });
  } catch (err) {
    // Ignore server error on offline
  }
  return true;
}

/**
 * Đánh dấu tất cả thông báo của role đã đọc
 */
export async function markAllNotificationsAsRead(params = {}) {
  const role = params.role || "patient";
  const list = getLocalNotifications(role);
  list.forEach((n) => {
    n.isRead = true;
  });
  saveLocalNotifications(role, list);

  const queryParams = new URLSearchParams();
  if (params.role) queryParams.append("role", params.role);
  if (params.userId) queryParams.append("userId", String(params.userId));
  if (params.doctorId) queryParams.append("doctorId", String(params.doctorId));
  if (params.patientId) queryParams.append("patientId", String(params.patientId));
  if (params.email) queryParams.append("email", params.email);

  const queryStr = queryParams.toString();
  const endpoint = queryStr ? `notification/read-all?${queryStr}` : `notification/read-all`;

  try {
    await fetchAPI(endpoint, {
      method: "PATCH",
    });
  } catch (err) {
    // Ignore offline error
  }
  return true;
}

/**
 * Xóa 1 thông báo
 */
export async function deleteNotification(id, role = "patient") {
  const list = getLocalNotifications(role);
  const updated = list.filter((n) => String(n.id) !== String(id));
  saveLocalNotifications(role, updated);

  try {
    await fetchAPI(`notification/${id}`, {
      method: "DELETE",
    });
  } catch (err) {
    // Ignore offline error
  }
  return true;
}

/**
 * Xóa toàn bộ thông báo
 */
export async function clearAllNotifications(params = {}) {
  const role = params.role || "patient";
  saveLocalNotifications(role, []);

  const queryParams = new URLSearchParams();
  if (params.role) queryParams.append("role", params.role);
  if (params.userId) queryParams.append("userId", String(params.userId));
  if (params.doctorId) queryParams.append("doctorId", String(params.doctorId));
  if (params.patientId) queryParams.append("patientId", String(params.patientId));
  if (params.email) queryParams.append("email", params.email);

  const queryStr = queryParams.toString();
  const endpoint = queryStr ? `notification/clear-all?${queryStr}` : `notification/clear-all`;

  try {
    await fetchAPI(endpoint, {
      method: "DELETE",
    });
  } catch (err) {
    // Ignore offline error
  }
  return true;
}
