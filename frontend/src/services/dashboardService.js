import { apiGet } from "./api";

const BASE_URL = "/api/dashboard";

// One request that returns everything the dashboard page needs.
export const getDashboardOverview = () => apiGet(`${BASE_URL}/overview`);

// Individual endpoints (useful for other pages / reports)
export const getDashboardSummary = () => apiGet(`${BASE_URL}/summary`);
export const getLaunchResults = () => apiGet(`${BASE_URL}/launch-results`);
export const getMissionsByStatus = () => apiGet(`${BASE_URL}/missions-by-status`);
export const getMissionsByAgency = () => apiGet(`${BASE_URL}/missions-by-agency`);
export const getLaunchesByYear = () => apiGet(`${BASE_URL}/launches-by-year`);
export const getLaunchesByMonth = () => apiGet(`${BASE_URL}/launches-by-month`);
export const getRocketUtilization = () => apiGet(`${BASE_URL}/rocket-utilization`);

export const getRecentLaunches = (limit = 10) =>
    apiGet(`${BASE_URL}/recent-launches?${new URLSearchParams({ limit })}`);

export const getRecentMissions = (limit = 5) =>
    apiGet(`${BASE_URL}/recent-missions?${new URLSearchParams({ limit })}`);

export const getUpcomingLaunches = (limit = 6) =>
    apiGet(`${BASE_URL}/upcoming-launches?${new URLSearchParams({ limit })}`);

export const getAstronautStatistics = (limit = 10) =>
    apiGet(`${BASE_URL}/astronaut-statistics?${new URLSearchParams({ limit })}`);