let users = [];
const post = (path, body) => run(async () => { await api(path, body); await load(); }, "Saved.");

function renderUsers() {
    const q = $("user-search").value.trim().toLowerCase();
    $("users").replaceChildren(table(["User", "Role", "Status", "Action"], users.filter(u => (u.name + u.email + u.role).toLowerCase().includes(q)).map(u => [
        h("div", {}, h("b", {}, u.name), h("div", { class: "sub" }, u.email)), u.role, badge(u.status),
        u.role === "admin" ? "-" : button(u.status === "active" ? "Suspend" : "Activate", async () => {
            const status = u.status === "active" ? "suspended" : "active";
            if (status === "active" || await ask("Suspend " + u.name + "?", "They are signed out immediately.", "Suspend", "btn-danger")) post("/admin/users/" + u.id + "/status", { status });
        }, u.status === "active" ? "btn-danger" : "")]), "No users found"));
}
function total() {
    const sum = [...$("weights-form").querySelectorAll("input")].reduce((n, x) => { $(x.id + "-out").textContent = x.value + "%"; return n + Number(x.value); }, 0);
    $("weight-total").textContent = "Total: " + sum + "%";
    $("weight-total").className = "badge " + (sum === 100 ? "s-accepted" : "s-rejected");
}

async function load() {
    const [stats, people, weights, requests, quotes, orders, complaints, audit] = await Promise.all(
        ["/dashboard", "/admin/users", "/admin/weights", "/requests", "/quotations", "/orders", "/complaints", "/admin/audit-logs"].map(p => api(p)));
    users = people;
    const c = stats.counts;
    $("stats").replaceChildren(
        metric("Customers", c.customers, "shopping-cart", "tone-blue"), metric("Sellers", c.sellers, "store"),
        metric("Requests", c.requests, "clipboard-list", "tone-amber"), metric("Quotations", c.quotations, "send", "tone-violet"),
        metric("Orders", c.orders, "package", "tone-green"), metric("Open complaints", c.open_complaints, "message-square-warning", "tone-red"));
    $("request-chart").replaceChildren(donut(tally(requests, "effective_status")));
    $("role-chart").replaceChildren(donut(tally(users, "role")));
    $("order-chart").replaceChildren(barChart(tally(orders, "status"), String));
    $("recent").replaceChildren(h("div", { class: "feed" }, audit.slice(0, 5).map(auditRow)));
    renderUsers();
    Object.entries(weights).forEach(([key, value]) => { $(key).value = value; });
    total();
    $("requests").replaceChildren(table(["#", "Product", "Budget", "Closes", "Status", "Action"], requests.map(r => [r.id, h("b", {}, r.product_name), money(r.budget), day(r.deadline_at), badge(r.effective_status),
        r.status === "open" ? button("Cancel", async () => await ask("Cancel this request?", r.product_name, "Cancel request", "btn-danger") && post("/requests/" + r.id + "/cancel", {}), "btn-danger") : "-"]), "No requests"));
    $("quotations").replaceChildren(table(["#", "Product", "Supplier", "Total", "Status"],
        quotes.map(q => [q.id, q.product_name, q.company, money(q.total_price), badge(q.status)]), "No quotations"));
    $("orders").replaceChildren(table(["#", "Product", "Customer", "Supplier", "Total", "Status", "Action"], orders.map(o => [o.id, o.product_name, o.customer, o.company, money(o.total_price), badge(o.status),
        ["delivered", "cancelled"].includes(o.status) ? "-" : button("Cancel", async () => {
            const note = await askText("Cancel order #" + o.id, "Reason for cancelling");
            if (note) post("/orders/" + o.id + "/status", { status: "cancelled", note });
        }, "btn-danger")]), "No orders"));
    $("complaints").replaceChildren(table(["From", "Subject", "Details", "Status", "Action"], complaints.map(x => [x.name + " (" + x.role + ")", h("b", {}, x.subject), x.body, badge(x.status),
        x.status === "resolved" ? x.resolution : button("Resolve", async () => {
            const resolution = await askText("Resolve complaint", "Resolution");
            if (resolution) post("/admin/complaints/" + x.id + "/resolve", { resolution });
        }, "btn-primary")]), "No complaints"));
    $("audit").replaceChildren(audit.length ? h("div", { class: "feed" }, audit.map(auditRow)) : empty("No activity recorded", "", "history"));
}
function auditRow(a) {
    return h("div", { class: "feed-item" }, h("div", { class: "tile tone-blue" }, icon("history")),
        h("div", {}, h("b", {}, a.action.replaceAll("_", " ").toLowerCase()), h("div", { class: "sub" }, (a.name || "-") + " · " + a.entity + " #" + a.entity_id + " · " + new Date(a.created_at).toLocaleString("en-IN"))));
}

$("weights-form").addEventListener("input", total);
$("user-search").addEventListener("input", renderUsers);
$("weights-form").addEventListener("submit", event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.target));
    run(async () => { await api("/admin/weights", data); await load(); }, "Weights saved.");
});

run(async () => {
    await start();
    await load();
});
