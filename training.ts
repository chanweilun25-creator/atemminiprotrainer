import {
  blank,
  demo,
  charging,
  power,
  sound,
  supply,
  source,
  visible,
  connected,
  route,
  ids,
  fault,
  type State,
} from "./model.ts";
export type Step = [string, (s: State) => boolean, string];
const powerStep: Step = [
  "Power the switcher and projector. Connect both chargers.",
  (s) => power(s) && supply(s, "pd", 3) && ids.every((i) => charging(s, i)),
  "Use ATEM 12V, Projector IEC and the matching laptop chargers. Switch on the strip master.",
];
const patch: Step = [
  "Connect A to HDMI 1 and B to HDMI 2.",
  (s) => source(s, 1) === "a" && source(s, 2) === "b",
  "Select a USB-C adapter for each Mac first. Use a separate HDMI lead per source.",
];
const ready: Step = [
  "Show the welcome slide on the big screen.",
  (s) => visible(s, "a") && s.a.app === "Slides" && s.a.slide === 0,
  "Connect HDMI OUT to the selected projector input. Power on, select PGM and input 1. Open Slides on A and present full screen.",
];
const pa: Step = [
  "Connect B to the house mixer and play the clip with sound.",
  (s) => sound(s, "b") > 0 && s.b.playing && s.b.app === "Clip",
  "Use Stereo split from B headphones to MG06 3/4 L and R. Select Headphones and raise both levels.",
];
const complete: Step = [
  "Restore the welcome slide, cue B at the start and check the PA.",
  (s) =>
    ready[1](s) &&
    s.b.on &&
    !s.b.sleep &&
    s.b.app === "Clip" &&
    s.b.time < 0.2 &&
    !s.b.playing &&
    sound(s, "b") > 0 &&
    s.b.full &&
    s.b.display !== "Internal" &&
    (s.b.display !== "Extend" || s.b.external),
  "Reset B’s clip. Select PGM, unfreeze the projector, release FTB and restore both displays and B audio.",
];
export const cues: Step[] = [
  ready,
  [
    "Guest arriving. Advance to Guest of Honour.",
    (s) => visible(s, "a") && s.a.slide === 1 && s.a.app === "Slides",
    "Advance Laptop A one slide.",
  ],
  ...["Service Awards", "Alex Tan", "Riya Lim"].map((v, j): Step => [
    "Show " + v + ".",
    (s) => visible(s, "a") && s.a.app === "Slides" && s.a.slide === j + 2,
    "Use Next on the slides laptop.",
  ]),
  [
    "Roll the highlights film with house audio.",
    (s) => visible(s, "b") && pa[1](s) && s.b.time >= 2,
    "Switch to B and play at least two seconds with sound.",
  ],
  [
    "End the film. Return to the awards slide with B silent.",
    (s) => visible(s, "a") && s.a.slide === 4 && !s.b.playing,
    "Pause B and CUT back to A.",
  ],
  [
    "Technical interruption. Cover with the welcome STILL.",
    (s) => s.src === 6 && s.still === 0 && route(s) === "Programme" && !s.pip,
    "Select STILL on the ATEM.",
  ],
  [
    "Show the closing Thank you slide.",
    (s) => visible(s, "a") && s.a.slide === 5 && s.a.app === "Slides",
    "Advance A off-air and return to it.",
  ],
  [
    "Fade to black to finish.",
    (s) =>
      route(s) === "Fade to black" &&
      performance.now() - s.fade >= 1000 * s.duration,
    "Press FTB and let the fade complete.",
  ],
];
export const lessons: { name: string; steps: Step[] }[] = [
  {
    name: "Meet the connectors",
    steps: [
      [
        "Inspect HDMI, ATEM 12V and Stereo split.",
        (s) => [0, 2, 6].every((n) => s.seen.includes("inspect" + n)),
        "Choose each cable in the tray, then Inspect. Drag to rotate.",
      ],
    ],
  },
  { name: "Power the desk", steps: [powerStep] },
  {
    name: "Windows video",
    steps: [
      [
        "Connect Windows A directly to input 1.",
        (s) => source(s, 1) === "a",
        "Use HDMI OUT on A and IN 1 on the ATEM.",
      ],
    ],
  },
  {
    name: "Mac video",
    steps: [
      [
        "Adapt Mac B and connect to input 2.",
        (s) => source(s, 2) === "b",
        "Insert USB-C adapter into B, then use HDMI from Adapter HDMI to ATEM IN 2.",
      ],
    ],
  },
  {
    name: "Wire the projector",
    steps: [
      [
        "Connect ATEM HDMI OUT to HDMI 1 on the projector.",
        (s) => !!connected(s, "to")?.e.includes("p1"),
        "Select HDMI and use the Rear and Projector views.",
      ],
    ],
  },
  { name: "Select the projector input", steps: [ready] },
  {
    name: "Set up two displays",
    steps: [
      [
        "Mirror laptop A on screen.",
        (s) => visible(s, "a") && s.a.display === "Mirror",
        "Choose Mirror in Laptop A display settings.",
      ],
      [
        "Extend, show slides externally and keep notes on the laptop.",
        (s) => visible(s, "a") && s.a.display === "Extend" && s.a.notes,
        "Use Extend, External, Presenter notes and Present.",
      ],
    ],
  },
  {
    name: "Cuts and transitions",
    steps: [
      [
        "CUT to Laptop B.",
        (s) => visible(s, "b") && !s.auto && s.seen.includes("CUT"),
        "Press CUT then 2.",
      ],
      [
        "Return to A with a 1.5 second MIX.",
        (s) =>
          visible(s, "a") &&
          s.auto &&
          s.duration === 1.5 &&
          s.effect === "MIX" &&
          s.seen.includes("AUTO") &&
          performance.now() - s.start >= 1500,
        "Set MIX and 1.5, then AUTO and 1.",
      ],
    ],
  },
  {
    name: "Protect the audience",
    steps: [
      [
        "During rehearsal, send Multiview to the projector.",
        (s) => route(s) === "Multiview",
        "Press M/V in VIDEO OUT. Notice what the audience sees.",
      ],
      ready,
    ],
  },
  {
    name: "Holding slides and blackout",
    steps: [
      [
        "Show the holding still.",
        (s) => s.src === 6 && route(s) === "Programme",
        "Press STILL.",
      ],
      [
        "Select BLACK.",
        (s) => route(s) === "Black",
        "Press BLACK beside STILL.",
      ],
      ready,
      ["Fade out.", (s) => route(s) === "Fade to black", "Press FTB."],
      ready,
    ],
  },
  { name: "Route house audio", steps: [pa] },
  {
    name: "Prepare off-air",
    steps: [
      [
        "Keep A on screen. Set B to Extend, present the clip externally and silence notifications.",
        (s) =>
          visible(s, "a") &&
          s.b.dnd &&
          s.b.display === "Extend" &&
          s.b.external &&
          s.b.full &&
          s.b.app === "Clip",
        "Select Laptop B, Extend, External, Clip, Present and Do not disturb.",
      ],
    ],
  },
  {
    name: "Full setup practical",
    steps: [powerStep, patch, ready, pa, complete],
  },
  { name: "Fault finding", steps: [complete] },
  { name: "Live ceremony", steps: cues },
];
export function fixture(n: number, a: boolean, b: boolean, problem: number) {
  const s =
    n <= 4 || n === 12
      ? blank(n === 2 ? false : a, n === 3 ? true : b)
      : demo(a, b);
  if (n === 5) s.input = 2;
  if (n === 6) s.a.display = "Internal";
  if (n === 10) s.w = s.w.filter((w) => w.k !== 6);
  if (n === 11) s.b.dnd = s.b.full = false;
  if (n === 13) fault(s, problem);
  return s;
}
