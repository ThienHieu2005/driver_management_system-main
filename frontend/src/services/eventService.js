// src/services/eventService.js
import api from "./api";

export const getEventsApi = async () => {
  const response = await api.get("/events");
  return response.data;
};

export const getEventByIdApi = async (id) => {
  const response = await api.get(`/events/${id}`);
  return response.data;
};

export const createEventApi = async (eventData) => {
  const response = await api.post("/events", eventData);
  return response.data;
};

export const updateEventApi = async (id, eventData) => {
  const response = await api.put(`/events/${id}`, eventData);
  return response.data;
};

export const deleteEventApi = async (id) => {
  const response = await api.delete(`/events/${id}`);
  return response.data;
};