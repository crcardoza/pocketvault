const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 850 },
    });
    page.setDefaultTimeout(7000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).first().click();
    const has = (text) =>
      page.getByText(text, { exact: false }).first().waitFor();
    const fill = (id, value) => page.fill("#" + id, value);
    async function download(name) {
      const [d] = await Promise.all([
        page.waitForEvent("download"),
        click(name),
      ]);
      assert.equal(await d.failure(), null);
    }
    // Simulate a slow first read so it cannot silently discard the first input.
    await page.route("**/events", async route => {
      await new Promise(resolve => setTimeout(resolve, 350));
      await route.continue();
    }, {times:1});
    const response = await page.goto(
      process.env.URL_TEST || "http://127.0.0.1:8090/",
    );
    assert.equal(response.status(), 200);
    assert.equal(await page.title(), "PocketVault");
    await page.getByText("Choose a file",{exact:true}).first().waitFor();
    await page.setInputFiles("#file", {
      name: "test.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("sample"),
    });
    await page.waitForTimeout(500);
    assert.ok(await page.inputValue("#file"));
    await click("Upload");
    await has("test.txt");
    await download("Download");
    await click("Remove");
    await has("No files");
    await click("Español");
    assert.equal(await page.locator("html").getAttribute("lang"), "es");
    await page.setViewportSize({ width: 360, height: 800 });
    await page.reload();
    await page.getByRole("button", { name: "English" }).waitFor();
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
    );
    await click("English");
    assert.equal(await page.locator("html").getAttribute("lang"), "en");
    assert.deepEqual(errors, []);
    console.log("PASS PocketVault");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
