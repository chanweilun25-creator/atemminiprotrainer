import React, { useMemo, useRef, useState } from "react";
import * as T from "three";
import { Canvas } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { cables } from "./model";
const silver = "#bfc7ce",
  black = "#202329",
  rubber = "#101217",
  gold = "#eed090";
export function buildPlug(t: string, collar = "#4a515d", seated = false) {
  const g = new T.Group();
  function part(
    geometry: T.BufferGeometry,
    c: string,
    y: number,
    x = 0,
    z = 0,
  ) {
    const metal = c === silver || c === gold;
    const m = new T.Mesh(
      geometry,
      new T.MeshStandardMaterial({
        color: c,
        metalness: metal ? 0.38 : 0.04,
        roughness: metal ? 0.24 : 0.62,
      }),
    );
    m.position.set(x, y, z);
    m.castShadow = true;
    g.add(m);
    return m;
  }
  const cyl = (
    r: number,
    y: number,
    h: number,
    c: string,
    b = r,
    x = 0,
    z = 0,
  ) => part(new T.CylinderGeometry(r, b, h, 36), c, y, x, z);
  const box = (
    w: number,
    h: number,
    d: number,
    c: string,
    y: number,
    x = 0,
    z = 0,
  ) => part(new RoundedBoxGeometry(w, h, d, 2, 0.012), c, y, x, z);
  const sleeve = (r: number, y: number, h: number, c: string) => {
    part(new T.CylinderGeometry(r, r, h, 48, 1, true), c, y).material.side =
      T.DoubleSide;
    part(
      new T.TorusGeometry(r - 0.008, 0.009, 8, 36),
      c,
      y - h / 2,
    ).rotation.x = Math.PI / 2;
  };
  const xl = t.startsWith("XLR"),
    rc = t.startsWith("RCA"),
    ac = t === "AC",
    iec = t === "IEC",
    small = ["Mini", "HP", "DC"].includes(t);
  const r = xl ? 0.147 : small ? 0.078 : 0.104;
  if (["HDMI", "USB-C", "RJ45", "HDMI socket", "Barrel"].includes(t)) {
    const usb = t === "USB-C",
      lan = t === "RJ45",
      socket = t === "HDMI socket";
    if (t === "Barrel") {
      cyl(0.086, 0.17, 0.34, black);
      sleeve(0.058, -0.1, 0.2, silver);
    } else {
      box(usb ? 0.18 : 0.32, 0.34, lan ? 0.23 : 0.14, black, 0.17);
      box(usb ? 0.185 : 0.325, 0.04, lan ? 0.235 : 0.145, collar, 0.29);
      if (!seated) {
        box(
          usb ? 0.135 : 0.25,
          0.16,
          lan ? 0.18 : usb ? 0.05 : 0.1,
          socket ? black : lan ? "#abc3c8" : silver,
          -0.08,
        );
        box(usb ? 0.11 : 0.21, 0.01, usb ? 0.03 : 0.065, rubber, -0.161);
        if (!usb)
          for (let i = 0; i < 9; i++)
            box(0.009, 0.015, 0.014, gold, -0.165, (i - 4) * 0.021, 0.018);
        if (lan)
          box(0.085, 0.25, 0.024, silver, 0.01, 0, 0.11).rotation.x = 0.3;
      }
    }
  } else if (ac || iec) {
    box(ac ? 0.53 : 0.355, 0.32, ac ? 0.44 : 0.284, black, 0.16);
    if (ac) box(0.42, 0.012, 0.217, "#30343a", 0.324);
    for (const i of [-1, 0, 1])
      box(
        i ? 0.071 : 0.048,
        ac ? (seated ? 0.012 : i ? 0.17 : 0.22) : 0.02,
        i ? 0.048 : 0.082,
        ac ? gold : rubber,
        ac && !seated ? -0.084 : 0,
        i * (ac ? 0.148 : 0.093),
        i ? 0.057 : -0.075,
      );
  } else {
    cyl(r, 0.17, 0.34, xl || rc ? silver : black);
    cyl(
      r * 1.02,
      0.296,
      0.052,
      rc ? (t === "RCA R" ? "#ec3a33" : "#eeeeee") : collar,
    );
    for (const y of [0.032, 0.052, 0.242, 0.335])
      cyl(r * 1.016, y, 0.009, black);
    if (xl) {
      box(0.085, 0.126, 0.03, t === "XLR F" ? silver : rubber, 0.093, 0, -r);
      if (!seated) {
        sleeve(0.138, -0.09, 0.18, silver);
        cyl(0.125, t === "XLR F" ? -0.166 : -0.02, 0.03, rubber);
        for (const j of [-1, 0, 1]) {
          const male = t === "XLR M";
          cyl(
            0.022,
            male ? -0.102 : -0.184,
            male ? 0.147 : 0.007,
            male ? gold : "#020305",
            0.022,
            j * 0.068,
            j ? 0.035 : -0.071,
          );
          if (!male)
            cyl(
              0.015,
              -0.19,
              0.006,
              "#41454a",
              0.015,
              j * 0.068,
              j ? 0.035 : -0.071,
            );
        }
      }
    } else if (!seated) {
      if (rc) {
        sleeve(0.087, -0.062, 0.124, silver);
        cyl(0.025, -0.112, 0.224, gold);
      } else if (t === "DC") {
        sleeve(0.055, -0.106, 0.212, silver);
      } else {
        const a = small ? 0.032 : 0.054,
          l = small ? 0.22 : 0.398;
        cyl(a, -l / 2, l, silver);
        cyl(a * 1.01, -l * 0.71, 0.019, rubber);
        if (t !== "TS") cyl(a * 1.01, -l * 0.45, 0.018, rubber);
        cyl(a * 0.99, -l - 0.025, 0.058, silver, a * 0.32);
      }
    }
  }
  cyl(0.045, 0.423, 0.18, black, r * 0.96);
  for (let i = 0; i < 5; i++)
    cyl(0.053 + i * 0.006, 0.555 - i * 0.032, 0.018, rubber);
  cyl(0.038, 0.621, 0.128, rubber);
  return g;
}
const cached = new Map<string, T.Group>();
export function PlugMesh({ t, collar, seated }: any) {
  const obj = useMemo(() => {
    const key = t + collar + seated;
    if (!cached.has(key)) cached.set(key, buildPlug(t, collar, seated));
    return cached.get(key)!.clone();
  }, [t, collar, seated]);
  return <primitive object={obj} dispose={null} />;
}
export function Inspect({ kind }: { kind: number }) {
  const [a, turn] = useState([-0.44, -0.64]),
    [index, set] = useState(0),
    last = useRef<number[]>([]);
  const t = cables[kind][index + 1];
  return (
    <>
      <h2>
        {cables[kind][0]} · {t}
      </h2>
      <div
        className="inspect"
        onPointerDown={(e) => {
          last.current = [e.clientX, e.clientY];
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            const [x, y] = last.current;
            turn([
              a[0] + (e.clientY - y) * 0.02,
              a[1] + (e.clientX - x) * 0.02,
            ]);
            last.current = [e.clientX, e.clientY];
          }
        }}
      >
        <Canvas orthographic camera={{ position: [0, 0, 4], zoom: 192 }}>
          <ambientLight intensity={1.7} />
          <directionalLight position={[3, 4, 4]} intensity={2.9} />
          <group rotation={[a[0], a[1], 1.15]}>
            <group position={[0, -0.13, 0]}>
              <PlugMesh t={t} />
            </group>
          </group>
        </Canvas>
      </div>
      {cables[kind].slice(1).map((t, i) => (
        <button
          key={i}
          className={index === i ? "primary" : ""}
          onClick={() => set(i)}
        >
          {t}
        </button>
      ))}
      <p>Drag to rotate. {tips[kind]}</p>
    </>
  );
}
const tips = [
  "Carries digital video and embedded audio. Connect an output to an input.",
  "Use the Mac display port, then connect an HDMI lead to the adapter socket.",
  "Connect AC to the strip and the locking 12 V plug to the ATEM.",
  "The IEC end powers the projector.",
  "Connect to a Windows laptop charging jack.",
  "Use a Mac USB-C port for charging.",
  "Stereo mini jack to two mono plugs. White goes to L, red to R.",
  "Network control and streaming, for identification here.",
  "USB webcam or storage connection. This is not an HDMI output.",
];
let images: string[] = [];
export function thumbnails() {
  if (images.length) return images;
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(324, 134);
  const cam = new T.OrthographicCamera(-0.86, 0.86, 0.356, -0.356, 0.01, 10);
  cam.position.z = 4;
  const scene = new T.Scene(),
    light = new T.DirectionalLight("white", 3.3);
  light.position.set(1, 4, 3);
  scene.add(light, new T.AmbientLight("white", 1.72));
  images = cables.map(([name, ...ends], i) => {
    const row = new T.Group();
    scene.add(row);
    const types = ends.slice(0, 2);
    types.forEach((t, j) => {
      const plug = buildPlug(t, j ? "#f15b32" : "#3978aa");
      plug.rotation.order = "YXZ";
      plug.rotation.z = Math.PI / 2;
      plug.rotation.y = -0.5;
      plug.scale.setScalar(i >= 6 ? 0.785 : 0.93);
      plug.position.set(j ? 0.38 : 0.13, j ? -0.161 : 0.161, 0);
      row.add(plug);
      const cable = new T.Mesh(
        new T.CylinderGeometry(0.033, 0.033, 1.12, 12),
        new T.MeshBasicMaterial({ color: "#121417" }),
      );
      cable.rotation.z = 1.57;
      cable.position.set(plug.position.x - 1, plug.position.y, -0.42);
      row.add(cable);
    });
    renderer.render(scene, cam);
    const url = renderer.domElement.toDataURL();
    scene.remove(row);
    row.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.geometry.dispose();
        o.material.dispose();
      }
    });
    return url;
  });
  renderer.dispose();
  renderer.forceContextLoss();
  return images;
}
