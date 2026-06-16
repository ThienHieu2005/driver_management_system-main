// src/services/reportService.js
import api from "./api";

export const getOverviewReportApi = async () => {
  const response = await api.get("/reports/overview");
  return response.data;
};