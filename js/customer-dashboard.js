// JavaScript extracted from customer-dashboard.html.

let requirements = [];
let nextId = 1;

const form = document.getElementById("requirement-form");
const list = document.getElementById("requirements-list");
const searchInput = document.getElementById("search-input");
const categoryFilter = document.getElementById("filter-category");

// Prevent selecting a past delivery date.
const today = new Date();
const localToday = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
].join("-");

document.getElementById("deadline").min = localToday;

function formatCurrency(value) {
    return "₹" + Number(value).toLocaleString("en-IN");
}

function formatDate(value) {
    return new Date(value + "T00:00:00").toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function updateStats() {
    document.getElementById("stat-total").textContent =
        requirements.length;

    document.getElementById("stat-open").textContent =
        requirements.filter(item => item.status === "Open").length;

    document.getElementById("stat-categories").textContent =
        new Set(requirements.map(item => item.category)).size;
}

function renderRequirements() {
    list.replaceChildren();

    const search = searchInput.value.trim().toLowerCase();
    const category = categoryFilter.value;

    const filtered = requirements.filter(item => {
        const text = [
            item.name,
            item.category,
            item.location,
            item.specifications
        ].join(" ").toLowerCase();

        return text.includes(search) &&
            (category === "all" || item.category === category);
    });

    if (filtered.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";

        empty.textContent = requirements.length === 0
            ? "No requirements created yet. Create your first requirement above."
            : "No matching requirements found. Try a different search or category.";

        list.appendChild(empty);
    }

    filtered.forEach(item => {
        const card = document.createElement("article");
        card.className = "requirement-card";

        const top = document.createElement("div");
        top.className = "requirement-top";

        const heading = document.createElement("div");

        const title = document.createElement("h3");
        title.textContent = item.name;

        const tag = document.createElement("span");
        tag.className = "category-tag";
        tag.textContent = item.category;

        heading.append(title, tag);

        const budget = document.createElement("div");
        budget.className = "budget";
        budget.textContent = item.budget
            ? formatCurrency(item.budget)
            : "Budget not specified";

        top.append(heading, budget);

        const details = document.createElement("div");
        details.className = "details";

        const detailItems = [
            ["Quantity", item.quantity + " units"],
            ["Delivery Location", item.location],
            ["Required By", formatDate(item.deadline)],
            ["Status", item.status]
        ];

        detailItems.forEach(([labelText, valueText]) => {
            const wrapper = document.createElement("div");

            const label = document.createElement("div");
            label.className = "detail-label";
            label.textContent = labelText;

            const value = document.createElement("div");
            value.className = "detail-value";
            value.textContent = valueText;

            wrapper.append(label, value);
            details.appendChild(wrapper);
        });

        const specs = document.createElement("p");
        specs.className = "specs";
        specs.textContent = item.specifications;

        const actions = document.createElement("div");
        actions.className = "requirement-actions";

        const deleteButton = document.createElement("button");
        deleteButton.className = "button button-light";
        deleteButton.textContent = "Delete Requirement";

        deleteButton.addEventListener("click", () => {
            const confirmed = confirm(
                "Are you sure you want to delete this requirement?"
            );

            if (!confirmed) return;

            requirements = requirements.filter(req => req.id !== item.id);
            renderRequirements();
        });

        actions.appendChild(deleteButton);
        card.append(top, details, specs, actions);
        list.appendChild(card);
    });

    updateStats();
}

form.addEventListener("submit", event => {
    event.preventDefault();

    const name = document.getElementById("product-name").value.trim();
    const category = document.getElementById("category").value;
    const quantity = Number(document.getElementById("quantity").value);
    const budgetInput = document.getElementById("budget").value;
    const deadline = document.getElementById("deadline").value;
    const location = document.getElementById("location").value.trim();
    const specifications = document.getElementById("specifications").value.trim();

    if (!name || !category || !location || !specifications || !deadline) {
        alert("Please complete all required fields.");
        return;
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
        alert("Quantity must be a whole number greater than zero.");
        return;
    }

    if (deadline < localToday) {
        alert("Please select today or a future delivery date.");
        return;
    }

    const budget = budgetInput === "" ? null : Number(budgetInput);

    if (budget !== null && (!Number.isFinite(budget) || budget <= 0)) {
        alert("Enter a valid budget or leave it blank.");
        return;
    }

    const requirement = {
        id: nextId++,
        name,
        category,
        quantity,
        budget,
        deadline,
        location,
        specifications,
        status: "Open"
    };

    requirements.unshift(requirement);

    form.reset();
    document.getElementById("deadline").min = localToday;

    renderRequirements();

    alert("Requirement created in the demo dashboard!");

    document.getElementById("requirements-section").scrollIntoView({
        behavior: "smooth"
    });
});

searchInput.addEventListener("input", renderRequirements);
categoryFilter.addEventListener("change", renderRequirements);

document.querySelectorAll(".nav-item").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll(".nav-item").forEach(item => {
            item.classList.remove("active");
        });

        button.classList.add("active");

        document.getElementById(button.dataset.target).scrollIntoView({
            behavior: "smooth"
        });
    });
});

renderRequirements();
