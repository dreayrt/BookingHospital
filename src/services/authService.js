import { fetchAPI } from "./apiClient";

/**
 * Gọi API POST http://localhost:3000/auth/login
 * Payload: { username, password }
 */
export async function loginAPI(username, password) {
  return fetchAPI("auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      username: username.trim(),
      password: password,
    }),
  });
}

/**
 * Gọi API POST http://localhost:3000/auth/register
 * Payload: { username, password, email, fullName, phone }
 */
export async function registerAPI({ username, password, email, fullName, phone }) {
  return fetchAPI("auth/register", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      username: username.trim(),
      password: password,
      email: email.trim(),
      fullName: fullName.trim(),
      phone: phone ? phone.trim() : undefined,
    }),
  });
}

/**
 * Gọi API POST http://localhost:3000/auth/google-login (OAuth2)
 * Payload: { email, fullName, avatarUrl, googleToken, googleId }
 */
export async function googleLoginAPI({ email, fullName, avatarUrl, googleToken, googleId }) {
  return fetchAPI("auth/google-login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: email.trim(),
      fullName: fullName.trim(),
      avatarUrl: avatarUrl || undefined,
      googleToken: googleToken || undefined,
      googleId: googleId || undefined,
    }),
  });
}

/**
 * Gọi API 1: Gửi mã OTP khôi phục mật khẩu qua Gmail
 * POST http://localhost:3000/auth/forgot-password/send-otp
 */
export async function sendForgotOtpAPI(emailOrUsername) {
  return fetchAPI("auth/forgot-password/send-otp", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: emailOrUsername.trim(),
    }),
  });
}

/**
 * Gọi API 2: Xác thực mã OTP trong Redis
 * POST http://localhost:3000/auth/forgot-password/verify-otp
 */
export async function verifyForgotOtpAPI(email, otp) {
  return fetchAPI("auth/forgot-password/verify-otp", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: email.trim(),
      otp: otp.trim(),
    }),
  });
}

/**
 * Gọi API 3: Đặt lại mật khẩu mới
 * POST http://localhost:3000/auth/forgot-password/reset-password
 */
export async function resetPasswordAPI(email, resetToken, newPassword) {
  return fetchAPI("auth/forgot-password/reset-password", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: email.trim(),
      resetToken: resetToken.trim(),
      newPassword: newPassword,
    }),
  });
}

/**
 * Gọi API tra cứu nhanh email thật của tài khoản (để tự điền vào form Quên mật khẩu)
 * GET http://localhost:3000/auth/forgot-password/get-email?account=doctor2
 */
export async function getAccountEmailAPI(account) {
  try {
    const res = await fetchAPI(
      `auth/forgot-password/get-email?account=${encodeURIComponent(
        account || "",
      )}`,
      { method: "GET" },
    );
    return res;
  } catch (e) {
    return { success: false, email: "" };
  }
}


