export const cables = [
  ["HDMI", "HDMI", "HDMI"],
  ["USB-C adapter", "USB-C", "HDMI socket"],
  ["ATEM 12V", "AC", "DC"],
  ["Projector IEC", "AC", "IEC"],
  ["Windows AC", "AC", "Barrel"],
  ["Mac charger", "AC", "USB-C"],
  ["Stereo split", "Mini", "TS", "TS"],
  ["Ethernet", "RJ45", "RJ45"],
  ["USB-C data", "USB-C", "USB-C"],
];
export const names: Record<string, string> = {
  a: "Laptop A",
  b: "Laptop B",
  t: "ATEM Mini Pro",
  p: "Projector",
  s: "Power strip",
  m: "House MG06",
  v: "Big screen",
};
export const ids = ["a", "b"] as const;
export type Id = (typeof ids)[number];
export type Wire = { k: number; e: string[] };
export function laptop(mac: boolean, video: boolean) {
  return {
    mac,
    on: false,
    boot: 0,
    sleep: false,
    battery: 86,
    display: "Mirror",
    external: true,
    app: video ? "Clip" : "Slides",
    slide: 0,
    full: false,
    notes: false,
    dnd: false,
    notification: false,
    audio: "Headphones",
    vol: 75,
    playing: false,
    time: 0,
    file: "",
    pages: 1,
  };
}
export function blank(a = false, b = true) {
  return {
    a: laptop(a, false),
    b: laptop(b, true),
    w: [] as Wire[],
    master: false,
    outlets: [true, true, true, true, true, true],
    pj: false,
    ready: 0,
    input: 1,
    freeze: false,
    mute: false,
    focus: 100,
    zoom: 100,
    keystone: 0,
    level: 65,
    main: 70,
    src: 1,
    prev: 2,
    out: 0,
    auto: false,
    effect: "MIX",
    duration: 1,
    start: -5000,
    ftb: false,
    fade: -5000,
    pip: 0,
    still: 0,
    channels: Array.from({ length: 6 }, () => ({ mode: "OFF", gain: 0 })),
    seen: [] as string[],
  };
}
export type State = ReturnType<typeof blank>;
export function wire(k: number, ...e: string[]): Wire {
  return { k, e };
}
export function demo(a = false, b = true) {
  let s = blank(a, b);
  s.master = s.pj = true;
  s.w = [
    wire(2, "s1", "td"),
    wire(3, "s2", "pd"),
    wire(0, "to", "p1"),
    wire(6, "bh", "ml", "mr"),
  ];
  ids.forEach((i, j) => {
    const l = s[i];
    l.on = l.full = l.dnd = true;
    if (l.mac) s.w.push(wire(1, i + "u"));
    s.w.push(
      wire(0, i + (l.mac ? "x" : "o"), "t" + (j + 1)),
      wire(l.mac ? 5 : 4, "s" + (j + 3), i + "c"),
    );
  });
  return s;
}
export type Port = {
  id: string;
  label: string;
  type: string;
  x: number;
  y: number;
  z: number;
  face: "up" | "back" | "left" | "right";
};
export function ports(s: State) {
  let list: Port[] = [];
  function add(
    id: string,
    label: string,
    type: string,
    x: number,
    y = 0.22,
    z = -0.86,
    face: Port["face"] = "back",
  ) {
    list.push({ id, label, type, x, y, z, face });
  }
  [
    ["td", "POWER", "DC"],
    ["tn", "ATEM CONTROL", "RJ45"],
    ["tu", "USB OUT", "USB-C"],
    ["to", "HDMI OUT", "HDMI"],
    ...["4", "3", "2", "1"].map((n) => ["t" + n, "IN " + n, "HDMI"]),
    ["tm2", "MIC 2", "Mini"],
    ["tm1", "MIC 1", "Mini"],
  ].forEach(([id, l, t], j) =>
    add(
      id,
      l,
      t,
      [1.63, 1.29, 0.94, 0.57, 0.14, -0.29, -0.72, -1.15, -1.5, -1.74][j],
    ),
  );
  for (let j = 1; j <= 6; j++)
    add(
      "s" + j,
      "Outlet " + j,
      "AC",
      -0.96 + (j - 1) * 0.385,
      0.18,
      0.06,
      "up",
    );
  add("pd", "AC IN", "IEC", 1, 0.29, 0.87, "back");
  add("p1", "HDMI 1", "HDMI", 0.25, 0.32, 0.87);
  add("p2", "HDMI 2", "HDMI", -0.28, 0.32, 0.87);
  add("ml", "3/4 L", "TS", -0.31, 0.27, -0.59, "up");
  add("mr", "3/4 R", "TS", 0.31, 0.27, -0.59, "up");
  for (const i of ids) {
    const l = s[i],
      f = i === "a" ? "right" : "left",
      x = i === "a" ? 1.81 : -1.81;
    add(
      i + "c",
      l.mac ? "USB-C 1" : "Charging",
      l.mac ? "USB-C" : "Barrel",
      x,
      0.097,
      -0.76,
      f,
    );
    add(i + "h", "Headphones", "Mini", x, 0.097, 0.65, f);
    if (l.mac) {
      add(i + "u", "USB-C 2", "USB-C", x, 0.097, -0.17, f);
      if (s.w.some((w) => w.k === 1 && w.e[0]?.startsWith(i)))
        add(i + "x", "Adapter HDMI", "HDMI", x * 1.32, 0.12, 0.24, "up");
    } else add(i + "o", "HDMI OUT", "HDMI", x, 0.097, -0.16, f);
  }
  return list;
}
export const connected = (s: State, p: string) =>
  s.w.find((w) => w.e.includes(p));
