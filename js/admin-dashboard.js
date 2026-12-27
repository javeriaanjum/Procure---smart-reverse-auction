async function load() {
    const [stats, users, weights, requests, quotes, orders, complaints, audit] = await Promise.all(
        ["/dashboard", "/admin/users", "/admin/weights", "/requests", "/quotations", "/orders", "/complaints", "/admin/audit-logs"].map(p => api(p)));
    $("stats").replaceChildren(...Object.entries(stats.counts).map(([label, value]) =>
        h("div", { class: "stat-card" }, h("div", { class: "stat-label" }, label.replace("_", " ")), h("div", { class: "stat-number" }, String(value)))));
    const post = (path, body) => run(async () => { await api(path, body); await load(); }, "Saved.");
    $("users").replaceChildren(table(["Name", "Email", "Role", "Status", "Action"], users.map(u => [u.name, u.email, u.role, u.status,
        u.role === "admin" ? "-" : button(u.status === "active" ? "Suspend" : "Activate", () =>
            post("/admin/users/" + u.id + "/status", { status: u.status === "active" ? "suspended" : "active" }))]), "No users."));
    Object.entries(weights).forEach(([key, value]) => { $(key).value = value; });
    $("requests").replaceChildren(table(["#", "Product", "Budget", "Status", "Action"], requests.map(r => [r.id, r.product_name, money(r.budget), r.effective_status,
        r.status === "open" ? button("Cancel", () => confirm("Cancel this request?") && post("/requests/" + r.id + "/cancel", {})) : "-"]), "No requests."));
    $("quotations").replaceChildren(table(["#", "Product", "Supplier", "Total", "Status"],
        quotes.map(q => [q.id, q.product_name, q.company, money(q.total_price), q.status]), "No quotations."));
    $("orders").replaceChildren(table(["#", "Product", "Customer", "Supplier", "Total", "Status", "Action"], orders.map(o => [o.id, o.product_name, o.customer, o.company, money(o.total_price), o.status,
        ["delivered", "cancelled"].includes(o.status) ? "-" : button("Cancel", () => {
            const note = prompt("Reason for cancelling?");
            if (note) post("/orders/" + o.id + "/status", { status: "cancelled", note });
        })]), "No orders."));
    $("complaints").replaceChildren(table(["From", "Subject", "Details", "Status", "Action"], complaints.map(c => [c.name + " (" + c.role + ")", c.subject, c.body, c.status,
        c.status === "resolved" ? c.resolution : button("Resolve", () => {
            const resolution = prompt("Resolution?");
            if (resolution) post("/admin/complaints/" + c.id + "/resolve", { resolution });
        })]), "No complaints."));
    $("audit").replaceChildren(table(["When", "Who", "Action", "Record"],
        audit.map(a => [new Date(a.created_at).toLocaleString("en-IN"), a.name || "-", a.action, a.entity + " #" + a.entity_id]), "No entries."));
}

$("weights-form").addEventListener("submit", event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.target));
    run(async () => { await api("/admin/weights", data); await load(); }, "Weights saved.");
});

run(async () => {
    await start();
    await load();
});
