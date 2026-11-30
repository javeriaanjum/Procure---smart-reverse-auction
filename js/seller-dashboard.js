// JavaScript extracted from seller-dashboard.html.

const categories = [
    "Electronics",
    "Furniture",
    "Office Supplies",
    "Industrial Equipment",
    "Tools & Hardware",
    "Raw Materials"
];

// Sample data for the frontend demonstration only.
const requirements = [
    {
        id: 1,
        name: "Office Chairs",
        category: "Furniture",
        quantity: 50,
        budget: 75000,
        location: "Bengaluru",
        deadline: "2026-11-15",
        specs: "Ergonomic chairs with adjustable height and back support."
    },
    {
        id: 2,
        name: "Laptop Computers",
        category: "Electronics",
        quantity: 20,
        budget: 900000,
        location: "Mysuru",
        deadline: "2026-11-20",
        specs: "Minimum 16 GB RAM, SSD storage and a 3-year warranty."
    },
    {
        id: 3,
        name: "Office Paper Reams",
        category: "Office Supplies",
        quantity: 200,
        budget: 60000,
        location: "Bengaluru",
        deadline: "2026-11-12",
        specs: "A4 size, 75–80 GSM, suitable for standard office printers."
    },
    {
        id: 4,
        name: "Industrial Water Pumps",
        category: "Industrial Equipment",
        quantity: 8,
        budget: 160000,
        location: "Tumakuru",
        deadline: "2026-11-25",
        specs: "Industrial-grade pumps with installation documentation."
    },
    {
        id: 5,
        name: "Safety Tool Kits",
        category: "Tools & Hardware",
        quantity: 30,
        budget: 45000,
        location: "Bengaluru",
        deadline: "2026-11-18",
        specs: "Durable hand tools in organized protective carrying cases."
    },
    {
        id: 6,
        name: "Recycled Plastic Pellets",
        category: "Raw Materials",
        quantity: 500,
        budget: 125000,
        location: "Mangaluru",
        deadline: "2026-11-30",
        specs: "Recycled plastic pellets with material and quality details."
    }
];

let selectedCategories = loadCategories();
let matchingOnly = false;
let quotations = [];
let selectedImageData = "";

function loadCategories() {
    try {
        const saved = JSON.parse(localStorage.getItem("procureSupplierCategories"));
        return Array.isArray(saved) ? saved.filter(c => categories.includes(c)) : [];
    } catch {
        return [];
    }
}

function formatCurrency(value) {
    return "₹" + Number(value).toLocaleString("en-IN");
}

