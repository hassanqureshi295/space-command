import {
    apiGet,
    apiPost,
    apiPut,
    apiDelete,
} from "./api";

const BASE_URL = "/api/missions/";


// Drop empty filters so they never reach the query string.
const cleanParams = (params) =>
    Object.fromEntries(
        Object.entries(params).filter(
            ([, value]) =>
                value !== undefined && value !== null && value !== ""
        )
    );


// Get all missions (optional: search, status, mission_type, agency_id)
export const getMissions = (params = {}) => {
    const query = new URLSearchParams(cleanParams(params)).toString();

    const endpoint = query
        ? `${BASE_URL}?${query}`
        : BASE_URL;

    return apiGet(endpoint);
};


// Get mission by ID
export const getMissionById = (missionId) => {
    return apiGet(`${BASE_URL}${missionId}`);
};


// Get one mission with its launches, crew and satellites
export const getMissionDetails = (missionId) => {
    return apiGet(`${BASE_URL}${missionId}/details`);
};


// Create mission
export const createMission = (missionData) => {
    return apiPost(BASE_URL, missionData);
};


// Update mission (the ID travels in the URL, not in the body)
export const updateMission = (missionId, missionData) => {
    // eslint-disable-next-line no-unused-vars
    const { MissionID, Agency_Name, ...payload } = missionData;

    return apiPut(`${BASE_URL}${missionId}`, payload);
};


// Delete mission
export const deleteMission = (missionId) => {
    return apiDelete(`${BASE_URL}${missionId}`);
};