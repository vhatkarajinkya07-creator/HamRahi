import { useEffect, useState } from "react";
import api from "../services/api";
import { destinations as fallbackDestinations } from "../data/destinations";
import { mapDestinationSummary } from "../services/destinationMapper";

export function useDiscoverDestinations() {
  const [destinations, setDestinations] = useState(fallbackDestinations);
  const [status, setStatus] = useState("idle");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadDiscover(currentPage = 1, isLoadMore = false) {
      if (currentPage === 1) setStatus("loading");
      else setStatus("loadingMore");

      try {
        const { data } = await api.get(`/destination/discover?page=${currentPage}&limit=10`);
        if (!active) return;

        // Backend now returns { data, hasMore }
        const resData = data?.data || data; 
        const more = data?.hasMore ?? false;
        
        const mapped = Array.isArray(resData) ? resData.map(mapDestinationSummary) : [];
        
        if (isLoadMore) {
           setDestinations(prev => {
               const newItems = mapped.filter(m => !prev.some(p => p.id === m.id));
               return [...prev, ...newItems];
           });
        } else {
           setDestinations(mapped.length ? mapped : fallbackDestinations);
        }
        
        setHasMore(more);
        setStatus("ready");
      } catch {
        if (!active) return;
        if (!isLoadMore) setDestinations(fallbackDestinations);
        setStatus("error");
      }
    }

    loadDiscover(1, false);

    const handleRefresh = () => {
      setPage(1);
      loadDiscover(1, false);
    };

    window.addEventListener("refresh-destinations", handleRefresh);

    return () => {
      active = false;
      window.removeEventListener("refresh-destinations", handleRefresh);
    };
  }, []);

  const loadMore = () => {
    if (status !== "loadingMore" && hasMore) {
      setPage(prev => prev + 1);
    }
  };

  // When page state changes > 1, load more
  useEffect(() => {
    if (page > 1) {
      // Create a dummy async func to handle the effect
      const fetchMore = async () => {
         setStatus("loadingMore");
         try {
            const { data } = await api.get(`/destination/discover?page=${page}&limit=10`);
            const resData = data?.data || data; 
            const more = data?.hasMore ?? false;
            const mapped = Array.isArray(resData) ? resData.map(mapDestinationSummary) : [];
            setDestinations(prev => {
                const newItems = mapped.filter(m => !prev.some(p => p.id === m.id));
                return [...prev, ...newItems];
            });
            setHasMore(more);
            setStatus("ready");
         } catch {
            setStatus("error");
         }
      };
      fetchMore();
    }
  }, [page]);

  return { destinations, status, loadMore, hasMore };
}
