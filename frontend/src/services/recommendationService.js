
import api from "./api";

// Fetch recommended providers for a service
export const getRecommendedProviders = async (serviceId) => {
  if (!serviceId) {
    throw new Error("Service ID is required");
  }

  const response = await api.get(
    `/recommendations/providers/${encodeURIComponent(serviceId)}`
  );

  return response.data;
};


// Track when customer clicks a recommended provider
export const trackProviderClick = async (eventData) => {
  const response = await api.post(
    "/recommendations/events/provider-click",
    eventData
  );

  return response.data;
};