import {
    apiGet,
    apiPost,
    apiPut,
    apiDelete,
} from "./api";

const BASE_URL = "/launch-sites/";


// Get all launch sites
export const getLaunchSites = (params = {}) => {
    const query = new URLSearchParams(params).toString();

    const endpoint = query
        ? `${BASE_URL}?${query}`
        : BASE_URL;

    return apiGet(endpoint);
};


// Get launch site by ID
export const getLaunchSiteById = (siteId) => {
    return apiGet(`${BASE_URL}${siteId}`);
};


// Create launch site
export const createLaunchSite = (siteData) => {
    return apiPost(BASE_URL, siteData);
};


// Update launch site
export const updateLaunchSite = (siteId, siteData) => {
    return apiPut(`${BASE_URL}${siteId}`, siteData);
};


// Delete launch site
export const deleteLaunchSite = (siteId) => {
    return apiDelete(`${BASE_URL}${siteId}`);
};