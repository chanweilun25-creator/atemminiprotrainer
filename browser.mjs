import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1360, height: 860 } });
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  p.on("console", (e) => {
    if (e.type() === "error") console.log(e.text().slice(0, 200));
  });
  await p.goto(
    new URL("Signal Lab - ATEM Mini Pro.html", import.meta.url).href,
  );
  const shot = async (name) => {
    await p.waitForTimeout(650);
    await p.screenshot({ path: "/tmp/atem" + name + ".png" });
  };
  const click = async (text) =>
    p.getByRole("button", { name: text, exact: true }).first().click();
  await shot("home");
  await click("ATEM");
  await shot("switch");
  await click("Rear ports");
  await shot("rear");
  await click("Open control panel");
  await p.locator("[data-key=out-1]").click();
  await shot("panel");
  await p.keyboard.press("Escape");
  await click("Free practice");
  await click("Rear ports");
  await shot("empty");
  await p
    .getByRole("button", { name: "HDMI", exact: true })
    .first()
    .dragTo(p.locator("[data-port=t1]"));
  await p.locator("[data-port=t1].used").waitFor();
  await p.locator("[data-port=t1]").dragTo(p.locator("[data-port=t2]"));
  await p.locator("[data-port=t2].used").waitFor();
  await click("Power");
  await click("ATEM 12V");
  await p.locator("[data-port=s1]").click();
  await click("Rear ports");
  await p.locator("[data-port=td]").click();
  await click("Power");
  await click("Master off");
  await p.getByText("ATEM ON", { exact: true }).waitFor();
  await click("Demo");
  await click("Laptop B");
  await click("Play");
  await p.waitForTimeout(650);
  await click("Pause");
  await shot("mac");

  const upload = async (name, mimeType, buffer) => {
    await p
      .locator("input[type=file]")
      .first()
      .setInputFiles({ name, mimeType, buffer });
    await p.getByText(new RegExp(name)).first().waitFor({ timeout: 10000 });
  };
  await upload(
    "test.png",
    "image/png",
    await p.locator(".aud canvas").screenshot(),
  );
  const fixture = await b.newPage();
  await fixture.setContent(
    "<h1>Opening slide</h1><h1 style='break-before:page'>Closing slide</h1>",
  );
  await upload("deck.pdf", "application/pdf", await fixture.pdf());
  await click("Next");
  await shot("pdf");
  const bytes = await p.evaluate(async () => {
    const el = document.createElement("canvas");
    el.width = 160;
    el.height = 90;
    const c = el.getContext("2d"),
      rec = new MediaRecorder(el.captureStream(20)),
      data = [];
    rec.ondataavailable = (e) => data.push(e.data);
    const ready = new Promise((r) => (rec.onstop = r));
    rec.start();
    for (let i = 0; i < 15; i++) {
      c.fillStyle = i % 2 ? "red" : "blue";
      c.fillRect(0, 0, 160, 90);
      await new Promise((r) => setTimeout(r, 70));
    }
    rec.stop();
    await ready;
    return Array.from(new Uint8Array(await new Blob(data).arrayBuffer()));
  });
  await upload("video.webm", "video/webm", Buffer.from(bytes));
  await click("Play");
  await p.waitForTimeout(400);
  await click("Rewind");
  await click("Demo");
  await p.setViewportSize({ width: 1024, height: 768 });
  await shot("tablet");
  await click("Lessons");
  await p.locator(".lesson").last().click();
  await click("Next step");
  await click("Laptop A");
  await click("Next");
  await click("Next step");

  for (let i = 0; i < 3; i++) {
    await click("Next");
    await click("Next step");
  }
  await click("ATEM");
  await click("2");
  await click("Laptop B");
  await click("Play");
  await p.waitForTimeout(2150);
  await click("Next step");
  await click("Pause");
  await click("ATEM");
  await click("1");
  await click("Next step");
  await click("Open control panel");
  await p.locator("[data-key=src6]").click();
  await p.keyboard.press("Escape");
  await click("Next step");
  await click("Laptop A");
  await click("Next");
  await click("ATEM");
  await click("1");
  await click("Next step");
  await click("FTB");
  await click("Finish");
  await p.getByText("Live ceremony complete").waitFor();
  await p.keyboard.press("Escape");
  await click("Free practice");
  await click("Setup");
  await p.getByRole("button", { name: "Mac", exact: true }).first().click();
  await click("Apply and restart");
  const patch = async (name, ends) => {
    await click(name);
    for (const id of ends) {
      await p
        .locator("nav button")
        .nth({ s: 6, a: 3, b: 4, t: 2, p: 5, m: 7 }[id[0]])
        .click();
      await p.locator("[data-port=" + id + "]").click();
    }
  };
  await patch("ATEM 12V", ["s1", "td"]);
  await patch("Projector IEC", ["s2", "pd"]);
  await patch("Mac charger", ["s3", "ac"]);
  await patch("Mac charger", ["s4", "bc"]);
  await patch("USB-C adapter", ["au"]);
  await patch("USB-C adapter", ["bu"]);
  await patch("HDMI", ["ax", "t1"]);
  await patch("HDMI", ["bx", "t2"]);
  await patch("HDMI", ["to", "p1"]);
  await patch("Stereo split", ["bh", "ml", "mr"]);
  await click("Power");
  await click("Master off");
  await click("Projector");
  await click("Power on");
  await click("Laptop A");
  await click("Start up");
  await click("Present");
  await p.getByText("Programme", { exact: true }).waitFor();
  await click("Workbench");
  await shot("practical");
  assert.deepEqual(errors, []);
  console.log("Offline, power, switching, imports and cue checks passed");
} finally {
  await b.close();
}
