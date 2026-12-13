
const API_URL = "/api";

export const registerUser = async (userData) => {
  const response = await fetch(`${API_URL}/auth/register/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(userData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw data;
  }

  return data;
};

export const loginUser = async (credentials) => {
  const response = await fetch(`${API_URL}/auth/login/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(credentials),
  });

  const data = await response.json();

  if (!response.ok) {
    throw data;
  }

  return data;
};

// Refresh access token using the saved refresh token
export const refreshAccessToken = async () => {
  const refresh = localStorage.getItem("refreshToken");

  if (!refresh) {
    throw new Error("Refresh token not found.");
  }

  const response = await fetch(`${API_URL}/auth/token/refresh/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ refresh }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw data;
  }

  localStorage.setItem("accessToken", data.access);

  // Handle refresh-token rotation if enabled in Django settings.
  if (data.refresh) {
    localStorage.setItem("refreshToken", data.refresh);
  }

  return data.access;
};
