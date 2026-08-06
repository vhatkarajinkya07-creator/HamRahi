import api from "./api";

/**
 * Fetch travel news articles with parameters:
 * page, limit, category, scope, country, destination, search
 */
export const fetchTravelNews = async (params = {}) => {
  const response = await api.get("/travel-news", { params });
  return response.data;
};
