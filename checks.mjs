import test from "node:test";
import assert from "node:assert/strict";
import {
  attach,
  connected,
  charging,
  supply,
  source,
  power,
  ports,
  route,
  sound,
  unplug,
  blank,
  demo,
  faults,
  fault,
  visible,
} from "./model.ts";
import { fixture, lessons, cues } from "./training.ts";
import { press, keys } from "./panel.ts";
const check = (n, s, step = 0) =>
  assert.ok(lessons[n].steps[step][1](s), lessons[n].steps[step][0]);
for (const a of [false, true])
  for (const b of [false, true])
    test("Cable practical " + [a, b], () => {
      const s = blank(a, b),
        ref = demo(a, b);
      for (const { k, e } of ref.w)
        for (const p of e.toReversed()) {
          const j = s.w.findIndex((w) => w.k === k && w.e.includes(""));
          assert.equal(attach(s, k, p, j), "", p);
        }
      assert.equal(power(s), false);
      s.master = true;
      check(1, s);
      check(12, s, 0);
      check(12, s, 1);
      assert.ok(charging(s, "a") && charging(s, "b"));
      s.pj = s.a.on = s.b.on = s.a.full = s.b.full = true;
      check(12, s, 2);
      s.b.playing = true;
      check(12, s, 3);
      s.b.playing = false;
      check(12, s, 4);
      assert.ok(
        s.w.every((w) => w.e.every((e) => ports(s).some((p) => p.id === e))),
      );
      if (a) {
        unplug(s, "au");
        assert.equal(source(s, 1), undefined);
        assert.ok(!connected(s, "ax"));
      }
    });
test("Physical fit and wrong routing", () => {
  const s = blank(false, false);
  assert.ok(attach(s, 0, "td"));
  assert.equal(attach(s, 0, "ao"), "");
  assert.equal(attach(s, 0, "bo", 0), "");
  assert.equal(source(s, 1), undefined);
  assert.ok(attach(s, 0, "bo"));
  assert.ok(press(s, "src2"));
  assert.equal(s.src, 1);
});
test("Independent PA", () => {
  const s = demo();
  s.b.playing = true;
  const v = sound(s, "b");
  assert.ok(v > 0);
  for (const k of ["src2", "src1", "FTB", "out-1"]) {
    press(s, k);
    assert.equal(sound(s, "b"), v);
  }
  s.b.audio = "HDMI";
  assert.equal(sound(s, "b"), 0);
  s.b.audio = "Headphones";
  unplug(s, "mr");
  assert.equal(sound(s, "b"), 0);
});
test("Lessons 1 to 12", () => {
  const start = (n) => fixture(n, false, true, 0);
  let s = start(0);
  s.seen.push("inspect0", "inspect2", "inspect6");
  check(0, s);
  s = start(2);
  attach(s, 0, "ao");
  attach(s, 0, "t1", 0);
  check(2, s);
  s = start(3);
  attach(s, 1, "bu");
  attach(s, 0, "bx");
  attach(s, 0, "t2", 1);
  check(3, s);
  s = start(4);
  attach(s, 0, "to");
  attach(s, 0, "p1", 0);
  check(4, s);
  s = start(5);
  assert.equal(route(s), "No signal");
  s.input = 1;
  check(5, s);
  s = start(6);
  s.a.display = "Mirror";
  check(6, s);
  s.a.display = "Extend";
  s.a.notes = true;
  check(6, s, 1);
  s = start(7);
  press(s, "CUT");
  press(s, "src2");
  check(7, s);
  press(s, "dur1.5");
  press(s, "AUTO");
  press(s, "src1");
  s.start -= 1600;
  check(7, s, 1);
  s = start(8);
  press(s, "out-1");
  check(8, s);
  press(s, "out0");
  check(8, s, 1);
  s = start(9);
  ["src6", "src5", "src1", "FTB", "FTB"].forEach((k, j) => {
    press(s, k);
    check(9, s, j);
  });
  s = start(10);
  for (const p of ["bh", "ml", "mr"])
    attach(
      s,
      6,
      p,
      s.w.findIndex((w) => w.k === 6),
    );
  s.b.playing = true;
  check(10, s);
  s = start(11);
  s.b.display = "Extend";
  s.b.full = s.b.dnd = true;
  check(11, s);
});
test("Recover all instructor faults", () => {
  for (const [j, name] of faults.entries()) {
    const s = fixture(13, false, true, j);
    assert.ok(!lessons[13].steps[0][1](s), name);
    [
      () => attach(s, 0, "to", 2),
      () => (s.outlets[1] = s.pj = true),
      () => (s.input = 1),
      () => press(s, "out0"),
      () => press(s, "FTB"),
      () => (s.a.sleep = false),
      () => (s.a.display = "Mirror"),
      () => (s.b.audio = "Headphones"),
      () => (s.freeze = false),
      () => (s.level = 65),
    ][j]();
    check(13, s);
  }
});
test("Full ceremony and panel", () => {
  let s = demo();
  assert.ok(keys(s).length >= 60);
  for (let j = 0; j < 5; j++) {
    s.a.slide = j;
    check(14, s, j);
  }
  press(s, "src2");
  s.b.playing = true;
  s.b.time = 3;
  check(14, s, 5);
  s.b.playing = false;
  press(s, "src1");
  check(14, s, 6);
  press(s, "src6");
  check(14, s, 7);
  s.a.slide = 5;
  press(s, "src1");
  check(14, s, 8);
  press(s, "FTB");
  s.fade -= 1500;
  check(14, s, 9);
});
test("Audio-follow-video changes embedded meters only", async () => {
  const { embedded } = await import("./model.ts");
  const s = demo();
  s.b.playing = true;
  s.b.audio = "HDMI";
  press(s, "1:AFV");
  assert.equal(embedded(s, 2), 0);
  press(s, "src2");
  assert.ok(embedded(s, 2) > 0);
  assert.equal(sound(s, "b"), 0);
  press(s, "1:OFF");
  assert.equal(embedded(s, 2), 0);
});
