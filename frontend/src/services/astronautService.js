import {
    apiGet,
    apiPost,
    apiPut,
    apiDelete,
} from "./api";

const BASE_URL = "/astronauts/";


// Get all astronauts
export const getAstronauts = (params = {}) => {
    const query = new URLSearchParams(params).toString();

    const endpoint = query
        ? `${BASE_URL}?${query}`
        : BASE_URL;

    return apiGet(endpoint);
};


// Get astronaut by ID
export const getAstronautById = (astronautId) => {
    return apiGet(`${BASE_URL}${astronautId}`);
};


// Create astronaut
export const createAstronaut = (astronautData) => {
    return apiPost(BASE_URL, astronautData);
};


// Update astronaut
export const updateAstronaut = (astronautId, astronautData) => {
    return apiPut(`${BASE_URL}${astronautId}`, astronautData);
};


// Delete astronaut
export const deleteAstronaut = (astronautId) => {
    return apiDelete(`${BASE_URL}${astronautId}`);
};