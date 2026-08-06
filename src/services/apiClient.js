export const BASE_URL = import.meta.env.VITE_BASE_URL_BACKEND;
export async function fetchAPI(endpoint, options = {}) {
  try {
    const token = localStorage.getItem("access_token");
    const headers = {
      "ngrok-skip-browser-warning": "69420",
      ...(options.headers || {}),
    };
    if (token && !headers["Authorization"]) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const res = await fetch(`${BASE_URL}/${endpoint}`, {
      ...options,
      headers,
    });
    if (!res.ok) {
      let errorMsg = `Loi HTTP: ${res.status}`;
      try {
        const errorData = await res.json();
        if (errorData?.message) {
          errorMsg = Array.isArray(errorData.message)
            ? errorData.message.join(", ")
            : errorData.message;
        }
      } catch (e) {
        // Ignore json parse error
      }
      const error = new Error(errorMsg);
      error.status = res.status;
      throw error;
    }
    return await res.json();
  } catch (error) {
    console.error(`Loi khi goi API [${endpoint}]`, error);
    throw error;
  }
}

