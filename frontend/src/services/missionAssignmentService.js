import {
    apiGet,
    apiPost,
    apiPut,
    apiDelete,
} from "./api";

const BASE_URL = "/mission-assignments/";

export const getMissionAssignments = (params = {}) => {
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

export const getMissionAssignmentById = (astronautId, missionId) => {
    return apiGet(`${BASE_URL}${astronautId}/${missionId}`);
};

export const createMissionAssignment = (assignmentData) => {
    return apiPost(BASE_URL, assignmentData);
};

export const updateMissionAssignment = (
    astronautId,
    missionId,
    assignmentData
) => {
    return apiPut(
        `${BASE_URL}${astronautId}/${missionId}`,
        assignmentData
    );
};

export const deleteMissionAssignment = (astronautId, missionId) => {
    return apiDelete(`${BASE_URL}${astronautId}/${missionId}`);
};