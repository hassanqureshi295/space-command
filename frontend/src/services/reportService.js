import { apiGet } from "./api";

const BASE_URL = "/reports";

// ==================================================
// 1. LAUNCH HISTORY REPORT
// ==================================================

export const getLaunchHistoryReport = (filters = {}) => {
    const filteredParams = Object.fromEntries(
        Object.entries(filters).filter(
            ([, value]) => value !== undefined && value !== null && value !== ""
        )
    );

    const query = new URLSearchParams(filteredParams).toString();

    return apiGet(
        query
            ? `${BASE_URL}/launch-history?${query}`
            : `${BASE_URL}/launch-history`
    );
};

// ==================================================
// 2. MISSION PERFORMANCE REPORT
// ==================================================

export const getMissionPerformanceReport = (filters = {}) => {
    const filteredParams = Object.fromEntries(
        Object.entries(filters).filter(
            ([, value]) => value !== undefined && value !== null && value !== ""
        )
    );

    const query = new URLSearchParams(filteredParams).toString();

    return apiGet(
        query
            ? `${BASE_URL}/mission-performance?${query}`
            : `${BASE_URL}/mission-performance`
    );
};

// ==================================================
// 3. SPACE AGENCY PERFORMANCE REPORT
// ==================================================

export const getAgencyPerformanceReport = (country = "") => {
    const params = new URLSearchParams();

    if (country) {
        params.append("country", country);
    }

    const query = params.toString();

    return apiGet(
        query
            ? `${BASE_URL}/agency-performance?${query}`
            : `${BASE_URL}/agency-performance`
    );
};

// ==================================================
// 4. ROCKET PERFORMANCE REPORT
// ==================================================

export const getRocketPerformanceReport = (status = "") => {
    const params = new URLSearchParams();

    if (status) {
        params.append("status", status);
    }

    const query = params.toString();

    return apiGet(
        query
            ? `${BASE_URL}/rocket-performance?${query}`
            : `${BASE_URL}/rocket-performance`
    );
};

// ==================================================
// 5. ASTRONAUT WORKLOAD REPORT
// ==================================================

export const getAstronautWorkloadReport = (filters = {}) => {
    const filteredParams = Object.fromEntries(
        Object.entries(filters).filter(
            ([, value]) => value !== undefined && value !== null && value !== ""
        )
    );

    const query = new URLSearchParams(filteredParams).toString();

    return apiGet(
        query
            ? `${BASE_URL}/astronaut-workload?${query}`
            : `${BASE_URL}/astronaut-workload`
    );
};

// ==================================================
// 6. SATELLITE CUSTOMER REPORT
// ==================================================

export const getSatelliteCustomerReport = () => {
    return apiGet(`${BASE_URL}/satellite-customers`);
};