let requests = [], editing = null;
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
    $("create-section").scrollIntoView({ behavior: "smooth" });
}

function render() {
    const q = $("search-input").value.trim().toLowerCase();
    const shown = requests.filter(r => (r.product_name + " " + r.delivery_location).toLowerCase().includes(q));
    $("requirements-list").replaceChildren(...(shown.length ? shown.map(r => card(r.product_name, LABELS[r.category] || r.category, [
        ["Quantity", r.quantity + " " + r.unit], ["Budget", money(r.budget)], ["Closes", day(r.deadline_at)],
        ["Quotations", r.quote_count], ["Status", r.effective_status]
    ], r.description, [
        h("a", { class: "button button-primary", href: "quotation-comparison.html?request=" + r.id }, "Compare Quotations"),
        r.status === "open" ? button("Edit", () => edit(r)) : null,
        r.status === "open" ? button("Cancel", () => confirm("Cancel this requirement?") && run(async () => {
            await api("/requests/" + r.id + "/cancel", {});
            await load();
        }, "Requirement cancelled.")) : null
    ])) : [h("div", { class: "empty-state" }, "No requirements to show.")]));
}

function orderActions(o) {
    const actions = [];
    if (o.status === "pending" || o.status === "accepted") actions.push(button("Cancel order", () => {
        const note = prompt("Reason for cancelling?");
        if (note) run(async () => { await api("/orders/" + o.id + "/status", { status: "cancelled", note }); await load(); }, "Order cancelled.");
    }));
    if (o.status === "delivered" && !o.rating) actions.push(button("Review supplier", () => {
        const rating = prompt("Rating from 1 to 5?");
        if (!rating) return;
        const comment = prompt("Comment (optional)") || "";
        run(async () => { await api("/orders/" + o.id + "/review", { rating, comment }); await load(); }, "Review saved.");
    }));
    return h("div", { class: "row-actions" }, actions);
}

async function load() {
    const [list, orders, stats] = await Promise.all([api("/requests"), api("/orders"), api("/dashboard")]);
    requests = list;
    $("stats").replaceChildren(...[
        ["Total Requirements", requests.length],
        ["Open Requirements", requests.filter(r => r.effective_status === "open").length],
        ["Quotations Received", requests.reduce((n, r) => n + r.quote_count, 0)],
        ["Orders in Progress", orders.filter(o => !["delivered", "cancelled"].includes(o.status)).length],
        ["Completed Orders", orders.filter(o => o.status === "delivered").length],
        ["Total Spent", money(stats.monthly.reduce((n, m) => n + Number(m.spent), 0))],
        ["Savings Against Budget", money(stats.savings)]
    ].map(([label, value]) => h("div", { class: "stat-card" }, h("div", { class: "stat-label" }, label), h("div", { class: "stat-number" }, String(value)))));
    $("orders").replaceChildren(table(["Order", "Product", "Supplier", "Total", "Promised", "Status", "Actions"],
        orders.map(o => ["#" + o.id, o.product_name, o.company, money(o.total_price), day(o.promised_date), o.status, orderActions(o)]),
        "No orders yet."));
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
    }, "Requirement saved.");
});
form.addEventListener("reset", () => { editing = null; $("form-title").textContent = "Create a Purchase Requirement"; });
$("search-input").addEventListener("input", render);
complaintForm();

run(async () => {
    await start();
    const categories = await api("/categories");
    $("category_id").append(...categories.map(c => h("option", { value: c.id }, LABELS[c.slug] || c.slug)));
    await load();
});
