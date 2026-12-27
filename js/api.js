// The only file that talks to the server.
const PORTAL = document.body.dataset.portal;
let csrf = "";

async function api(path, body, method) {
    const headers = { "X-Portal": PORTAL || "" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (csrf) headers["X-CSRF-Token"] = csrf;
    const response = await fetch("/api/v1" + path, {
        method: method || (body === undefined ? "GET" : "POST"),
        headers,
        body: body === undefined ? undefined : JSON.stringify(body)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        if (response.status === 401 && data.error?.code === "NOT_SIGNED_IN") location.href = PORTAL + "-login.html";
        throw new Error(data.error?.message || "Request failed (" + response.status + ")");
    }
    return data;
}
