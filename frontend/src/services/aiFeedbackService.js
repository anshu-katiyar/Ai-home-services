
import api from "./api";

export const submitAIFeedback = (data) =>
  api.post("/ai/feedback/", data);
