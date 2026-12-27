// Browser check: each role signs in through the real pages with no console or API errors.
import { chromium } from "playwright";
import assert from "node:assert";

const base = "http://localhost:8080/";
const browser = await chromium.launch();
const failures = [];
for (const [role, email] of [["customer", "customer@procure.test"], ["seller", "seller.a@procure.test"], ["admin", "admin@procure.test"]]) {
    const page = await (await browser.newContext()).newPage();
    page.on("pageerror", e => failures.push(role + ": " + e.message));
    page.on("console", m => m.type() === "error" && !m.text().includes("favicon") && failures.push(role + ": " + m.text() + " " + m.location().url));
    page.on("response", r => r.status() >= 400 && !r.url().includes("favicon") && failures.push(role + ": " + r.status() + " " + r.url()));
    await page.goto(base + role + "-login.html");
    await page.fill("#email", email);
    await page.fill("#password", "Procure@123");
    await page.click("#login-form button");
    await page.waitForURL("**/" + role + "-dashboard.html");
    await page.waitForSelector("#stats .stat-card");
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: `screenshots/${role}.png`, fullPage: true });
    if (role === "customer") {
        await page.goto(base + "quotation-comparison.html?request=1");
        await page.waitForSelector(".requirement-card");
        await page.screenshot({ path: "screenshots/comparison.png", fullPage: true });
    }
}
await browser.close();
assert.deepStrictEqual(failures, []);
console.log("UI check passed");
