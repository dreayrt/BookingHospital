import React, { useState, useEffect, useRef } from "react";
import "./ForgotPasswordModal.css";
import {
  sendForgotOtpAPI,
  verifyForgotOtpAPI,
  resetPasswordAPI,
  getAccountEmailAPI,
} from "../../services/authService";

/* ========================================================
   SOLID SVG ICONS (PROFESSIONAL EMR 4.0 MONOCHROME STYLE)
   ======================================================== */
const IconShieldSolid = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3zm0 13c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4z" />
  </svg>
);

const IconEnvelopeSolid = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
  </svg>
);

const IconLockSolid = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z" />
  </svg>
);

const IconKeySolid = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12.65 10C11.83 7.67 9.61 6 7 6c-3.31 0-6 2.69-6 6s2.69 6 6 6c2.61 0 4.83-1.67 5.65-4H17v4h4v-4h2v-4H12.65zM7 14c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z" />
  </svg>
);

const IconClockSolid = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.25 12.75L11 11V6h1.5v4.25l4.5 3-0.75 1.5z" />
  </svg>
);

const IconRefreshSolid = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="currentColor"
    style={{ verticalAlign: "-2px", marginRight: "4px" }}
  >
    <path d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z" />
  </svg>
);

const IconEyeSolid = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z" />
  </svg>
);

const IconEyeSlashSolid = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z" />
  </svg>
);

const IconAlertTriangleSolid = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2L1 21h22L12 2zm1 14h-2v-2h2v2zm0-4h-2V9h2v3z" />
  </svg>
);

const IconCheckCircleSolid = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
  </svg>
);

const IconBadgeCheckSolid = () => (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="#059669">
    <path d="M12 2L9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2zm-1.9 12.88l-2.83-2.83 1.41-1.41 1.42 1.41 4.24-4.24 1.41 1.41-5.65 5.66z" />
  </svg>
);

const IconInfoSolid = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="currentColor"
    style={{ verticalAlign: "-1px", marginRight: "4px" }}
  >
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z" />
  </svg>
);

