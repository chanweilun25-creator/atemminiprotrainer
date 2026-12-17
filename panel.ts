import { power, type State } from "./model.ts";
export type Key = {
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  action: string;
  led: string;
};
export function keys(s: State) {
  let list: Key[] = [];
  const put = (
    x: number,
    y: number,
    text: string,
    action: string,
    lit = false,
    w = 26,
    h = 17,
    red = false,
  ) =>
    list.push({
      x,
      y,
      w,
      h,
      text,
      action,
      led: power(s) && lit ? (red ? "#ff3831" : "#f0fbff") : "",
    });
  for (let i = 0; i < 6; i++) {
    let x = i < 4 ? 51 + i * 77 : 51 + (i - 4) * 77,
      y = i < 4 ? 127 : 64,
      c = s.channels[i];
    const audio = (dx: number, dy: number, label: string, mode = label) =>
      put(x + dx, y + dy, label, i + ":" + mode, c.mode === mode, 26, 17, true);
    if (i < 4) {
      audio(0, 0, "AFV");
      audio(35, 0, "RESET");
      y += 26;
    }
    audio(0, 0, "ON");
    audio(35, 0, "OFF");
    audio(0, 26, "▲", "+");
    audio(35, 26, "−", "-");
    if (i < 4)
      put(
        x + 18,
        227,
        String(i + 1),
        "src" + (i + 1),
        s.src === i + 1,
        62,
        41,
        true,
      );
  }
  put(356, 215, "STILL", "src6", s.src === 6, 27, 18, true);
  put(356, 239, "BLACK", "src5", s.src === 5, 27, 18, true);
  ["◤", "◥", "ON", "◣", "◢", "OFF"].forEach((v, i) =>
    put(
      386 + (i % 3) * 35,
      64 + Math.floor(i / 3) * 26,
      v,
      "pip" + i,
      s.pip === i + 1 || (i === 2 && !!s.pip) || (i === 5 && !s.pip),
    ),
  );
  ["ON", "REC", "ON AIR", "OFF", "STOP", "OFF"].forEach((v, i) =>
    put(
      534 + (i % 3) * 35,
      64 + Math.floor(i / 3) * 26,
      v,
      ["Key", "Record", "Stream"][i % 3],
    ),
  );
  [0.5, 1, 1.5, 2].forEach((v, i) =>
    put(
      421 + (i % 2) * 35,
      153 + Math.floor(i / 2) * 26,
      v.toFixed(1),
      "dur" + v,
      v === s.duration,
    ),
  );
  ["↔", "↕", "➜", "⇥", "MIX", "DIP"].forEach((v, i) =>
    put(
      499 + (i % 2) * 35,
      127 + Math.floor(i / 2) * 26,
      v,
      "fx" + v,
      s.effect === v,
    ),
  );
  ["1", "2", "3", "4", "M/V", "PGM"].forEach((v, i) =>
    put(
      576 + (i % 2) * 35,
      127 + Math.floor(i / 2) * 26,
      v,
      "out" + [1, 2, 3, 4, -1, 0][i],
      s.out === [1, 2, 3, 4, -1, 0][i],
    ),
  );
  ["CUT", "AUTO", "FTB"].forEach((v, i) =>
    put(438 + i * 77, 227, v, v, [!s.auto, s.auto, s.ftb][i], 62, 41, i === 2),
  );
  return list;
}
export const info: Record<string, string> = {
  Key: "KEY enables or removes an upstream key, such as a green-screen composite. This exercise uses presentation sources.",
  Record:
    "REC / STOP controls recording to a compatible USB disk. No disk is connected in the ceremony kit.",
  Stream:
    "ON AIR starts a configured network stream. This kit uses a local projector only.",
};
export function press(s: State, k: string) {
  if (!power(s)) return "Connect the ATEM 12V supply and switch on its outlet.";
  if (info[k]) return info[k];
  if (k.startsWith("src")) {
    const n = +k.slice(3);
    if (n !== s.src) {
      s.prev = s.src;
      s.src = n;
      s.start = s.auto ? performance.now() : -5000;
      s.seen.push(s.auto ? "AUTO" : "CUT");
    }
  } else if (k.startsWith("out")) s.out = +k.slice(3);
  else if (k.startsWith("pip")) {
    const n = +k[3];
    s.pip = n === 5 ? 0 : n === 2 ? s.pip || 1 : n + 1;
  } else if (k.startsWith("dur")) s.duration = +k.slice(3);
  else if (k.startsWith("fx")) s.effect = k.slice(2);
  else if (k === "FTB") {
    s.ftb = !s.ftb;
    s.fade = performance.now();
  } else if (k.includes(":")) {
    const [n, v] = k.split(":"),
      c = s.channels[+n];
    if (v === "RESET") c.gain = 0;
    else if (v === "+" || v === "-")
      c.gain = Math.max(-60, Math.min(6, c.gain + (v === "+" ? 1 : -1)));
    else c.mode = v;
  } else s.auto = k === "AUTO";
  s.seen.push(k);
  return "";
}
export const legends: [number, number, string, number?][] = [
  [91, 32, "ATEM Mini Pro", 14],
  [574, 29, "Blackmagicdesign", 10],
  [68, 107, "MIC 1"],
  [145, 107, "MIC 2"],
  [421, 107, "PICTURE IN PICTURE"],
  [534, 107, "KEY"],
  [569, 107, "RECORD"],
  [604, 107, "STREAM"],
  [439, 196, "DURATION"],
  [516, 196, "EFFECT"],
  [594, 196, "VIDEO OUT"],
];
