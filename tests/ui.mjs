// Browser check: drives the real pages against the real backend on a fresh demo database.
import { chromium } from "playwright";
import assert from "node:assert";

const base = "http://localhost:8080/";
const PASSWORD = "Procure@123";
const browser = await chromium.launch();
const failures = [];
let expectErrors = false;
let step = "start";

async function open(who, width = 1366) {
    const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
    page.setDefaultTimeout(15000);
    const report = message => expectErrors || failures.push(`${who} (${step}): ${message}`);
    page.on("pageerror", e => report(e.message));
    page.on("console", m => m.type() === "error" && !m.text().includes("favicon") && report(m.text()));
    page.on("response", r => r.status() >= 400 && !r.url().includes("favicon") && report(r.status() + " " + r.url()));
    return page;
}
const card = (page, list, text) => page.locator(`${list} .item`, { hasText: text });
const row = (page, list, text) => page.locator(`${list} tbody tr`, { hasText: text });
const press = (scope, name) => scope.getByRole("button", { name, exact: true }).click();
const view = (page, name) => page.click(`.nav-item[data-view=${name}]`);
const confirm = (page, name) => press(page.locator(".modal"), name);
async function toast(page, text, action) {
    await page.evaluate(() => document.querySelectorAll(".toast").forEach(x => x.remove()));
    await action();
    await page.locator(".toast", { hasText: text }).waitFor();
}
async function shot(page, name) {
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: `screenshots/${name}.png`, fullPage: true });
}
async function noOverflow(page) {
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(extra <= 1, `${step}: page is ${extra}px wider than the screen`);
}
async function signIn(page, role, email, password = PASSWORD) {
    await page.goto(base + role + "-login.html");
    await page.fill("#email", email);
    await page.fill("#password", password);
    await page.click("#login-form [type=submit]");
    await page.waitForURL("**/" + role + "-dashboard.html");
    await page.waitForSelector("#stats .metric");
    await page.waitForLoadState("networkidle");
}
const later = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

