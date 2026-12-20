import {
    apiGet,
    apiPost,
    apiPut,
    apiDelete,
} from "./api";

const BASE_URL = "/astronaut-specializations/";

// ==================================================
// PILOT ASTRONAUTS
// ==================================================

export const getPilots = (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiGet(query ? `${BASE_URL}pilots?${query}` : `${BASE_URL}pilots`);
};

export const getPilotById = (astronautId) => {
    return apiGet(`${BASE_URL}pilots/${astronautId}`);
};

export const createPilot = (pilotData) => {
    return apiPost(`${BASE_URL}pilots`, pilotData);
};

export const updatePilot = (astronautId, pilotData) => {
    return apiPut(`${BASE_URL}pilots/${astronautId}`, pilotData);
};

export const deletePilot = (astronautId) => {
    return apiDelete(`${BASE_URL}pilots/${astronautId}`);
};

// ==================================================
// MISSION SPECIALISTS
// ==================================================

export const getMissionSpecialists = (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiGet(
        query
            ? `${BASE_URL}specialists?${query}`
            : `${BASE_URL}specialists`
    );
};

export const getMissionSpecialistById = (astronautId) => {
    return apiGet(`${BASE_URL}specialists/${astronautId}`);
};

export const createMissionSpecialist = (specialistData) => {
    return apiPost(`${BASE_URL}specialists`, specialistData);
};

export const updateMissionSpecialist = (astronautId, specialistData) => {
    return apiPut(
        `${BASE_URL}specialists/${astronautId}`,
        specialistData
    );
};

export const deleteMissionSpecialist = (astronautId) => {
    return apiDelete(`${BASE_URL}specialists/${astronautId}`);
};

// ==================================================
// PILOT SPECIALISTS
// ==================================================

export const getPilotSpecialists = (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiGet(
        query
            ? `${BASE_URL}pilot-specialists?${query}`
            : `${BASE_URL}pilot-specialists`
    );
};

export const getPilotSpecialistById = (astronautId) => {
    return apiGet(`${BASE_URL}pilot-specialists/${astronautId}`);
};

export const createPilotSpecialist = (specialistData) => {
    return apiPost(`${BASE_URL}pilot-specialists`, specialistData);
};

export const updatePilotSpecialist = (astronautId, specialistData) => {
    return apiPut(
        `${BASE_URL}pilot-specialists/${astronautId}`,
        specialistData
    );
};

export const deletePilotSpecialist = (astronautId) => {
    return apiDelete(`${BASE_URL}pilot-specialists/${astronautId}`);
};