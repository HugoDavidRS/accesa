// Prueba de punta a punta: carga la extensión compilada (dist/) en Chromium, abre la
// tienda de ejemplo (demo/tienda.html) y usa el popup real.
//
//   npm run build && npm run e2e
//
// Como activeTab solo se concede con un clic real del usuario, la prueba carga una
// copia de dist/ con host_permissions para localhost y le indica al popup cuál es la
// pestaña de la tienda.
import assert from "node:assert/strict";
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium } from "playwright";

const root = resolve(import.meta.dirname, "..");
const ext = join(tmpdir(), "accesa-e2e");
rmSync(ext, { recursive: true, force: true });
cpSync(join(root, "dist"), ext, { recursive: true });
const manifest = JSON.parse(readFileSync(join(ext, "manifest.json"), "utf8"));
manifest.host_permissions = ["http://localhost/*"];
writeFileSync(join(ext, "manifest.json"), JSON.stringify(manifest));

const html = readFileSync(join(root, "demo", "tienda.html"));
const server = createServer((_, res) => res.end(html)).listen(0);
const port = server.address().port;

const context = await chromium.launchPersistentContext("", {
  channel: "chromium",
  headless: true,
  locale: "es-MX",
  args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`],
});

try {
  const shop = context.pages()[0] ?? (await context.newPage());
  await shop.goto(`http://localhost:${port}/`);

  // La extensión no tiene service worker: su id se lee desde chrome://extensions.
  const helper = await context.newPage();
  await helper.goto("chrome://extensions");
  const id = await helper.evaluate(async () => (await chrome.management.getAll())[0].id);
  await helper.close();

  const popup = await context.newPage();
  await popup.addInitScript(() => {
    const query = chrome.tabs.query.bind(chrome.tabs);
    chrome.tabs.query = () => query({ url: "http://localhost/*" });
  });
  await popup.goto(`chrome-extension://${id}/popup/popup.html`);
  await popup.waitForSelector(".chips");

  const result = await popup.evaluate(() => ({
    score: Number(document.querySelector(".ring b")?.textContent),
    groups: [...document.querySelectorAll("summary .name")].map((n) => n.textContent),
  }));
  assert.equal(result.score, 27);
  assert.ok(result.groups.includes("Imágenes sin texto alternativo"));
  assert.ok(result.groups.includes("Contraste de color insuficiente"));
  assert.equal(result.groups.length, 9);

  await popup.click("li button");
  const focused = await shop.evaluate(
    () => document.getElementById("accesa-overlay-host")?.shadowRoot?.querySelectorAll(".box.focus").length,
  );
  assert.equal(focused, 1);

  await popup.getByText("Resaltar todo").click();
  const boxes = await shop.evaluate(
    () => document.getElementById("accesa-overlay-host")?.shadowRoot?.querySelectorAll(".box").length,
  );
  assert.ok(boxes >= 15, `esperaba al menos 15 recuadros, hubo ${boxes}`);

  await popup.getByText("Quitar resaltado").click();
  assert.equal(await shop.evaluate(() => document.getElementById("accesa-overlay-host")), null);

  // La página no puede ver la API de la extensión (mundo aislado).
  assert.equal(await shop.evaluate(() => typeof globalThis.__accesa), "undefined");

  console.log(`✓ e2e: puntuación ${result.score}, ${result.groups.length} reglas, ${boxes} recuadros`);
} finally {
  await context.close();
  server.close();
}
