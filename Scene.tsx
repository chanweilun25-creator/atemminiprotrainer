import React, { useMemo, useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { keys, legends } from "./panel";
import {
  ports,
  power,
  cables,
  connected,
  ids,
  type State,
  type Port,
} from "./model";
import { monitors, audience } from "./media";
import { PlugMesh } from "./Connectors";
type V = [number, number, number];
export const home: Record<string, V> = {
  a: [-4.38, 0, 0.11],
  b: [4.38, 0, 0.11],
  t: [0, 0, 1.52],
  p: [0, 0, -1.47],
  s: [-4.24, 0, 2.4],
  m: [4.12, 0, 2.34],
  v: [0, 0, -4.75],
};
const flat: V = [-Math.PI / 2, 0, 0],
  ink = "#171a20";
const geometries = new Map<string, T.BufferGeometry>();
function Box({ p, d, c = ink, r = 0.035, rot, click, map, lit = false }: any) {
  const id = [...d, r].join();
  if (!geometries.has(id))
    geometries.set(id, new RoundedBoxGeometry(...(d as V), 2, r));
  return (
    <mesh
      geometry={geometries.get(id)}
      position={p}
      rotation={rot}
      onClick={
        click
          ? (e) => {
              if (e.delta < 5) {
                e.stopPropagation();
                click();
              }
            }
          : undefined
      }
    >
      {lit ? (
        <meshBasicMaterial color={c} map={map} />
      ) : (
        <meshStandardMaterial color={c} map={map} roughness={0.58} />
      )}
    </mesh>
  );
}
function texture(
  w: number,
  h: number,
  paint: (c: CanvasRenderingContext2D) => void,
) {
  let el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  paint(el.getContext("2d")!);
  const t = new T.CanvasTexture(el);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function Print({
  p,
  w,
  h,
  text,
  rot = flat,
  color = "white",
  size = 35,
  bg,
  click,
}: any) {
  const tex = useMemo(
    () =>
      texture(256, 80, (c) => {
        if (bg) {
          c.fillStyle = bg;
          c.fillRect(0, 0, 256, 80);
        }
        c.fillStyle = color;
        c.textAlign = "center";
        c.font = "bold " + size + "px Arial";
        c.fillText(text, 128, 40 + size * 0.34, 245);
      }),
    [text, color, size, bg],
  );
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh
      position={p}
      rotation={rot}
      onClick={
        click
          ? (e) => {
              e.stopPropagation();
              click();
            }
          : undefined
      }
    >
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} />
    </mesh>
  );
}
function Beam({ layout }: any) {
  const [x, , z] = layout.p;
  const position = useMemo(() => {
    const points = [
      [-3.26, 1.12, -4.65],
      [3.26, 1.12, -4.65],
      [3.26, 4.78, -4.65],
      [-3.26, 4.78, -4.65],
    ];
    return new Float32Array(
      points.flatMap((p, j) => [
        x + 0.73,
        0.35,
        z - 0.98,
        ...p,
        ...points[(j + 1) % 4],
      ]),
    );
  }, [x, z]);
  return (
    <mesh>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[position, 3]} />
      </bufferGeometry>
      <meshBasicMaterial
        transparent
        opacity={0.036}
        color="#adcfff"
        side={T.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
}
function Display({ p, w, el, click }: any) {
  const tex = useMemo(() => {
    const v = new T.CanvasTexture(el);
    v.colorSpace = T.SRGBColorSpace;
    v.generateMipmaps = false;
    v.minFilter = T.LinearFilter;
    return v;
  }, [el]);
  useFrame(() => {
    tex.needsUpdate = true;
  });
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh
      position={p}
      onClick={(e) => {
        e.stopPropagation();
        click();
      }}
    >
      <planeGeometry args={[w, (w * 9) / 16]} />
      <meshBasicMaterial map={tex} />
    </mesh>
  );
}
function Shade({ i }: { i: string }) {
  const dims: Record<string, [number, number]> = {
    a: [3.94, 2.55],
    b: [3.94, 2.55],
    t: [4.29, 2.07],
    s: [3.1, 0.96],
    p: [3.08, 2.02],
    m: [2.14, 2.23],
  };
  const tex = useMemo(
    () =>
      texture(256, 128, (c) => {
        c.filter = "blur(6px)";
        c.fillStyle = "#0009";
        c.fillRect(10, 10, 236, 108);
      }),
    [],
  );
  useEffect(() => () => tex.dispose(), [tex]);
  return dims[i] ? (
    <mesh rotation={flat} position={[0.03, 0.004, 0.04]}>
      <planeGeometry args={dims[i]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} />
    </mesh>
  ) : null;
}
function Laptop({ i, s, select }: any) {
  const mac = s[i].mac;
  const tex = useMemo(
    () =>
      texture(900, 325, (c) => {
        c.fillStyle = mac ? "#adb2ba" : "#3b424d";
        c.fillRect(0, 0, 900, 325);
        for (let y = 0; y < 6; y++)
          for (let x = 0; x < 15; x++) {
            if (y === 5 && x > 3 && x < 10) continue;
            c.fillStyle = "#181c23";
            c.beginPath();
            c.roundRect(
              10 + x * 59,
              6 + y * 53,
              y === 5 && x === 3 ? 407 : 53,
              46,
              6,
            );
            c.fill();
            c.fillStyle = "#cfd2db";
            c.font = "14px Arial";
            c.fillText(
              [
                "Esc1234567890",
                "1234567890-+=",
                " QWERTYUIOP[]",
                " ASDFGHJKL;",
                " ZXCVBNM,./",
                "⌘",
              ][y][x] || "",
              29 + x * 59,
              35 + y * 53,
            );
          }
      }),
    [mac],
  );
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <group>
      <Box
        p={[0, 0.09, 0]}
        d={[3.62, 0.17, 2.22]}
        c={mac ? "#afb5bc" : "#343940"}
        click={select}
      />
      <Box
        p={[0, 0.178, -0.32]}
        d={[3.28, 0.01, 1.18]}
        c="white"
        map={tex}
        r={0}
        click={select}
      />
      <Box
        p={[0, 0.18, 0.68]}
        d={[1.24, 0.01, 0.68]}
        c={mac ? "#9299a3" : "#252932"}
        click={select}
      />
      <group position={[0, 1.27, -1.19]} rotation={[-0.14, 0, 0]}>
        <Box p={[0, 0, 0]} d={[3.61, 2.15, 0.12]} r={0.06} click={select} />
        <Display
          p={[0, 0.023, 0.063]}
          w={3.43}
          el={monitors[i as "a" | "b"]}
          click={select}
        />
        <Print
          p={[0, -1.004, 0.063]}
          w={0.5}
          h={0.11}
          rot={[0, 0, 0]}
          text={mac ? "MacBook" : "Windows"}
        />
      </group>
    </group>
  );
}
function Atem({ s, press, select }: any) {
  return (
    <group>
      <Box
        p={[0, 0.164, 0]}
        d={[3.96, 0.316, 1.72]}
        r={0.115}
        c="#25262b"
        click={select}
      />
      <Box
        p={[0, 0.22, -0.83]}
        d={[3.83, 0.39, 0.059]}
        r={0.02}
        click={select}
      />
      {[-1, 1].map((n) => (
        <group key={n}>
          {Array.from({ length: 18 }, (_, j) => (
            <Box
              key={j}
              p={[n * 1.98, 0.168, -0.61 + j * 0.06]}
              d={[0.012, 0.16, 0.036]}
              c="#050708"
              rot={[0.28, 0, 0]}
            />
          ))}
        </group>
      ))}
      <group position={[0, 0.334, 0]} rotation={[0.111, 0, 0]}>
        <Box
          p={[0, 0, 0]}
          d={[3.96, 0.184, 1.74]}
          r={0.09}
          c="#131519"
          click={select}
        />
        {legends.map(([x, y, t, f], j) => (
          <Print
            key={j}
            p={[(x - 330) * 0.006, 0.094, (y - 145) * 0.006]}
            w={t.length * (f || 7) * 0.0039}
            h={(f || 7) * 0.011}
            text={t}
            size={51}
          />
        ))}
        {keys(s).map(({ x, y, w, h, text, action, led }, j) => {
          const pale = h > 20 || action.startsWith("src"),
            lit = power(s) ? led : "",
            hit = () => press(action);
          return (
            <group
              key={j}
              position={[(x - 330) * 0.006, 0.12, (y - 145) * 0.006]}
            >
              <Box
                p={[0, 0, 0]}
                d={[w * 0.006, 0.062, h * 0.006]}
                r={0.022}
                c={lit || (pale ? "#d5d8dc" : "#a4aab1")}
                lit={!!lit}
                click={hit}
              />
              {!pale && (
                <Box
                  p={[0, 0.031, 0]}
                  d={[w * 0.006 - 0.018, 0.009, h * 0.006 - 0.016]}
                  c="#0e1013"
                  click={hit}
                />
              )}
              <Print
                p={[0, 0.039, 0]}
                w={Math.min(
                  w * 0.005,
                  (text.length + 1) * (pale ? 0.085 : 0.043),
                )}
                h={h * 0.005}
                text={text}
                size={pale ? 38 : 48}
                color={pale ? "#15171c" : lit || "white"}
                click={hit}
              />
            </group>
          );
        })}
      </group>
    </group>
  );
}
function Projector({ s, select, project, update }: any) {
  return (
    <>
      <Box
        p={[0, 0.345, 0]}
        d={[2.8, 0.67, 1.74]}
        c="#d7d9dc"
        r={0.133}
        click={select}
      />
      <Box
        p={[0, 0.353, 0.816]}
        d={[2.65, 0.452, 0.107]}
        c="#31363f"
        click={select}
      />
      {Array.from({ length: 19 }, (_, n) => (
        <Box
          key={n}
          p={[-1.22 + n * 0.077, 0.683, -0.22]}
          d={[0.038, 0.009, 0.84]}
          c="#474950"
        />
      ))}
      <Print
        p={[0.79, 0.686, 0.11]}
        w={0.85}
        h={0.24}
        text="PROJECTOR"
        color="#424751"
      />
      {[0, 1, 2, 3].map((j) => (
        <Box
          key={j}
          p={[0.53 + j * 0.17, 0.694, 0.45]}
          d={[0.11, 0.031, 0.11]}
          c={!j && s.pj ? "#52ffa5" : "#85898b"}
          click={() => {
            if (!j) project();
            else {
              if (j === 1) s.input = s.input === 1 ? 2 : 1;
              if (j === 2) s.mute = !s.mute;
              if (j === 3) s.freeze = !s.freeze;
              update();
            }
          }}
        />
      ))}
      <mesh position={[0.73, 0.35, -0.874]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.29, 0.29, 0.19, 32]} />
        <meshStandardMaterial color={ink} />
      </mesh>
      <mesh position={[0.73, 0.35, -0.98]}>
        <sphereGeometry args={[0.211, 32, 12]} />
        <meshBasicMaterial color={s.pj ? "#fffacd" : "#314558"} />
      </mesh>
    </>
  );
}
function Socket({ q, s, hit }: { q: Port; s: State; hit: any }) {
  let back = q.face === "back",
    up = q.face === "up",
    v: V = up
      ? flat
      : back
        ? [0, q.id[0] === "p" ? 0 : Math.PI, 0]
        : [0, q.face === "left" ? -Math.PI / 2 : Math.PI / 2, 0];
  const w = connected(s, q.id),
    round = ["DC", "TS", "Mini", "Barrel"].includes(q.type),
    width =
      (
        { HDMI: 0.284, AC: 0.29, IEC: 0.413, "USB-C": 0.164, RJ45: 0.23 } as any
      )[q.type] || 0.14,
    h =
      q.type === "AC"
        ? 0.238
        : q.type === "IEC"
          ? 0.265
          : q.type === "RJ45"
            ? 0.19
            : q.type === "USB-C"
              ? 0.08
              : 0.117;
  return (
    <group
      position={[q.x, q.y, q.z]}
      rotation={v}
      userData={{ port: q.id }}
      onClick={(e) => {
        e.stopPropagation();
        hit(q.id);
      }}
    >
      {q.id.endsWith("x") && (
        <Box p={[0, 0, -0.053]} d={[0.4, 0.52, 0.11]} c="#c7ced8" />
      )}
      {round ? (
        <>
          <mesh>
            <ringGeometry args={[width * 0.38, width * 0.53, 36]} />
            <meshBasicMaterial color="#b5bbc5" />
          </mesh>
          <mesh>
            <circleGeometry args={[width * 0.38, 36]} />
            <meshBasicMaterial color="#030306" />
          </mesh>
          {q.type === "DC" && (
            <>
              <mesh>
                <ringGeometry args={[0.081, 0.094, 12]} />
                <meshBasicMaterial color="#82868c" />
              </mesh>
              <mesh position={[0, 0, 0.006]}>
                <circleGeometry args={[0.015, 16]} />
                <meshBasicMaterial color="#bfac89" />
              </mesh>
            </>
          )}
        </>
      ) : (
        <>
          <Box p={[0, 0, 0]} d={[width, h, 0.016]} c="#a8acb0" r={0.01} />
          <Box
            p={[0, 0, 0.01]}
            d={[width - 0.028, h - 0.025, 0.016]}
            c="#040506"
            r={0.008}
          />
          {q.type === "HDMI" && (
            <>
              <Box p={[0, 0, 0.02]} d={[0.209, 0.018, 0.01]} c="#665736" />
              {Array.from({ length: 14 }, (_, j) => (
                <Box
                  key={j}
                  p={[-0.097 + j * 0.015, 0, 0.027]}
                  d={[0.007, 0.016, 0.004]}
                  c="#f6cc74"
                  r={0}
                />
              ))}
              {[-1, 1].map((n) => (
                <Box
                  key={n}
                  p={[0.121 * n, -0.037, 0.018]}
                  d={[0.016, 0.062, 0.009]}
                  rot={[0, 0, -n * 0.75]}
                  c="#c6c8cd"
                />
              ))}
            </>
          )}
          {q.type === "RJ45" && (
            <>
              <Box p={[0, 0.071, 0.02]} d={[0.08, 0.046, 0.009]} c="#070708" />
              {Array.from({ length: 8 }, (_, j) => (
                <Box
                  key={j}
                  p={[-0.072 + j * 0.021, -0.05, 0.021]}
                  d={[0.009, 0.043, 0.009]}
                  c="#c39f5f"
                />
              ))}
            </>
          )}
          {q.type === "USB-C" && (
            <Box p={[0, 0, 0.02]} d={[0.107, 0.012, 0.01]} c="#666" />
          )}
          {q.type === "IEC" &&
            [-1, 0, 1].map((n) => (
              <Box
                key={n}
                p={[n * 0.11, n ? -0.026 : 0.046, 0.027]}
                d={[0.021, 0.093, 0.014]}
                c="#bbb"
              />
            ))}
          {q.type === "AC" &&
            [-1, 0, 1].map((n) => (
              <Box
                key={n}
                p={[n * 0.072, n ? -0.039 : 0.039, 0.02]}
                d={[n ? 0.052 : 0.028, n ? 0.025 : 0.06, 0.013]}
                c="#999"
              />
            ))}
        </>
      )}
      {(back || q.id[0] === "m") && (
        <Print
          p={[0, q.id[0] === "m" ? 0.145 : 0.131, 0.02]}
          w={q.label.length > 8 ? 0.35 : 0.258}
          h={0.087}
          text={q.label}
          rot={[0, 0, 0]}
          size={48}
        />
      )}
      {w && (
        <group
          rotation={[Math.PI / 2, 0, 0]}
          scale={q.type === "AC" ? 0.59 : 0.87}
        >
          <PlugMesh t={q.type} seated collar={colors[w.k]} />
        </group>
      )}
    </group>
  );
}
export const colors = [
  "#5989e7",
  "#a3a8b4",
  "#f19842",
  "#636975",
  "#767884",
  "#9c98ab",
  "#2db599",
  "#eecc72",
  "#888",
];
function Cord({ a, b, color, trace, kind, layout }: any) {
  const marker = useRef<T.Mesh>(null);
  const geo = useMemo(() => {
    const u = new T.Vector3(...a),
      v = new T.Vector3(...b),
      mid = u.clone().lerp(v, 0.5);
    mid.y = 0.15;
    mid.z -= 0.22;
    let path = [u, mid, v];
    if (kind >= 2 && kind <= 5 && a[1] > 0.5) {
      const edge = layout.s[2] + 0.56 + kind * 0.06;
      const pts = [u, new T.Vector3(u.x, 0.12, edge)];
      const right = v.x > 0;
      const lane = right ? layout.b[0] - 2.18 : layout.a[0] + 2.18;
      pts.push(
        new T.Vector3(lane, 0.06, edge),
        new T.Vector3(lane, 0.06, v.z + (kind === 2 ? -0.45 : 0.14)),
      );
      if (kind === 3) pts.push(new T.Vector3(v.x, 0.075, v.z + 0.23));
      pts.push(v);
      path = pts;
    }
    if (kind === 6)
      path = [
        u,
        new T.Vector3(u.x, 0.085, u.z + 0.55),
        new T.Vector3(v.x - 0.5, 0.42, v.z - 0.08),
        v,
      ];
    const curve = new T.CatmullRomCurve3(path, false, "catmullrom", 0.3);
    return new T.TubeGeometry(curve, 32, trace ? 0.034 : 0.023, 7, false);
  }, [...a, ...b, trace, layout, kind]);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame(({ clock }) => {
    if (marker.current)
      marker.current.position.copy(
        geo.parameters.path.getPointAt((clock.elapsedTime * 0.52) % 1),
      );
  });
  return (
    <>
      {trace && (
        <mesh ref={marker}>
          <sphereGeometry args={[0.069, 12, 10]} />
          <meshBasicMaterial color="white" />
        </mesh>
      )}
      <mesh geometry={geo}>
        <meshStandardMaterial
          color={color}
          emissive={trace ? color : "#000"}
          emissiveIntensity={0.46}
        />
      </mesh>
    </>
  );
}
function DropPorts({ hit }: any) {
  const { camera, gl, scene } = useThree();
  useEffect(() => {
    const el = gl.domElement;
    function drop(e: DragEvent) {
      const rect = el.getBoundingClientRect(),
        ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          1 - ((e.clientY - rect.top) / rect.height) * 2,
        ),
        camera,
      );
      for (const item of ray.intersectObjects(scene.children, true)) {
        let node: T.Object3D | null = item.object;
        while (node) {
          if (node.userData.port) {
            e.stopPropagation();
            e.preventDefault();
            hit(node.userData.port);
            return;
          }
          node = node.parent;
        }
      }
    }
    el.addEventListener("drop", drop);
    return () => el.removeEventListener("drop", drop);
  }, [hit]);
  return null;
}
function Camera({ view, layout, reset }: any) {
  const { camera, gl, size } = useThree();
  useEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement);
    controls.maxPolarAngle = Math.PI * 0.497;
    controls.minDistance = 0.9;
    controls.maxDistance = 36;
    const [x, y, z] = layout[view === "r" ? "t" : view] || [0, 0, 0],
      aspect = size.width / size.height;
    const wide = view === "w",
      rear = view === "r",
      tv = view === "v",
      l = view === "a" || view === "b";
    const target = new T.Vector3(
      x,
      wide ? 1.18 : tv ? 2.95 : l ? 1.13 : 0.27,
      wide ? -0.18 : rear ? z - 0.78 : z,
    );
    const offset = new T.Vector3(
      ...((wide
        ? [0, 10.05, 13.9]
        : rear
          ? [0, 1.02, -3.76]
          : tv
            ? [0, 0, 6.6]
            : l
              ? [view === "a" ? 3 : -3, 1.87, 4.62]
              : view === "p"
                ? [1, 2.17, 3.74]
                : [0, 4.3, view === "t" ? 0.94 : 2.1]) as V),
    );
    offset.multiplyScalar(
      Math.max(1, (wide ? 1.46 : tv ? 1.65 : 1.36) / aspect),
    );
    camera.position.copy(target).add(offset);
    controls.target.copy(target);
    controls.update();
    return () => controls.dispose();
  }, [view, reset, size.width, size.height, layout]);
  return null;
}
export function Scene(props: any) {
  const { s, layout, select, press, hit, trace } = props,
    ps = ports(s);
  const point = (id: string) => {
    const q = ps.find((p) => p.id === id);
    if (!q) return null;
    const [x, y, z] = layout[id[0]],
      r = q.type === "AC" ? 0.4 : 0.56;
    return [
      x + q.x + (q.face === "left" ? -r : q.face === "right" ? r : 0),
      q.y + (q.face === "up" ? r : 0),
      z + q.z + (q.face === "back" ? (id[0] === "p" ? r : -r) : 0),
    ];
  };
  const desk = useMemo(
    () =>
      texture(1800, 960, (c) => {
        c.fillStyle = "#353c47";
        c.fillRect(0, 0, 1800, 960);
        for (let x = 0; x < 1800; x += 30)
          for (let y = 0; y < 960; y += 30) {
            c.fillStyle = "#58616d";
            c.fillRect(x, y, 2, 2);
          }
      }),
    [],
  );
  return (
    <Canvas
      camera={{ fov: 36, near: 0.06, far: 90 }}
      dpr={[1, 1.7]}
      gl={{ antialias: true }}
      frameloop="always"
    >
      <Camera {...props} />
      <DropPorts hit={props.drop} />
      <ambientLight intensity={1.45} />
      <directionalLight position={[3, 8, 3]} intensity={2.15} />
      <directionalLight
        position={[-4, 4, -5]}
        color="#d2e3ff"
        intensity={1.4}
      />
      <Box p={[0, -0.24, 0]} d={[14, 0.37, 7.36]} c="#785440" r={0.15} />
      <Box
        p={[0, -0.062, 0]}
        d={[13.83, 0.12, 7.19]}
        c="white"
        map={desk}
        r={0.06}
      />
      {s.pj && !s.mute && props.view === "w" && <Beam layout={layout} />}
      <group position={layout.v}>
        <Box p={[0, 2.95, 0]} d={[6.83, 3.95, 0.14]} r={0.044} />
        <Display
          p={[0, 2.95, 0.077]}
          w={6.58}
          el={audience}
          click={() => select("v")}
        />
        {[-1, 1].map((n) => (
          <group key={n}>
            <Box p={[n * 3.23, 0.33, 0]} d={[0.1, 1.51, 0.12]} />
            <Box p={[n * 4.38, 2.25, 0]} d={[1.01, 1.85, 0.79]} r={0.14} />
            <Box p={[n * 4.38, 0.3, 0]} d={[0.105, 2.29, 0.11]} />
            {[0.29, -0.32].map((y, j) => (
              <mesh key={j} position={[n * 4.38, 2.2 + y, 0.401]}>
                <ringGeometry args={[j ? 0.319 : 0.16, j ? 0.35 : 0.19, 40]} />
                <meshStandardMaterial color="#333943" />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      {Object.keys(layout)
        .filter((i) => props.view !== "r" || i === "t")
        .map((i) => (
          <group key={i} position={layout[i]}>
            <Shade i={i} />
            {ids.includes(i as any) && (
              <Laptop i={i} s={s} select={() => select(i)} />
            )}
            {i === "t" && <Atem s={s} select={() => select(i)} press={press} />}
            {i === "p" && (
              <Projector
                s={s}
                project={props.project}
                update={props.update}
                select={() => select(i)}
              />
            )}
            {i === "s" && (
              <>
                <Box
                  p={[0, 0.083, 0]}
                  d={[2.85, 0.177, 0.712]}
                  r={0.07}
                  c="#c1c3c8"
                  click={() => select(i)}
                />
                {[s.master, ...s.outlets].map((b, j) => (
                  <Box
                    key={j}
                    p={[
                      j ? -0.96 + (j - 1) * 0.385 : -1.28,
                      0.191,
                      j ? -0.187 : 0,
                    ]}
                    d={[0.145, 0.043, j ? 0.116 : 0.242]}
                    c={b && s.master ? "#ff5230" : "#7e241b"}
                    click={() => props.toggle(j)}
                  />
                ))}
              </>
            )}
            {i === "m" && (
              <>
                <Box
                  p={[0, 0.13, 0]}
                  d={[1.86, 0.26, 1.96]}
                  click={() => select(i)}
                />
                <Print
                  p={[0, 0.27, 0.79]}
                  w={1.14}
                  h={0.19}
                  text="YAMAHA   MG06"
                />
                {Array.from({ length: 16 }, (_, j) => (
                  <mesh
                    key={j}
                    position={[
                      -0.65 + (j % 4) * 0.43,
                      0.32,
                      -0.19 + Math.floor(j / 4) * 0.26,
                    ]}
                    onClick={() => select(i)}
                  >
                    <cylinderGeometry args={[0.084, 0.093, 0.124, 18]} />
                    <meshStandardMaterial
                      color={
                        j === 15
                          ? "#f55d49"
                          : j > 11
                            ? "#eee"
                            : j % 2
                              ? "#3384ca"
                              : "#404452"
                      }
                    />
                  </mesh>
                ))}
              </>
            )}
            {ps
              .filter((q) => q.id[0] === i)
              .map((q) => (
                <Socket key={q.id} q={q} s={s} hit={hit} />
              ))}
          </group>
        ))}
      {s.w.map((w: any, j: number) => {
        if (props.view === "r" && !w.e.some((id: string) => id.startsWith("t")))
          return null;
        const ends = w.e.map(point).filter(Boolean);
        if (!ends.length) return null;
        if (
          (w.k === 0 && /^(t[1-4]|p[12])$/.test(w.e[0])) ||
          (w.k === 6 && w.e[0]?.startsWith("m"))
        )
          ends.reverse();
        if (w.k === 1) ends.push(point(w.e[0][0] + "x"));
        if (ends.length === 1)
          ends.push([ends[0][0] + 0.55, 0.09, ends[0][2] + 0.72]);
        return (
          <group key={j}>
            {(w.k === 2 || w.k === 4 || w.k === 5) && w.e[0] && (
              <Box
                p={[ends[0][0], ends[0][1] - 0.09, ends[0][2]]}
                d={[0.335, 0.28, 0.34]}
                c="#272930"
              />
            )}
            {ends.slice(1).map((b: any, h: number) => (
              <Cord
                layout={layout}
                kind={w.k}
                key={j + "-" + h}
                a={ends[0]}
                b={b}
                color={colors[w.k]}
                trace={trace && w.e.every(Boolean)}
              />
            ))}
          </group>
        );
      })}
    </Canvas>
  );
}