export default function ForgotPasswordModal({
  isOpen,
  onClose,
  onSuccessReset,
  initialEmail = "",
}) {
  // Step: 1 (Email) | 2 (OTP) | 3 (Reset Password) | 4 (Success)
  const [step, setStep] = useState(1);

  // Step 1 State: Nhập tài khoản Email
  const [emailInput, setEmailInput] = useState(initialEmail);
  const [verifiedEmail, setVerifiedEmail] = useState("");

  // Step 2 State (OTP 6 số)
  const [otpArray, setOtpArray] = useState(["", "", "", "", "", ""]);
  const inputRefs = useRef([]);
  const [timerSeconds, setTimerSeconds] = useState(300); // 5 phút = 300s
  const [canResend, setCanResend] = useState(false);
  const [resetToken, setResetToken] = useState("");

  // Step 3 State (Reset Password)
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);

  // Feedback State
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Cập nhật giá trị ban đầu nếu mở modal
  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setEmailInput(initialEmail);
      setVerifiedEmail("");
      setOtpArray(["", "", "", "", "", ""]);
      setTimerSeconds(300);
      setCanResend(false);
      setResetToken("");
      setNewPassword("");
      setConfirmPassword("");
      setErrorMsg("");
      setSuccessMsg("");

      // Tự động tra cứu email thực từ username hoặc email tài khoản
      if (initialEmail && initialEmail.trim()) {
        getAccountEmailAPI(initialEmail.trim()).then((res) => {
          if (res && res.success && res.email) {
            setEmailInput(res.email);
          }
        });
      }
    }
  }, [isOpen, initialEmail]);

  // Đếm ngược thời gian OTP (5 phút)
  useEffect(() => {
    let interval = null;
    if (isOpen && step === 2 && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isOpen, step, timerSeconds]);

  if (!isOpen) return null;

  // Format MM:SS cho đồng hồ
  const formatTime = (secs) => {
    const m = Math.floor(secs / 60)
      .toString()
      .padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  // =====================
  // BƯỚC 1: GỬI MÃ OTP
  // =====================
  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!emailInput.trim()) {
      setErrorMsg("Vui lòng nhập địa chỉ Email của bạn!");
      return;
    }

    setIsLoading(true);
    try {
      const res = await sendForgotOtpAPI(emailInput);
      setIsLoading(false);

      if (res && res.success) {
        setVerifiedEmail(res.email || emailInput.trim());
        setStep(2);
        setTimerSeconds(300);
        setCanResend(false);
        setOtpArray(["", "", "", "", "", ""]);
        // KHÔNG hiển thị successMsg ở Step 2 theo yêu cầu

        // Tự động focus vào ô OTP đầu tiên
        setTimeout(() => {
          if (inputRefs.current[0]) inputRefs.current[0].focus();
        }, 300);
      } else {
        setErrorMsg(res?.message || "Không gửi được mã OTP, vui lòng thử lại!");
      }
    } catch (err) {
      setIsLoading(false);
      setErrorMsg(
        err.message || "Không tìm thấy tài khoản hợp lệ với Email này!",
      );
    }
  };

  // =====================
  // BƯỚC 2: XỬ LÝ NHẬP OTP
  // =====================
  const handleOtpChange = (index, value) => {
    if (isNaN(value)) return;

    const newOtp = [...otpArray];
    newOtp[index] = value.substring(value.length - 1);
    setOtpArray(newOtp);

    // Auto tab sang ô tiếp theo
    if (value && index < 5 && inputRefs.current[index + 1]) {
      inputRefs.current[index + 1].focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otpArray[index] && index > 0) {
      inputRefs.current[index - 1].focus();
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData("text").trim();
    if (/^\d{6}$/.test(pasteData)) {
      const digits = pasteData.split("");
      setOtpArray(digits);
      if (inputRefs.current[5]) inputRefs.current[5].focus();
    }
  };

  const handleVerifyOtp = async (e) => {
    if (e) e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const fullOtp = otpArray.join("");
    if (fullOtp.length < 6) {
      setErrorMsg("Vui lòng nhập đủ 6 chữ số mã xác thực OTP!");
      return;
    }

    setIsLoading(true);
    try {
      const res = await verifyForgotOtpAPI(verifiedEmail, fullOtp);
      setIsLoading(false);

      if (res && res.success && res.resetToken) {
        setResetToken(res.resetToken);
        setSuccessMsg("Xác thực OTP thành công! Vui lòng đặt lại mật khẩu mới.");
        setStep(3);
      } else {
        setErrorMsg(res?.message || "Mã OTP không hợp lệ hoặc đã hết hạn!");
      }
    } catch (err) {
      setIsLoading(false);
      setErrorMsg(err.message || "Mã xác thực OTP không đúng hoặc đã hết hạn!");
    }
  };

  // Gửi lại mã OTP
  const handleResendOtp = async () => {
    if (!canResend && timerSeconds > 0) return;
    setErrorMsg("");
    setSuccessMsg("");
    await handleSendOtp();
  };

  // =====================
  // BƯỚC 3: ĐẶT LẠI MẬT KHẨU
  // =====================
  const calculateStrength = (pwd) => {
    if (!pwd) return 0;
    let score = 0;
    if (pwd.length >= 6) score += 1;
    if (pwd.length >= 8) score += 1;
    if (/[0-9]/.test(pwd)) score += 1;
    if (/[!@#$%^&*(),.?":{}|<>]/.test(pwd)) score += 1;
    return score; // 0..4
  };

  const pwdScore = calculateStrength(newPassword);
  const strengthLabels = ["Rất yếu", "Yếu", "Trung bình", "Mạnh", "Rất mạnh"];
  const strengthColors = ["#ef4444", "#f97316", "#eab308", "#3b82f6", "#10b981"];

  const handleResetPassword = async (e) => {
    if (e) e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!newPassword || newPassword.length < 6) {
      setErrorMsg("Mật khẩu mới phải có ít nhất 6 ký tự!");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Mật khẩu xác nhận không khớp!");
      return;
    }

    setIsLoading(true);
    try {
      const res = await resetPasswordAPI(
        verifiedEmail,
        resetToken,
        newPassword,
      );
      setIsLoading(false);

      if (res && res.success) {
        setStep(4); // Success Step
      } else {
        setErrorMsg(res?.message || "Đổi mật khẩu thất bại, vui lòng thử lại!");
      }
    } catch (err) {
      setIsLoading(false);
      setErrorMsg(err.message || "Đổi mật khẩu thất bại!");
    }
  };

  // Hoàn tất -> Đăng nhập ngay
  const handleFinishSuccess = () => {
    onClose();
    if (onSuccessReset) {
      onSuccessReset(verifiedEmail);
    }
  };

  return (
    <div className="aura-forgot-overlay" onClick={onClose}>
      <div className="aura-forgot-card" onClick={(e) => e.stopPropagation()}>
        {/* Nút đóng X */}
        <button
          type="button"
          className="aura-forgot-close-btn"
          onClick={onClose}
          title="Đóng cửa sổ"
        >
          ✕
        </button>

        {/* Header sang trọng */}
        <div className="aura-forgot-header">
          <div className="aura-forgot-icon-badge">
            <IconShieldSolid />
            <div className="aura-forgot-glow"></div>
          </div>
          <h2>Khôi Phục Mật Khẩu Y Tế</h2>
          <p>Hệ thống xác thực bảo mật 2 lớp chuẩn EMR 4.0</p>
        </div>

        {/* Step Progress Bar */}
        {step < 4 && (
          <div className="aura-forgot-stepper">
            <div
              className={`aura-step-item ${
                step === 1 ? "active" : step > 1 ? "completed" : ""
              }`}
            >
              <div className="aura-step-circle">1</div>
              <span>Email</span>
            </div>
            <div
              className={`aura-step-line ${step > 1 ? "completed" : ""}`}
            ></div>
            <div
              className={`aura-step-item ${
                step === 2 ? "active" : step > 2 ? "completed" : ""
              }`}
            >
              <div className="aura-step-circle">2</div>
              <span>OTP Gmail</span>
            </div>
            <div
              className={`aura-step-line ${step > 2 ? "completed" : ""}`}
            ></div>
            <div className={`aura-step-item ${step === 3 ? "active" : ""}`}>
              <div className="aura-step-circle">3</div>
              <span>Mật khẩu mới</span>
            </div>
          </div>
        )}

        {/* Banner thông báo */}
        {errorMsg && (
          <div className="aura-forgot-alert error">
            <IconAlertTriangleSolid />
            <p>{errorMsg}</p>
          </div>
        )}
        {successMsg && step === 3 && (
          <div className="aura-forgot-alert success">
            <IconCheckCircleSolid />
            <p>{successMsg}</p>
          </div>
        )}

        {/* BƯỚC 1: NHẬP EMAIL */}
        {step === 1 && (
          <form className="aura-forgot-body" onSubmit={handleSendOtp}>
            <div className="aura-forgot-field">
              <label>
                <span>Địa chỉ Email của bạn</span>
              </label>
              <div className="aura-forgot-input-wrap">
                <span className="aura-input-icon">
                  <IconEnvelopeSolid />
                </span>
                <input
                  type="email"
                  placeholder="VD: name@gmail.com, bn.hung@gmail.com..."
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  autoFocus
                  disabled={isLoading}
                />
              </div>
              <small className="aura-field-hint">
                <IconInfoSolid />
                Hệ thống sẽ tự động gửi mã xác thực OTP 6 số về địa chỉ Gmail của
                tài khoản.
              </small>
            </div>

            <button
              type="submit"
              className="aura-forgot-btn primary"
              disabled={isLoading}
            >
              {isLoading ? "Đang gửi mã OTP..." : "Gửi Mã OTP Bảo Mật"}
            </button>
          </form>
        )}

        {/* BƯỚC 2: NHẬP MÃ OTP */}
        {step === 2 && (
          <form className="aura-forgot-body" onSubmit={handleVerifyOtp}>
            <div className="aura-otp-instruction">
              <p>
                Mã xác thực OTP đã được gửi tới:{" "}
                <strong>{verifiedEmail}</strong>
              </p>
              <p className="aura-otp-subtext">
                Vui lòng nhập mã 6 chữ số dưới đây (Mã có hiệu lực trong 5
                phút):
              </p>
            </div>

            <div className="aura-otp-boxes" onPaste={handleOtpPaste}>
              {otpArray.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => (inputRefs.current[idx] = el)}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  className="aura-otp-box"
                  value={digit}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                  disabled={isLoading}
                />
              ))}
            </div>

            <div className="aura-otp-timer-row">
              <div
                className={`aura-timer-badge ${
                  timerSeconds <= 60 ? "urgent" : ""
                }`}
              >
                <IconClockSolid />
                <span>{formatTime(timerSeconds)}</span>
              </div>
              <button
                type="button"
                className="aura-resend-link"
                disabled={!canResend && timerSeconds > 0}
                onClick={handleResendOtp}
              >
                {canResend || timerSeconds === 0 ? (
                  <>
                    <IconRefreshSolid /> Gửi lại mã OTP mới
                  </>
                ) : (
                  `Gửi lại sau ${timerSeconds}s`
                )}
              </button>
            </div>

            <button
              type="submit"
              className="aura-forgot-btn primary"
              disabled={isLoading || otpArray.join("").length < 6}
            >
              {isLoading ? "Đang kiểm tra OTP..." : "Xác Nhận OTP Bảo Mật"}
            </button>
          </form>
        )}

        {/* BƯỚC 3: ĐẶT LẠI MẬT KHẨU MỚI */}
        {step === 3 && (
          <form className="aura-forgot-body" onSubmit={handleResetPassword}>
            <div className="aura-forgot-field">
              <label>
                <span>Mật khẩu y tế mới</span>
              </label>
              <div className="aura-forgot-input-wrap">
                <span className="aura-input-icon">
                  <IconLockSolid />
                </span>
                <input
                  type={showPwd ? "text" : "password"}
                  placeholder="Nhập mật khẩu mới (ít nhất 6 ký tự)..."
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoFocus
                  disabled={isLoading}
                />
                <button
                  type="button"
                  className="aura-pwd-eye"
                  onClick={() => setShowPwd(!showPwd)}
                >
                  {showPwd ? <IconEyeSlashSolid /> : <IconEyeSolid />}
                </button>
              </div>

              {/* Strength Indicator */}
              {newPassword && (
                <div className="aura-pwd-strength">
                  <div className="aura-strength-bars">
                    {[1, 2, 3, 4].map((level) => (
                      <div
                        key={level}
                        className="aura-strength-bar"
                        style={{
                          backgroundColor:
                            level <= pwdScore
                              ? strengthColors[pwdScore]
                              : "#e2e8f0",
                        }}
                      ></div>
                    ))}
                  </div>
                  <span
                    style={{ color: strengthColors[pwdScore] }}
                    className="aura-strength-label"
                  >
                    {strengthLabels[pwdScore]}
                  </span>
                </div>
              )}
            </div>

            <div className="aura-forgot-field">
              <label>
                <span>Xác nhận mật khẩu mới</span>
              </label>
              <div className="aura-forgot-input-wrap">
                <span className="aura-input-icon">
                  <IconKeySolid />
                </span>
                <input
                  type={showConfirmPwd ? "text" : "password"}
                  placeholder="Nhập lại mật khẩu mới..."
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={isLoading}
                />
                <button
                  type="button"
                  className="aura-pwd-eye"
                  onClick={() => setShowConfirmPwd(!showConfirmPwd)}
                >
                  {showConfirmPwd ? <IconEyeSlashSolid /> : <IconEyeSolid />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="aura-forgot-btn primary"
              disabled={isLoading}
            >
              {isLoading ? "Đang cập nhật..." : "Cập Nhật Mật Khẩu Y Tế"}
            </button>
          </form>
        )}

        {/* BƯỚC 4: HOÀN TẤT THÀNH CÔNG */}
        {step === 4 && (
          <div className="aura-forgot-body aura-success-step">
            <div className="aura-success-icon-wrap">
              <IconBadgeCheckSolid />
            </div>
            <h3>Đổi Mật Khẩu Thành Công!</h3>
            <p>
              Mật khẩu tài khoản y tế <strong>{verifiedEmail}</strong> của bạn đã
              được cập nhật an toàn. Bạn có thể đăng nhập vào hệ thống ngay bây
              giờ.
            </p>

            <button
              type="button"
              className="aura-forgot-btn success"
              onClick={handleFinishSuccess}
            >
              Đăng Nhập Ngay ➔
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
