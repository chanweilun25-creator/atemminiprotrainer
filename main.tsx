import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  AudioLines,
  Volume2,
  VolumeX,
  Maximize2,
  RotateCcw,
  X,
  Plug,
  BookOpen,
  Cable,
  ArrowLeft,
  ArrowRight,
  Monitor,
  ScanSearch,
  Waypoints,
  Power,
  Settings2,
  Undo2,
  Trash2,
  Move,
  Play,
  Pause,
  Check,
  ChevronDown,
  Info,
  Projector,
} from "lucide-react";
import {
  blank,
  demo,
  ids,
  ports,
  names,
  cables,
  connected,
  attach,
  unplug,
  charging,
  supply,
  power,
  embedded,
  route,
  live,
  source,
  sound,
  fault,
  faults,
  type State,
  type Id,
  type Wire,
} from "./model";
import { Scene, home, colors } from "./Scene";
import { Inspect, thumbnails } from "./Connectors";
import { keys, legends, press } from "./panel";
import {
  frame,
  rewind,
  audience,
  monitors,
  feeds,
  titles,
  duration,
  loadFile,
  isMovie,
  enable,
  playMedia,
} from "./media";
import { lessons, fixture } from "./training";
import "./style.css";
const views: Record<string, string> = {
  w: "Workbench",
  t: "ATEM",
  r: "Rear ports",
  a: "Laptop A",
  b: "Laptop B",
  p: "Projector",
  s: "Power",
  m: "Audio",
  v: "Audience",
};
let s = demo(),
  audible = true,
  version = 0,
  history: Wire[][] = [],
  kit = [false, true],
  score = 100,
  infractions: string[] = [],
  badSince = 0,
  lastBad = "",
  current = -2,
  finished = false,
  activeCue = 0;
