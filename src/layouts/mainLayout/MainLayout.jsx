import React, { useState } from "react";
import "./MainLayout.css";
import Sidebar from "./Sidebar";
import Header from "./Header";
import PatientDashboard from "../../pages/patientDashboard/PatientDashboard";
import DoctorDashboard from "../../pages/doctorDashboard/DoctorDashboard";
import AdminDashboard from "../../pages/adminDashboard/AdminDashboard";
import {
  EmergencyIcon,
  ChevronIcon,
  StethoscopeIcon,
  UserPatientIcon,
  DoctorBadgeIcon,
  ShieldAdminIcon,
} from "../../components/icons/HospitalIcons";

export default function MainLayout({ children, user = null, onLogout = null }) {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState(
    user?.role === "patient" || user?.role === "admin" ? "overview" : "patients"
  );
  const activeRole = user?.role || "doctor"; // STRICT RBAC: Khóa cố định role theo user đăng nhập
  const [showEmergencyBanner, setShowEmergencyBanner] = useState(false);
  const [timeFilter, setTimeFilter] = useState("hightlight_today");

  const handleToggleSidebar = () => {
    setIsSidebarCollapsed((prev) => !prev);
  };

  const handleTriggerEmergency = () => {
    setShowEmergencyBanner(true);
  };

  const handleSelectRole = () => {
    alert(
      "⚠️ Cảnh báo Bảo mật (RBAC): Tài khoản của bạn được phân quyền nghiêm ngặt theo đúng chức danh.\n• Bác sĩ không thể truy cập cổng Admin hoặc Bệnh nhân.\n• Quản trị viên và Bệnh nhân cũng được cách ly quyền truy cập tương ứng!"
    );
  };

  // Comprehensive Tab Name Mapping for all 3 Roles
  const tabNamesByRole = {
    patient: {
      overview: "Tổng quan Sức khỏe",
      appointments: "Lịch khám & Đặt chỗ",
      medications: "Đơn thuốc & Nhắc nhở uống thuốc",
      records: "Bệnh án",
      billing: "Viện phí & Bảo hiểm",
      settings: "Cài đặt Tài khoản Cá nhân",
    },
    doctor: {
      patients: "Hàng đợi Khám bệnh",
      records: "Hồ sơ Bệnh án EMR",
      pharmacy: "Kê đơn & Chỉ định",
      settings: "Cài đặt Tài khoản Cá nhân",
    },
    admin: {
      overview: "Trung tâm Điều hành Toàn viện (Command Center)",
      doctors: "Quản lý Bác sĩ & Khoa",
      patients: "Tiếp nhận & Lưu lượng Bệnh nhân",
      billing: "Doanh thu & Tài chính",
      settings: "Cấu hình & Phân quyền Hệ thống",
    },
  };

  const currentTabNames = tabNamesByRole[activeRole] || tabNamesByRole.doctor;
  const currentTitle =
    currentTabNames[activeTab] || "Bảng điều khiển Bệnh viện";

  const roleBadgeInfo = {
    patient: {
      label: "BỆNH NHÂN VIP",
      color: "#10B981",
      icon: <UserPatientIcon size={14} style={{ marginRight: 4 }} />,
    },
    doctor: {
      label: "BÁC SĨ ĐIỀU TRỊ",
      color: "#0284C7",
      icon: <DoctorBadgeIcon size={14} style={{ marginRight: 4 }} />,
    },
    admin: {
      label: "QUẢN TRỊ VIỆN",
      color: "#F59E0B",
      icon: <ShieldAdminIcon size={14} style={{ marginRight: 4 }} />,
    },
  };

  const activeRoleBadge = roleBadgeInfo[activeRole] || roleBadgeInfo.doctor;

  return (
    <div className="hospital-app-container">
      {/* SIDEBAR COMPONENT */}
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        activeTab={activeTab}
        onSelectTab={(tabId) => setActiveTab(tabId)}
        activeRole={activeRole}
        onSelectRole={handleSelectRole}
        user={user}
      />

      {/* MAIN CONTENT AREA */}
      <div
        className={`main-content-wrapper ${
          isSidebarCollapsed ? "sidebar-collapsed" : ""
        }`}
      >
        {/* HEADER COMPONENT */}
        <Header
          isCollapsed={isSidebarCollapsed}
          onToggleSidebar={handleToggleSidebar}
          onTriggerEmergency={handleTriggerEmergency}
          activeRole={activeRole}
          onSelectRole={handleSelectRole}
          onLogout={onLogout}
          user={user}
        />

        {/* EMERGENCY CODE BLUE FLASH BANNER */}
        {showEmergencyBanner && (
          <div className="emergency-alert-banner" role="alert">
            <div className="emergency-banner-left">
              <EmergencyIcon size={20} className="animate-pulse-danger" />
              <span>
                BÁO ĐỘNG KHẨN CẤP (CODE BLUE): Có bệnh nhân cấp cứu nghiêm trọng
                tại Khoa Tim mạch OR-01!
              </span>
            </div>
            <button
              type="button"
              className="emergency-dismiss-btn"
              onClick={() => setShowEmergencyBanner(false)}
            >
              Đã tiếp nhận
            </button>
          </div>
        )}

        {/* SCROLLABLE MAIN DASHBOARD AREA */}
        <main className="main-scroll-area">
          {/* TOP TOOLBAR SECTION (TITLE & BREADCRUMB) */}
          <div className="top-toolbar-section">
            <div className="toolbar-left">
              <div className="breadcrumb-path">
                <span>Cổng Y tế AuraHealth</span>
                <ChevronIcon
                  size={12}
                  direction="right"
                  className="breadcrumb-arrow"
                />
                <span
                  className="breadcrumb-current"
                  style={{ color: activeRoleBadge.color }}
                >
                  {currentTitle}
                </span>
              </div>
            </div>
          </div>

          {/* DYNAMIC DASHBOARD RENDER BASED ON ACTIVE ROLE */}
          {children ? (
            children
          ) : activeTab === "overview" ||
            (activeRole === "patient" && (activeTab === "appointments" || activeTab === "records")) ||
            (activeRole === "doctor" &&
              (activeTab === "patients" || activeTab === "records")) ||
            (activeRole === "admin" &&
              (activeTab === "doctors" || activeTab === "patients")) ? (
            activeRole === "patient" ? (
              <PatientDashboard sidebarTab={activeTab} user={user} />
            ) : activeRole === "admin" ? (
              <AdminDashboard sidebarTab={activeTab} user={user} />
            ) : (
              <DoctorDashboard sidebarTab={activeTab} user={user} />
            )
          ) : (
            /* PLACEHOLDER FOR NON-OVERVIEW TABS */
            <div className="tab-placeholder-card animate-slide-up">
              <div className="placeholder-icon-box">
                <StethoscopeIcon size={38} />
              </div>
              <h2 className="placeholder-title">Phần hành: {currentTitle}</h2>
              <p className="placeholder-subtitle">
                Hệ thống AuraHealth đang định tuyến dữ liệu chuyên sâu cho vai
                trò{" "}
                <strong style={{ color: "var(--color-primary)" }}>
                  {activeRoleBadge.label}
                </strong>
                . Bạn có thể dễ dàng chuyển về Bảng điều khiển Tổng quan hoặc
                đổi sang vai trò khác ở thanh Header/Sidebar!
              </p>
              <div className="placeholder-actions">
                <button
                  type="button"
                  className="btn-primary-luxury"
                  onClick={() =>
                    setActiveTab(
                      activeRole === "doctor" ? "patients" : "overview",
                    )
                  }
                >
                  ← Quay lại Dashboard {activeRoleBadge.label}
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
