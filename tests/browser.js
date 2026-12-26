"use strict";

const fileSystem = require("node:fs"),
  path = require("node:path");
const local = path.resolve(__dirname, "../.tools/playwright/package");
const core = fileSystem.existsSync(path.join(local, "package.json")) ? local : "playwright-core";
const { chromium } = require(core);
const executablePath =
  process.env.COMET_PATH ||
  process.env.BROWSER_PATH ||
  "C:/Program Files/Perplexity/Comet/Application/comet.exe";
async function launch() {
  if (!fileSystem.existsSync(executablePath))
    throw Error("Set BROWSER_PATH to a Chromium-based browser executable for this test.");
  return chromium.launch({
    executablePath,
    headless: true,
  });
}
module.exports = {
  launch,
  core,
};
