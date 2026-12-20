import { useCallback, useEffect, useRef, useState } from "react";

import { getDashboardOverview } from "../services/dashboardService";

/**
 * Loads the dashboard overview from the backend (Oracle).
 * Returns { data, loading, error, refresh }.
 */
export default function useDashboardData() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Ignore responses that belong to an outdated request.
    const requestId = useRef(0);

    const load = useCallback(async () => {
        const id = ++requestId.current;

        setLoading(true);
        setError(null);

        try {
            const result = await getDashboardOverview();
            if (id === requestId.current) setData(result);
        } catch (err) {
            if (id === requestId.current) {
                setError(err.message || "Unable to load dashboard data.");
            }
        } finally {
            if (id === requestId.current) setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();

        return () => {
            requestId.current += 1;
        };
    }, [load]);

    return { data, loading, error, refresh: load };
}