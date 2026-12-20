import {
    apiGet,
    apiPost,
    apiPut,
    apiDelete,
} from "./api";

const BASE_URL = "/control-centers/";


// ==========================================
// CONTROL CENTER CRUD
// ==========================================

// Get all control centers
export const getControlCenters = (params = {}) => {
    const query = new URLSearchParams(params).toString();

    const endpoint = query
        ? `${BASE_URL}?${query}`
        : BASE_URL;

    return apiGet(endpoint);
};


// Get control center by ID
export const getControlCenterById = (centerId) => {
    return apiGet(`${BASE_URL}${centerId}`);
};


// Create control center
export const createControlCenter = (centerData) => {
    return apiPost(BASE_URL, centerData);
};


// Update control center
export const updateControlCenter = (centerId, centerData) => {
    return apiPut(`${BASE_URL}${centerId}`, centerData);
};


// Delete control center
export const deleteControlCenter = (centerId) => {
    return apiDelete(`${BASE_URL}${centerId}`);
};


// ==========================================
// CONTROL CENTER CONTACTS
// ==========================================

// Get all contacts of a control center
export const getCenterContacts = (centerId) => {
    return apiGet(`${BASE_URL}${centerId}/contacts`);
};


// Add contact number
export const addCenterContact = (centerId, contactData) => {
    return apiPost(`${BASE_URL}${centerId}/contacts`, contactData);
};


// Update contact number
export const updateCenterContact = (
    centerId,
    contactNo,
    contactData
) => {
    return apiPut(
        `${BASE_URL}${centerId}/contacts/${encodeURIComponent(contactNo)}`,
        contactData
    );
};


// Delete contact number
export const deleteCenterContact = (centerId, contactNo) => {
    return apiDelete(
        `${BASE_URL}${centerId}/contacts/${encodeURIComponent(contactNo)}`
    );
};