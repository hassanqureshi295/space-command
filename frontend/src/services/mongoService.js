import {
    apiGet,
    apiPost,
    apiPut,
    apiDelete,
} from "./api";

const BASE_URL = "/mongo";

// ==================================================
// AVAILABLE COLLECTIONS
// ==================================================

export const getMongoCollections = () => {
    return apiGet(`${BASE_URL}/collections`);
};

// ==================================================
// COLLECTION STATISTICS
// ==================================================

export const getCollectionStats = (collectionName) => {
    return apiGet(
        `${BASE_URL}/collections/${encodeURIComponent(collectionName)}/stats`
    );
};

// ==================================================
// GET ALL DOCUMENTS
// ==================================================

export const getMongoDocuments = (collectionName, params = {}) => {
    const filteredParams = Object.fromEntries(
        Object.entries(params).filter(
            ([, value]) => value !== undefined && value !== null && value !== ""
        )
    );

    const query = new URLSearchParams(filteredParams).toString();

    const endpoint =
        `${BASE_URL}/collections/${encodeURIComponent(collectionName)}/documents`;

    return apiGet(query ? `${endpoint}?${query}` : endpoint);
};

// ==================================================
// GET SINGLE DOCUMENT
// ==================================================

export const getMongoDocumentById = (collectionName, objectId) => {
    return apiGet(
        `${BASE_URL}/collections/${encodeURIComponent(collectionName)}/documents/${encodeURIComponent(objectId)}`
    );
};

// ==================================================
// CREATE DOCUMENT
// ==================================================

export const createMongoDocument = (collectionName, documentData) => {
    return apiPost(
        `${BASE_URL}/collections/${encodeURIComponent(collectionName)}/documents`,
        documentData
    );
};

// ==================================================
// UPDATE DOCUMENT
// ==================================================

export const updateMongoDocument = (
    collectionName,
    objectId,
    updates
) => {
    return apiPut(
        `${BASE_URL}/collections/${encodeURIComponent(collectionName)}/documents/${encodeURIComponent(objectId)}`,
        updates
    );
};

// ==================================================
// DELETE DOCUMENT
// ==================================================

export const deleteMongoDocument = (collectionName, objectId) => {
    return apiDelete(
        `${BASE_URL}/collections/${encodeURIComponent(collectionName)}/documents/${encodeURIComponent(objectId)}`
    );
};