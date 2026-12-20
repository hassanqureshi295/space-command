import {
    apiGet,
    apiPost,
    apiPut,
    apiDelete,
} from "./api";

const BASE_URL = "/api/launches/";


// ==========================================
// GET ALL LAUNCHES
// ==========================================

export const getLaunches = (params = {}) => {
    const query = new URLSearchParams(params).toString();

    const endpoint = query
        ? `${BASE_URL}?${query}`
        : BASE_URL;

    return apiGet(endpoint);
};


// ==========================================
// GET LAUNCH BY COMPOSITE ID
// ==========================================

export const getLaunchById = (missionId, launchNo) => {
    return apiGet(`${BASE_URL}${missionId}/${launchNo}`);
};


// ==========================================
// CREATE LAUNCH
// ==========================================

export const createLaunch = (launchData) => {
    return apiPost(BASE_URL, launchData);
};


// ==========================================
// UPDATE LAUNCH
// ==========================================

export const updateLaunch = (missionId, launchNo, launchData) => {
    return apiPut(
        `${BASE_URL}${missionId}/${launchNo}`,
        launchData
    );
};


// ==========================================
// DELETE LAUNCH
// ==========================================

export const deleteLaunch = (missionId, launchNo) => {
    return apiDelete(`${BASE_URL}${missionId}/${launchNo}`);
};