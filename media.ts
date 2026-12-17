import {
  embedded,
  ids,
  source,
  route,
  sound,
  live,
  type Id,
  type State,
} from "./model";
export function screen() {
  const c = document.createElement("canvas");
  c.width = 960;
  c.height = 540;
  return c;
}
export const monitors = { a: screen(), b: screen() },
  feeds = { a: screen(), b: screen() },
  audience = screen(),
  program = screen(),
  output = screen(),
  hold = screen();
export const titles = [
  "Welcome",
  "Guest of Honour",
  "Service Awards",
  "Alex Tan",
  "Riya Lim",
  "Thank you",
];
type Asset = {
  image?: HTMLImageElement;
  video?: HTMLVideoElement;
  pdf?: any;
  page?: HTMLCanvasElement;
  index?: number;
};
const files: Record<string, Asset> = {};
let serial = 0;
export async function loadFile(f: File) {
  const id = ++serial + " · " + f.name,
    asset: Asset = {};
  if (f.type === "application/pdf" || /\.pdf$/i.test(f.name)) {
    const pdf = await import("pdfjs-dist");
    const { default: worker } =
      await import("pdfjs-dist/build/pdf.worker.min.mjs?raw");
    pdf.GlobalWorkerOptions.workerSrc = URL.createObjectURL(
      new Blob([worker], { type: "text/javascript" }),
    );
    asset.pdf = await pdf.getDocument({
      data: await f.arrayBuffer(),
      isEvalSupported: false,
      useSystemFonts: true,
    }).promise;
    await renderPage(asset, 0);
  } else if (f.type.startsWith("video/")) {
    const v = (asset.video = document.createElement("video"));
    v.playsInline = true;
    v.muted = true;
    await new Promise<void>((ok, no) => {
      v.onloadeddata = () => ok();
      v.onerror = no;
      v.src = URL.createObjectURL(f);
    });
  } else {
    const img = (asset.image = new Image());
    img.src = URL.createObjectURL(f);
    await img.decode();
  }
  files[id] = asset;
  return { file: id, pages: asset.pdf?.numPages ?? 1 };
}
async function renderPage(a: Asset, n: number) {
  a.index = n;
  const page = await a.pdf.getPage(n + 1),
    base = page.getViewport({ scale: 1 }),
    viewport = page.getViewport({
      scale: Math.min(1280 / base.width, 900 / base.height),
    }),
    canvas = screen();
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await page.render({ canvas, viewport }).promise;
  if (a.index === n) a.page = canvas;
}
export const isMovie = (l: State["a"]) =>
  l.app === "Clip" || (l.app === "Import" && !!files[l.file]?.video);
export const duration = (l: State["a"]) =>
  l.app === "Clip" ? 30 : files[l.file]?.video?.duration || 0;
let audio: AudioContext | undefined,
  lastBeat = -1;
