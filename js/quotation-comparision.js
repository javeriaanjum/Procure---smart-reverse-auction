// JavaScript extracted from quotation-comparision.html.

const quotations = [
    {
        id: 101,
        product: "Office Chairs",
        supplier: "GreenLeaf Furnishings",
        supplierType: "Furniture Supplier",
        price: 68000,
        deliveryDays: 7,
        delivery: "7 days",
        warranty: "1 year",
        quantity: 50,
        rating: null,
        image: "",
        notes: "Ergonomic design with adjustable height."
    },
    {
        id: 102,
        product: "Office Chairs",
        supplier: "Metro Office Solutions",
        supplierType: "Office Furniture",
        price: 72000,
        deliveryDays: 4,
        delivery: "4 days",
        warranty: "2 years",
        quantity: 50,
        rating: null,
        image: "",
        notes: "Adjustable chairs with reinforced base."
    },
    {
        id: 103,
        product: "Office Chairs",
        supplier: "Prime Business Supplies",
        supplierType: "Commercial Supplier",
        price: 65000,
        deliveryDays: 12,
        delivery: "12 days",
        warranty: "6 months",
        quantity: 50,
        rating: null,
        image: "",
        notes: "Standard office chairs with basic adjustments."
    }
];

let selectedQuotationId = null;

function formatCurrency(amount) {
    return "₹" + Number(amount).toLocaleString("en-IN");
}

function renderQuotations() {
    const tbody = document.getElementById("quotation-rows");
    const search = document.getElementById("supplier-search")
        .value.trim().toLowerCase();

    const sort = document.getElementById("sort-price").value;

    let filtered = quotations.filter(quote =>
        quote.supplier.toLowerCase().includes(search) ||
        quote.supplierType.toLowerCase().includes(search)
    );

    if (sort === "low") {
        filtered.sort((a, b) => a.price - b.price);
    } else if (sort === "high") {
        filtered.sort((a, b) => b.price - a.price);
    } else if (sort === "delivery") {
        filtered.sort((a, b) => a.deliveryDays - b.deliveryDays);
    }

    const lowestPrice = Math.min(...quotations.map(q => q.price));

    tbody.replaceChildren();

    document.getElementById("no-results").hidden = filtered.length > 0;

    filtered.forEach(quote => {
        const row = document.createElement("tr");

        // Product image
        const imageCell = document.createElement("td");

        if (quote.image) {
            const image = document.createElement("img");
            image.className = "product-image";
            image.src = quote.image;
            image.alt = quote.product;
            imageCell.appendChild(image);
        } else {
            const placeholder = document.createElement("div");
            placeholder.className = "no-image";
            placeholder.textContent = "No image";
            imageCell.appendChild(placeholder);
        }

        // Supplier
        const supplierCell = document.createElement("td");

        const supplierName = document.createElement("div");
        supplierName.className = "supplier-name";
        supplierName.textContent = quote.supplier;

        const supplierType = document.createElement("div");
        supplierType.className = "supplier-type";
        supplierType.textContent = quote.supplierType;

        supplierCell.append(supplierName, supplierType);

        // Price
        const priceCell = document.createElement("td");

        const price = document.createElement("div");
        price.className = "price";
        price.textContent = formatCurrency(quote.price);

        priceCell.appendChild(price);

        if (quote.price === lowestPrice) {
            const tag = document.createElement("span");
            tag.className = "lowest-tag";
            tag.textContent = "Lowest price";
            priceCell.appendChild(tag);
        }

        // Other details
        const deliveryCell = document.createElement("td");
        deliveryCell.textContent = quote.delivery;

        const warrantyCell = document.createElement("td");
        warrantyCell.textContent = quote.warranty;

        const quantityCell = document.createElement("td");
        quantityCell.textContent = quote.quantity + " units";

        const ratingCell = document.createElement("td");
        ratingCell.className = "rating";
        ratingCell.textContent = quote.rating === null
            ? "Not rated"
            : "★ " + quote.rating;

        // Selection
        const actionCell = document.createElement("td");
        const button = document.createElement("button");

        button.className = "button " +
            (selectedQuotationId === quote.id
                ? "button-light"
                : "button-primary");

        button.textContent = selectedQuotationId === quote.id
            ? "Selected"
            : "Select";

        button.addEventListener("click", () => selectQuotation(quote.id));

        actionCell.appendChild(button);

        row.append(
            imageCell,
            supplierCell,
            priceCell,
            deliveryCell,
            warrantyCell,
            quantityCell,
            ratingCell,
            actionCell
        );

        tbody.appendChild(row);
    });
}

function selectQuotation(id) {
    const quote = quotations.find(item => item.id === id);

    if (!quote) return;

    selectedQuotationId = id;

    document.getElementById("selection-message").textContent =
        quote.supplier + " has been selected in this demo at " +
        formatCurrency(quote.price) + ", with delivery in " +
        quote.delivery + " and a warranty of " + quote.warranty + ".";

    document.getElementById("selection-panel").style.display = "block";

    renderQuotations();

    document.getElementById("selection-panel").scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });
}

document.getElementById("supplier-search")
    .addEventListener("input", renderQuotations);

document.getElementById("sort-price")
    .addEventListener("change", renderQuotations);

document.getElementById("clear-selection").addEventListener("click", () => {
    selectedQuotationId = null;
    document.getElementById("selection-panel").style.display = "none";
    renderQuotations();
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

renderQuotations();