const pics = thumbnails();
function save() {
  history.push(structuredClone(s.w));
  if (history.length > 40) history.shift();
}
function Preview({ el }: { el: HTMLCanvasElement }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const id = setInterval(
      () => ref.current?.getContext("2d")?.drawImage(el, 0, 0),
      55,
    );
    return () => clearInterval(id);
  }, [el]);
  return <canvas ref={ref} width="960" height="540" />;
}
function Slider({ name, value, change, min = 0, max = 100 }: any) {
  return (
    <label className="slider">
      {name}
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => change(+e.target.value)}
      />
      <b>{value}</b>
    </label>
  );
}
function Panel({ hit }: { hit: (k: string) => void }) {
  return (
    <div className="panel">
      {legends.map(([x, y, t, f], j) => (
        <span
          key={j}
          style={{
            left: x / 6.6 + "%",
            top: y / 2.9 + "%",
            fontSize: (f || 7) / 6.6 + "cqw",
          }}
        >
          {t}
        </span>
      ))}
      {keys(s).map(({ x, y, w, h, text, action, led }, j) => (
        <button
          key={j}
          title={action}
          data-key={action}
          className={h > 20 || action.startsWith("src") ? "pale" : ""}
          style={{
            left: x / 6.6 + "%",
            top: y / 2.9 + "%",
            width: w / 6.6 + "%",
            height: h / 2.9 + "%",
            borderColor: led,
            boxShadow: led ? "0 0 9px " + led : "",
            background: h > 20 || action.startsWith("src") ? led : "",
            fontSize: (h > 20 ? 12 : 6.8) / 6.6 + "cqw",
            color: h < 20 && !action.startsWith("src") ? led : "",
          }}
          onClick={() => hit(action)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
const Bench = React.memo(Scene, (a, b) =>
  ["version", "layout", "view", "reset", "trace", "wire", "kind", "end"].every(
    (k) => a[k] === b[k],
  ),
);
function App() {
  const [, redraw] = useState(0),
    [view, setView] = useState("w"),
    [reset, reframe] = useState(0),
    [modal, show] = useState(""),
    [message, msg] = useState(""),
    [layout, arrange] = useState(home),
    [kind, choose] = useState(-1),
    [wire, pick] = useState(-1),
    [end, setEnd] = useState(-1),
    [trace, setTrace] = useState(false),
    [step, next] = useState(0),
    [hint, reveal] = useState(false),
    [completed, mark] = useState<string[]>(() => {
      try {
        return JSON.parse(localStorage.atemLessons || "[]");
      } catch {
        return [];
      }
    }),
    [problem, assign] = useState(0);
  const timer = useRef(0),
    drag = useRef(""),
    mode = lessons[current],
    task = mode?.steps[step],
    pass = task?.[1](s),
    r = route(s),
    device = view === "r" ? "t" : view,
    ps = ports(s),
    selected = s.w[wire],
    l = s[device as Id];
  function toast(t: string) {
    msg(t);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => msg(""), 4300);
  }
  function update() {
    if (!supply(s, "pd", 3)) {
      s.pj = false;
      s.freeze = s.mute = false;
    }
    for (const i of ids) if (!s[i].on || s[i].sleep) s[i].playing = false;
    version++;
    redraw((n) => n + 1);
  }
  useEffect(() => {
    let last = performance.now(),
      refresh = 0,
      raf = 0;
    function animate(now: number) {
      raf = requestAnimationFrame(animate);
      if (now - last < 32) return;
      const dt = (now - last) / 1000;
      last = now;
      for (const i of ids) {
        let l = s[i];
        if (l.on || charging(s, i)) {
          l.battery = Math.min(
            100,
            Math.max(0, l.battery + dt * (charging(s, i) ? 0.3 : -0.028)),
          );
          if (!l.battery && l.on) {
            l.on = l.playing = false;
            update();
          }
        }
        if (l.playing && l.app === "Clip") {
          l.time = Math.min(30, l.time + dt);
          if (l.time >= duration(l) - 0.04) {
            l.playing = false;
            update();
          }
        }
      }
      frame(s, now, audible);
      if (current === 14 && !finished) {
        const status = route(s),
          i = source(s, s.src),
          l = i && s[i];
        const bad =
          status === "Fade to black" && activeCue !== 9
            ? "Early blackout"
            : !["Programme", "Fade to black"].includes(status)
              ? status
              : s.pip
                ? "Unwanted overlay"
                : l &&
                    (!l.full ||
                      l.app === "Desktop" ||
                      (l.display === "Extend" && !l.external) ||
                      (l.notification && !l.dnd))
                  ? "Desktop or notification"
                  : s.b.playing && !sound(s, "b")
                    ? "Silent clip"
                    : s.b.playing && i !== "b"
                      ? "Off-air audio"
                      : i === "b" && activeCue < 5
                        ? "Early film"
                        : "";
        if (bad !== lastBad) {
          lastBad = bad;
          badSince = now;
        }
        if (bad && now - badSince > 650) {
          score = Math.max(0, score - 5);
          infractions.push(bad);
          badSince = Infinity;
        }
      }
      if (now - refresh > 350) {
        redraw((n) => n + 1);
        refresh = now;
      }
    }
    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, []);
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        show("");
        clear();
      }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);
  function clear() {
    choose(-1);
    pick(-1);
    setEnd(-1);
  }
  function select(v: string) {
    setView(v);
    reframe((n) => n + 1);
    show("");
  }
  function start(n: number) {
    finished = false;
    activeCue = 0;
    current = n;
    let p = Math.floor(Math.random() * faults.length);
    assign(p);
    s = n === -2 ? demo(kit[0], kit[1]) : fixture(n, kit[0], kit[1], p);
    history = [];
    score = 100;
    infractions = [];
    lastBad = "";
    clear();
    setTrace(false);
    select("w");
    next(0);
    reveal(false);
    arrange(home);
    msg("");
    update();
  }
  function cable(k: number, index = -1) {
    if (index < 0) {
      const loose = s.w.findIndex((w) => w.k === k && w.e.includes(""));
      if (loose >= 0) index = loose;
    }
    choose(k);
    pick(index);
    setEnd(-1);
    show("");
    if (view === "w" || view === "v")
      select(
        [2, 3, 4, 5].includes(k)
          ? "s"
          : k === 1
            ? s.a.mac
              ? "a"
              : "b"
            : k === 6
              ? "b"
              : "r",
      );
  }
  const selectedKind = kind,
    selectedIndex = wire;
  const draggedCable = useRef(-1);
  function hit(id: string) {
    const dragged = draggedCable.current;
    draggedCable.current = -1;
    const kind = dragged < 0 ? selectedKind : dragged;
    const wire =
      dragged < 0
        ? selectedIndex
        : s.w.findIndex((w) => w.k === dragged && w.e.includes(""));
    if (dragged >= 0 && connected(s, id)) {
      toast("Choose a free socket.");
      return;
    }
    drag.current = "";
    const existing = connected(s, id);
    if (existing) {
      if (kind >= 0 && existing !== selected) {
        toast("Occupied. Finish or cancel the selected cable first.");
        return;
      }
      save();
      const j = s.w.indexOf(existing);
      unplug(s, id);
      if (existing.k !== 1) cable(existing.k, j);
      else clear();
      update();
      return;
    }
    if (kind < 0) {
      toast("Choose a cable below, then select the socket.");
      return;
    }
    save();
    let error = attach(s, kind, id, wire, dragged >= 0 ? -1 : end);
    if (error) {
      history.pop();
      toast(error);
      return;
    }
    const index = wire < 0 ? s.w.length - 1 : wire,
      w = s.w[index];
    if (kind === 1 || w.e.every(Boolean)) {
      clear();
      toast(
        kind === 1
          ? "Adapter ready. Connect HDMI to its socket."
          : "Cable connected",
      );
    } else {
      choose(kind);
      pick(index);
      setEnd(-1);
    }
    update();
  }
  function key(k: string) {
    const t = press(s, k);
    if (t) toast(t);
    else if (k.includes(":"))
      toast(
        (+k[0] > 3 ? "MIC " + (+k[0] - 3) : "HDMI " + (+k[0] + 1)) +
          "   ·   " +
          s.channels[+k[0]].mode +
          "   ·   " +
          s.channels[+k[0]].gain +
          " dB",
      );
    update();
  }
  function toggle(j: number) {
    if (!j) s.master = !s.master;
    else s.outlets[j - 1] = !s.outlets[j - 1];
    update();
  }
  function movePlug(from: string, to: string) {
    drag.current = "";
    if (from === to) return;
    const w = connected(s, from);
    if (!w || connected(s, to)) return toast("Choose a free socket.");
    const port = ports(s).find((p) => p.id === to),
      n = w.e.indexOf(from);
    if (!port || port.type !== cables[w.k][n + 1])
      return toast("This plug does not fit.");
    if (w.k === 1 && from[0] !== to[0])
      return toast("Unplug the adapter first to move it between laptops.");
    save();
    w.e[n] = to;
    clear();
    update();
  }
  function remove(j: number) {
    save();
    const w = s.w[j];
    if (w.k === 1) unplug(s, w.e[0]);
    else s.w.splice(j, 1);
    clear();
    update();
  }
  function undo() {
    if (history.length) s.w = history.pop()!;
    clear();
    update();
  }
  function check() {
    if (!pass) {
      reveal(true);
      return;
    }
    if (step + 1 === mode.steps.length) {
      finished = true;
      const done = [...new Set([...completed, mode.name])];
      mark(done);
      try {
        localStorage.atemLessons = JSON.stringify(done);
      } catch {}
      show("Complete");
    } else {
      activeCue = step + 1;
      next(step + 1);
      reveal(false);
    }
  }
  function project() {
    if (!supply(s, "pd", 3))
      return toast("Check projector IEC and the extension strip.");
    s.pj = !s.pj;
    s.ready = performance.now() + 2200;
    s.freeze = s.mute = false;
    update();
  }
  function laptop(i: Id) {
    const l = s[i],
      movie = isMovie(l),
      len = l.app === "Slides" ? titles.length : l.pages;
    function playback() {
      enable();
      if (l.time >= duration(l) - 0.1) l.time = 0;
      l.playing = !l.playing;
      if (l.playing)
        playMedia(l)?.catch(() => {
          l.playing = false;
          toast("Playback unavailable for this file.");
        });
      update();
    }
    function change(app: string) {
      rewind(l);
      l.app = app;
      l.slide = 0;
      l.full = true;
      l.playing = false;
      update();
    }
    return (
      <>
        <div className="row">
          <button
            className={l.on ? "active" : ""}
            onClick={() => {
              if (!l.battery && !charging(s, i))
                return toast("Connect the charger.");
              l.on = !l.on;
              l.boot = l.on ? performance.now() + 1400 : 0;
              l.sleep = false;
              update();
            }}
          >
            <Power />
            {l.on ? "Shut down" : "Start up"}
          </button>
          {l.on && (
            <button
              onClick={() => {
                l.sleep = !l.sleep;
                update();
              }}
            >
              {l.sleep ? "Wake" : "Sleep"}
            </button>
          )}
          <small>
            {Math.round(l.battery)}% {charging(s, i) ? "⚡" : "battery"}
          </small>
        </div>
        {l.on && !l.sleep && l.boot <= performance.now() && (
          <>
            <h4>Content</h4>
            <div className="row">
              {["Slides", "Clip", "Desktop", ...(l.file ? ["Import"] : [])].map(
                (v) => (
                  <button
                    key={v}
                    className={v === l.app ? "active" : ""}
                    onClick={() => change(v)}
                  >
                    {v}
                  </button>
                ),
              )}
            </div>
            {l.app === "Import" && <p>{l.file}</p>}
            {movie ? (
              <div className="row">
                <button className="primary" onClick={playback}>
                  {l.playing ? <Pause /> : <Play />}
                  {l.playing ? "Pause" : "Play"}
                </button>
                <button
                  onClick={() => {
                    rewind(l);
                    update();
                  }}
                >
                  Rewind
                </button>
                <small>
                  {l.time.toFixed(1)} / {duration(l).toFixed()}s
                </small>
              </div>
            ) : (
              l.app !== "Desktop" && (
                <div className="row">
                  <button
                    disabled={!l.slide}
                    onClick={() => {
                      l.slide--;
                      update();
                    }}
                  >
                    <ArrowLeft />
                  </button>
                  <b>
                    {l.app === "Slides"
                      ? titles[l.slide]
                      : l.slide + 1 + " / " + len}
                  </b>
                  <button
                    disabled={l.slide >= len - 1}
                    onClick={() => {
                      l.slide++;
                      update();
                    }}
                  >
                    Next <ArrowRight />
                  </button>
                </div>
              )
            )}
            <div className="row">
              {l.app !== "Desktop" && (
                <button
                  className={l.full ? "active" : ""}
                  onClick={() => {
                    l.full = !l.full;
                    update();
                  }}
                >
                  {l.full ? "Exit full screen" : "Present"}
                </button>
              )}
              <label className="btn">
                Import file
                <input
                  hidden
                  type="file"
                  accept="application/pdf,image/*,video/*"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f)
                      try {
                        const result = await loadFile(f);
                        Object.assign(l, result);
                        change("Import");
                      } catch {
                        toast(
                          "Could not open file. Try an unprotected PDF, image or MP4.",
                        );
                      }
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
            <h4>{l.mac ? "Displays" : "Project · Windows + P"}</h4>
            <div className="row">
              <select
                value={l.display}
                onChange={(e) => {
                  l.display = e.target.value;
                  update();
                }}
              >
                {["Mirror", "Extend", "Internal", "External"].map((v) => (
                  <option key={v} value={v}>
                    {v === "Mirror" && !l.mac ? "Duplicate / Mirror" : v}
                  </option>
                ))}
              </select>
              {l.display === "Extend" && (
                <button
                  onClick={() => {
                    l.external = !l.external;
                    update();
                  }}
                >
                  Show on {l.external ? "external" : "laptop"}
                </button>
              )}
            </div>
            <div className="row">
              <button
                className={l.notes ? "active" : ""}
                onClick={() => {
                  l.notes = !l.notes;
                  update();
                }}
              >
                Presenter notes
              </button>
              <button
                className={l.dnd ? "active" : ""}
                onClick={() => {
                  l.dnd = !l.dnd;
                  update();
                }}
              >
                Do not disturb
              </button>
            </div>
            <button
              onClick={() => {
                l.notification = !l.notification;
                update();
              }}
            >
              {l.notification ? "Dismiss message" : "Test notification"}
            </button>
            <h4>Sound output</h4>
            <div className="row">
              {["Headphones", "HDMI"].map((v) => (
                <button
                  key={v}
                  className={v === l.audio ? "active" : ""}
                  onClick={() => {
                    l.audio = v;
                    update();
                  }}
                >
                  {v}
                </button>
              ))}
            </div>
            <Slider
              name="Volume"
              value={l.vol}
              change={(n: number) => {
                l.vol = n;
                update();
              }}
            />
          </>
        )}
      </>
    );
  }
  function portRows(d: string) {
    return (
      <>
        {ps
          .filter((p) => p.id[0] === d)
          .map((p) => {
            const w = connected(s, p.id),
              fit =
                kind >= 0 &&
                cables[kind]
                  .slice(1)
                  .some(
                    (t, j) =>
                      t === p.type && !selected?.e[j] && (end < 0 || end === j),
                  );
            return (
              <button
                key={p.id}
                data-port={p.id}
                draggable={!!w}
                onDragEnd={() => (drag.current = "")}
                onDragStart={(e) => {
                  drag.current = p.id;
                  e.dataTransfer.setData("text/plain", p.id);
                }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (!drag.current) hit(p.id);
                  else movePlug(drag.current, p.id);
                }}
                className={"port " + (w ? "used" : fit ? "fit" : "")}
                onClick={() => hit(p.id)}
              >
                <i style={{ background: w ? colors[w.k] : "" }} />
                {p.label}
                <small>{w ? cables[w.k][0] + " ×" : p.type}</small>
              </button>
            );
          })}
      </>
    );
  }
  const state = (
    <div className="devices">
      {["t", "a", "b", "p", "s", "m"].map((d) => (
        <button key={d} onClick={() => select(d)}>
          <i
            className={
              (
                d === "t"
                  ? power(s)
                  : d === "p"
                    ? s.pj
                    : d === "s"
                      ? s.master
                      : d === "m"
                        ? true
                        : s[d as Id].on
              )
                ? "green"
                : ""
            }
          />
          {names[d]}
          <small>
            {d === "a" || d === "b"
              ? s[d].mac
                ? "Mac"
                : "Windows"
              : d === "t"
                ? power(s)
                  ? s.src === 5
                    ? "BLACK"
                    : s.src === 6
                      ? "STILL"
                      : "IN " + s.src
                  : "Off"
                : d === "p"
                  ? "HDMI " + s.input
                  : d === "s"
                    ? s.master
                      ? "On"
                      : "Off"
                    : "PA"}
          </small>
        </button>
      ))}
    </div>
  );
  function controls() {
    switch (device) {
      case "a":
      case "b":
        return (
          <>
            <button className="wide" onClick={() => show("Desktop")}>
              <Monitor /> Open {l.mac ? "Mac" : "Windows"} desktop
            </button>
            {laptop(device)}
          </>
        );
      case "t":
        return (
          <>
            <button className="primary wide" onClick={() => show("Switcher")}>
              Open control panel <Maximize2 />
            </button>
            <div className="row">
              {[1, 2, 3, 4].map((n) => (
                <button
                  key={n}
                  className={s.src === n && power(s) ? "live" : ""}
                  onClick={() => key("src" + n)}
                >
                  {n}
                </button>
              ))}
              {["CUT", "AUTO", "FTB"].map((v) => (
                <button
                  key={v}
                  className={
                    power(s) &&
                    (v === "CUT" ? !s.auto : v === "AUTO" ? s.auto : s.ftb)
                      ? "active"
                      : ""
                  }
                  onClick={() => key(v)}
                >
                  {v}
                </button>
              ))}
            </div>
            <select
              value={s.still}
              onChange={(e) => {
                s.still = +e.target.value;
                update();
              }}
            >
              {titles.map((t, j) => (
                <option key={j} value={j}>
                  Still · {t}
                </option>
              ))}
            </select>
          </>
        );
      case "s":
        return (
          <>
            <button
              className={s.master ? "active wide" : "wide"}
              onClick={() => toggle(0)}
            >
              <Power />
              Master {s.master ? "on" : "off"}
            </button>
            <div className="row">
              {s.outlets.map((v, j) => (
                <button
                  key={j}
                  className={v ? "active" : ""}
                  onClick={() => toggle(j + 1)}
                >
                  {j + 1}
                </button>
              ))}
            </div>
          </>
        );
      case "p":
        return (
          <>
            <h4>Projector remote</h4>
            <div className="row">
              <button className={s.pj ? "active" : ""} onClick={project}>
                <Power />
                {s.pj ? "Standby" : "Power on"}
              </button>
              {[1, 2].map((n) => (
                <button
                  className={s.input === n ? "active" : ""}
                  key={n}
                  onClick={() => {
                    s.input = n;
                    update();
                  }}
                >
                  HDMI {n}
                </button>
              ))}
            </div>
            <div className="row">
              <button
                className={s.mute ? "active" : ""}
                onClick={() => {
                  s.mute = !s.mute;
                  update();
                }}
              >
                AV mute
              </button>
              <button
                className={s.freeze ? "active" : ""}
                onClick={() => {
                  s.freeze = !s.freeze;
                  update();
                }}
              >
                Freeze
              </button>
            </div>
            {(["focus", "zoom", "keystone"] as const).map((k) => (
              <Slider
                key={k}
                name={k}
                value={s[k]}
                min={k === "zoom" ? 60 : k === "keystone" ? -40 : 0}
                max={k === "zoom" ? 130 : k === "keystone" ? 40 : 100}
                change={(v: number) => {
                  s[k] = v;
                  update();
                }}
              />
            ))}
          </>
        );
      case "m":
        return (
          <>
            <p>
              House speakers are patched. Use a stereo split from the playback
              laptop.
            </p>
            <Slider
              name="Level 3/4"
              value={s.level}
              change={(v: number) => {
                s.level = v;
                update();
              }}
            />
            <Slider
              name="Stereo"
              value={s.main}
              change={(v: number) => {
                s.main = v;
                update();
              }}
            />
            <meter
              max={1}
              value={ids.reduce(
                (n, i) => n + (s[i].playing ? sound(s, i) : 0),
                0,
              )}
            />
          </>
        );
      default:
        return state;
    }
  }
  const labels = (w: Wire) =>
    w.e
      .map((id, j) =>
        id
          ? names[id[0]] + " · " + ps.find((p) => p.id === id)?.label
          : "Loose " + cables[w.k][j + 1],
      )
      .join(" → ");
  function diagnose() {
    let i = source(s, s.out > 0 ? s.out : s.src);
    return (
      <>
        <h3>Why no picture?</h3>
        <p>
          {!supply(s, "pd", 3)
            ? "Check the IEC cable, outlet and master switch."
            : !s.pj
              ? "Start the projector."
              : s.mute || s.freeze
                ? "Release AV mute or Freeze on the projector."
                : r === "a" || r === "b"
                  ? "Direct laptop feed bypasses the ATEM."
                  : !power(s)
                    ? "Check ATEM power."
                    : !connected(s, "to")?.e.includes("p" + s.input)
                      ? "Match the projector input to HDMI OUT."
                      : s.out
                        ? "Select PGM in VIDEO OUT for the switched programme."
                        : s.ftb || s.src === 5
                          ? "Release FTB and select a source."
                          : s.src === 6
                            ? "Still image selected."
                            : !i
                              ? "No source connected to this input."
                              : !live(s, i)
                                ? "Start or wake the laptop and enable external video."
                                : "Signal present. Check presentation, display placement and projector focus."}
        </p>
        <h3>Why no sound?</h3>
        <p>
          {!audible
            ? "Enable the browser monitor in the top bar."
            : ids.some((id) => sound(s, id) && s[id].playing)
              ? "PA signal routed. Check the clip’s own soundtrack."
              : !ids.some((id) => s[id].playing)
                ? "Start playback. Switching video does not start the player."
                : "Check Headphones output, split cable to 3/4 L and R, laptop volume and MG06 levels."}
        </p>
      </>
    );
  }
  const head = mode?.name ?? (current === -2 ? "Demo" : "Free practice");
  const inactive = view === "w" || view === "v";
  return (
    <div
      className="app"
      onPointerDown={() => {
        if (audible) enable();
      }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        if (drag.current) {
          const id = drag.current;
          drag.current = "";
          if (!(e.target as HTMLElement).closest("[data-port]")) hit(id);
        }
      }}
    >
      <header>
        <div className="logo">
          <AudioLines /> Signal Lab
        </div>
        <strong>ATEM Mini Pro</strong>
        <div className="spacer" />
        <button
          className={current === -2 ? "active" : ""}
          onClick={() => start(-2)}
        >
          Demo
        </button>
        <button
          className={current === -1 ? "active" : ""}
          onClick={() => start(-1)}
        >
          Free practice
        </button>
        <button
          className={mode ? "active" : ""}
          onClick={() => show("Lessons")}
        >
          <BookOpen /> Lessons <ChevronDown />
        </button>
        <button
          title="Choose laptops and inject faults"
          onClick={() => show("Setup")}
        >
          <Settings2 /> Setup
        </button>
        <button
          title="Monitor sound"
          onClick={() => {
            audible = !audible;
            if (audible) enable();
            update();
          }}
        >
          {audible ? <Volume2 /> : <VolumeX />}
        </button>
        <button title="Restart mode" onClick={() => start(current)}>
          <RotateCcw />
        </button>
      </header>
      <main>
        <section className="work">
          <nav>
            {Object.entries(views).map(([k, v]) => (
              <button
                key={k}
                className={view === k ? "active" : ""}
                onClick={() => select(k)}
              >
                {v}
              </button>
            ))}
          </nav>
          <div className="scene">
            <Bench
              {...{
                s,
                layout,
                view,
                reset,
                select,
                hit,
                drop: (id: string) =>
                  drag.current ? movePlug(drag.current, id) : hit(id),
                project,
                update,
                press: key,
                toggle,
                trace,
                version,
                kind,
                wire,
                end,
              }}
            />
            <div className="sceneTop">
              <span>
                <i className={power(s) ? "green" : ""} />
                {power(s) ? "ATEM ON" : "ATEM OFF"}
              </span>
              <button onClick={() => show("Move")}>
                <Move /> Move
              </button>
            </div>
            <div className="sceneBottom">
              <button
                onClick={() => {
                  setTrace(!trace);
                  if (!trace) show("Signal path");
                }}
                className={trace ? "active" : ""}
              >
                <Waypoints /> Trace signal
              </button>
              <button onClick={() => show("Diagnostics")}>
                <ScanSearch /> Diagnose
              </button>
              <span className="spacer" />
              <small>Drag to orbit · Right-drag to pan · Scroll to zoom</small>
            </div>
            {trace && (
              <div className="tracing" onClick={() => show("Signal path")}>
                ● {source(s, s.src)?.toUpperCase() || "—"} → ATEM → HDMI{" "}
                {s.input} → {r}
              </div>
            )}
          </div>
          <div className="tray">
            <div className="row">
              <h3>
                <Cable /> Cable tray
              </h3>
              <button
                onClick={() => {
                  let n = kind < 0 ? 0 : kind;
                  choose(n);
                  s.seen.push("inspect" + n);
                  show("Inspect");
                }}
              >
                Inspect
              </button>
              <button onClick={() => show("Cables")}>
                Manage · {s.w.length}
              </button>
              <button disabled={!history.length} onClick={undo}>
                <Undo2 /> Undo
              </button>
              <div className="spacer" />
              {kind >= 0 ? (
                <button className="active" onClick={clear}>
                  Cancel <X />
                </button>
              ) : (
                <small>Select a cable to begin</small>
              )}
            </div>
            <div className="cables">
              {cables.map(([name], j) => (
                <button
                  draggable
                  onDragEnd={() => (draggedCable.current = -1)}
                  key={name}
                  className={kind === j ? "chosen" : ""}
                  onClick={() => cable(j)}
                  onDragStart={(e) => {
                    drag.current = "";
                    e.dataTransfer.setData("text/plain", name);
                    draggedCable.current = j;
                  }}
                >
                  <img draggable={false} src={pics[j]} />
                  {name}
                </button>
              ))}
            </div>
          </div>
        </section>
        <aside>
          <div className="aud">
            <h4>
              <i className={r === "Programme" ? "green" : ""} /> Audience view{" "}
              <span className="spacer" />
              <button onClick={() => show("Audience")}>
                <Maximize2 />
              </button>
            </h4>
            <button className="preview" onClick={() => show("Audience")}>
              <Preview el={audience} />
            </button>
            <div className="row">
              <small>
                <Projector /> HDMI {s.input}
              </small>
              <span className="spacer" />
              <b>{r === "a" || r === "b" ? "Direct " + r.toUpperCase() : r}</b>
            </div>
          </div>
          <div className="scroll" key={view}>
            {task && (
              <article>
                <h4>
                  {current === 14 ? "Cue" : "Step"} {step + 1} /{" "}
                  {mode.steps.length}{" "}
                  {current === 14 ? " · " + score + " pts" : ""}
                </h4>
                <b>{head}</b>
                <p>{task[0]}</p>
                {hint && <p>{task[2]}</p>}
                <div className="row">
                  <button className={pass ? "primary" : ""} onClick={check}>
                    {pass ? (
                      <>
                        <Check />{" "}
                        {step + 1 === mode.steps.length
                          ? "Finish"
                          : "Next step"}
                      </>
                    ) : (
                      "Check step"
                    )}
                  </button>
                  <button onClick={() => reveal(!hint)}>Hint</button>
                </div>
              </article>
            )}
            {kind >= 0 && (
              <article>
                <b>{cables[kind][0]}</b>
                <p>
                  {kind === 1
                    ? "Select a Mac USB-C socket."
                    : "Choose an end or tap a matching port. Switch views to reach the next socket."}
                </p>
                <div className="row">
                  {cables[kind].slice(1).map((v, j) =>
                    v === "HDMI socket" ? null : (
                      <button
                        key={j}
                        disabled={!!selected?.e[j]}
                        className={end === j ? "active" : ""}
                        onClick={() => setEnd(end === j ? -1 : j)}
                      >
                        {v}
                        {selected?.e[j] ? " ✓" : ""}
                      </button>
                    ),
                  )}
                </div>
              </article>
            )}
            <h3>
              {inactive ? head : names[device]}
              <div className="spacer" />
              {!inactive && (
                <button onClick={() => select("w")}>
                  <X />
                </button>
              )}
            </h3>
            {inactive && (
              <p>
                {current === -2
                  ? "The desk is ready. Open the ATEM or select a laptop to rehearse."
                  : current === -1
                    ? "Start with the power strip and connect your devices."
                    : "Select equipment to begin."}
              </p>
            )}
            {!inactive && (kind >= 0 || view === "r") && portRows(device)}
            {controls()}
            {!inactive && kind < 0 && view !== "r" && (
              <>
                <h4>Ports · Tap to unplug</h4>
                {portRows(device)}
              </>
            )}
            {inactive && (
              <button className="wide" onClick={() => show("Switcher")}>
                <Monitor /> Open control panel
              </button>
            )}
          </div>
        </aside>
      </main>
      {modal && (
        <div
          className="shade"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) show("");
          }}
        >
          <section className={"dialog " + modal.toLowerCase()}>
            <h2>
              {modal}
              <span className="spacer" />
              <button onClick={() => show("")}>
                <X />
              </button>
            </h2>
            {modal === "Audience" && <Preview el={audience} />}
            {modal === "Switcher" && (
              <>
                <div className="switchfeed">
                  <Preview el={audience} />
                  <div>
                    <h4>Audience · {r}</h4>
                    <p>
                      {power(s)
                        ? "Input " +
                          (s.src === 5
                            ? "BLACK"
                            : s.src === 6
                              ? "STILL"
                              : s.src) +
                          " • " +
                          (s.auto ? s.effect + " " + s.duration + "s" : "Cut")
                        : "No power"}
                    </p>
                    <small>
                      Choose CUT or AUTO, then a source. VIDEO OUT controls the
                      projector feed.
                    </small>
                  </div>
                </div>
                <Panel hit={key} />
                <div className="row audioBank">
                  {s.channels.map((c, j) => (
                    <small key={j}>
                      {j < 4 ? "HDMI " + (j + 1) : "MIC " + (j - 3)} · {c.mode}{" "}
                      · {c.gain} dB{" "}
                      {j < 4 && <meter max={1} value={embedded(s, j + 1)} />}
                    </small>
                  ))}
                </div>
              </>
            )}
            {modal === "Desktop" && (
              <div className="desk">
                <div>
                  <h4>
                    {names[device]} · {l.mac ? "macOS" : "Windows"}
                  </h4>
                  <Preview el={monitors[device as Id]} />
                  <h4>External display</h4>
                  <Preview el={feeds[device as Id]} />
                </div>
                <div>{laptop(device as Id)}</div>
              </div>
            )}
            {modal === "Setup" && (
              <>
                <h3>Laptop configuration</h3>
                <p>
                  Applying a kit restarts the current exercise. The two platform
                  lessons use their required laptop.
                </p>
                {ids.map((i, j) => (
                  <div className="row" key={i}>
                    <b>{names[i]}</b>
                    {["Windows", "Mac"].map((v, n) => (
                      <button
                        key={n}
                        className={kit[j] === !!n ? "active" : ""}
                        onClick={() => {
                          kit[j] = !!n;
                          update();
                        }}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                ))}
                <button className="primary" onClick={() => start(current)}>
                  Apply and restart
                </button>
                <h3>Instructor · inject fault</h3>
                <div className="grid">
                  {faults.map((f, j) => (
                    <button
                      key={f}
                      onClick={() => {
                        save();
                        fault(s, j);
                        clear();
                        show("");
                        update();
                      }}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </>
            )}
            {modal === "Lessons" && (
              <>
                {lessons.map((m, j) => (
                  <button key={j} className="lesson" onClick={() => start(j)}>
                    <small>{String(j + 1).padStart(2, "0")}</small> {m.name}
                    <div className="spacer" />
                    {completed.includes(m.name) ? <Check /> : <ArrowRight />}
                  </button>
                ))}
              </>
            )}
            {modal === "Complete" && (
              <>
                <h3>{head} complete</h3>
                {current === 14 && (
                  <p>
                    Score {score} / 100 ·{" "}
                    {infractions.join(", ") || "Clean presentation"}
                  </p>
                )}
                {current === 13 && <p>Fault resolved · {faults[problem]}</p>}
                <button onClick={() => start(current)}>Try again</button>
                <button
                  className="primary"
                  onClick={() =>
                    current === 14 ? show("Lessons") : start(current + 1)
                  }
                >
                  {current === 14 ? "Lessons" : "Next lesson"}
                </button>
              </>
            )}
            {modal === "Move" && (
              <>
                {Object.keys(layout)
                  .filter((i) => i !== "v")
                  .map((i) => (
                    <div className="row" key={i}>
                      <b>{names[i]}</b>
                      <div className="spacer" />
                      {["←", "↑", "↓", "→"].map((v, j) => (
                        <button
                          key={v}
                          onClick={() => {
                            const [x, y, z] = layout[i];
                            arrange({
                              ...layout,
                              [i]: [
                                Math.min(
                                  5,
                                  Math.max(-5, x + [-0.25, 0, 0, 0.25][j]),
                                ),
                                y,
                                Math.min(
                                  2.5,
                                  Math.max(-2.4, z + [0, -0.25, 0.25, 0][j]),
                                ),
                              ],
                            });
                          }}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  ))}
                <button onClick={() => arrange(home)}>Restore layout</button>
              </>
            )}
            {modal === "Diagnostics" && diagnose()}
            {modal === "Inspect" && <Inspect key={kind} kind={kind} />}
            {(modal === "Cables" || modal === "Signal path") && (
              <>
                {modal === "Signal path" && (
                  <p>
                    HDMI 1–4 ·{" "}
                    {[1, 2, 3, 4]
                      .map((n) => source(s, n)?.toUpperCase() || "—")
                      .join(" / ")}
                    <br />
                    Projector · {r}
                    <br />
                    PA route ·{" "}
                    {ids
                      .filter((i) => sound(s, i))
                      .join(", ")
                      .toUpperCase() || "None"}
                  </p>
                )}
                {s.w.map((w, j) => (
                  <div className="row wire" key={j}>
                    <button
                      onClick={() => {
                        if (w.e.includes("")) cable(w.k, j);
                        else select(w.e[0]?.[0] || "w");
                      }}
                    >
                      <i style={{ background: colors[w.k] }} />
                      <div>
                        {cables[w.k][0]}
                        <br />
                        <small>{labels(w)}</small>
                      </div>
                    </button>
                    <button onClick={() => remove(j)}>
                      <Trash2 />
                    </button>
                  </div>
                ))}
                <button onClick={undo}>Undo</button>
                <button
                  onClick={() => {
                    if (confirm("Remove all cables?")) {
                      save();
                      s.w = [];
                      clear();
                      update();
                    }
                  }}
                >
                  Clear all
                </button>
              </>
            )}
          </section>
        </div>
      )}
      {message && (
        <div className="toast" role="status">
          <Info />
          {message}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
