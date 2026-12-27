const requestId = Number(new URLSearchParams(location.search).get("request"));

async function load() {
    const data = await api("/requests/" + requestId + "/comparison");
    const r = data.request, w = data.weights;
    $("title").textContent = r.product_name;
    $("summary").textContent = r.quantity + " " + r.unit + " · budget " + money(r.budget) + " · " + r.effective_status;
    const act = (id, what, message) => run(async () => { await api("/quotations/" + id + "/" + what, {}); await load(); }, message);
    const canAct = q => r.status === "open" && q.status === "submitted";
    const cards = data.ranked.map(q => h("article", { class: "item" + (q.rank === 1 ? " best" : "") },
        h("div", { class: "item-top" }, scoreRing(q.total_score),
            h("div", {}, h("div", { class: "rank" }, q.rank === 1 ? "#1 · HIGHEST SCORE" : "#" + q.rank), h("h3", {}, q.company),
                q.avg_rating ? h("div", {}, stars(q.avg_rating), " ", String(q.avg_rating)) : h("div", { class: "sub" }, "No reviews yet"))),
        h("div", {}, h("span", { class: "price" }, money(q.total_price)), " ",
            h("span", { class: "badge " + (q.over_budget_amount > 0 ? "s-rejected" : "s-accepted") },
                q.over_budget_amount > 0 ? money(q.over_budget_amount) + " over budget" : money(r.budget - q.total_price) + " under budget")),
        facts([["Delivery", q.delivery_days + " days"], ["Warranty", q.warranty_months + " months"], ["Valid until", day(q.valid_until)]]),
        h("div", {}, ["price", "delivery", "warranty", "rating"].map(k => meter(k[0].toUpperCase() + k.slice(1) + " · weight " + w[k] + "%", q.scores[k], Number(q.scores[k]).toFixed(1)))),
        h("div", { class: "row-actions" }, q.reasons.map(x => h("span", { class: "badge s-open" }, x))),
        h("p", {}, q.description), q.offers ? h("p", {}, h("b", {}, "Offer: "), q.offers) : "",
        h("div", { class: "row-actions" },
            canAct(q) ? button("Select this supplier", async () => await ask("Create an order?", "Order " + money(q.total_price) + " from " + q.company + ". Other quotations will be declined.", "Create order") && act(q.id, "accept", "Order created."), "btn-primary") : "",
            canAct(q) ? button("Reject", async () => await ask("Reject quotation?", q.company + " will be told it was not selected.", "Reject", "btn-danger") && act(q.id, "reject", "Quotation rejected."), "btn-danger") : "",
            q.status === "accepted" ? badge("accepted") : "")));
    const best = data.ranked.find(q => q.id === data.best_within_budget_id);
    const top = data.ranked[0];
    $("quotes").replaceChildren(...[
        top ? h("div", { class: "hero-band" }, h("div", {}, h("h2", {}, top.company + " scores highest: " + Number(top.total_score).toFixed(2)),
            h("p", {}, top === best ? "It is within your budget." : best ? "It is over budget. Best within budget: " + best.company + "." : "Every ranked quotation is over budget.")), icon("trophy")) : empty("No quotations can be ranked yet", "Check back after sellers respond.", "send"),
        h("div", { class: "cards" }, cards),
        top ? h("div", { class: "panel", style: "margin-top:16px" }, h("h2", {}, "Side by side"), table(["Supplier", "Total", "Days", "Warranty", "Price", "Delivery", "Warranty score", "Rating", "Total score"],
            data.ranked.map(q => [h("b", {}, q.company), money(q.total_price), q.delivery_days, q.warranty_months + " mo", q.scores.price, q.scores.delivery, q.scores.warranty, q.scores.rating, h("b", {}, Number(q.total_score).toFixed(2))]), "")) : "",
        data.excluded.length ? h("div", { class: "panel", style: "margin-top:16px" }, h("h2", {}, "Not ranked"), table(["Supplier", "Total", "Reason"], data.excluded.map(q => [q.company, money(q.total_price), q.reason]), "")) : ""].filter(Boolean));
}

run(async () => {
    await start();
    await load();
});
