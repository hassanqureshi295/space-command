import {
    apiGet,
    apiPost,
    apiPut,
    apiDelete,
} from "./api";

const BASE_URL = "/satellites/";

export const getSatellites = (params = {}) => {
    const filteredParams = Object.fromEntries(
        Object.entries(params).filter(
            ([, value]) => value !== undefined && value !== null && value !== ""
        )
    );

    const query = new URLSearchParams(filteredParams).toString();

    const endpoint = query
        ? `${BASE_URL}?${query}`
        : BASE_URL;

    return apiGet(endpoint);
};

export const getSatelliteById = (satelliteId) => {
    return apiGet(`${BASE_URL}${satelliteId}`);
};

export const createSatellite = (satelliteData) => {
    return apiPost(BASE_URL, satelliteData);
};

export const updateSatellite = (satelliteId, satelliteData) => {
    return apiPut(`${BASE_URL}${satelliteId}`, satelliteData);
};

export const deleteSatellite = (satelliteId) => {
    return apiDelete(`${BASE_URL}${satelliteId}`);
};