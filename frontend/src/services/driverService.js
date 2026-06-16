// src/services/driverService.js
import api from "./api";

export const getDriversApi = async () => {
  const response = await api.get("/drivers");
  return response.data;
};

export const getDriverByIdApi = async (id) => {
  const response = await api.get(`/drivers/${id}`);
  return response.data;
};

export const createDriverApi = async (driverData) => {
  const response = await api.post("/drivers", driverData);
  return response.data;
};

export const updateDriverApi = async (id, driverData) => {
  const response = await api.put(`/drivers/${id}`, driverData);
  return response.data;
};

export const deleteDriverApi = async (id) => {
  const response = await api.delete(`/drivers/${id}`);
  return response.data;
};