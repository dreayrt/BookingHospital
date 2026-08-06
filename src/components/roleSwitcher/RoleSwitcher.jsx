import React from "react";
import "./RoleSwitcher.css";
import {
  UserPatientIcon,
  DoctorBadgeIcon,
  ShieldAdminIcon,
} from "../icons/HospitalIcons";

export default function RoleSwitcher({
  activeRole = "doctor",
  onSelectRole = () => {},
  compact = false,
}) {
  const roles = [
    {
      id: "patient",
      label: "Bệnh nhân VIP",
      shortLabel: "Bệnh nhân",
      icon: <UserPatientIcon size={16} />,
      color: "emerald",
      user: "Nguyễn Văn Hùng",
      tag: "BN-0891",
    },
    {
      id: "doctor",
      label: "Bác sĩ Lâm sàng",
      shortLabel: "Bác sĩ",
      icon: <DoctorBadgeIcon size={16} />,
      color: "sky",
      user: "BS. Trần Hoàng Nam",
      tag: "Trưởng khoa",
    },
    {
      id: "admin",
      label: "Quản trị Bệnh viện",
      shortLabel: "Admin",
      icon: <ShieldAdminIcon size={16} />,
      color: "amber",
      user: "Ban Giám Đốc",
      tag: "Executive",
    },
  ];

  return (
    <div
      className={`role-switcher-container ${compact ? "compact-switcher" : ""}`}
      aria-label="Chuyển đổi vai trò người dùng"
    >
      <div className="role-switcher-label">
        <span className="dot-live"></span>
        <span>Giao diện:</span>
      </div>

      <div className="role-buttons-group">
        {roles.map((role) => {
          const isActive = activeRole === role.id;
          return (
            <button
              key={role.id}
              type="button"
              onClick={() => onSelectRole(role.id)}
              className={`role-pill-btn ${isActive ? "active" : ""} ${
                role.color
              }`}
              title={`Chuyển sang vai trò: ${role.label}`}
            >
              <span className="role-pill-icon">{role.icon}</span>
              <span className="role-pill-text">
                {compact ? role.shortLabel : role.label}
              </span>
              {isActive && !compact && (
                <span className="role-pill-tag">{role.tag}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
