import React from "react";
import "./Sidebar.css";
import {
  LogoCrossIcon,
  StethoscopeIcon,
  PatientsIcon,
  DoctorsIcon,
  CalendarIcon,
  RecordsIcon,
  PharmacyIcon,
  BillingIcon,
  SettingsIcon,
  ActivityIcon,
  ShieldCheckIcon,
  HeartPulseIcon,
  PillIcon,
  UserPatientIcon,
  DoctorBadgeIcon,
  ShieldAdminIcon,
} from "../../components/icons/HospitalIcons";

export default function Sidebar({
  isCollapsed = false,
  activeTab = "patients",
  onSelectTab = () => {},
  activeRole = "doctor",
  user = null,
}) {
  // 1. PATIENT MENU ITEMS
  const patientNavItems = {
    mainSectionTitle: "Sức khỏe",
    mainItems: [
      {
        id: "overview",
        label: "Tổng quan Sức khỏe",
        icon: <StethoscopeIcon size={20} />,
        badge: null,
      },
      {
        id: "appointments",
        label: "Lịch khám & Đặt chỗ",
        icon: <CalendarIcon size={20} />,
      
      },
      {
        id: "records",
        label: "Bệnh án",
        icon: <RecordsIcon size={20} />,
        badge: null,
      },
    ],
    secondarySectionTitle: "Quyền lợi & Tài khoản",
    secondaryItems: [
      {
        id: "billing",
        label: "Viện phí & Bảo hiểm",
        icon: <BillingIcon size={20} />,
        badge: null,
      },
      {
        id: "settings",
        label: "Cài đặt Cá nhân",
        icon: <SettingsIcon size={20} />,
        badge: null,
      },
    ],
  };

  // 2. DOCTOR MENU ITEMS (CLINICAL WORKSPACE)
  const doctorNavItems = {
    mainSectionTitle: "Lâm sàng & Bệnh án",
    mainItems: [
      {
        id: "patients",
        label: "Hàng đợi Khám bệnh",
        icon: <PatientsIcon size={20} />,
        badge: { text: "12 Đang chờ", type: "urgent" },
      },
      {
        id: "records",
        label: "Hồ sơ Bệnh án EMR",
        icon: <RecordsIcon size={20} />,
        badge: null,
      },
      {
        id: "pharmacy",
        label: "Kê đơn & Chỉ định",
        icon: <PharmacyIcon size={20} />,
        badge: null,
      },
    ],
    secondarySectionTitle: "Cá nhân & Ca trực",
    secondaryItems: [
      {
        id: "settings",
        label: "Cài đặt Tài khoản",
        icon: <SettingsIcon size={20} />,
        badge: null,
      },
    ],
  };

  // 3. ADMIN MENU ITEMS (HOSPITAL OPERATIONS)
  const adminNavItems = {
    mainSectionTitle: "Điều hành Bệnh viện",
    mainItems: [
      {
        id: "overview",
        label: "Trung tâm Điều hành",
        icon: <ActivityIcon size={20} />,
        badge: { text: "24/7 Live", type: "normal" },
      },
      {
        id: "doctors",
        label: "Quản lý Bác sĩ & Khoa",
        icon: <DoctorsIcon size={20} />,
        badge: null,
      },
      {
        id: "patients",
        label: "Tiếp nhận & Lưu lượng",
        icon: <PatientsIcon size={20} />,
        badge: { text: "+18%", type: "new" },
      },
      {
        id: "billing",
        label: "Doanh thu & Tài chính",
        icon: <BillingIcon size={20} />,
        badge: null,
      },
    ],
    secondarySectionTitle: "Hệ thống & Phân quyền",
    secondaryItems: [
      {
        id: "settings",
        label: "Cấu hình & Phân quyền",
        icon: <ShieldCheckIcon size={20} />,
        badge: null,
      },
    ],
  };

  // Select correct navigation based on activeRole
  const currentNav =
    activeRole === "patient"
      ? patientNavItems
      : activeRole === "admin"
        ? adminNavItems
        : doctorNavItems;

  // Profile data for sidebar footer
  const roleProfiles = {
    patient: {
      initials: "HN",
      name: "BN. Nguyễn Văn Hùng",
      roleText: "VIP Gold • BN-0891",
    },
    doctor: {
      initials: "BS",
      name: "BS. Trần Hoàng Nam",
      roleText: "Trưởng khoa • Tim mạch",
    },
    admin: {
      initials: "AD",
      name: "Ban Giám Đốc Viện",
      roleText: "Executive Admin Portal",
    },
  };

  const defaultProfile = roleProfiles[activeRole] || roleProfiles.doctor;
  const profile = {
    initials: user?.fullName
      ? user.fullName
          .split(" ")
          .map((w) => w[0])
          .join("")
          .slice(0, 2)
          .toUpperCase()
      : defaultProfile.initials,
    name: user?.fullName || defaultProfile.name,
    roleText: user?.department || user?.email || defaultProfile.roleText,
  };

  return (
    <aside
      className={`sidebar-container ${isCollapsed ? "collapsed" : ""} role-${activeRole}`}
      aria-label="Sidebar Điều hướng Bệnh viện"
    >
      {/* 1. BRAND LOGO */}
      <div className="sidebar-brand-area">
        <div className="brand-logo-wrapper">
          <LogoCrossIcon size={34} />
        </div>
        {!isCollapsed && (
          <div className="brand-text-content">
            <span className="brand-name">AURA HEALTH</span>
            <span className="brand-subtitle">
              {activeRole === "patient"
                ? "CỔNG BỆNH NHÂN VIP"
                : activeRole === "admin"
                  ? "CỔNG QUẢN TRỊ VIỆN"
                  : "CỔNG BÁC SĨ LÂM SÀNG"}
            </span>
          </div>
        )}
      </div>

      {/* 3. NAVIGATION LINKS */}
      <div className="sidebar-nav-list">
        <div className="nav-section-title">{currentNav.mainSectionTitle}</div>
        {(currentNav.mainItems || []).map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`nav-item-button ${isActive ? "active" : ""}`}
              title={isCollapsed ? item.label : ""}
            >
              <span className="nav-icon-wrapper">{item.icon}</span>
              {!isCollapsed && (
                <>
                  <span className="nav-label">{item.label}</span>
                  {item.badge && (
                    <span className={`nav-badge ${item.badge.type}`}>
                      {item.badge.text}
                    </span>
                  )}
                </>
              )}
            </button>
          );
        })}

        {currentNav.secondarySectionTitle &&
          currentNav.secondaryItems?.length > 0 && (
            <div className="nav-section-title" style={{ marginTop: "16px" }}>
              {currentNav.secondarySectionTitle}
            </div>
          )}
        {(currentNav.secondaryItems || []).map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`nav-item-button ${isActive ? "active" : ""}`}
              title={isCollapsed ? item.label : ""}
            >
              <span className="nav-icon-wrapper">{item.icon}</span>
              {!isCollapsed && (
                <>
                  <span className="nav-label">{item.label}</span>
                  {item.badge && (
                    <span className={`nav-badge ${item.badge.type}`}>
                      {item.badge.text}
                    </span>
                  )}
                </>
              )}
            </button>
          );
        })}
      </div>

      {/* 5. FOOTER USER PROFILE */}
      <div className="sidebar-footer">
        <div className="footer-avatar-wrapper">
          {profile.initials}
          <span className="online-status-dot"></span>
        </div>
        {!isCollapsed && (
          <div className="footer-user-details">
            <span className="footer-user-name">{profile.name}</span>
            <span className="footer-user-role">
              {profile.roleText}
            </span>
          </div>
        )}
      </div>
    </aside>
  );
}
