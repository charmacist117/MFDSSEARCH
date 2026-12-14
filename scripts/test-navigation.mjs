import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../app.js", import.meta.url), "utf8");
const start = source.indexOf("function navigationPath() {");
const listener = 'window.addEventListener("popstate", restoreNavigation);';
const end = source.indexOf(listener, start) + listener.length;
assert.ok(start >= 0 && end > start);

const visits = ["/dashboard?from=naver"];
const location = new URL(`https://example.test${visits[0]}`);
const listeners = {};
const context = {
  URL,
  URLSearchParams,
  location,
  window: { location, addEventListener: (name, callback) => { listeners[name] = callback; } },
  history: { pushState: (_state, _title, path) => { visits.push(path); location.href = `https://example.test${path}`; } },
  activeCategory: "home",
  activeWorkspaceTab: "search",
  activeOpenApiSettingsTab: "status",
  showHome: () => { context.activeCategory = "home"; context.activeWorkspaceTab = "search"; },
  setCategoryTab: (category) => { context.activeCategory = category; }
};
vm.runInNewContext(source.slice(start, end), context);

context.activeCategory = "human";
context.rememberNavigation();
assert.equal(visits[1], "/dashboard?from=naver&category=human&tab=search");
context.activeWorkspaceTab = "settings";
context.activeOpenApiSettingsTab = "help";
context.rememberNavigation();
assert.equal(visits[2], "/dashboard?from=naver&category=human&tab=settings&settingsTab=help");

location.href = `https://example.test${visits[1]}`;
listeners.popstate();
assert.equal(context.activeCategory, "human");
assert.equal(context.activeWorkspaceTab, "search");
location.href = `https://example.test${visits[2]}`;
listeners.popstate();
assert.equal(context.activeWorkspaceTab, "settings");
assert.equal(context.activeOpenApiSettingsTab, "help");
location.href = `https://example.test${visits[0]}`;
listeners.popstate();
assert.equal(context.activeCategory, "home");
assert.equal(visits.length, 3);
console.log("Navigation back and forward state tests passed.");
