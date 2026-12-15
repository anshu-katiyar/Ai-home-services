
import api from "./api";

export const createConversation = (title = "New Chat") =>
  api.post("/ai/conversations/", { title });

export const getConversations = () =>
  api.get("/ai/conversations/");

export const getConversation = (id) =>
  api.get(`/ai/conversations/${id}`);

export const saveConversationMessage = (id, role, content) =>
  api.post(`/ai/conversations/${id}/messages`, {
    role,
    content,
  });

export const deleteConversation = (id) =>
  api.delete(`/ai/conversations/${id}`);
