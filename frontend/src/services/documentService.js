// src/services/documentService.js
import api from "./api";

export const getDocumentsApi = async () => {
  const response = await api.get("/documents");
  return response.data;
};

export const getDocumentByIdApi = async (id) => {
  const response = await api.get(`/documents/${id}`);
  return response.data;
};

export const createDocumentApi = async (documentData) => {
  const response = await api.post("/documents", documentData);
  return response.data;
};

export const updateDocumentApi = async (id, documentData) => {
  const response = await api.put(`/documents/${id}`, documentData);
  return response.data;
};

export const deleteDocumentApi = async (id) => {
  const response = await api.delete(`/documents/${id}`);
  return response.data;
};