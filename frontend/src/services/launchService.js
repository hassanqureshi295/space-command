import {
    apiGet,
    apiPost,
    apiPut,
    apiDelete,
} from "./api";

const BASE_URL = "/api/launches/";


// Drop empty filters so they never reach the query string.
const cleanParams = (params) =>
    Object.fromEntries(
        Object.entries(params).filter(
            ([, value]) =>
                value !== undefined && value !== null && value !== ""
        )
    );


// ==========================================
// GET ALL LAUNCHES
// (optional: search, mission_id, rocket_id, site_id, result,
//  start_date, end_date)
// ==========================================

export const getLaunches = (params = {}) => {
    const query = new URLSearchParams(cleanParams(params)).toString();

    const endpoint = query
        ? `${BASE_URL}?${query}`
        : BASE_URL;

    return apiGet(endpoint);
};


// ==========================================
// GET ROCKETS + LAUNCH SITES (for the launch form)
// ==========================================

export const getLaunchOptions = () => {
    return apiGet(`${BASE_URL}options`);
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
// UPDATE LAUNCH (the key travels in the URL, not in the body)
// ==========================================

export const updateLaunch = (missionId, launchNo, launchData) => {
    /* eslint-disable no-unused-vars */
    const {
        MissionID,
        Launch_No,
        Mission_Name,
        Rocket_Name,
        Site_Name,
        ...payload
    } = launchData;
    /* eslint-enable no-unused-vars */

    return apiPut(
        `${BASE_URL}${missionId}/${launchNo}`,
        payload
    );
};


// ==========================================
// DELETE LAUNCH
// ==========================================

export const deleteLaunch = (missionId, launchNo) => {
    return apiDelete(`${BASE_URL}${missionId}/${launchNo}`);
};