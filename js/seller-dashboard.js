let requests = [], quotes = [];
const form = $("quote-form");

function choose(requestId) {
    $("quote-requirement").value = requestId;
    const q = quotes.find(x => x.request_id === Number(requestId));
    ["unit_price", "available_qty", "delivery_days", "warranty_months", "warranty_terms", "valid_until", "offers", "description"]
        .forEach(f => { $(f).value = q ? (q[f] ?? "") : (f === "warranty_months" ? 0 : ""); });
}

function render() {
    const text = $("search-input").value.trim().toLowerCase();
    const open = requests.filter(r => r.effective_status === "open");
    const shown = open.filter(r => (r.product_name + " " + r.delivery_location).toLowerCase().includes(text));
    $("requirements-list").replaceChildren(...(shown.length ? shown.map(r => card(r.product_name, LABELS[r.category] || r.category, [
        ["Quantity", r.quantity + " " + r.unit], ["Budget", money(r.budget)], ["Location", r.delivery_location],
        ["Closes", day(r.deadline_at)], ["Needed by", day(r.expected_date)]
    ], r.description, [button(quotes.some(q => q.request_id === r.id) ? "Update my quote" : "Quote", () => {
        choose(r.id);
        $("quote-section").scrollIntoView({ behavior: "smooth" });
    }, "button-primary")])) : [h("div", { class: "empty-state" }, "No open requirements in your categories.")]));
}

function orderActions(o) {
    const next = { pending: "accepted", accepted: "processing", processing: "shipped", shipped: "delivered" }[o.status];
    const change = (status, note) => run(async () => {
        await api("/orders/" + o.id + "/status", { status, note });
        await load();
    }, "Order updated.");
    return h("div", { class: "row-actions" },
        next ? button("Mark " + next, () => change(next), "button-primary") : null,
        o.status === "pending" || o.status === "accepted" ? button("Decline", () => {
            const note = prompt("Reason for cancelling?");
            if (note) change("cancelled", note);
        }) : null);
}

async function load() {
    let orders, stats;
    [requests, quotes, orders, stats] = await Promise.all([api("/requests"), api("/quotations"), api("/orders"), api("/dashboard")]);
    const p = stats.performance;
    $("stats").replaceChildren(...[
        ["Available Requirements", requests.filter(r => r.effective_status === "open").length],
        ["Quotes Submitted", quotes.length],
        ["Accepted", quotes.filter(q => q.status === "accepted").length],
        ["Rejected", quotes.filter(q => q.status === "rejected").length],
        ["Completed Orders", p.completed_orders],
        ["Revenue", money(stats.revenue)],
        ["Rating", p.avg_rating ? p.avg_rating + " / 5" : "No reviews"],
        ["On-time Delivery", p.on_time_pct === null ? "-" : p.on_time_pct + "%"],
        ["Acceptance Rate", p.acceptance_pct === null ? "-" : p.acceptance_pct + "%"]
    ].map(([label, value]) => h("div", { class: "stat-card" }, h("div", { class: "stat-label" }, label), h("div", { class: "stat-number" }, String(value)))));

    $("quote-requirement").replaceChildren(h("option", { value: "" }, "Choose a requirement"),
        ...requests.filter(r => r.effective_status === "open").map(r => h("option", { value: r.id }, "#" + r.id + " " + r.product_name)));
    $("quotations").replaceChildren(table(["Product", "Unit price", "Total", "Quantity", "Days", "Valid until", "Status", "Actions"],
        quotes.map(q => [q.product_name, money(q.unit_price), money(q.total_price), q.available_qty, q.delivery_days, day(q.valid_until), q.status,
            q.request_status === "open" && q.status !== "rejected" ? h("div", { class: "row-actions" },
                button(q.status === "withdrawn" ? "Resubmit" : "Edit", () => { choose(q.request_id); $("quote-section").scrollIntoView({ behavior: "smooth" }); }),
                q.status === "submitted" ? button("Withdraw", () => confirm("Withdraw this quotation?") && run(async () => {
                    await api("/quotations/" + q.id + "/withdraw", {});
                    await load();
                }, "Quotation withdrawn.")) : null) : "-"]),
        "No quotations yet."));
    $("orders").replaceChildren(table(["Order", "Product", "Customer", "Total", "Promised", "Status", "Actions"],
        orders.map(o => ["#" + o.id, o.product_name, o.customer, money(o.total_price), day(o.promised_date), o.status, orderActions(o)]),
        "No orders yet."));
    render();
    await Promise.all([loadNotifications(), loadComplaints()]);
}

form.addEventListener("submit", event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    run(async () => {
        await api("/requests/" + $("quote-requirement").value + "/quotations", data);
        form.reset();
        await load();
    }, "Quotation saved.");
});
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
    $("category-options").replaceChildren(...all.map(c => h("label", { class: "category-option" },
        h("input", { type: "checkbox", value: c.id, checked: selected.has(c.id) }), " " + (LABELS[c.slug] || c.slug))));
    await load();
});
