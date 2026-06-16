// src/services/alertService.js
import api from "./api";

export const getAlertsApi = async () => {
  const response = await api.get("/alerts");
  return response.data;
};