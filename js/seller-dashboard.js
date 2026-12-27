let requests = [], quotes = [];
const form = $("quote-form");
const QUOTE_FIELDS = ["unit_price", "available_qty", "delivery_days", "warranty_months", "warranty_terms", "valid_until", "offers", "description"];

function summary() {
    const r = requests.find(x => x.id === Number($("quote-requirement").value));
    if (!r) return $("preview").replaceChildren(empty("Choose a requirement", "Its details and your total appear here.", "file-pen-line"));
    const total = Number($("unit_price").value) * Math.min(Number($("available_qty").value), r.quantity);
    const partial = Number($("available_qty").value) > 0 && Number($("available_qty").value) < r.quantity;
    $("preview").replaceChildren(h("h3", {}, r.product_name), h("p", { class: "sub" }, r.description),
        facts([["Required", r.quantity + " " + r.unit], ["Budget", money(r.budget)], ["Closes", timeLeft(r.deadline_at)]]),
        h("div", {}, h("div", { class: "sub" }, "Your quotation total"), h("div", { class: "price" }, money(total))),
        total > r.budget ? h("span", { class: "badge s-rejected" }, "Over the customer's budget") : total ? h("span", { class: "badge s-accepted" }, "Within budget") : "",
        partial ? h("span", { class: "badge s-pending" }, "Partial quantity: will not be ranked") : "");
}
function choose(requestId) {
    $("quote-requirement").value = requestId;
    const q = quotes.find(x => x.request_id === Number(requestId));
    QUOTE_FIELDS.forEach(f => { $(f).value = q ? (q[f] ?? "") : (f === "warranty_months" ? 0 : ""); });
    summary();
}
function quoteFor(requestId) { choose(requestId); go("quote"); }

function render() {
    const text = $("search-input").value.trim().toLowerCase();
    const shown = requests.filter(r => r.effective_status === "open" && (r.product_name + " " + r.delivery_location).toLowerCase().includes(text));
    $("requirements-list").replaceChildren(...(shown.length ? shown.map(r => {
        const mine = quotes.find(q => q.request_id === r.id);
        return h("article", { class: "item" },
            h("div", { class: "item-top" }, h("div", { class: "tile" }, icon(CATEGORY_ICONS[r.category] || "shapes")),
                h("div", {}, h("h3", {}, r.product_name), h("div", { class: "sub" }, (LABELS[r.category] || r.category) + " · " + r.delivery_location)),
                mine ? badge(mine.status) : h("span", { class: "badge s-pending" }, timeLeft(r.deadline_at))),
            facts([["Budget", money(r.budget)], ["Quantity", r.quantity + " " + r.unit], ["Needed by", day(r.expected_date)]]),
            h("p", {}, r.description), h("div", { class: "sub" }, "Quotations close " + day(r.deadline_at)),
            h("div", { class: "row-actions" }, button(mine ? "Update my quote" : "Quote now", () => quoteFor(r.id), "btn-primary")));
    }) : [empty("No open requirements", "Select more categories to see more requests.", "search")]));
}

function orderActions(o) {
    const next = { pending: "accepted", accepted: "processing", processing: "shipped", shipped: "delivered" }[o.status];
    const change = (status, note) => run(async () => { await api("/orders/" + o.id + "/status", { status, note }); await load(); }, "Order updated.");
    return [next ? button("Mark " + next, () => change(next), "btn-primary") : "",
        o.status === "pending" || o.status === "accepted" ? button("Decline", async () => {
            const note = await askText("Decline order #" + o.id, "Reason for cancelling");
            if (note) change("cancelled", note);
        }, "btn-danger") : ""];
}

