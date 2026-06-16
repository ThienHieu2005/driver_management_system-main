import api from "./api";

export const loginApi = async (loginData) => {
  const response = await api.post("/auth/login", loginData);
  return response.data;
};

export const getCurrentUserApi = async () => {
  const response = await api.get("/auth/me");
  return response.data;
};

export const updateCurrentUserApi = async (profileData) => {
  const response = await api.put("/auth/me", profileData);
  return response.data;
};

export const changePasswordApi = async (passwordData) => {
  const response = await api.put("/auth/change-password", passwordData);
  return response.data;
};
