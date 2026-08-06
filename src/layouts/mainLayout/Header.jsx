import React, { useState, useEffect } from "react";
import "./Header.css";
import {
  MenuIcon,
  SearchIcon,
  EmergencyIcon,
  ClockIcon,
  BellIcon,
  ChevronIcon,
} from "../../components/icons/HospitalIcons";
import RoleSwitcher from "../../components/roleSwitcher/RoleSwitcher";
import {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  clearAllNotifications,
} from "../../services/notificationService";

function formatRelativeTime(timeStr) {
  if (!timeStr) return "";
  try {
    const now = new Date();
    const date = new Date(timeStr);
    const diffMs = now - date;
    const diffSec = Math.floor(diffMs / 1000);
    if (diffSec < 60) return "Vừa xong";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} phút trước`;
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return `${diffHour} giờ trước`;
    const diffDay = Math.floor(diffHour / 24);
    if (diffDay < 7) return `${diffDay} ngày trước`;
    return date.toLocaleDateString("vi-VN");
  } catch (e) {
    return "";
  }
}

export default function Header({
  onToggleSidebar = () => {},
  isCollapsed = false,
  onTriggerEmergency = () => {},
  activeRole = "doctor",
  onSelectRole = () => {},
  onLogout = null,
  user = null,
}) {
  const [currentTime, setCurrentTime] = useState("");
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const timeStr = now.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
      const dateStr = now.toLocaleDateString("vi-VN", {
        weekday: "short",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
      setCurrentTime(`${timeStr}  |  ${dateStr}`);
    };

    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  const getUserParams = () => {
    let sessionUser = user || {};
    try {
      const saved = localStorage.getItem("aura_user_session");
      if (saved) {
        const parsed = JSON.parse(saved);
        sessionUser = { ...parsed, ...sessionUser };
      }
    } catch (e) {
      // ignore
    }
    return {
      role: activeRole,
      userId: sessionUser?.id || sessionUser?.userId || "",
      doctorId: sessionUser?.doctorId || (activeRole === "doctor" ? sessionUser?.id : ""),
      patientId: sessionUser?.patientId || (activeRole === "patient" ? sessionUser?.id : ""),
      email: sessionUser?.email || "",
      username: sessionUser?.username || "",
      phone: sessionUser?.phone || "",
    };
  };

  const loadNotifications = async () => {
    try {
      const params = getUserParams();
      const list = await getNotifications(params);
      setNotifications(list || []);
    } catch (e) {
      console.error("Lỗi khi tải thông báo:", e);
    }
  };

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 4000);
    return () => clearInterval(interval);
  }, [activeRole, user]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleMarkAsRead = async (e, id) => {
    e.stopPropagation();
    await markNotificationAsRead(id, activeRole);
    setNotifications((prev) =>
      prev.map((n) => (String(n.id) === String(id) ? { ...n, isRead: true } : n))
    );
  };

  const handleMarkAllAsRead = async (e) => {
    if (e) e.stopPropagation();
    await markAllNotificationsAsRead(getUserParams());
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    await deleteNotification(id, activeRole);
    setNotifications((prev) => prev.filter((n) => String(n.id) !== String(id)));
  };

  const handleClearAll = async (e) => {
    if (e) e.stopPropagation();
    await clearAllNotifications(getUserParams());
    setNotifications([]);
  };

  const handleNotificationClick = async (item) => {
    if (!item.isRead) {
      await markNotificationAsRead(item.id, activeRole);
      setNotifications((prev) =>
        prev.map((n) => (String(n.id) === String(item.id) ? { ...n, isRead: true } : n))
      );
    }
  };

  const profileByRole = {
    patient: {
      avatar: "HN",
      name: "BN. Văn Hùng",
      dept: "Aura VIP Gold",
      color: "#10B981",
    },
    doctor: {
      avatar: "HN",
      name: "BS. Hoàng Nam",
      dept: "Khoa Ngoại",
      color: "#0284C7",
    },
    admin: {
      avatar: "AD",
      name: "Ban Giám Đốc",
      dept: "Executive",
      color: "#F59E0B",
    },
  };

  const defaultProfile = profileByRole[activeRole] || profileByRole.doctor;
  const profile = {
    avatar: user?.fullName
      ? user.fullName
          .split(" ")
          .map((w) => w[0])
          .join("")
          .slice(0, 2)
          .toUpperCase()
      : defaultProfile.avatar,
    name: user?.fullName || defaultProfile.name,
    dept: user?.department || defaultProfile.dept,
    color: defaultProfile.color,
  };

  return (
    <header className="header-container" aria-label="Thanh điều hướng trên">
      {/* LEFT: SIDEBAR TOGGLE & SEARCH */}
      <div className="header-left-wrapper">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="sidebar-toggle-btn"
          aria-label="Thu gọn hoặc Mở rộng Sidebar"
          style={{ fontWeight: "bold", fontSize: "1.2rem" }}
        >
          <span>☰</span>
        </button>

        {/* Global Patient Search input bar */}
        <div className="medical-search-box">
          <input
            type="text"
            className="search-input"
            placeholder="Tìm Bệnh nhân, Mã BN, Bác sĩ, Đơn thuốc..."
            aria-label="Tìm kiếm y tế"
          />
        </div>
      </div>

      {/* RIGHT: CLOCK, NOTIFICATION BELL & PROFILE HOVER DROPDOWN */}
      <div className="header-right-wrapper">
        {/* Live Hospital Clock */}
        <div
          className="header-live-clock"
          title="Giờ hệ thống bệnh viện realtime"
        >
          <span className="clock-time-text">
            {currentTime || "Đang cập nhật..."}
          </span>
        </div>

        {/* Notification Bell Icon with Badge & VIP Dropdown */}
        <div style={{ position: "relative" }}>
          <button
            type="button"
            className={`header-icon-btn ${unreadCount > 0 ? "animate-bell-shake" : ""}`}
            title={`${unreadCount} thông báo mới`}
            aria-label="Thông báo"
            onClick={() => setShowNotifications((prev) => !prev)}
          >
            <BellIcon size={20} />
            {unreadCount > 0 && (
              <span className="notification-count">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <>
              <div
                className="notif-backdrop"
                onClick={() => setShowNotifications(false)}
              />
              <div
                className="notifications-dropdown-menu"
                role="region"
                aria-label="Danh sách thông báo"
              >
                <div className="notif-dropdown-header">
                  <div className="notif-header-title-box">
                    <span className="notif-title-text">Thông báo y tế</span>
                    {unreadCount > 0 && (
                      <span className="notif-unread-badge">
                        {unreadCount} mới
                      </span>
                    )}
                  </div>
                  <div className="notif-header-actions">
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        className="notif-action-btn"
                        onClick={handleMarkAllAsRead}
                        title="Đánh dấu tất cả là đã đọc"
                      >
                        ✓ Đã đọc hết
                      </button>
                    )}
                    {notifications.length > 0 && (
                      <button
                        type="button"
                        className="notif-action-btn notif-clear-btn"
                        onClick={handleClearAll}
                        title="Xóa toàn bộ thông báo"
                      >
                        Xóa tất cả
                      </button>
                    )}
                  </div>
                </div>

                <div className="notif-dropdown-body">
                  {notifications.length === 0 ? (
                    <div className="notif-empty-state">
                      <div className="notif-empty-icon">🔕</div>
                      <p className="notif-empty-title">
                        Không có thông báo nào
                      </p>
                      <p className="notif-empty-sub">
                        {activeRole === "patient"
                          ? "Khi đặt lịch khám thành công, thông báo sẽ hiển thị tại đây."
                          : activeRole === "doctor"
                          ? "Khi có bệnh nhân mới vào hàng đợi, thông báo sẽ hiển thị tại đây."
                          : "Danh sách thông báo hiện đang trống."}
                      </p>
                    </div>
                  ) : (
                    notifications.map((item) => (
                      <div
                        key={item.id}
                        className={`notif-item-card ${
                          item.isRead ? "read" : "unread"
                        }`}
                        onClick={() => handleNotificationClick(item)}
                      >
                        <div className="notif-item-icon-wrap">
                          {item.role === "patient" ? (
                            <span className="notif-icon-patient">🎉</span>
                          ) : (
                            <span className="notif-icon-doctor">🏥</span>
                          )}
                        </div>
                        <div className="notif-item-content">
                          <div className="notif-item-top">
                            <span className="notif-item-title">
                              {item.title}
                            </span>
                            <span className="notif-item-time">
                              {formatRelativeTime(item.createdAt)}
                            </span>
                          </div>
                          <p className="notif-item-message">{item.message}</p>
                        </div>
                        <div
                          className="notif-item-hover-actions"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {!item.isRead && (
                            <button
                              type="button"
                              className="notif-hover-btn read-btn"
                              onClick={(e) => handleMarkAsRead(e, item.id)}
                              title="Đánh dấu đã đọc"
                            >
                              ●
                            </button>
                          )}
                          <button
                            type="button"
                            className="notif-hover-btn delete-btn"
                            onClick={(e) => handleDelete(e, item.id)}
                            title="Xóa thông báo"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Dynamic User Profile Pill with Hover Dropdown */}
        <div className="header-profile-wrapper">
          <div className="header-profile-pill" title={`Hồ sơ: ${profile.name}`}>
            <div
              className="profile-avatar-circle"
              style={{ backgroundColor: profile.color }}
            >
              {profile.avatar}
            </div>
            <div className="profile-info-text">
              <span className="profile-name-label">{profile.name}</span>
              <span className="profile-dept-label">{profile.dept}</span>
            </div>
            <ChevronIcon size={14} direction="down" />
          </div>

          {/* HOVER DROPDOWN MENU CONTAINING USER DETAILS & LOGOUT BUTTON */}
          <div className="profile-dropdown-menu">
            <div className="dropdown-header-info">
              <span className="dropdown-user-name">{profile.name}</span>
              <span className="dropdown-user-email">
                {user?.email || profile.dept}
              </span>
            </div>

            {onLogout && (
              <button
                type="button"
                className="dropdown-logout-btn"
                onClick={onLogout}
                title="Đăng xuất khỏi tài khoản"
                style={{ cursor: "pointer" }}
              >
                <span>Đăng xuất hệ thống</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
