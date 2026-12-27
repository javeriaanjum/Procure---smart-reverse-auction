let requests = [], editing = null, filter = "all", slugs = {};
const form = $("requirement-form");
const FIELDS = ["product_name", "category_id", "quantity", "unit", "budget", "delivery_location", "deadline_at", "expected_date", "description"];

function localInput(iso) {
    const d = new Date(iso);
    return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
function edit(item) {
    editing = item.id;
    FIELDS.forEach(f => { $(f).value = f === "deadline_at" ? localInput(item[f]) : item[f]; });
    $("form-title").textContent = "Edit Requirement #" + item.id;
    preview();
    go("create");
}
function preview() {
    const q = Number($("quantity").value), b = Number($("budget").value);
    $("preview").replaceChildren(h("h3", {}, $("product_name").value || "Your requirement"),
        facts([["Quantity", q ? q + " " + $("unit").value : "-"], ["Budget", b ? money(b) : "-"], ["Per unit", q && b ? money(b / q) : "-"]]));
}

function details(r) {
    modal(r.product_name, h("div", { class: "field" }, h("div", {}, badge(r.effective_status)),
        facts([["Category", LABELS[r.category] || r.category], ["Quantity", r.quantity + " " + r.unit], ["Budget", money(r.budget)],
            ["Location", r.delivery_location], ["Quotes close", day(r.deadline_at)], ["Needed by", day(r.expected_date)]]),
        h("p", {}, r.description)), close => button("Close", () => close()));
}

function requestCard(r) {
    return h("article", { class: "item" },
        h("div", { class: "item-top" }, h("div", { class: "tile" }, icon(CATEGORY_ICONS[r.category] || "shapes")),
            h("div", {}, h("h3", {}, r.product_name), h("div", { class: "sub" }, (LABELS[r.category] || r.category) + " · " + r.delivery_location)), badge(r.effective_status)),
        facts([["Budget", money(r.budget)], ["Quantity", r.quantity + " " + r.unit], ["Quotations", r.quote_count],
            ["Closes", day(r.deadline_at)], ["Time left", r.status === "open" ? timeLeft(r.deadline_at) : "-"], ["Needed by", day(r.expected_date)]]),
        h("p", { class: "clamp" }, r.description),
        h("div", { class: "row-actions" },
            h("a", { class: "btn btn-sm btn-primary", href: "quotation-comparison.html?request=" + r.id }, "Compare quotations"),
            button("Details", () => details(r)),
            r.status === "open" ? button("Edit", () => edit(r)) : "",
            r.status === "open" ? button("Cancel", async () => await ask("Cancel requirement?", "Sellers can no longer quote for " + r.product_name + ".", "Cancel requirement", "btn-danger") && run(async () => {
                await api("/requests/" + r.id + "/cancel", {});
                await load();
            }, "Requirement cancelled."), "btn-danger") : ""));
}

function render() {
    const q = $("search-input").value.trim().toLowerCase();
    const shown = requests.filter(r => (filter === "all" || r.effective_status === filter) && (r.product_name + " " + r.delivery_location).toLowerCase().includes(q));
    $("filters").replaceChildren(...["all", "open", "closed", "awarded", "completed", "cancelled"].map(s =>
        h("button", { type: "button", class: "chip" + (s === filter ? " on" : ""), onclick: () => { filter = s; render(); } }, s)));
    $("requirements-list").replaceChildren(...(shown.length ? shown.map(requestCard) : [empty("No requirements to show", "Create one, or change the filter.", "clipboard-list")]));
}

function orderActions(o) {
    const actions = [];
    if (o.status === "pending" || o.status === "accepted") actions.push(button("Cancel order", async () => {
        const note = await askText("Cancel order #" + o.id, "Reason for cancelling");
        if (note) run(async () => { await api("/orders/" + o.id + "/status", { status: "cancelled", note }); await load(); }, "Order cancelled.");
    }, "btn-danger"));
    if (o.status === "delivered" && !o.rating) actions.push(button("Review supplier", async () => {
        const review = await askReview(o.company);
        if (review) run(async () => { await api("/orders/" + o.id + "/review", review); await load(); }, "Review saved.");
    }, "btn-primary"));
    return actions;
}

async function load() {
    const [list, orders, stats] = await Promise.all([api("/requests"), api("/orders"), api("/dashboard")]);
    requests = list;
    const active = orders.filter(o => !["delivered", "cancelled"].includes(o.status));
    $("stats").replaceChildren(
        metric("Total requirements", requests.length, "clipboard-list", "tone-blue"),
        metric("Open now", requests.filter(r => r.effective_status === "open").length, "clock", "tone-amber"),
        metric("Quotations received", requests.reduce((n, r) => n + r.quote_count, 0), "send"),
        metric("Orders in progress", active.length, "truck", "tone-violet"),
        metric("Completed orders", orders.filter(o => o.status === "delivered").length, "circle-check", "tone-green"),
        metric("Total spent", money(stats.monthly.reduce((n, m) => n + Number(m.spent), 0)), "indian-rupee", "tone-blue"),
        metric("Savings against budget", money(stats.savings), "piggy-bank", "tone-green"));
    $("spend-chart").replaceChildren(barChart(stats.monthly.slice(-8).map(m => ({ label: monthLabel(m.month), value: Number(m.spent) }))));
    $("status-chart").replaceChildren(donut(tally(requests, "effective_status")));
    const closing = requests.filter(r => r.effective_status === "open").sort((a, b) => a.deadline_at.localeCompare(b.deadline_at)).slice(0, 4);
    $("closing").replaceChildren(closing.length ? h("div", { class: "feed" }, closing.map(r => h("a", { class: "feed-item", href: "quotation-comparison.html?request=" + r.id, style: "text-decoration:none;color:inherit" },
        h("div", { class: "tile tone-amber" }, icon(CATEGORY_ICONS[r.category] || "shapes")),
        h("div", {}, h("b", {}, r.product_name), h("div", { class: "sub" }, timeLeft(r.deadline_at) + " · " + r.quote_count + (r.quote_count === 1 ? " quotation" : " quotations")))))) : empty("No open deadlines", "", "calendar"));
    $("orders").replaceChildren(...(orders.length ? orders.map(o => orderCard(o, "Supplier:", o.company, orderActions(o))) : [empty("No orders yet", "Select a quotation to create your first order.", "package")]));
    render();
    await Promise.all([loadNotifications(), loadComplaints()]);
}

form.addEventListener("submit", event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    run(async () => {
        data.deadline_at = new Date(data.deadline_at).toISOString();
        await api(editing ? "/requests/" + editing : "/requests", data, editing ? "PUT" : "POST");
        form.reset();
        await load();
        go("requirements");
    }, "Requirement saved.");
});
form.addEventListener("reset", () => { editing = null; $("form-title").textContent = "New requirement"; setTimeout(preview); });
form.addEventListener("input", preview);
$("search-input").addEventListener("input", render);
complaintForm();
preview();

run(async () => {
    await start();
    const categories = await api("/categories");
    $("category_id").append(...categories.map(c => h("option", { value: c.id }, LABELS[c.slug] || c.slug)));
    await load();
});