export function enable() {
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume();
}
export function rewind(l: State["a"]) {
  l.playing = false;
  l.time = 0;
  const v = files[l.file]?.video;
  if (v) {
    v.pause();
    v.currentTime = 0;
  }
}
export function playMedia(l: State["a"]) {
  const v = files[l.file]?.video;
  if (v && l.app === "Import") {
    v.currentTime = l.time;
    return v.play();
  }
}
type C = CanvasRenderingContext2D;
function rect(c: C, color: string, x = 0, y = 0, w = 960, h = 540) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
function label(
  c: C,
  t: string,
  x = 480,
  y = 270,
  size = 28,
  color = "white",
  align: CanvasTextAlign = "center",
) {
  c.font = "600 " + size + "px Arial";
  c.textAlign = align;
  c.fillStyle = color;
  c.fillText(t, x, y, 900);
}
function deck(c: C, n: number, time = -1) {
  const movie = time >= 0;
  let g = c.createLinearGradient(0, 0, 960, 540);
  g.addColorStop(0, movie ? "#391e45" : "#0b2339");
  g.addColorStop(1, movie ? "#c24c38" : "#136272");
  c.fillStyle = g;
  c.fillRect(0, 0, 960, 540);
  for (let j = 0; j < 23; j++) {
    c.beginPath();
    c.strokeStyle = "#ffdb9355";
    c.lineWidth = 1.4;
    c.arc(860 + 120 * Math.sin(time / 4), 500 - j * 7, 130 + j * 12, 0, 7);
    c.stroke();
  }
  rect(c, "#ffd693", 76, 84, 56, 6);
  label(
    c,
    movie ? "F I L M    /    0 1" : "S T   J O H N     /     2 0 2 6",
    76,
    133,
    20,
    "#ffddac",
    "left",
  );
  const text = movie
    ? [
        "A year in service",
        "Learning together",
        "Leading by example",
        "One community",
        "Thank you",
      ][Math.min(4, Math.floor(time / 6))]
    : titles[n];
  label(c, text, 72, 298, 76, "#fff", "left");
  label(
    c,
    movie ? "Highlights     •     2026" : "Annual Recognition Ceremony",
    77,
    353,
    30,
    "#d0ebed",
    "left",
  );
  if (movie) rect(c, "#ffce8a", 0, 534, (960 * time) / 30, 6);
  else
    label(
      c,
      String(n + 1).padStart(2, "0") + "   /   06",
      76,
      477,
      18,
      "white",
      "left",
    );
}
function draw(c: C, img: CanvasImageSource) {
  c.drawImage(img, 0, 0, 960, 540);
}
function desktop(c: C, l: State["a"], i: Id, external: boolean) {
  rect(c, "black");
  if (
    !l.on ||
    l.sleep ||
    (external ? l.display === "Internal" : l.display === "External")
  )
    return;
  if (l.boot > performance.now()) {
    if (!external) {
      label(c, l.mac ? "macOS" : "Windows");
      rect(
        c,
        "#7bc2ff",
        330,
        332,
        300 * (1 - (l.boot - performance.now()) / 1400),
        6,
      );
    }
    return;
  }
  const showing = l.display !== "Extend" || l.external === external;
  if (showing && l.full && l.app !== "Desktop") {
    if (l.app === "Import") {
      const a = files[l.file];
      if (a?.pdf && a.index !== l.slide) void renderPage(a, l.slide);
      const image = a?.video || a?.image || a?.page;
      if (image) {
        const w = a.video?.videoWidth || image.width,
          h = a.video?.videoHeight || image.height,
          f = Math.min(960 / w, 540 / h);
        c.drawImage(image, (960 - w * f) / 2, (540 - h * f) / 2, w * f, h * f);
      }
    } else deck(c, l.slide, l.app === "Clip" ? l.time : -1);
  } else {
    const g = c.createLinearGradient(0, 0, 920, 480);
    g.addColorStop(0, l.mac ? "#ec9170" : "#80d7f5");
    g.addColorStop(1, l.mac ? "#5331a5" : "#0b3079");
    c.fillStyle = g;
    c.fillRect(0, 0, 960, 540);
    for (let j = 0; j < 10; j++) {
      c.beginPath();
      c.fillStyle = l.mac ? "#4e1a8530" : "#0348b334";
      c.ellipse(525 + j * 44, 450 - j * 15, 510, 173, -0.42, 0, 7);
      c.fill();
    }
    label(
      c,
      (l.mac ? "macOS" : "Windows") + "   /   Laptop " + i.toUpperCase(),
      48,
      74,
      28,
      "white",
      "left",
    );
    rect(c, "#13254199", l.mac ? 241 : 0, 475, l.mac ? 478 : 960, 65);
    ["#50adff", "#fff", "#ffc153", "#53c67b", "#fb7449", "#d9d9fb"].forEach(
      (v, j) => rect(c, v, 291 + 69 * j, 487, 40, 40),
    );
    if (l.notes && (!showing || !l.full)) {
      rect(c, "#fff", 130, 123, 700, 275);
      label(c, "Presenter notes", 480, 209, 36, "#222");
      label(c, "Wait for the emcee before advancing.", 480, 293, 28, "#333");
    }
  }
  if (showing && l.app !== "Desktop" && !l.full && !l.notes) {
    rect(c, "#202533", 142, 112, 676, 326);
    label(
      c,
      l.app === "Slides"
        ? titles[l.slide]
        : l.app === "Clip"
          ? "Highlights • 2026"
          : l.file,
      480,
      257,
      32,
    );
    label(c, "Windowed presentation", 480, 316, 23, "#a3abb9");
  }
  if (l.notification && !l.dnd) {
    rect(c, "#fff", 520, 24, 415, 95);
    label(c, "Messages  •  Are we ready?", 727, 82, 25, "#182333");
  }
}
export function frame(s: State, now: number, audible: boolean) {
  for (const a of Object.values(files))
    if (
      a.video &&
      !ids.some(
        (i) => s[i].playing && s[i].app === "Import" && files[s[i].file] === a,
      )
    )
      a.video.pause();
  for (const i of ids) {
    const l = s[i],
      level = audible ? sound(s, i) : 0,
      v = files[l.file]?.video;
    if (v) {
      v.muted = !level || !l.playing;
      v.volume = level;
      if (l.app === "Import") {
        l.time = v.currentTime;
        if (v.ended) l.playing = false;
      }
    }
    if (l.playing && l.app === "Clip" && audio && level) {
      let beat = Math.floor(l.time * 2);
      if (lastBeat !== beat) {
        lastBeat = beat;
        const osc = audio.createOscillator(),
          gain = audio.createGain();
        osc.frequency.value = [262, 330, 392, 494, 440, 392, 330, 294][
          beat % 8
        ];
        osc.connect(gain).connect(audio.destination);
        gain.gain.value = level * 0.27;
        gain.gain.exponentialRampToValueAtTime(
          0.0001,
          audio.currentTime + 0.47,
        );
        osc.start();
        osc.stop(audio.currentTime + 0.5);
      }
    }
    desktop(feeds[i].getContext("2d")!, l, i, true);
    desktop(monitors[i].getContext("2d")!, l, i, false);
  }
  const c = program.getContext("2d")!,
    o = output.getContext("2d")!,
    a = audience.getContext("2d")!;
  function input(ctx: C, n: number) {
    const i = source(s, n);
    if (n === 6) deck(ctx, s.still);
    else if (i && live(s, i)) draw(ctx, feeds[i]);
    else rect(ctx, "black");
  }
  const t = Math.max(0, Math.min(1, (now - s.start) / (1000 * s.duration)));
  if (t < 1) {
    input(c, s.prev);
    c.save();
    const fx = s.effect;
    if (fx === "MIX") c.globalAlpha = t;
    if (fx === "DIP") {
      if (t < 0.5) {
        c.globalAlpha = t * 2;
        rect(c, "black");
        c.globalAlpha = 0;
      } else {
        rect(c, "black");
        c.globalAlpha = t * 2 - 1;
      }
    }
    if (fx === "↔" || fx === "↕") {
      c.beginPath();
      c.rect(0, 0, 960 * (fx === "↔" ? t : 1), 540 * (fx === "↕" ? t : 1));
      c.clip();
    }
    if (fx === "➜") {
      rect(c, "black");
      c.translate(-960 * t, 0);
      input(c, s.prev);
      c.translate(960, 0);
    }
    if (fx === "⇥") {
      c.translate(960 * (1 - t), 0);
      c.scale(t, 1);
    }
    input(c, s.src);
    c.restore();
  } else input(c, s.src);
  if (s.pip) {
    c.save();
    c.translate([2, 5].includes(s.pip) ? 688 : 32, s.pip >= 4 ? 374 : 32);
    c.scale(0.25, 0.25);
    input(c, 1);
    c.restore();
  }
  const f = Math.max(0, Math.min(1, (now - s.fade) / (s.duration * 1000)));
  c.globalAlpha = s.ftb ? f : 1 - f;
  rect(c, "black");
  c.globalAlpha = 1;
  if (!s.out) draw(o, program);
  else if (s.out > 0) input(o, s.out);
  else {
    rect(o, "#15181d");
    for (let j = 0; j < 6; j++) {
      o.save();
      o.translate((j % 2) * 480, Math.floor(j / 2) * 180);
      o.scale(0.5, 1 / 3);
      if (j === 1) draw(o, program);
      else input(o, j ? j - 1 : s.prev);
      if (j >= 2) {
        const level = embedded(s, j - 1);
        rect(o, "#15171a", 896, 55, 32, 388);
        rect(o, "#51d69a", 900, 435 - 372 * level, 24, 372 * level);
      }
      rect(o, j === 1 ? "#bb3333" : "#222", 0, 470, 960, 70);
      label(
        o,
        ["PREVIEW", "PROGRAM", "HDMI 1", "HDMI 2", "HDMI 3", "HDMI 4"][j],
        480,
        521,
        41,
      );
      o.restore();
    }
  }
  const r = route(s, now);
  rect(a, "#050608");
  if (["AV mute", "Standby", "No projector power"].includes(r)) return;
  if (["Warming up", "No signal"].includes(r)) {
    rect(a, "#112547");
    label(a, r + "   ·   HDMI " + s.input);
    return;
  }
  if (!s.freeze)
    draw(hold.getContext("2d")!, r === "a" || r === "b" ? feeds[r] : output);
  a.save();
  a.translate(480, 270);
  a.scale(s.zoom / 100, s.zoom / 100);
  a.filter = s.focus === 100 ? "none" : "blur(" + (100 - s.focus) / 4 + "px)";
  if (s.keystone) {
    for (let y = 0; y < 540; y += 6) {
      const w = 960 - (s.keystone * (y - 270)) / 60;
      a.drawImage(hold, 0, y, 960, 6, -w / 2, y - 270, w, 6.5);
    }
  } else a.drawImage(hold, -480, -270);
  a.restore();
}