try {
    step = "public pages";
    const visitor = await open("visitor");
    for (const name of ["index", "customer-login", "seller-login", "admin-login", "register"]) {
        await visitor.goto(base + name + ".html");
        await shot(visitor, name);
    }

    step = "wrong password";
    expectErrors = true;
    await visitor.goto(base + "customer-login.html");
    await visitor.fill("#email", "customer@procure.test");
    await visitor.fill("#password", "not-the-password");
    await visitor.click("#toggle");
    assert.strictEqual(await visitor.getAttribute("#password", "type"), "text");
    await visitor.click("#login-form [type=submit]");
    await visitor.locator("#error", { hasText: "Wrong email or password" }).waitFor();
    await visitor.waitForLoadState("networkidle");
    expectErrors = false;

    step = "registration";
    for (const role of ["customer", "seller"]) {
        await visitor.goto(base + "register.html?role=" + role);
        assert.strictEqual(await visitor.inputValue("#role"), role);
        await visitor.fill("#name", "Test " + role);
        await visitor.fill("#company", "Test " + role + " Co");
        await visitor.fill("#city", "Mysuru");
        await visitor.fill("#email", `new.${role}@procure.test`);
        await visitor.fill("#password", PASSWORD);
        await press(visitor, "Register");
        await visitor.waitForURL("**/" + role + "-login.html");
    }

    step = "create requirement";
    const customer = await open("customer");
    await signIn(customer, "customer", "customer@procure.test");
    await shot(customer, "customer");
    await view(customer, "create");
    await customer.fill("#product_name", "Whiteboard set");
    await customer.selectOption("#category_id", { label: "Furniture" });
    await customer.fill("#description", "Magnetic, 4 by 3 feet");
    await customer.fill("#quantity", "20");
    await customer.fill("#budget", "60000");
    await customer.fill("#delivery_location", "Mysuru");
    await customer.fill("#deadline_at", later(10) + "T10:00");
    await customer.fill("#expected_date", later(30));
    await shot(customer, "customer-create");
    await toast(customer, "Requirement saved", () => press(customer, "Save requirement"));
    await card(customer, "#requirements-list", "Whiteboard set").waitFor();

    step = "edit, details, search and filter";
    await press(card(customer, "#requirements-list", "Whiteboard set"), "Edit");
    await customer.fill("#budget", "65000");
    await toast(customer, "Requirement saved", () => press(customer, "Save requirement"));
    await card(customer, "#requirements-list", "65,000").waitFor();
    assert.strictEqual(await card(customer, "#requirements-list", "Whiteboard set").count(), 1);
    await press(card(customer, "#requirements-list", "Whiteboard set"), "Details");
    await confirm(customer, "Close");
    await customer.fill("#search-input", "whiteboard");
    assert.strictEqual(await customer.locator("#requirements-list .item").count(), 1);
    await customer.fill("#search-input", "");
    await press(customer.locator("#filters"), "completed");
    assert.strictEqual(await card(customer, "#requirements-list", "Whiteboard set").count(), 0);
    await press(customer.locator("#filters"), "all");
    await shot(customer, "customer-requirements");
    const href = await card(customer, "#requirements-list", "Whiteboard set").locator("a").getAttribute("href");
    const requestId = new URL(href, base).searchParams.get("request");

    step = "seller categories and quotation";
    const seller = await open("new seller");
    await signIn(seller, "seller", "new.seller@procure.test");
    await view(seller, "categories");
    await seller.locator(".category-tile", { hasText: "Furniture" }).locator("input").check();
    await toast(seller, "Categories saved", () => press(seller, "Save categories"));
    await view(seller, "requirements");
    await press(card(seller, "#requirements-list", "Whiteboard set"), "Quote now");
    async function quote(page, unit) {
        await page.fill("#unit_price", unit);
        await page.fill("#available_qty", "20");
        await page.fill("#delivery_days", "8");
        await page.fill("#warranty_months", "18");
        await page.fill("#valid_until", later(40));
        await page.fill("#description", "Aluminium framed magnetic board");
        await toast(page, "Quotation saved", () => press(page, "Save quotation"));
    }
    await quote(seller, "3000");
    await press(row(seller, "#quotations", "Whiteboard set"), "Edit");
    await quote(seller, "2900");
    await press(row(seller, "#quotations", "Whiteboard set"), "Withdraw");
    await toast(seller, "Quotation withdrawn", () => confirm(seller, "Withdraw"));
    await press(row(seller, "#quotations", "Whiteboard set"), "Resubmit");
    await quote(seller, "2900");
    await shot(seller, "seller-quotations");

    const other = await open("seller A");
    await signIn(other, "seller", "seller.a@procure.test");
    await shot(other, "seller");
    await view(other, "requirements");
    await press(card(other, "#requirements-list", "Whiteboard set"), "Quote now");
    await shot(other, "seller-quote");
    await quote(other, "3100");

    step = "compare, reject and accept";
    await customer.goto(base + "quotation-comparison.html?request=" + requestId);
    await customer.waitForSelector("#quotes .cards .item");
    await shot(customer, "comparison");
    await press(card(customer, "#quotes", "Rao Supplies"), "Reject");
    await toast(customer, "Quotation rejected", () => confirm(customer, "Reject"));
    await press(card(customer, "#quotes", "Test seller Co"), "Select this supplier");
    await toast(customer, "Order created", () => confirm(customer, "Create order"));

    step = "order progress";
    await seller.reload();
    await view(seller, "orders");
    for (const status of ["accepted", "processing", "shipped", "delivered"])
        await toast(seller, "Order updated", () => press(card(seller, "#orders", "Whiteboard set"), "Mark " + status));
    await press(card(seller, "#orders", "Whiteboard set"), "History");
    await seller.locator(".modal .feed-item").nth(4).waitFor();
    assert.strictEqual(await seller.locator(".modal .feed-item").count(), 5);
    await confirm(seller, "Close");
    await shot(seller, "seller-orders");

    step = "review, complaint and notifications";
    await customer.goto(base + "customer-dashboard.html#orders");
    await press(card(customer, "#orders", "Whiteboard set"), "Review supplier");
    await customer.locator(".rating-pick button").nth(3).click();
    await toast(customer, "Review saved", () => confirm(customer, "Save review"));
    await shot(customer, "customer-orders");
    await view(customer, "complaints");
    await customer.fill("#subject", "Scratched board");
    await customer.fill("#body", "One board arrived scratched.");
    await toast(customer, "Complaint sent", () => press(customer, "Send complaint"));
    await view(customer, "notifications");
    await press(customer, "Mark all as read");
    await customer.locator("#bell-count").waitFor({ state: "hidden" });

    step = "cancel an order and a requirement";
    await customer.goto(base + "quotation-comparison.html?request=2");
    await press(card(customer, "#quotes", "Rao Supplies"), "Select this supplier");
    await toast(customer, "Order created", () => confirm(customer, "Create order"));
    await customer.goto(base + "customer-dashboard.html#orders");
    await press(card(customer, "#orders", "A4 paper"), "Cancel order");
    await customer.fill(".modal textarea", "Ordered by mistake");
    await toast(customer, "Order cancelled", () => confirm(customer, "Submit"));
    await view(customer, "requirements");
    await press(card(customer, "#requirements-list", "A4 paper"), "Cancel");
    await toast(customer, "Requirement cancelled", () => confirm(customer, "Cancel requirement"));
    await view(customer, "profile");
    await customer.locator("#profile", { hasText: "customer@procure.test" }).waitFor();

    step = "administration";
    const admin = await open("admin");
    await signIn(admin, "admin", "admin@procure.test");
    await shot(admin, "admin");
    await view(admin, "complaints");
    await press(row(admin, "#complaints", "Scratched board"), "Resolve");
    await admin.fill(".modal textarea", "Replacement arranged");
    await toast(admin, "Saved", () => confirm(admin, "Submit"));
    await row(admin, "#complaints", "Replacement arranged").waitFor();
    await view(admin, "weights");
    for (const [price, delivery] of [["60", "15"], ["50", "25"]]) {
        await admin.fill("#price", price);
        await admin.fill("#delivery", delivery);
        await toast(admin, "Weights saved", () => press(admin, "Save weights"));
    }
    await view(admin, "users");
    await admin.fill("#user-search", "new.customer");
    await press(row(admin, "#users", "new.customer"), "Suspend");
    await toast(admin, "Saved", () => confirm(admin, "Suspend"));
    await toast(admin, "Saved", () => press(row(admin, "#users", "new.customer"), "Activate"));
    await view(admin, "requests");
    await press(row(admin, "#requests", "Examination gloves"), "Cancel");
    await toast(admin, "Saved", () => confirm(admin, "Cancel request"));
    for (const name of ["quotations", "orders", "audit", "profile"]) {
        await view(admin, name);
        await shot(admin, "admin-" + name);
    }

    step = "sign out";
    await admin.click("[aria-label='Sign out']");
    await admin.waitForURL("**/index.html");

    step = "mobile";
    for (const [role, email] of [["customer", "customer@procure.test"], ["seller", "seller.a@procure.test"], ["admin", "admin@procure.test"]]) {
        const phone = await open(role + " phone", 390);
        await signIn(phone, role, email);
        const names = await phone.locator(".nav-item[data-view]").evaluateAll(list => list.map(x => x.dataset.view));
        for (const name of names) {
            await phone.click(".menu-btn");
            await view(phone, name);
            await phone.locator("#view-" + name).waitFor();
            await noOverflow(phone);
        }
        await shot(phone, role + "-mobile");
    }
} catch (error) {
    console.error(`Failed during step: ${step}`, failures);
    for (const [i, context] of browser.contexts().entries())
        for (const page of context.pages()) await page.screenshot({ path: `screenshots/failure-${i}.png` }).catch(() => {});
    throw error;
}
await browser.close();
assert.deepStrictEqual(failures, []);
console.log("UI check passed");
