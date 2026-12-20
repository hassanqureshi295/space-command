import {
    apiGet,
    apiPost,
    apiPut,
    apiDelete,
} from "./api";

const BASE_URL = "/api/agencies/";


// Get all agencies
export const getAgencies = (params = {}) => {
    // The backend pages results; ask for everything by default.
    const query = new URLSearchParams({
        limit: 1000,
        ...params,
    }).toString();

    return apiGet(`${BASE_URL}?${query}`);
};


// Get agency by ID
export const getAgencyById = (agencyId) => {
    return apiGet(`${BASE_URL}${agencyId}`);
};


// Create agency
export const createAgency = (agencyData) => {
    return apiPost(BASE_URL, agencyData);
};


// Update agency
export const updateAgency = (agencyId, agencyData) => {
    return apiPut(`${BASE_URL}${agencyId}`, agencyData);
};


// Delete agency
export const deleteAgency = (agencyId) => {
    return apiDelete(`${BASE_URL}${agencyId}`);
};