import React, { useState, useEffect } from "react";
import "./LoginPage.css";
import {
  loginAPI,
  registerAPI,
  googleLoginAPI,
} from "../../services/authService";
import { GoogleOAuthProvider, GoogleLogin } from "@react-oauth/google";
import { jwtDecode } from "jwt-decode";
import ForgotPasswordModal from "./ForgotPasswordModal";

export default function LoginPage({ onLoginSuccess, onSkipLogin }) {
  const [authMode, setAuthMode] = useState("login"); // "login" | "register"
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [showForgotModal, setShowForgotModal] = useState(false);

  // Login Form State
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  // Lightweight encryption/decryption helper (Mã hóa nhẹ mật khẩu trong localStorage)
  const encryptPassword = (pwd) => {
    try {
      return "ENC_" + btoa(unescape(encodeURIComponent(pwd)));
    } catch (e) {
      return pwd;
    }
  };

  const decryptPassword = (enc) => {
    try {
      if (typeof enc === "string" && enc.startsWith("ENC_")) {
        return decodeURIComponent(escape(atob(enc.substring(4))));
      }
      return enc || "";
    } catch (e) {
      return "";
    }
  };

  const saveRememberedCredentials = (username, password, shouldRemember) => {
    try {
      const remembered = JSON.parse(
        localStorage.getItem("aura_remembered_users") || "{}",
      );
      const key = username.trim().toLowerCase();
      if (shouldRemember) {
        remembered[key] = encryptPassword(password);
        localStorage.setItem(
          "aura_remembered_users",
          JSON.stringify(remembered),
        );
        localStorage.setItem("aura_last_username", username.trim());
      } else {
        delete remembered[key];
        localStorage.setItem(
          "aura_remembered_users",
          JSON.stringify(remembered),
        );
        localStorage.removeItem("aura_last_username");
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Tự động khôi phục gợi ý mật khẩu khi quay lại trang đăng nhập (sau khi đăng xuất)
  useEffect(() => {
    try {
      const rememberedMap = JSON.parse(
        localStorage.getItem("aura_remembered_users") || "{}",
      );
      const lastUser = localStorage.getItem("aura_last_username") || "";
      if (lastUser && rememberedMap[lastUser.toLowerCase()]) {
        const dec = decryptPassword(rememberedMap[lastUser.toLowerCase()]);
        if (dec) {
          setLoginUsername(lastUser);
          setLoginPassword(dec);
          setRememberMe(true);
        }
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  // Kiểm tra gợi ý tự động khi người dùng gõ Username
  const handleUsernameChange = (e) => {
    const val = e.target.value;
    setLoginUsername(val);

    try {
      const rememberedMap = JSON.parse(
        localStorage.getItem("aura_remembered_users") || "{}",
      );
      const key = val.trim().toLowerCase();
      if (rememberedMap[key]) {
        const dec = decryptPassword(rememberedMap[key]);
        if (dec) {
          setLoginPassword(dec);
          setRememberMe(true);
        }
      }
    } catch (err) {
      // ignore
    }
  };

  const handlePasswordChange = (e) => {
    setLoginPassword(e.target.value);
  };

  // Register Form State
  const [regFullName, setRegFullName] = useState("");
  const [regUsername, setRegUsername] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regRole, setRegRole] = useState("patient"); // "patient" | "doctor" | "admin"
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");

  // Feedback State
  const [errorMsg, setErrorMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Google OAuth2 Loading & Modal State
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  // Danh sách các tài khoản Google đã đăng nhập trước đó (Được ghim/lưu trên thiết bị)
  const [pinnedGoogleAccounts, setPinnedGoogleAccounts] = useState(() => {
    try {
      const saved = localStorage.getItem("aura_google_saved_accounts");
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const savePinnedAccount = (account) => {
    try {
      const existing = JSON.parse(
        localStorage.getItem("aura_google_saved_accounts") || "[]",
      );
      const filtered = existing.filter(
        (a) => a.email.toLowerCase() !== account.email.toLowerCase(),
      );
      const updated = [
        {
          email: account.email,
          fullName: account.fullName,
          avatarUrl: account.avatarUrl || "",
        },
        ...filtered,
      ];
      localStorage.setItem(
        "aura_google_saved_accounts",
        JSON.stringify(updated),
      );
      setPinnedGoogleAccounts(updated);
    } catch (e) {
      console.error(e);
    }
  };

  const handleRemovePinnedAccount = (email, e) => {
    e.stopPropagation();
    try {
      const existing = JSON.parse(
        localStorage.getItem("aura_google_saved_accounts") || "[]",
      );
      const updated = existing.filter(
        (a) => a.email.toLowerCase() !== email.toLowerCase(),
      );
      localStorage.setItem(
        "aura_google_saved_accounts",
        JSON.stringify(updated),
      );
      setPinnedGoogleAccounts(updated);
    } catch (err) {
      console.error(err);
    }
  };

  // Helper chuyển đổi roleId từ Backend ("1", "2", "3") sang role hệ thống ("admin", "doctor", "patient")
  const resolveUserRole = (backendUser, inputUsername = "") => {
    const roleIdStr = String(backendUser.roleId || backendUser.role_id || "");
    if (roleIdStr === "1") return "admin";
    if (roleIdStr === "2") return "doctor";
    if (roleIdStr === "3") return "patient";

    const lowerName = (backendUser.username || inputUsername).toLowerCase();
    if (lowerName.includes("admin") || lowerName.includes("qtv"))
      return "admin";
    if (
      lowerName.includes("doc") ||
      lowerName.includes("bs") ||
      lowerName.includes("doctor")
    )
      return "doctor";
    return "patient";
  };

  // Xử lý khi Đăng nhập với tài khoản Google đã ghim
  const handleGoogleAccountSelect = async (ggAccount) => {
    setErrorMsg("");
    setIsGoogleLoading(true);
    savePinnedAccount(ggAccount);

    const payload = {
      email: ggAccount.email,
      fullName: ggAccount.fullName,
      avatarUrl: ggAccount.avatarUrl || "",
      googleId: ggAccount.googleId || "gg_pinned_" + Date.now(),
      googleToken:
        "OAUTH2_TOKEN_PINNED_" + Math.random().toString(36).substring(2),
    };

    try {
      const res = await googleLoginAPI(payload);
      setIsGoogleLoading(false);
      setShowGoogleModal(false);

      if (res && (res.success || res.accessToken)) {
        const backendUser = res.user || {};
        const accessToken = res.accessToken;
        if (accessToken) {
          localStorage.setItem("access_token", accessToken);
        }

        const resolvedRole = resolveUserRole(backendUser, ggAccount.email);
        const normalizedUser = {
          ...backendUser,
          id: backendUser.id || "2",
          username: backendUser.username || ggAccount.email.split("@")[0],
          fullName:
            backendUser.fullName || backendUser.full_name || ggAccount.fullName,
          email: backendUser.email || ggAccount.email,
          phone: backendUser.phone || backendUser.phoneNumber || "",
          avatar: backendUser.avatar || ggAccount.avatarUrl || "",
          role: resolvedRole,
          department:
            resolvedRole === "doctor"
              ? "Bác sĩ Chuyên khoa Điều trị"
              : resolvedRole === "admin"
                ? "Quản trị viên Toàn viện"
                : "Bệnh nhân VIP Gold",
        };

        localStorage.setItem(
          "aura_user_session",
          JSON.stringify(normalizedUser),
        );
        alert(`🎉 ${res.message || "Đăng nhập Google OAuth2 thành công!"}`);

        if (onLoginSuccess) {
          onLoginSuccess(normalizedUser);
        }
      } else {
        setErrorMsg(
          res?.message || "Đăng nhập Google thất bại, vui lòng thử lại!",
        );
      }
    } catch (err) {
      setIsGoogleLoading(false);
      console.error("Lỗi xác thực tài khoản đã ghim:", err);
      setErrorMsg("Lỗi xác thực Google: " + (err.message || err));
    }
  };

  // Xử lý khi Đăng nhập với Google OAuth2 chuẩn (thực sự từ @react-oauth/google - hiện Consent Screen)
  const handleRealGoogleSuccess = async (credentialResponse) => {
    try {
      setErrorMsg("");
      setIsGoogleLoading(true);
      const decoded = jwtDecode(credentialResponse.credential);

      const payload = {
        email: decoded.email,
        fullName:
          decoded.name || decoded.given_name || decoded.email.split("@")[0],
        avatarUrl: decoded.picture || "",
        googleId: decoded.sub || "GG_ID_" + Date.now(),
        googleToken: credentialResponse.credential,
      };

      savePinnedAccount(payload);
      setShowGoogleModal(false);

      const res = await googleLoginAPI(payload);
      setIsGoogleLoading(false);

      if (res && (res.success || res.accessToken)) {
        const backendUser = res.user || {};
        const accessToken = res.accessToken;
        if (accessToken) {
          localStorage.setItem("access_token", accessToken);
        }

        const resolvedRole = resolveUserRole(backendUser, decoded.email);
        const normalizedUser = {
          ...backendUser,
          id: backendUser.id || "2",
          username: backendUser.username || decoded.email.split("@")[0],
          fullName:
            backendUser.fullName || backendUser.full_name || payload.fullName,
          email: backendUser.email || decoded.email,
          phone: backendUser.phone || backendUser.phoneNumber || "",
          avatar: backendUser.avatar || payload.avatarUrl || "",
          role: resolvedRole,
          department:
            resolvedRole === "doctor"
              ? "Bác sĩ Chuyên khoa Điều trị"
              : resolvedRole === "admin"
                ? "Quản trị viên Toàn viện"
                : "Bệnh nhân VIP Gold",
        };

        localStorage.setItem(
          "aura_user_session",
          JSON.stringify(normalizedUser),
        );
        alert(`🎉 ${res.message || "Đăng nhập Google OAuth2 thành công!"}`);

        if (onLoginSuccess) {
          onLoginSuccess(normalizedUser);
        }
      } else {
        setErrorMsg(
          res?.message || "Đăng nhập Google thất bại, vui lòng thử lại!",
        );
      }
    } catch (err) {
      setIsGoogleLoading(false);
      console.error("Lỗi xác thực Google OAuth2:", err);
      setErrorMsg("Lỗi xác thực Google OAuth2: " + (err.message || err));
    }
  };

  // Handle Login với API Backend NestJS (POST /auth/login)
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!loginUsername.trim() || !loginPassword.trim()) {
      setErrorMsg("Vui lòng nhập đầy đủ Tên đăng nhập và Mật khẩu!");
      return;
    }

    setIsLoading(true);

    try {
      // Gọi API POST /auth/login từ Backend
      const res = await loginAPI(loginUsername, loginPassword);
      setIsLoading(false);

      if (res && (res.success || res.accessToken)) {
        const backendUser = res.user || {};
        const accessToken = res.accessToken;

        // Lưu accessToken vào localStorage
        if (accessToken) {
          localStorage.setItem("access_token", accessToken);
        }

        const resolvedRole = resolveUserRole(backendUser, loginUsername);

        const normalizedUser = {
          ...backendUser,
          id: backendUser.id || "2",
          username: backendUser.username || loginUsername,
          fullName:
            backendUser.fullName || backendUser.full_name || loginUsername,
          email: backendUser.email || "",
          phone: backendUser.phone || backendUser.phoneNumber || "",
          avatar: backendUser.avatar || "",
          role: resolvedRole,
          department:
            resolvedRole === "doctor"
              ? "Bác sĩ Chuyên khoa Điều trị"
              : resolvedRole === "admin"
                ? "Quản trị viên Toàn viện"
                : "Bệnh nhân VIP",
        };

        localStorage.setItem(
          "aura_user_session",
          JSON.stringify(normalizedUser),
        );
        saveRememberedCredentials(loginUsername, loginPassword, rememberMe);

        setFailedAttempts(0);
        alert(res.message || "Đăng nhập thành công!");

        if (onLoginSuccess) {
          onLoginSuccess(normalizedUser);
        }
      } else {
        setFailedAttempts((prev) => prev + 1);
        setErrorMsg(
          res?.message ||
            "Đăng nhập thất bại, vui lòng kiểm tra lại tài khoản!",
        );
      }
    } catch (error) {
      setIsLoading(false);
      setFailedAttempts((prev) => prev + 1);
      console.error("Lỗi đăng nhập:", error);
      setErrorMsg(
        error.message || "Tên đăng nhập hoặc mật khẩu không chính xác!",
      );
    }
  };

  // Handle Register
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (
      !regUsername.trim() ||
      !regPassword.trim() ||
      !regEmail.trim() ||
      !regFullName.trim() ||
      !regPhone.trim()
    ) {
      setErrorMsg(
        "Vui lòng điền đủ 5 trường: Username, Password, Email, Full Name và Phone!",
      );
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setErrorMsg("Mật khẩu xác nhận không trùng khớp!");
      return;
    }

    setIsLoading(true);

    try {
      const res = await registerAPI({
        username: regUsername,
        password: regPassword,
        email: regEmail,
        fullName: regFullName,
        phone: regPhone,
      });
      setIsLoading(false);

      if (res && (res.success || res.accessToken)) {
        const backendUser = res.user || {};
        const accessToken = res.accessToken;

        if (accessToken) {
          localStorage.setItem("access_token", accessToken);
        }

        const resolvedRole = resolveUserRole(backendUser, regUsername);
        const normalizedUser = {
          ...backendUser,
          id: backendUser.id || "2",
          username: backendUser.username || regUsername,
          fullName:
            backendUser.fullName || backendUser.full_name || regFullName,
          email: backendUser.email || regEmail,
          phone: backendUser.phone || regPhone,
          avatar: backendUser.avatar || "",
          role: resolvedRole,
          department:
            resolvedRole === "doctor"
              ? "Bác sĩ Chuyên khoa Điều trị"
              : resolvedRole === "admin"
                ? "Quản trị viên Toàn viện"
                : "Bệnh nhân VIP",
        };

        localStorage.setItem(
          "aura_user_session",
          JSON.stringify(normalizedUser),
        );

        alert(
          `ĐĂNG KÝ TÀI KHOẢN THÀNH CÔNG!\n\nUsername: ${regUsername}\nEmail: ${regEmail}\nFull Name: ${regFullName}\nPhone: ${regPhone}\n\nHệ thống đang tự động đăng nhập...`,
        );

        if (onLoginSuccess) {
          onLoginSuccess(normalizedUser);
        }
        return;
      } else {
        setErrorMsg(
          res?.message ||
            "Đăng ký không thành công, vui lòng kiểm tra lại thông tin!",
        );
      }
    } catch (err) {
      console.warn(
        "API đăng ký chưa sẵn sàng hoặc lỗi, chuyển chế độ mẫu:",
        err.message,
      );
    }

    setIsLoading(false);

    const newAccount = {
      id: "2",
      username: regUsername,
      email: regEmail,
      fullName: regFullName,
      phone: regPhone,
      role: regRole,
      department:
        regRole === "doctor"
          ? "Bác sĩ Chuyên khoa"
          : regRole === "admin"
            ? "Quản trị viên Hệ thống"
            : "Bệnh nhân VIP",
    };

    localStorage.setItem("aura_user_session", JSON.stringify(newAccount));

    alert(
      `ĐĂNG KÝ TÀI KHOẢN THÀNH CÔNG!\n\nUsername: ${regUsername}\nEmail: ${regEmail}\nFull Name: ${regFullName}\nPhone: ${regPhone}\n\nHệ thống đang tự động đăng nhập...`,
    );

    if (onLoginSuccess) {
      onLoginSuccess(newAccount);
    }
  };

  // One-Click Demo Login
  const handleDemoQuickLogin = async (roleKey) => {
    const acc = demoAccounts[roleKey];
    setLoginUsername(acc.username);
    setLoginPassword(acc.password);
    saveRememberedCredentials(acc.username, acc.password, true);
    setErrorMsg("");
    setIsLoading(true);

    try {
      const res = await loginAPI(acc.username, acc.password);
      setIsLoading(false);

      if (res && (res.success || res.accessToken)) {
        const backendUser = res.user || {};
        const accessToken = res.accessToken;
        if (accessToken) {
          localStorage.setItem("access_token", accessToken);
        }

        const resolvedRole = resolveUserRole(backendUser, acc.username);
        const normalizedUser = {
          ...backendUser,
          id: backendUser.id || "2",
          username: backendUser.username || acc.username,
          fullName:
            backendUser.fullName || backendUser.full_name || acc.fullName,
          email: backendUser.email || "",
          avatar: backendUser.avatar || "",
          role: resolvedRole,
          department: acc.department,
        };

        localStorage.setItem(
          "aura_user_session",
          JSON.stringify(normalizedUser),
        );
        alert(`✅ ${res.message || "Đăng nhập thành công!"}`);
        if (onLoginSuccess) {
          onLoginSuccess(normalizedUser);
        }
        return;
      }
    } catch (e) {
      console.warn(
        "Tài khoản demo chưa tồn tại trên Backend DB, sử dụng chế độ mẫu:",
        e.message,
      );
    }

    setIsLoading(false);
    localStorage.setItem("aura_user_session", JSON.stringify(acc));
    if (onLoginSuccess) {
      onLoginSuccess(acc);
    }
  };

  return (
    <GoogleOAuthProvider
      clientId={
        import.meta.env.VITE_GOOGLE_CLIENT_ID ||
        "556872190001-opkc7sn53qh2mstlv34gpfo4cv5v7sa9.apps.googleusercontent.com"
      }
    >
      <div className="auth-page-container">
        {/* Background Orbs */}
        <div className="auth-bg-orb orb-1"></div>
        <div className="auth-bg-orb orb-2"></div>
        <div className="auth-bg-orb orb-3"></div>

        {/* Main Glassmorphic Auth Card */}
        <div className="auth-card">
          {/* LOGO & TITLE */}
          <div className="auth-card-header">
            <h1>
              {authMode === "login"
                ? "Đăng Nhập Cổng Y Tế"
                : "Đăng Ký Tài Khoản Y Tế"}
            </h1>
            <p>
              {authMode === "login"
                ? "Hệ thống Quản lý Bệnh viện Đa khoa Quốc tế chuẩn EMR 4.0"
                : "Tạo tài khoản dành cho Bác sĩ, Bệnh nhân và Quản trị viên"}
            </p>
          </div>

          {/* TAB SWITCHER */}
          <div className="auth-tabs-switcher">
            <button
              type="button"
              className={`auth-tab-btn ${authMode === "login" ? "active" : ""}`}
              onClick={() => {
                setAuthMode("login");
                setErrorMsg("");
              }}
            >
              <span>Đăng Nhập</span>
            </button>
            <button
              type="button"
              className={`auth-tab-btn ${
                authMode === "register" ? "active" : ""
              }`}
              onClick={() => {
                setAuthMode("register");
                setErrorMsg("");
              }}
            >
              <span>Đăng Ký Mới</span>
            </button>
          </div>

          {/* SYSTEM MESSAGES / ERROR BANNER */}
          {errorMsg && (
            <div className="auth-alert-banner">
              <span className="auth-alert-icon">⚠️</span>
              <span className="auth-alert-text">{errorMsg}</span>
            </div>
          )}

          {/* FORM 1: LOGIN MODE */}
          {authMode === "login" ? (
            <form className="auth-form" onSubmit={handleLoginSubmit}>
              <div className="auth-form-group">
                <label>
                  <span>Tên đăng nhập / Email / Số điện thoại</span>
                </label>
                <div className="auth-input-wrapper">
                  <input
                    type="text"
                    className="auth-input"
                    placeholder="VD: bs.trannam, bn.vanhung, admin.aurahealth..."
                    value={loginUsername}
                    onChange={handleUsernameChange}
                    autoFocus
                  />
                </div>
              </div>

              <div className="auth-form-group">
                <label>
                  <span>Mật khẩu truy cập</span>
                </label>
                <div className="auth-input-wrapper">
                  <input
                    type={showPassword ? "text" : "password"}
                    className="auth-input"
                    placeholder="Nhập mật khẩu..."
                    value={loginPassword}
                    onChange={handlePasswordChange}
                  />
                  <button
                    type="button"
                    className="auth-toggle-pwd"
                    onClick={() => setShowPassword(!showPassword)}
                    title={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  >
                    {showPassword ? "🙈" : "👁️"}
                  </button>
                </div>
              </div>

              <div className="auth-form-options">
                <label className="auth-checkbox">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <span>Ghi nhớ </span>
                </label>
                {failedAttempts >= 1 && (
                  <button
                    type="button"
                    className="auth-forgot-link aura-forgot-highlight"
                    onClick={(e) => {
                      e.preventDefault();
                      setShowForgotModal(true);
                    }}
                  >
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/>
                      </svg>
                      Quên mật khẩu?
                    </span>
                  </button>
                )}
              </div>

              <button
                type="submit"
                className="auth-submit-btn"
                disabled={isLoading}
              >
                <span>
                  {isLoading ? "Đang xác thực..." : "ĐĂNG NHẬP HỆ THỐNG"}
                </span>
              </button>

              {/* Divider */}
              <div className="auth-divider-row">
                <span className="auth-divider-line"></span>
                <span className="auth-divider-text">
                  hoặc đăng nhập nhanh qua
                </span>
                <span className="auth-divider-line"></span>
              </div>

              {/* Google OAuth2 Custom Modal Trigger Button */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  marginTop: "16px",
                }}
              >
                <button
                  type="button"
                  className="auth-google-oauth-btn"
                  onClick={() => setShowGoogleModal(true)}
                  disabled={isLoading || isGoogleLoading}
                  title="Đăng nhập bảo mật bằng tài khoản Google (OAuth 2.0)"
                >
                  <svg
                    className="google-icon-svg"
                    viewBox="0 0 24 24"
                    width="20"
                    height="20"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>Đăng Nhập với Google</span>
                </button>
              </div>
            </form>
          ) : (
            /* FORM 2: REGISTER MODE */
            <form className="auth-form" onSubmit={handleRegisterSubmit}>
              <div className="auth-form-group">
                <label>
                  <span>Tên đăng nhập (username) *</span>
                </label>
                <div className="auth-input-wrapper">
                  <input
                    type="text"
                    className="auth-input"
                    placeholder="VD: trannam123..."
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                  />
                </div>
              </div>

              <div className="auth-form-group">
                <label>
                  <span>Họ và tên đầy đủ *</span>
                </label>
                <div className="auth-input-wrapper">
                  <input
                    type="text"
                    className="auth-input"
                    placeholder="VD: Trần Văn Nam..."
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                  />
                </div>
              </div>

              <div className="auth-form-group">
                <label>
                  <span>Mật khẩu *</span>
                </label>
                <div className="auth-input-wrapper">
                  <input
                    type={showPassword ? "text" : "password"}
                    className="auth-input"
                    placeholder="Tối thiểu 6 ký tự..."
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="auth-toggle-pwd"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? "🙈" : "👁️"}
                  </button>
                </div>
              </div>

              <div className="auth-form-group">
                <label>
                  <span>Xác nhận mật khẩu *</span>
                </label>
                <div className="auth-input-wrapper">
                  <input
                    type={showPassword ? "text" : "password"}
                    className="auth-input"
                    placeholder="Nhập lại mật khẩu..."
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                  />
                </div>
              </div>

              <div className="auth-form-group">
                <label>
                  <span>Email (tùy chọn)</span>
                </label>
                <div className="auth-input-wrapper">
                  <input
                    type="email"
                    className="auth-input"
                    placeholder="VD: nam.tran@gmail.com..."
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="auth-form-group">
                <label>
                  <span>Số điện thoại (tùy chọn)</span>
                </label>
                <div className="auth-input-wrapper">
                  <input
                    type="tel"
                    className="auth-input"
                    placeholder="VD: 0912345678..."
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="auth-submit-btn"
                disabled={isLoading}
              >
                <span>
                  {isLoading
                    ? "Đang khởi tạo tài khoản..."
                    : "ĐĂNG KÝ TÀI KHOẢN NGAY"}
                </span>
              </button>

              {/* Divider */}
              <div className="auth-divider-row">
                <span className="auth-divider-line"></span>
                <span className="auth-divider-text">
                  hoặc tiếp tục nhanh qua
                </span>
                <span className="auth-divider-line"></span>
              </div>

              {/* Google OAuth2 Custom Modal Trigger Button */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  marginTop: "16px",
                }}
              >
                <button
                  type="button"
                  className="auth-google-oauth-btn"
                  onClick={() => setShowGoogleModal(true)}
                  disabled={isLoading || isGoogleLoading}
                  title="Đăng nhập bảo mật bằng tài khoản Google (OAuth 2.0)"
                >
                  <svg
                    className="google-icon-svg"
                    viewBox="0 0 24 24"
                    width="20"
                    height="20"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>Đăng Nhập với Google</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Google OAuth 2.0 Account Picker Modal (Centered Floating Overlay - Ghim tài khoản cũ + Nút GoogleLogin mới) */}
        {showGoogleModal && (
          <div
            className="google-oauth-modal-overlay"
            onClick={() => setShowGoogleModal(false)}
          >
            <div
              className="google-oauth-modal-card"
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="google-modal-header"
                style={{
                  padding: "26px 24px 16px",
                  textAlign: "center",
                  borderBottom: "1px solid #f1f5f9",
                  background: "#ffffff",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    marginBottom: "12px",
                  }}
                >
                  <svg
                    className="google-icon-svg"
                    viewBox="0 0 24 24"
                    width="36"
                    height="36"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                </div>
                <h3
                  style={{
                    margin: "0 0 6px",
                    fontSize: "1.25rem",
                    fontWeight: "700",
                    color: "#0f172a",
                  }}
                >
                  Đăng nhập bằng Google (OAuth 2.0)
                </h3>
                <p style={{ margin: 0, fontSize: "0.88rem", color: "#64748b" }}>
                  Chọn tài khoản để tiếp tục tới <b>Cổng Y tế AuraHealth</b>
                </p>
              </div>

              <div
                className="google-accounts-list"
                style={{
                  padding: "18px 24px",
                  maxHeight: "65vh",
                  overflowY: "auto",
                }}
              >
                {/* 1. Các tài khoản Google đã từng đăng nhập OAUTH2 (Ghim) */}
                {pinnedGoogleAccounts.length > 0 && (
                  <div
                    className="google-pinned-section"
                    style={{
                      marginBottom: "16px",
                      paddingBottom: "16px",
                      borderBottom: "1px dashed #cbd5e1",
                    }}
                  >
                    <div
                      className="google-pinned-title"
                      style={{
                        fontSize: "0.84rem",
                        fontWeight: 700,
                        color: "#0284c7",
                        marginBottom: "10px",
                      }}
                    >
                      📌 Tài khoản Google đã đăng nhập trước đó:
                    </div>
                    {pinnedGoogleAccounts.map((acc, idx) => (
                      <div
                        key={idx}
                        className="google-account-item"
                        onClick={() => handleGoogleAccountSelect(acc)}
                      >
                        <div className="gg-acc-avatar-wrap">
                          {acc.avatarUrl ? (
                            <img
                              src={acc.avatarUrl}
                              alt=""
                              className="gg-acc-avatar"
                            />
                          ) : (
                            <div className="gg-acc-avatar-fallback">
                              {(acc.fullName || "U").charAt(0).toUpperCase()}
                            </div>
                          )}
                        </div>
                        <div className="gg-acc-info">
                          <div className="gg-acc-name">{acc.fullName}</div>
                          <div className="gg-acc-email">{acc.email}</div>
                        </div>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                          }}
                        >
                          <span
                            className="google-pin-badge"
                            style={{
                              fontSize: "0.72rem",
                              background: "#e0f2fe",
                              color: "#0369a1",
                              padding: "2px 8px",
                              borderRadius: "12px",
                              fontWeight: 600,
                            }}
                          >
                            Đã ghim
                          </span>
                          <button
                            type="button"
                            className="google-remove-pin-btn"
                            title="Xoá ghim tài khoản này"
                            onClick={(e) =>
                              handleRemovePinnedAccount(acc.email, e)
                            }
                            style={{
                              border: "none",
                              background: "transparent",
                              color: "#94a3b8",
                              cursor: "pointer",
                              padding: "4px",
                              borderRadius: "50%",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: "1rem",
                            }}
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* 2. Đăng nhập với tài khoản khác bằng Google OAuth2 (@react-oauth/google) */}
                <div className="google-custom-account-box">
                  <div
                    className="google-custom-title"
                    style={{
                      fontSize: "0.85rem",
                      fontWeight: 600,
                      color: "#334155",
                      marginBottom: "12px",
                      textAlign: "center",
                    }}
                  >
                    {pinnedGoogleAccounts.length > 0
                      ? "Hoặc sử dụng tài khoản Google khác của bạn:"
                      : "Đăng nhập tài khoản Google của bạn:"}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "center",
                      margin: "10px 0 6px",
                    }}
                  >
                    <GoogleLogin
                      onSuccess={handleRealGoogleSuccess}
                      onError={() => {
                        console.error("Google OAuth2 Login error.");
                        setErrorMsg("Đăng nhập Google thất bại hoặc bị huỷ!");
                      }}
                      useOneTap
                      theme="outline"
                      size="large"
                      text="signin_with"
                      shape="pill"
                      width="300"
                    />
                  </div>
                </div>
              </div>

              <div
                className="google-modal-footer"
                style={{
                  padding: "12px 24px 20px",
                  textAlign: "center",
                  background: "#f8fafc",
                  borderTop: "1px solid #f1f5f9",
                }}
              >
                <button
                  type="button"
                  className="google-modal-close-btn"
                  onClick={() => setShowGoogleModal(false)}
                  style={{
                    padding: "8px 24px",
                    borderRadius: "10px",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#475569",
                    fontWeight: "600",
                    cursor: "pointer",
                  }}
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Quên Mật Khẩu (Glassmorphic) */}
        <ForgotPasswordModal
          isOpen={showForgotModal}
          onClose={() => setShowForgotModal(false)}
          initialEmail={loginUsername}
          onSuccessReset={(resetEmail) => {
            setShowForgotModal(false);
            if (resetEmail) setLoginUsername(resetEmail);
            setLoginPassword("");
            setFailedAttempts(0);
            setErrorMsg("");
          }}
        />
      </div>
    </GoogleOAuthProvider>
  );
}
