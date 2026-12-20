import {
    apiGet,
    apiPost,
    apiPut,
    apiDelete,
} from "./api";

const BASE_URL = "/api/missions/";


// Get all missions
export const getMissions = (params = {}) => {
    const query = new URLSearchParams(params).toString();

    const endpoint = query
        ? `${BASE_URL}?${query}`
        : BASE_URL;

    return apiGet(endpoint);
};


// Get mission by ID
export const getMissionById = (missionId) => {
    return apiGet(`${BASE_URL}${missionId}`);
};


// Create mission
export const createMission = (missionData) => {
    return apiPost(BASE_URL, missionData);
};


// Update mission
export const updateMission = (missionId, missionData) => {
    return apiPut(`${BASE_URL}${missionId}`, missionData);
};


// Delete mission
export const deleteMission = (missionId) => {
    return apiDelete(`${BASE_URL}${missionId}`);
};