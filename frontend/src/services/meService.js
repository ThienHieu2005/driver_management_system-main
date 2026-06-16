import api from "./api";

export const getMyProfileApi = async (driverId) => {
  const response = await api.get(`/me/profile/${driverId}`);
  return response.data;
};

export const updateMyProfileApi = async (driverId, profileData) => {
  const response = await api.put(`/me/profile/${driverId}`, profileData);
  return response.data;
};

export const getMyDocumentsApi = async (driverId) => {
  const response = await api.get(`/me/documents/${driverId}`);
  return response.data;
};

export const getMyNotificationsApi = async (driverId) => {
  const response = await api.get(`/me/notifications/${driverId}`);
  return response.data;
};

export const getMyEventsApi = async (driverId) => {
  const response = await api.get(`/me/events/${driverId}`);
  return response.data;
};
