import { chromium } from "playwright";

const BASE = process.env.APP_URL || "http://127.0.0.1:8787";
const banned = /\b(ai|ia|grok|xai|bot|llm|inteligencia artificial)\b/i;

const routes = ["/", "/login", "/lecturas", "/historial", "/admin"];

const viewports = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1366, height: 850 },
];

const errors = [];

function checkNoAi(text, ctx) {
  if (banned.test(text)) errors.push(`Mención prohibida en ${ctx}`);
}

async function checkM3Elements(page, route) {
  const tags = await page.evaluate(() => {
    const names = [
      "md-filled-button",
      "md-outlined-text-field",
      "md-navigation-bar",
      "md-navigation-tab",
      "md-filter-chip",
      "md-tabs",
      "md-circular-progress",
      "md-linear-progress",
      "md-filled-card",
      "md-outlined-card",
      "md-elevated-card",
      "md-list",
      "md-list-item",
    ];
    return names.filter((n) => document.querySelector(n));
  });
  if (route === "/" && !tags.includes("md-filled-button")) {
    errors.push(`Landing sin md-filled-button`);
  }
  if (route === "/") {
    const hasFan = await page.evaluate(() => {
      const c = document.querySelector(".tarot-fan-3d canvas, .tarot-fan-3d__canvas");
      return Boolean(c && c.width > 0 && c.height > 0);
    });
    if (!hasFan) errors.push(`Landing sin canvas del abanico 3D/fallback`);
  }
  if (route === "/login" && !tags.includes("md-outlined-text-field")) {
    errors.push(`Login sin md-outlined-text-field`);
  }
  return tags;
}

const browser = await chromium.launch();
for (const vp of viewports) {
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
  const page = await context.newPage();
  const pageErrors = [];
  const consoleErrors = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });

  for (const route of routes) {
    await page.goto(`${BASE}${route}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    const bodyText = await page.locator("body").innerText();
    checkNoAi(bodyText, `${vp.name} ${route} body`);
    const title = await page.title();
    checkNoAi(title, `${vp.name} ${route} title`);
    await checkM3Elements(page, route);

    if (route === "/") {
      const dims = await page.evaluate(() => ({
        sh: document.documentElement.scrollHeight,
        sw: document.documentElement.scrollWidth,
        ih: window.innerHeight,
        iw: window.innerWidth,
      }));
      if (dims.sh > dims.ih || dims.sw > dims.iw) {
        errors.push(
          `Landing scroll en ${vp.name}: ${dims.sh}x${dims.sw} > ${dims.ih}x${dims.iw}`,
        );
      }
    }
  }

  if (pageErrors.length) errors.push(`${vp.name} pageerrors: ${pageErrors.join(" | ")}`);
  if (consoleErrors.length) errors.push(`${vp.name} console: ${consoleErrors.join(" | ")}`);
  await context.close();
}

await browser.close();

if (errors.length) {
  console.error("VERIFY FAILED:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("VERIFY OK — M3 UI, sin scroll en landing, sin errores ni menciones prohibidas.");