"use strict";

// Reproduce the store graphics from packaged art and unaltered captures on KotsuQA2.
const fileSystem = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { launch } = require("./browser");
const { PNG: imageCodec } = require(require("./browser").core + "/lib/utilsBundle");
const privacy = require("../app/assets/privacy");
const output = "play";
fileSystem.mkdirSync(output + "/phone", {
  recursive: true,
});
const data = (file, mediaType) =>
  "data:" + mediaType + ";base64," + fileSystem.readFileSync("app/assets/" + file).toString("base64");
function exportImage(bytes, file, width, height, alpha = false) {
  let screen = imageCodec.sync.read(bytes);
  assert.deepEqual([screen.width, screen.height], [width, height]);
  for (let alphaOffset = 3; alphaOffset < screen.data.length; alphaOffset += 4)
    assert.equal(screen.data[alphaOffset], 255);
  let imageBytes = imageCodec.sync.write(screen, {
    colorType: alpha ? 6 : 2,
  });
  assert.equal(imageBytes[25], alpha ? 6 : 2);
  assert.ok(imageCodec.sync.read(imageBytes).data.equals(screen.data));
  if (alpha) assert.ok(imageBytes.length < 1024 * 1024);
  fileSystem.writeFileSync(output + "/" + file + ".png", imageBytes);
}
(async () => {
  const browser = await launch();
  try {
    const page = await browser.newPage({
      viewport: {
        width: 1024,
        height: 500,
      },
    });
    await page.setContent(`<style>@font-face{font-family:Nunito;font-weight:200 1000;src:url(${data("Nunito.ttf", "font/ttf")})}
        body{margin:0;color:#153e36;background:#bef9f6 url(${data("valley.png", "image/png")}) center/cover no-repeat;height:500px;font:750 31px Nunito}
        main{position:absolute;left:95px;top:151px}
        h1{font-size:79px;font-weight:900;letter-spacing:-.022em;margin:0 0 6px;line-height:1.14}
        span{letter-spacing:-.023em}</style><main><h1>kotsukotsu</h1><span>One routine at a time.</span></main>`);
    await page.evaluate(() => document.fonts.ready);
    exportImage(await page.screenshot(), "feature", 1024, 500);
    const cat = fileSystem.readFileSync("app/resources/drawable/cat.xml", "utf8");
    const parts = [...cat.matchAll(/android:fillColor="([^"]+)" android:pathData="([^"]+)"/g)];
    assert.equal(parts.length, 4);
    await page.setViewportSize({
      width: 512,
      height: 512,
    });
    await page.setContent(
      `<style>body{background:#baf5ea;margin:0}svg{display:block}</style><svg viewBox="17 17 74 74" width="512" height="512" shape-rendering="crispEdges">${parts.map(([, fillColour, pathData]) => `<path fill="${fillColour}" d="${pathData}"/>`).join("")}</svg>`,
    );
    exportImage(await page.screenshot(), "icon", 512, 512, true);
  } finally {
    await browser.close();
  }
  const shots = ["today", "focus-step", "plan", "areas", "progress", "welcome"];
  shots.forEach((name, index) =>
    exportImage(
      fileSystem.readFileSync(".tools/" + name + ".png"),
      "phone/0" + (index + 1) + "-" + name,
      1080,
      1920,
    ),
  );
  fileSystem.writeFileSync(
    output + "/privacy.html",
    `<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>kotsukotsu privacy policy</title>
<style>body{margin:0 auto;max-width:38em;padding:6vh 6vw 12vh;font:18px/1.62 system-ui,sans-serif;color:#1f372f;background:#f8f9f3}header{color:#20654e;font-weight:800}h1{font-size:2.5em;letter-spacing:-.05em;line-height:1.14;margin-top:16px}h2{font-size:1.25em;letter-spacing:-.02em;margin:1.6em 0 .2em}p{margin:.32em 0}a{color:inherit}@media(prefers-color-scheme:dark){body{background:#17241f;color:#f1f7ed}header{color:#a0e6c5}}</style></head>
<body><header>kotsukotsu &nbsp; / &nbsp; Android</header><main><h1>Privacy policy</h1>
${privacy.map(([heading, paragraph]) => `<h2>${heading}</h2><p>${paragraph.replaceAll("&", "&amp;")}</p>`).join("\n")}
</main></body></html>`,
  );
  console.log("Verified 6 unmodified screenshot captures and 2 store graphics.");
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