function formatDate(date) {
    return new Date(date + "T00:00:00").toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function renderCategories() {
    const container = document.getElementById("category-options");
    container.replaceChildren();

    categories.forEach(category => {
        const label = document.createElement("label");
        label.className = "category-option";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.value = category;
        checkbox.checked = selectedCategories.includes(category);

        checkbox.addEventListener("change", () => {
            selectedCategories = Array.from(
                container.querySelectorAll("input:checked")
            ).map(input => input.value);

            updateStats();
        });

        const text = document.createElement("span");
        text.textContent = category;

        label.append(checkbox, text);
        container.appendChild(label);
    });

    updateStats();
}

function renderRequirements() {
    const container = document.getElementById("requirements-list");
    container.replaceChildren();

    const search = document.getElementById("search-input").value
        .trim().toLowerCase();

    const filter = document.getElementById("category-filter").value;

    const filtered = requirements.filter(item => {
        const searchableText = [
            item.name,
            item.category,
            item.location,
            item.specs
        ].join(" ").toLowerCase();

        const matchesSearch = searchableText.includes(search);
        const matchesCategory = filter === "all" || item.category === filter;
        const matchesSupplier = !matchingOnly ||
            selectedCategories.includes(item.category);

        return matchesSearch && matchesCategory && matchesSupplier;
    });

    if (filtered.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent =
            "No matching requirements found. Try another category or search term.";
        container.appendChild(empty);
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
        budget.textContent = formatCurrency(item.budget);

        top.append(heading, budget);

        const details = document.createElement("div");
        details.className = "details";

        const detailItems = [
            ["Quantity", item.quantity + " units"],
            ["Delivery Location", item.location],
            ["Deadline", formatDate(item.deadline)],
            ["Requirement ID", "REQ-" + String(item.id).padStart(3, "0")]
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
        specs.textContent = item.specs;

        const button = document.createElement("button");
        button.className = "button button-primary";
        button.textContent = "Submit a Quote";

        button.addEventListener("click", () => {
            document.getElementById("quote-requirement").value = String(item.id);
            document.getElementById("quote-section").scrollIntoView({
                behavior: "smooth"
            });
        });

        card.append(top, details, specs, button);
        container.appendChild(card);
    });

    updateRequirementOptions();
    updateStats();
}

function updateRequirementOptions() {
    const select = document.getElementById("quote-requirement");
    const previousValue = select.value;

    select.replaceChildren();

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Choose a requirement";
    select.appendChild(placeholder);

    requirements.forEach(item => {
        const option = document.createElement("option");
        option.value = String(item.id);
        option.textContent = item.name + " — " + item.category;
        select.appendChild(option);
    });

    if (requirements.some(item => String(item.id) === previousValue)) {
        select.value = previousValue;
    }
}

function updateStats() {
    const visibleRequirements = requirements.filter(item =>
        selectedCategories.includes(item.category)
    ).length;

    document.getElementById("stat-requirements").textContent =
        visibleRequirements;

    document.getElementById("stat-quotes").textContent = quotations.length;

    document.getElementById("stat-categories").textContent =
        selectedCategories.length;
}

function renderQuotations() {
    const container = document.getElementById("quotation-list");
    container.replaceChildren();

    if (quotations.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";

        const strong = document.createElement("strong");
        strong.textContent = "No quotations submitted yet.";

        empty.append(
            strong,
            document.createElement("br"),
            document.createTextNode(
                "Select a customer requirement and submit your first quotation above."
            )
        );

        container.appendChild(empty);
        updateStats();
        return;
    }

    quotations.forEach(quote => {
        const card = document.createElement("article");
        card.className = "quotation-card";

        const title = document.createElement("h3");
        title.textContent = quote.requirementName;

        const id = document.createElement("p");
        id.textContent = "Quotation #" + quote.id;

        const price = document.createElement("div");
        price.className = "quotation-price";
        price.textContent = formatCurrency(quote.price);

        const quantity = document.createElement("p");
        quantity.textContent = "Quantity offered: " + quote.quantity;

        const delivery = document.createElement("p");
        delivery.textContent = "Delivery: " + quote.delivery;

        const warranty = document.createElement("p");
        warranty.textContent = "Warranty: " + (quote.warranty || "Not specified");

        const notes = document.createElement("p");
        notes.textContent = "Details: " + (quote.notes || "No additional details");

        card.append(title, id, price, quantity, delivery, warranty, notes);

        if (quote.image) {
            const image = document.createElement("img");
            image.src = quote.image;
            image.alt = "Product image for " + quote.requirementName;
            card.appendChild(image);
        }

        container.appendChild(card);
    });

    updateStats();
}

document.getElementById("save-categories").addEventListener("click", () => {
    try {
        localStorage.setItem(
            "procureSupplierCategories",
            JSON.stringify(selectedCategories)
        );
        renderRequirements();
        alert("Categories saved in this browser!");
    } catch {
        alert("Could not save categories in this browser.");
    }
});

document.getElementById("search-input")
    .addEventListener("input", renderRequirements);

document.getElementById("category-filter")
    .addEventListener("change", renderRequirements);

document.getElementById("matching-only").addEventListener("click", event => {
    matchingOnly = !matchingOnly;
    event.currentTarget.textContent = matchingOnly
        ? "Show All Requirements"
        : "My Categories Only";

    event.currentTarget.classList.toggle("button-primary", matchingOnly);
    renderRequirements();
});

document.getElementById("quote-image").addEventListener("change", event => {
    const file = event.target.files[0];
    const preview = document.getElementById("image-preview");

    selectedImageData = "";

    if (!file) {
        preview.removeAttribute("src");
        preview.style.display = "none";
        return;
    }

    if (!file.type.startsWith("image/")) {
        alert("Please select an image file.");
        event.target.value = "";
        preview.style.display = "none";
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        alert("Please select an image smaller than 5 MB.");
        event.target.value = "";
        preview.style.display = "none";
        return;
    }

    const reader = new FileReader();

    reader.onload = () => {
        selectedImageData = reader.result;
        preview.src = selectedImageData;
        preview.style.display = "block";
    };

    reader.readAsDataURL(file);
});

document.getElementById("quote-form").addEventListener("submit", event => {
    event.preventDefault();

    const requirementId = Number(
        document.getElementById("quote-requirement").value
    );

    const requirement = requirements.find(item => item.id === requirementId);

    if (!requirement) {
        alert("Please select a customer requirement.");
        return;
    }

    const price = Number(document.getElementById("quote-price").value);
    const quantity = Number(document.getElementById("quote-quantity").value);

    if (price <= 0 || quantity <= 0) {
        alert("Price and quantity must be greater than zero.");
        return;
    }

    const quote = {
        id: "Q-" + Date.now().toString().slice(-6),
        requirementName: requirement.name,
        price: price,
        quantity: quantity,
        delivery: document.getElementById("quote-delivery").value,
        warranty: document.getElementById("quote-warranty").value.trim(),
        notes: document.getElementById("quote-notes").value.trim(),
        image: selectedImageData
    };

    quotations.unshift(quote);
    renderQuotations();

    event.target.reset();
    selectedImageData = "";

    const preview = document.getElementById("image-preview");
    preview.removeAttribute("src");
    preview.style.display = "none";

    alert("Quotation added to the demo dashboard!");
    document.getElementById("quotations-section").scrollIntoView({
        behavior: "smooth"
    });
});

document.querySelectorAll(".nav-item").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll(".nav-item").forEach(item =>
            item.classList.remove("active")
        );

        button.classList.add("active");

        document.getElementById(button.dataset.target).scrollIntoView({
            behavior: "smooth"
        });
    });
});

renderCategories();
renderRequirements();
renderQuotations();
