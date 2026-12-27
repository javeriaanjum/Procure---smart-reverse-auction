const requestId = Number(new URLSearchParams(location.search).get("request"));

async function load() {
    const data = await api("/requests/" + requestId + "/comparison");
    const r = data.request, w = data.weights;
    $("summary").textContent = r.product_name + " · " + r.quantity + " " + r.unit + " · budget " + money(r.budget) + " · " + r.effective_status;
    const act = (id, what, message) => run(async () => {
        await api("/quotations/" + id + "/" + what, {});
        await load();
    }, message);
    const cards = data.ranked.map(q => {
        const node = card("#" + q.rank + " " + q.company, "Score " + Number(q.total_score).toFixed(2), [
            ["Total", money(q.total_price)], ["Delivery", q.delivery_days + " days"], ["Warranty", q.warranty_months + " months"],
            ["Rating", q.avg_rating ? q.avg_rating + " / 5" : "No reviews"],
            ["Price score (" + w.price + "%)", q.scores.price], ["Delivery score (" + w.delivery + "%)", q.scores.delivery],
            ["Warranty score (" + w.warranty + "%)", q.scores.warranty], ["Rating score (" + w.rating + "%)", q.scores.rating]
        ], [q.reasons.join(" · "), q.description, q.offers].filter(Boolean).join(" — "), [
            r.status === "open" && q.status === "submitted" ? button("Select this supplier", () =>
                confirm("Create an order with " + q.company + "?") && act(q.id, "accept", "Order created."), "button-primary") : null,
            r.status === "open" && q.status === "submitted" ? button("Reject", () =>
                confirm("Reject this quotation?") && act(q.id, "reject", "Quotation rejected.")) : null,
            q.status === "accepted" ? h("strong", {}, "Selected") : null
        ]);
        if (q.rank === 1) node.classList.add("best");
        return node;
    });
    const best = data.ranked.find(q => q.id === data.best_within_budget_id);
    $("quotes").replaceChildren(
        h("p", {}, !data.ranked.length ? "No quotations can be ranked yet."
            : data.ranked[0] === best ? "The highest score is within budget."
            : best ? "The highest score is over budget. Best within budget: " + best.company + "."
            : "Every ranked quotation is over budget."),
        h("div", { class: "requirements" }, cards),
        data.excluded.length ? table(["Not ranked", "Total", "Reason"], data.excluded.map(q => [q.company, money(q.total_price), q.reason]), "") : "");
}

run(async () => {
    await start();
    await load();
});
