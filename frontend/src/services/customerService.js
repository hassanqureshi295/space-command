import {
    apiGet,
    apiPost,
    apiPut,
    apiDelete,
} from "./api";

const BASE_URL = "/customers/";

// ==================================================
// PRIVATE COMPANIES
// ==================================================

export const getCompanies = (params = {}) => {
    const query = new URLSearchParams(params).toString();

    return apiGet(
        query ? `${BASE_URL}companies?${query}` : `${BASE_URL}companies`
    );
};

export const getCompanyById = (companyId) => {
    return apiGet(`${BASE_URL}companies/${companyId}`);
};

export const createCompany = (companyData) => {
    return apiPost(`${BASE_URL}companies`, companyData);
};

export const updateCompany = (companyId, companyData) => {
    return apiPut(`${BASE_URL}companies/${companyId}`, companyData);
};

export const deleteCompany = (companyId) => {
    return apiDelete(`${BASE_URL}companies/${companyId}`);
};

// ==================================================
// UNIVERSITIES
// ==================================================

export const getUniversities = (params = {}) => {
    const query = new URLSearchParams(params).toString();

    return apiGet(
        query ? `${BASE_URL}universities?${query}` : `${BASE_URL}universities`
    );
};

export const getUniversityById = (universityId) => {
    return apiGet(`${BASE_URL}universities/${universityId}`);
};

export const createUniversity = (universityData) => {
    return apiPost(`${BASE_URL}universities`, universityData);
};

export const updateUniversity = (universityId, universityData) => {
    return apiPut(
        `${BASE_URL}universities/${universityId}`,
        universityData
    );
};

export const deleteUniversity = (universityId) => {
    return apiDelete(`${BASE_URL}universities/${universityId}`);
};

// ==================================================
// SATELLITE CUSTOMERS
// ==================================================

export const getSatelliteCustomers = (params = {}) => {
    const query = new URLSearchParams(params).toString();

    return apiGet(
        query
            ? `${BASE_URL}satellite-customers?${query}`
            : `${BASE_URL}satellite-customers`
    );
};

export const getSatelliteCustomerById = (customerId) => {
    return apiGet(`${BASE_URL}satellite-customers/${customerId}`);
};

export const createSatelliteCustomer = (customerData) => {
    return apiPost(`${BASE_URL}satellite-customers`, customerData);
};

export const updateSatelliteCustomer = (customerId, customerData) => {
    return apiPut(
        `${BASE_URL}satellite-customers/${customerId}`,
        customerData
    );
};

export const deleteSatelliteCustomer = (customerId) => {
    return apiDelete(`${BASE_URL}satellite-customers/${customerId}`);
};