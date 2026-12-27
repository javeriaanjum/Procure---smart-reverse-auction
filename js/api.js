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
        if (response.status === 401 && data.error?.code === "NOT_SIGNED_IN") {
            location.href = PORTAL + "-login.html";
        }
        throw new Error(data.error?.message || "Request failed (" + response.status + ")");
    }
    return data;
}

// Builds elements with textContent, so user text is never treated as HTML.
function h(tag, props = {}, ...children) {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
        if (key.startsWith("on")) el.addEventListener(key.slice(2), value);
        else if (value !== undefined && value !== null && value !== false) el.setAttribute(key, value === true ? "" : value);
    }
    el.append(...children.flat().filter(c => c !== null && c !== undefined && c !== false));
    return el;
}

const $ = id => document.getElementById(id);
const money = v => "₹" + Number(v || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const day = v => v ? new Date(v.length === 10 ? v + "T00:00:00" : v).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "-";
const LABELS = { it_equipment: "Electronics", furniture: "Furniture", stationery: "Office Supplies", medical_supplies: "Medical Supplies", electrical: "Electrical", industrial_equipment: "Industrial Equipment", tools_hardware: "Tools & Hardware", raw_materials: "Raw Materials", other: "Other" };

function toast(message, isError) {
    const box = h("div", { class: "toast" + (isError ? " toast-error" : ""), role: "status" }, message);
    document.body.append(box);
    setTimeout(() => box.remove(), 4500);
}

// Runs an action and shows any server error to the user.
async function run(action, success) {
    try {
        await action();
        if (success) toast(success);
    } catch (error) {
        toast(error.message, true);
    }
}

function button(label, onclick, style = "button-light") {
    return h("button", { type: "button", class: "button " + style, onclick }, label);
}

function table(headings, rows, empty) {
    if (!rows.length) return h("div", { class: "empty-state" }, empty);
    return h("div", { class: "table-wrap" }, h("table", {},
        h("thead", {}, h("tr", {}, headings.map(x => h("th", {}, x)))),
        h("tbody", {}, rows.map(row => h("tr", {}, row.map(cell => h("td", {}, cell)))))));
}

function card(title, tag, facts, text, actions) {
    return h("article", { class: "requirement-card" },
        h("div", { class: "requirement-top" }, h("div", {}, h("h3", {}, title), h("span", { class: "category-tag" }, tag))),
        h("div", { class: "details" }, facts.map(([label, value]) =>
            h("div", {}, h("div", { class: "detail-label" }, label), h("div", { class: "detail-value" }, String(value))))),
        text ? h("p", { class: "specs" }, text) : null,
        h("div", { class: "requirement-actions" }, actions));
}

// Checks the session and fills the profile box. Every signed-in page starts here.
async function start() {
    const me = await api("/auth/me");
    csrf = me.csrf_token;
    $("who").replaceChildren(h("strong", {}, me.name), me.email, h("br"),
        button("Sign out", () => run(async () => {
            await api("/auth/logout", {});
            location.href = "index.html";
        })));
    return me;
}

const NOTICES = {
    NEW_QUOTATION: p => "New quotation for " + p.product,
    QUOTATION_ACCEPTED: p => "Your quotation for " + p.product + " was accepted",
    QUOTATION_REJECTED: p => "Your quotation for " + p.product + " was not selected",
    REQUEST_CANCELLED: p => "The request for " + p.product + " was cancelled",
    ORDER_STATUS: p => "Order #" + p.order_id + " is now " + p.status,
    DEADLINE_SOON: p => "Quotations for " + p.product + " close within 24 hours",
    COMPLAINT_RESOLVED: p => "Complaint resolved: " + p.subject
};

async function loadNotifications() {
    const items = await api("/notifications");
    $("notifications").replaceChildren(
        table(["Notification", "Date"], items.map(n => {
            const params = typeof n.params === "string" ? JSON.parse(n.params) : n.params;
            const text = (NOTICES[n.type] || (() => n.type))(params);
            return [n.read_at ? text : h("strong", {}, text), day(n.created_at)];
        }), "No notifications yet."),
        items.some(n => !n.read_at) ? button("Mark all as read", () => run(async () => {
            await api("/notifications/read-all", {});
            await loadNotifications();
        })) : "");
}

async function loadComplaints() {
    const items = await api("/complaints");
    $("complaints").replaceChildren(table(["Subject", "Order", "Status", "Resolution"],
        items.map(c => [c.subject, c.order_id ? "#" + c.order_id : "-", c.status, c.resolution || "-"]),
        "No complaints."));
}

function complaintForm() {
    $("complaint-form").addEventListener("submit", event => {
        event.preventDefault();
        const form = event.target;
        run(async () => {
            await api("/complaints", Object.fromEntries(new FormData(form)));
            form.reset();
            await loadComplaints();
        }, "Complaint sent to the administrator.");
    });
}

document.querySelectorAll(".nav-item").forEach(item => item.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach(x => x.classList.toggle("active", x === item));
    $(item.dataset.target).scrollIntoView({ behavior: "smooth" });
}));
