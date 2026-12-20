const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";


export async function apiRequest(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;

    const config = {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
        },
    };

    try {
        const response = await fetch(url, config);

        const contentType = response.headers.get("content-type");

        const data = contentType?.includes("application/json")
            ? await response.json()
            : await response.text();

        if (!response.ok) {
            const message =
                typeof data === "object" && data !== null
                    ? data.detail || "API request failed."
                    : data || "API request failed.";

            throw new Error(message);
        }

        return data;

    } catch (error) {
        console.error("API Error:", error.message);
        throw error;
    }
}


// GET request
export function apiGet(endpoint) {
    return apiRequest(endpoint, {
        method: "GET",
    });
}


// POST request
export function apiPost(endpoint, body) {
    return apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify(body),
    });
}


// PUT request
export function apiPut(endpoint, body) {
    return apiRequest(endpoint, {
        method: "PUT",
        body: JSON.stringify(body),
    });
}


// DELETE request
export function apiDelete(endpoint) {
    return apiRequest(endpoint, {
        method: "DELETE",
    });
}


export { API_BASE_URL };