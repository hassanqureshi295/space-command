import {
    apiGet,
    apiPost,
    apiPut,
    apiDelete,
} from "./api";

const BASE_URL = "/api/agencies/";


// Get all agencies
export const getAgencies = (params = {}) => {
    const query = new URLSearchParams(params).toString();

    const endpoint = query
        ? `${BASE_URL}?${query}`
        : BASE_URL;

    return apiGet(endpoint);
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