async function load() {
    let orders, stats;
    [requests, quotes, orders, stats] = await Promise.all([api("/requests"), api("/quotations"), api("/orders"), api("/dashboard")]);
    const p = stats.performance;
    $("stats").replaceChildren(
        metric("Available requirements", requests.filter(r => r.effective_status === "open").length, "search", "tone-blue"),
        metric("Quotes submitted", quotes.length, "send"),
        metric("Accepted", quotes.filter(q => q.status === "accepted").length, "trophy", "tone-green"),
        metric("Rejected", quotes.filter(q => q.status === "rejected").length, "circle-x", "tone-red"),
        metric("Active orders", orders.filter(o => !["delivered", "cancelled"].includes(o.status)).length, "truck", "tone-violet"),
        metric("Completed orders", p.completed_orders, "circle-check", "tone-green"),
        metric("Revenue", money(stats.revenue), "indian-rupee", "tone-blue"));
    const byMonth = {};
    orders.filter(o => o.status === "delivered").forEach(o => { const k = o.delivered_at.slice(0, 7); byMonth[k] = (byMonth[k] || 0) + Number(o.total_price); });
    $("revenue-chart").replaceChildren(barChart(Object.keys(byMonth).sort().slice(-8).map(k => ({ label: monthLabel(k), value: byMonth[k] }))));
    $("status-chart").replaceChildren(donut(tally(quotes, "status")));
    $("performance").replaceChildren(h("div", { class: "metric-line" }, p.avg_rating ? h("div", {}, stars(p.avg_rating), h("b", {}, p.avg_rating + " / 5 from " + p.review_count)) : h("div", {}, "No reviews yet")),
        meter("On-time delivery", p.on_time_pct ?? 0, p.on_time_pct === null ? "No deliveries" : p.on_time_pct + "%"),
        meter("Acceptance rate", p.acceptance_pct ?? 0, p.acceptance_pct === null ? "No decisions" : p.acceptance_pct + "%"));

    const selected = $("quote-requirement").value;
    $("quote-requirement").replaceChildren(h("option", { value: "" }, "Choose a requirement"),
        ...requests.filter(r => r.effective_status === "open").map(r => h("option", { value: r.id }, "#" + r.id + " " + r.product_name)));
    $("quote-requirement").value = selected;
    summary();
    $("quotations").replaceChildren(table(["Product", "Unit price", "Total", "Qty", "Days", "Valid until", "Status", "Actions"],
        quotes.map(q => [h("b", {}, q.product_name), money(q.unit_price), money(q.total_price), q.available_qty, q.delivery_days, day(q.valid_until), badge(q.status),
            q.request_status === "open" && q.status !== "rejected" ? h("div", { class: "row-actions" },
                button(q.status === "withdrawn" ? "Resubmit" : "Edit", () => quoteFor(q.request_id)),
                q.status === "submitted" ? button("Withdraw", async () => await ask("Withdraw quotation?", "The customer will no longer see it in the ranking.", "Withdraw", "btn-danger") && run(async () => {
                    await api("/quotations/" + q.id + "/withdraw", {});
                    await load();
                }, "Quotation withdrawn."), "btn-danger") : "") : "-"]),
        "No quotations yet"));
    $("orders").replaceChildren(...(orders.length ? orders.map(o => orderCard(o, "Customer:", o.customer, orderActions(o))) : [empty("No orders yet", "Orders appear when a customer selects your quotation.", "package")]));
    render();
    await Promise.all([loadNotifications(), loadComplaints()]);
}

form.addEventListener("submit", event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    run(async () => {
        await api("/requests/" + $("quote-requirement").value + "/quotations", data);
        form.reset();
        $("quote-requirement").value = "";
        await load();
        go("quotations");
    }, "Quotation saved.");
});
form.addEventListener("input", e => { if (e.target.id !== "quote-requirement") summary(); });
$("quote-requirement").addEventListener("change", e => choose(e.target.value));
$("search-input").addEventListener("input", render);
$("save-categories").addEventListener("click", () => run(async () => {
    const ids = [...document.querySelectorAll("#category-options input:checked")].map(x => Number(x.value));
    await api("/profile/categories", { category_ids: ids }, "PUT");
    await load();
}, "Categories saved."));
complaintForm();

run(async () => {
    await start();
    const [all, mine] = await Promise.all([api("/categories"), api("/profile/categories")]);
    const selected = new Set(mine.map(x => x.category_id));
    $("category-options").replaceChildren(...all.map(c => h("label", { class: "category-tile" },
        h("input", { type: "checkbox", value: c.id, checked: selected.has(c.id) }), icon(CATEGORY_ICONS[c.slug] || "shapes"), LABELS[c.slug] || c.slug)));
    await load();
});
