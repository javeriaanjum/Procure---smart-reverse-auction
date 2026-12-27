// Shared interface helpers. h() sets text nodes only, so user text is never treated as HTML.
function h(tag, props = {}, ...children) {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
        if (key.startsWith("on")) el.addEventListener(key.slice(2), value);
        else if (value !== undefined && value !== null && value !== false) el.setAttribute(key, value === true ? "" : value);
    }
    el.append(...children.flat().filter(c => c !== null && c !== undefined && c !== false && c !== ""));
    return el;
}
function svg(tag, attrs = {}, ...children) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    el.append(...children);
    return el;
}
const icon = name => {
    const el = svg("svg", { class: "icon", viewBox: "0 0 24 24", "aria-hidden": "true" });
    el.innerHTML = ICONS[name] || ""; // constant markup from icons.js
    return el;
};

const $ = id => document.getElementById(id);
const money = v => "₹" + Number(v || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const short = v => v >= 1e7 ? "₹" + +(v / 1e7).toFixed(1) + "Cr" : v >= 1e5 ? "₹" + +(v / 1e5).toFixed(1) + "L" : v >= 1e3 ? "₹" + +(v / 1e3).toFixed(1) + "k" : "₹" + Number(v);
const day = v => v ? new Date(v.length === 10 ? v + "T00:00:00" : v).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "-";
const LABELS = { it_equipment: "Electronics", furniture: "Furniture", stationery: "Office Supplies", medical_supplies: "Medical Supplies", electrical: "Electrical", industrial_equipment: "Industrial Equipment", tools_hardware: "Tools & Hardware", raw_materials: "Raw Materials", other: "Other" };
const CATEGORY_ICONS = { it_equipment: "monitor", furniture: "sofa", stationery: "paperclip", medical_supplies: "cross", electrical: "zap", industrial_equipment: "building-2", tools_hardware: "wrench", raw_materials: "boxes", other: "shapes" };
const COLORS = ["#0f766e", "#2563eb", "#f59e0b", "#7c3aed", "#dc2626", "#64748b"];

function timeLeft(iso) {
    const ms = new Date(iso) - Date.now();
    if (ms <= 0) return "Closed";
    const hours = Math.floor(ms / 3600000);
    return hours < 48 ? hours + " h left" : Math.floor(hours / 24) + " days left";
}

function toast(message, isError) {
    const box = h("div", { class: "toast" + (isError ? " toast-error" : ""), role: isError ? "alert" : "status" }, message);
    document.body.append(box);
    setTimeout(() => box.remove(), 4500);
}
async function run(action, success) {
    try {
        await action();
        if (success) toast(success);
        return true;
    } catch (error) {
        toast(error.message, true);
        return false;
    }
}

const button = (label, onclick, style = "") => h("button", { type: "button", class: "btn btn-sm " + style, onclick }, label);
const badge = status => h("span", { class: "badge s-" + status }, String(status).replace("_", " "));
const empty = (title, hint, name = "inbox") => h("div", { class: "empty" }, h("div", { class: "tile" }, icon(name)), h("b", {}, title), hint || "");
const metric = (label, value, name, tone = "") => h("div", { class: "metric" }, h("div", { class: "tile " + tone }, icon(name)),
    h("div", {}, h("div", { class: "label" }, label), h("div", { class: "value" }, String(value))));
const facts = list => h("div", { class: "facts" }, list.map(([label, value]) => h("div", {}, h("span", {}, label), h("b", {}, String(value)))));
const stars = n => h("span", { class: "stars", "aria-label": n + " out of 5" }, "★".repeat(Math.round(n)) + "☆".repeat(5 - Math.round(n)));
const meter = (label, value, text) => h("div", { class: "metric-line" }, h("div", {}, h("span", {}, label), h("b", {}, text ?? value + "%")),
    h("div", { class: "meter" }, h("i", { style: "width:" + Math.min(100, value || 0) + "%" })));

function table(headings, rows, emptyText) {
    if (!rows.length) return empty(emptyText);
    return h("div", { class: "table-wrap" }, h("table", {},
        h("thead", {}, h("tr", {}, headings.map(x => h("th", {}, x)))),
        h("tbody", {}, rows.map(row => h("tr", {}, row.map(cell => h("td", {}, cell)))))));
}

function barChart(data, format = short) {
    if (!data.length) return empty("Nothing to chart yet", "Figures appear after your first order.", "chart-column");
    const max = Math.max(...data.map(d => d.value), 1);
    return h("div", { class: "bars" }, data.map(d => h("div", { class: "bar" }, h("b", {}, format(d.value)),
        h("i", { style: "height:" + Math.max(3, 75 * d.value / max) + "%" }), d.label)));
}
const monthLabel = key => new Date(key + "-01T00:00:00").toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
function tally(list, key) {
    const out = {};
    list.forEach(x => { out[x[key]] = (out[x[key]] || 0) + 1; });
    return Object.entries(out).map(([label, value]) => ({ label: label.replace("_", " "), value }));
}

function donut(data) {
    const total = data.reduce((n, d) => n + d.value, 0);
    if (!total) return empty("No data yet", "", "chart-column");
    let offset = 25;
    const chart = svg("svg", { class: "donut", viewBox: "0 0 42 42", role: "img", "aria-label": data.map(d => d.label + " " + d.value).join(", ") });
    data.forEach((d, i) => {
        const part = 100 * d.value / total;
        chart.append(svg("circle", { cx: 21, cy: 21, r: 15.9155, fill: "none", stroke: COLORS[i % COLORS.length], "stroke-width": 5, "stroke-dasharray": part + " " + (100 - part), "stroke-dashoffset": offset }));
        offset -= part;
    });
    const text = svg("text", { x: 21, y: 21, "text-anchor": "middle", "dominant-baseline": "central", style: "font-size:8px" }, String(total));
    chart.append(text);
    return h("div", { class: "donut-wrap" }, chart, h("ul", { class: "legend" }, data.map((d, i) =>
        h("li", {}, h("span", { class: "dot", style: "background:" + COLORS[i % COLORS.length] }), d.label, h("b", {}, String(d.value))))));
}

function scoreRing(score) {
    return svg("svg", { class: "ring", viewBox: "0 0 42 42", role: "img", "aria-label": "Score " + score },
        svg("circle", { cx: 21, cy: 21, r: 15.9155, fill: "none", stroke: "#e8edf4", "stroke-width": 4 }),
        svg("circle", { cx: 21, cy: 21, r: 15.9155, fill: "none", stroke: "#14b8a6", "stroke-width": 4, "stroke-linecap": "round", "stroke-dasharray": score + " " + (100 - score), "stroke-dashoffset": 25 }),
        svg("text", { x: 21, y: 21, "text-anchor": "middle", "dominant-baseline": "central", style: "font-size:8.5px" }, Number(score).toFixed(1)));
}

// Accessible dialog. Resolves with the value given to close(), or null.
function modal(title, body, actions) {
    return new Promise(resolve => {
        const opener = document.activeElement;
        const close = value => { overlay.remove(); document.removeEventListener("keydown", key); opener?.focus(); resolve(value ?? null); };
        const key = e => { if (e.key === "Escape") close(); };
        const overlay = h("div", { class: "overlay", onclick: e => { if (e.target === overlay) close(); } },
            h("div", { class: "modal", role: "dialog", "aria-modal": "true", "aria-label": title }, h("h2", {}, title), body,
                h("footer", {}, actions(close))));
        document.addEventListener("keydown", key);
        document.body.append(overlay);
        (overlay.querySelector("textarea, input") || overlay.querySelector("button"))?.focus();
    });
}
const ask = (title, text, label = "Confirm", style = "btn-primary") => modal(title, h("p", {}, text),
    close => [button("Back", () => close()), button(label, () => close(true), style)]);
function askText(title, label) {
    const input = h("textarea", { "aria-label": label, placeholder: label, maxlength: 500 });
    return modal(title, input, close => [button("Back", () => close()),
        button("Submit", () => input.value.trim() ? close(input.value.trim()) : input.focus(), "btn-primary")]);
}
function askReview(company) {
    let rating = 0;
    const picks = [1, 2, 3, 4, 5].map(n => h("button", { type: "button", "aria-label": n + " stars", onclick: () => {
        rating = n;
        picks.forEach((b, i) => b.classList.toggle("on", i < n));
    } }, "★"));
    const comment = h("textarea", { "aria-label": "Comment", placeholder: "Comment (optional)", maxlength: 1000 });
    return modal("Review " + company, h("div", { class: "field" }, h("div", { class: "rating-pick" }, picks), comment),
        close => [button("Back", () => close()), button("Save review", () => rating ? close({ rating, comment: comment.value }) : toast("Choose a star rating", true), "btn-primary")]);
}

/* ---- shell: one view at a time, sidebar, header ---- */
function showView(name) {
    const views = [...document.querySelectorAll(".view")];
    if (!views.length) return;
    const current = views.find(v => v.id === "view-" + name) || views[0];
    views.forEach(v => { v.hidden = v !== current; });
    document.querySelectorAll(".nav-item[data-view]").forEach(n => n.classList.toggle("active", "view-" + n.dataset.view === current.id));
    if ($("crumb")) $("crumb").textContent = current.dataset.title;
    document.body.classList.remove("nav-open");
    window.scrollTo(0, 0);
}
const go = name => { if (location.hash === "#" + name) showView(name); else location.hash = name; };

document.querySelectorAll("[data-icon]").forEach(el => el.prepend(icon(el.dataset.icon)));
document.querySelectorAll("[data-view]").forEach(el => el.addEventListener("click", () => go(el.dataset.view)));
document.querySelector(".menu-btn")?.addEventListener("click", e => { e.stopPropagation(); document.body.classList.toggle("nav-open"); });
document.querySelector(".shell")?.addEventListener("click", () => document.body.classList.remove("nav-open"));
window.addEventListener("hashchange", () => showView(location.hash.slice(1)));
showView(location.hash.slice(1));
document.querySelectorAll("[data-skeleton]").forEach(el => el.replaceChildren(h("div", { class: "skeleton" })));

/* ---- signed-in pages ---- */
async function start() {
    const me = await api("/auth/me");
    csrf = me.csrf_token;
    const initials = me.name.split(/\s+/).map(x => x[0]).slice(0, 2).join("").toUpperCase();
    $("who").replaceChildren(h("div", { class: "avatar" }, initials), h("div", { class: "who-text" }, h("b", {}, me.name), me.role),
        h("button", { class: "icon-btn", title: "Sign out", "aria-label": "Sign out", onclick: () => run(async () => {
            await api("/auth/logout", {});
            location.href = "index.html";
        }) }, icon("log-out")));
    $("profile")?.replaceChildren(h("div", { class: "item-top" }, h("div", { class: "avatar" }, initials), h("div", {}, h("h3", {}, me.name), h("div", { class: "sub" }, me.email))),
        facts([["Account type", me.role], ["Account ID", "#" + me.id], ["Status", "Active"]]),
        h("p", { class: "sub" }, "Editing account details and passwords is not available yet."));
    return me;
}

const NOTICES = {
    NEW_QUOTATION: ["send", "blue", p => "New quotation for " + p.product],
    QUOTATION_ACCEPTED: ["trophy", "green", p => "Your quotation for " + p.product + " was accepted"],
    QUOTATION_REJECTED: ["circle-x", "red", p => "Your quotation for " + p.product + " was not selected"],
    REQUEST_CANCELLED: ["ban", "red", p => "The request for " + p.product + " was cancelled"],
    ORDER_STATUS: ["truck", "violet", p => "Order #" + p.order_id + " is now " + p.status],
    DEADLINE_SOON: ["clock", "amber", p => "Quotations for " + p.product + " close within 24 hours"],
    COMPLAINT_RESOLVED: ["shield-check", "green", p => "Complaint resolved: " + p.subject]
};
async function loadNotifications() {
    const items = await api("/notifications");
    const unread = items.filter(n => !n.read_at).length;
    const row = n => {
        const [name, tone, text] = NOTICES[n.type] || ["bell", "blue", () => n.type];
        const params = typeof n.params === "string" ? JSON.parse(n.params) : n.params;
        return h("div", { class: "feed-item" + (n.read_at ? "" : " unread") }, h("div", { class: "tile tone-" + tone }, icon(name)),
            h("div", {}, h("b", {}, text(params)), h("div", { class: "sub" }, day(n.created_at))));
    };
    $("notifications").replaceChildren(...(items.length ? [
        unread ? h("div", { class: "toolbar" }, button("Mark all as read", () => run(async () => {
            await api("/notifications/read-all", {});
            await loadNotifications();
        }))) : "",
        h("div", { class: "feed" }, items.map(row))] : [empty("You're all caught up", "Updates about quotations and orders appear here.", "bell")]).filter(Boolean));
    $("recent")?.replaceChildren(items.length ? h("div", { class: "feed" }, items.slice(0, 4).map(row)) : empty("No recent activity", "", "bell"));
    $("bell-count").textContent = unread;
    $("bell-count").hidden = !unread;
}

async function loadComplaints() {
    const items = await api("/complaints");
    $("complaints").replaceChildren(items.length ? h("div", { class: "feed" }, items.map(c => h("div", { class: "item" },
        h("div", { class: "item-top" }, h("div", { class: "tile tone-amber" }, icon("message-square-warning")),
            h("div", {}, h("h3", {}, c.subject), h("div", { class: "sub" }, (c.order_id ? "Order #" + c.order_id + " · " : "") + day(c.created_at))), badge(c.status)),
        h("p", {}, c.body), c.resolution ? h("p", {}, h("b", {}, "Resolution: "), c.resolution) : ""))) : empty("No complaints", "Raise one if something goes wrong with an order.", "shield-check"));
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

/* ---- order tracking, shared by customer and seller ---- */
const STAGES = ["pending", "accepted", "processing", "shipped", "delivered"];
function orderCard(o, partyLabel, party, actions) {
    const at = STAGES.indexOf(o.status);
    return h("div", { class: "item order" },
        h("div", { class: "item-top" }, h("div", { class: "tile tone-violet" }, icon("package")),
            h("div", {}, h("h3", {}, o.product_name), h("div", { class: "sub" }, "Order #" + o.id + " · " + partyLabel + " " + party)), badge(o.status)),
        o.status === "cancelled" ? h("p", { class: "sub" }, "This order was cancelled. Open the history to see why.")
            : h("div", { class: "steps" }, STAGES.map((s, i) => h("div", { class: "step" + (i <= at ? " done" : "") }, h("i", {}, icon("check")), s))),
        facts([["Total", money(o.total_price)], ["Promised by", day(o.promised_date)], o.delivered_at ? ["Delivered", day(o.delivered_at)] : ["Placed", day(o.created_at)]]),
        o.rating ? h("div", {}, "Customer rating ", stars(o.rating)) : "",
        h("div", { class: "row-actions" }, actions, button("History", () => run(async () => {
            const rows = await api("/orders/" + o.id + "/history");
            await modal("Order #" + o.id + " history", h("div", { class: "feed" }, rows.map(r => h("div", { class: "feed-item" }, badge(r.to_status),
                h("div", {}, day(r.created_at), h("div", { class: "sub" }, r.note || ""))))), close => button("Close", () => close()));
        }))));
}
