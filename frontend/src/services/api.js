const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";


// Turn whatever the backend sent into one readable message.
// FastAPI sends a string for our own errors and a list of
// objects for validation (422) errors.
function extractMessage(data) {
    if (data && typeof data === "object") {
        const { detail } = data;

        if (typeof detail === "string") {
            return detail;
        }

        if (Array.isArray(detail)) {
            return detail
                .map((item) => {
                    const field = Array.isArray(item.loc)
                        ? item.loc.filter((part) => part !== "body").join(".")
                        : "";

                    return field ? `${field}: ${item.msg}` : item.msg;
                })
                .join(" | ");
        }

        if (detail && typeof detail === "object") {
            return detail.message || "API request failed.";
        }

        if (data.message) {
            return data.message;
        }
    }

    if (typeof data === "string" && data) {
        return data;
    }

    return "API request failed.";
}


export async function apiRequest(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;

    const config = {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
        },
    };

    let response;

    try {
        response = await fetch(url, config);
    } catch (networkError) {
        console.error("API Error:", networkError.message);

        throw new Error(
            "Unable to reach the server. Make sure the backend is running."
        );
    }

    const contentType = response.headers.get("content-type");

    const data = contentType?.includes("application/json")
        ? await response.json()
        : await response.text();

    if (!response.ok) {
        const error = new Error(extractMessage(data));

        // Lets callers tell "not found" apart from other failures.
        error.status = response.status;

        console.error("API Error:", error.message);
        throw error;
    }

    return data;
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