import {
    apiGet,
    apiPost,
    apiPut,
    apiDelete,
} from "./api";

const BASE_URL = "/rockets/";


// Get all rockets
export const getRockets = (params = {}) => {
    const query = new URLSearchParams(params).toString();

    const endpoint = query
        ? `${BASE_URL}?${query}`
        : BASE_URL;

    return apiGet(endpoint);
};


// Get rocket by ID
export const getRocketById = (rocketId) => {
    return apiGet(`${BASE_URL}${rocketId}`);
};


// Create rocket
export const createRocket = (rocketData) => {
    return apiPost(BASE_URL, rocketData);
};


// Update rocket
export const updateRocket = (rocketId, rocketData) => {
    return apiPut(`${BASE_URL}${rocketId}`, rocketData);
};


// Delete rocket
export const deleteRocket = (rocketId) => {
    return apiDelete(`${BASE_URL}${rocketId}`);
};