export function unplug(s: State, p: string) {
  const w = connected(s, p);
  if (!w) return;
  if (w.k === 1) {
    const x = w.e[0][0] + "x";
    if (connected(s, x) !== w) unplug(s, x);
    s.w.splice(s.w.indexOf(w), 1);
  } else w.e[w.e.indexOf(p)] = "";
}
export function attach(s: State, k: number, p: string, index = -1, end = -1) {
  const port = ports(s).find((q) => q.id === p);
  if (!port) return "Port unavailable";
  if (connected(s, p)) return "Port occupied";
  const w =
    s.w[index] ??
    wire(k, ...cables[k].slice(1, k === 1 ? 2 : undefined).map(() => ""));
  const n = cables[k]
    .slice(1)
    .findIndex((t, j) => !w.e[j] && t === port.type && (end < 0 || j === end));
  if (n < 0) return "This end does not fit " + port.label;
  if (k === 1 && s.w.some((x) => x.k === 1 && x.e[0][0] === p[0]))
    return "One adapter per laptop";
  w.e[n] = p;
  if (index < 0) s.w.push(w);
  return "";
}
export function supply(s: State, p: string, k: number) {
  return (
    s.master &&
    s.w.some(
      (w) =>
        w.k === k && w.e[1] === p && s.outlets[Number(w.e[0]?.slice(1)) - 1],
    )
  );
}
export const charging = (s: State, i: Id) =>
  supply(s, i + "c", s[i].mac ? 5 : 4) || (s[i].mac && supply(s, i + "u", 5));
export function source(s: State, n: number) {
  const w = connected(s, "t" + n);
  if (!w) return;
  return ids.find((i) => w.e.includes(i + (s[i].mac ? "x" : "o")));
}
export const live = (s: State, i: Id) =>
  s[i].on &&
  s[i].boot <= performance.now() &&
  !s[i].sleep &&
  s[i].display !== "Internal";
export const videoOut = (s: State, n: number) =>
  n > 4 || !!ids.find((i) => source(s, n) === i && live(s, i));
export function sound(s: State, i: Id) {
  const w = connected(s, i + "h");
  return w?.k === 6 &&
    w.e.includes("ml") &&
    w.e.includes("mr") &&
    s[i].on &&
    s[i].boot <= performance.now() &&
    !s[i].sleep &&
    s[i].audio === "Headphones"
    ? (s.level * s.main * s[i].vol) / 1e6
    : 0;
}
export const power = (s: State) => supply(s, "td", 2);
export function route(s: State, now = performance.now()) {
  const w = connected(s, "p" + s.input),
    direct = ids.find(
      (i) => w?.e.includes(i + (s[i].mac ? "x" : "o")) && live(s, i),
    );
  if (!supply(s, "pd", 3)) return "No projector power";
  if (!s.pj) return "Standby";
  if (now < s.ready) return "Warming up";
  if (s.mute) return "AV mute";
  if (s.freeze) return "Frozen";
  if (direct) return direct;
  if (!power(s) || !w?.e.includes("to")) return "No signal";
  if (s.out === -1) return "Multiview";
  if (s.out) return videoOut(s, s.out) ? "Input " + s.out : "Empty input";
  return s.ftb
    ? "Fade to black"
    : s.src === 5
      ? "Black"
      : !videoOut(s, s.src)
        ? "Empty input"
        : "Programme";
}
export function visible(s: State, i: Id) {
  return (
    (!s.auto || performance.now() - s.start >= 1000 * s.duration) &&
    route(s) === "Programme" &&
    source(s, s.src) === i &&
    !s.pip &&
    s[i].full &&
    (s[i].display !== "Extend" || s[i].external) &&
    (!s[i].notification || s[i].dnd)
  );
}
export const faults = [
  "Unplug HDMI",
  "Outlet off",
  "Wrong projector input",
  "Multiview",
  "Fade to black",
  "Laptop asleep",
  "Internal display",
  "HDMI audio",
  "Frozen projector",
  "Mixer down",
];
export function fault(s: State, n: number) {
  const i = source(s, s.src) ?? "a";
  switch (n) {
    case 0:
      unplug(s, "to");
      break;
    case 1: {
      const w = connected(s, "pd");
      if (w?.e[0]) s.outlets[+w.e[0][1] - 1] = false;
      break;
    }
    case 2:
      s.input = s.input === 1 ? 2 : 1;
      break;
    case 3:
      s.out = -1;
      break;
    case 4:
      s.ftb = true;
      s.fade = -5000;
      break;
    case 5:
      s[i].sleep = true;
      break;
    case 6:
      s[i].display = "Internal";
      break;
    case 7:
      s.b.audio = "HDMI";
      break;
    case 8:
      s.freeze = true;
      break;
    case 9:
      s.level = 0;
  }
}

export function embedded(s: State, n: number) {
  const i = source(s, n),
    channel = s.channels[n - 1];
  if (!i || !live(s, i) || !s[i].playing || s[i].audio !== "HDMI" || !power(s))
    return 0;
  return channel.mode === "ON" || (channel.mode === "AFV" && s.src === n)
    ? Math.min(1, (s[i].vol / 100) * 10 ** (channel.gain / 20))
    : 0;
}
