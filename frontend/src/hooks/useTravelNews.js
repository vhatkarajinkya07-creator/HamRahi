import { useState, useEffect, useCallback, useRef } from "react";
import { fetchTravelNews } from "../services/travelNewsApi";

export function useTravelNews(initialCategory = "all", initialScope = "all") {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [category, setCategory] = useState(initialCategory);
  const [scope, setScope] = useState(initialScope);
  const [page] = useState(1);
  const [limit] = useState(6);
  const [total, setTotal] = useState(0);

  const isFirstLoadRef = useRef(true);

  const loadNews = useCallback(async (isBackground = false) => {
    if (!isBackground) {
      setLoading(true);
    }
    setError(null);

    try {
      const data = await fetchTravelNews({
        category,
        scope,
        page,
        limit
      });

      if (data && data.success) {
        setArticles(data.articles || []);
        setTotal(data.total || 0);
      } else {
        throw new Error(data.message || "Failed to load news");
      }
    } catch (err) {
      console.error("[useTravelNews Hook Error]:", err);
      setError(err.message || "Unable to retrieve travel updates right now.");
    } finally {
      setLoading(false);
      isFirstLoadRef.current = false;
    }
  }, [category, scope, page, limit]);

  // Initial and reactive fetch when scope/category changes
  useEffect(() => {
    loadNews(false);
  }, [loadNews]);

  // 30-minute background auto-refresh
  useEffect(() => {
    const interval = setInterval(() => {
      loadNews(true);
    }, 30 * 60 * 1000);

    return () => clearInterval(interval);
  }, [loadNews]);

  return {
    articles,
    loading,
    error,
    category,
    setCategory,
    scope,
    setScope,
    total,
    refetch: () => loadNews(false)
  };
}
