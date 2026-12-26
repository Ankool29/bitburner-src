import React from "react";
import { LocationName, LocationType } from "@enums";
import type { Location } from "../Location";

/** Families of places. The color of a building always tells its family. */
export const placeKinds = {
  company: { label: "Entreprise", color: "#5b9dff" },
  tech: { label: "Entreprise + serveurs et RAM", color: "#2fd0bd" },
  gym: { label: "Sport", color: "#ff9d47" },
  university: { label: "Études", color: "#ffd84f" },
  service: { label: "Services", color: "#ff6f8d" },
  special: { label: "Lieu spécial", color: "#c08cff" },
} as const;
export type PlaceKind = keyof typeof placeKinds;

export function getPlaceKind(location: Location): PlaceKind {
  const { types } = location;
  if (types.includes(LocationType.TechVendor)) return "tech";
  if (types.includes(LocationType.Company)) return "company";
  if (types.includes(LocationType.Gym)) return "gym";
  if (types.includes(LocationType.University)) return "university";
  if (types.includes(LocationType.Special)) return "special";
  return "service";
}

/** Same name, same number: a building keeps its look from one visit to the next. */
function seedOf(name: string): number {
  let seed = 7;
  for (const char of name) seed = (seed * 31 + char.charCodeAt(0)) % 100003;
  return seed;
}

function shade(color: string, factor: number): string {
  const channel = (start: number) => Math.round(parseInt(color.slice(start, start + 2), 16) * factor);
  return `rgb(${channel(1)},${channel(3)},${channel(5)})`;
}

interface BlockProps {
  /** Position of the front corner on the ground */
  x: number;
  y: number;
  /** Half width */
  a: number;
  h: number;
  color: string;
  seed?: number;
  windows?: boolean;
}

/** A block seen from above at an angle, with some of its windows lit. */
function Block({ x, y, a, h, color, seed = 1, windows = true }: BlockProps): React.ReactElement {
  const b = a / 2;
  const lights: string[][] = [[], []];
  if (windows) {
    const columns = Math.max(2, Math.floor(a / 5));
    const step = a / columns;
    for (let row = 0; row * 6 + 9 < h; row++) {
      for (let column = 0; column < columns; column++) {
        for (const side of [-1, 1]) {
          const lit = (seed * (row * 7 + column * 3 + side + 5)) % 11 > 4;
          const from = x + side * (column * step + 1.3);
          const to = x + side * ((column + 1) * step - 1.1);
          const top = (px: number) => y - Math.abs(px - x) / 2 - h + 4 + row * 6;
          lights[lit ? 0 : 1].push(`M${from} ${top(from)}L${to} ${top(to)}v3L${from} ${top(from) + 3}z`);
        }
      }
    }
  }
  return (
    <>
      <path d={`M${x - a} ${y - b}L${x} ${y}V${y - h}L${x - a} ${y - b - h}z`} fill={shade(color, 0.5)} />
      <path d={`M${x + a} ${y - b}L${x} ${y}V${y - h}L${x + a} ${y - b - h}z`} fill={shade(color, 0.3)} />
      <path d={`M${x} ${y - h}l${a} ${-b}l${-a} ${-b}l${-a} ${b}z`} fill={shade(color, 0.85)} />
      <path d={lights[1].join("")} fill="#000" opacity="0.35" />
      <path d={lights[0].join("")} fill="#fff3c4" opacity="0.9" />
    </>
  );
}

const line = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;

function Columns({ color }: { color: string }): React.ReactElement {
  return (
    <>
      <path d="M18 66h64v5h-64zM23 61h54v5h-54z" fill={shade(color, 0.45)} />
      <path d="M27 38h46v23h-46z" fill={shade(color, 0.2)} />
      <path d="M28 38h6v23h-6zM41 38h6v23h-6zM54 38h6v23h-6zM67 38h6v23h-6z" fill={shade(color, 0.85)} />
      <path d="M22 38L50 19L78 38z" fill={color} />
      <path d="M36 35L50 25L64 35z" fill={shade(color, 0.5)} />
    </>
  );
}

function drawService(location: Location, color: string): React.ReactElement {
  const { types } = location;
  if (types.includes(LocationType.Hospital)) {
    return (
      <>
        <Block x={50} y={70} a={29} h={24} color="#e8edf5" seed={5} />
        <Block x={50} y={42} a={14} h={12} color="#e8edf5" windows={false} />
        <path d="M46 6h8v7h7v8h-7v7h-8v-7h-7v-8h7z" fill={color} />
      </>
    );
  }
  if (types.includes(LocationType.TravelAgency)) {
    return (
      <>
        <Block x={50} y={70} a={30} h={14} color={color} seed={3} />
        <path
          d="M50 4c3 0 4 4 4 8v7l20 12v5l-20-6v9l6 5v4l-10-3l-10 3v-4l6-5v-9l-20 6v-5l20-12v-7c0-4 1-8 4-8z"
          fill="#f4f7ff"
          stroke="#0b1220"
        />
      </>
    );
  }
  if (types.includes(LocationType.StockMarket)) {
    return (
      <>
        <Block x={50} y={70} a={28} h={30} color="#51cf7b" seed={9} />
        <path d="M22 25L38 14L50 20L76 3" {...line} stroke="#0b1220" strokeWidth="7" />
        <path d="M22 25L38 14L50 20L76 3M66 3h10v9" {...line} stroke="#7dffa8" strokeWidth="3" />
      </>
    );
  }
  if (types.includes(LocationType.Casino)) {
    return (
      <>
        <Block x={50} y={70} a={30} h={18} color={color} seed={4} />
        <path d="M30 41a20 17 0 0 1 40 0z" fill={color} />
        <path d="M50 24v-9" {...line} stroke="#ffd84f" strokeWidth="2" />
        <path d="M50 3l2.6 5.6l6 .6l-4.500 4l1.300 6l-5.400-3l-5.400 3l1.300-6l-4.500-4l6-.6z" fill="#ffd84f" />
        <path d="M34 38h1M42 38h1M50 38h1M58 38h1M66 38h1" {...line} stroke="#ffd84f" strokeWidth="3" />
      </>
    );
  }
  // The slums
  return (
    <>
      <Block x={36} y={56} a={15} h={17} color="#a98872" windows={false} />
      <Block x={66} y={58} a={17} h={13} color="#8f7b74" windows={false} />
      <Block x={48} y={71} a={16} h={15} color="#b77a62" windows={false} />
      <path d="M53 62l5-2.500v7l-5 2.500zM72 49l5-2.500v4l-5 2.500z" fill="#ffc466" />
      <path d="M31 33v-14M26 23h10M28 19h6" {...line} stroke="#b9a99f" strokeWidth="1.500" />
    </>
  );
}

function drawSpecial(location: Location, color: string): React.ReactElement {
  switch (location.name) {
    case LocationName.Sector12CityHall:
      return (
        <>
          <Columns color={color} />
          <path d="M50 19v-15l12 4l-12 4" {...line} stroke={color} strokeWidth="2" fill={color} />
        </>
      );
    case LocationName.ChongqingChurchOfTheMachineGod:
      return (
        <>
          <Block x={50} y={70} a={24} h={22} color={color} windows={false} />
          <path d="M36 44L50 8L64 44L50 51z" fill={shade(color, 0.8)} />
          <path d="M50 8L64 44L50 51z" fill={shade(color, 0.45)} />
          <circle cx="50" cy="32" r="5" fill="#0b1220" stroke="#ffd84f" strokeWidth="2.500" />
        </>
      );
    case LocationName.NewTokyoArcade:
      return (
        <>
          <Block x={50} y={70} a={29} h={26} color={color} seed={8} />
          <rect x="29" y="8" width="42" height="24" rx="3" fill="#0b1220" stroke={color} strokeWidth="2.500" />
          <path d="M37 20h8M41 16v8" {...line} stroke="#7dffa8" strokeWidth="2.500" />
          <path d="M58 23h.1M64 17h.1" {...line} stroke="#ff6f8d" strokeWidth="5" />
        </>
      );
    default:
      // Mysterious places all share the same dark slab: their name is the only clue, as on the original map.
      return (
        <>
          <Block x={50} y={70} a={18} h={46} color={shadeHex(color)} windows={false} />
          <path d="M34 38l10 5M56 55l10-5M34 50l6 3M58 34l8-4" {...line} stroke={color} strokeWidth="2" />
        </>
      );
  }
}

const shadeHex = (color: string): string =>
  "#" +
  [1, 3, 5]
    .map((start) =>
      Math.round(parseInt(color.slice(start, start + 2), 16) * 0.5)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");

function drawTower(location: Location, color: string, isTech: boolean): React.ReactElement {
  const seed = seedOf(location.name);
  // Each shape has its own limit, so that roofs and antennas stay inside the drawing.
  const height = Math.min(34 + (seed % 14), [44, 37, 47, 44][seed % 4]);
  switch (seed % 4) {
    case 0:
      return (
        <>
          <Block x={68} y={64} a={15} h={height - 14} color={color} seed={seed + 3} />
          <Block x={43} y={70} a={20} h={height} color={color} seed={seed} />
          {isTech && <Dish x={43} y={60 - height} />}
        </>
      );
    case 1:
      return (
        <>
          <Block x={50} y={70} a={26} h={height - 16} color={color} seed={seed} />
          <Block x={50} y={76 - height} a={15} h={18} color={color} seed={seed + 5} />
          {isTech ? <Dish x={50} y={50 - height} /> : <Mast x={50} y={50 - height} color={color} />}
        </>
      );
    case 2:
      return (
        <>
          <Block x={31} y={63} a={14} h={height - 8} color={color} seed={seed + 1} />
          <Block x={62} y={70} a={20} h={height - 6} color={color} seed={seed} />
          {isTech && <Dish x={62} y={66 - height} />}
        </>
      );
    default:
      return (
        <>
          <Block x={50} y={70} a={23} h={height} color={color} seed={seed} />
          {isTech ? <Dish x={50} y={59 - height} /> : <Mast x={50} y={59 - height} color={color} />}
        </>
      );
  }
}

function Mast({ x, y, color }: { x: number; y: number; color: string }): React.ReactElement {
  return (
    <>
      <path d={`M${x} ${y}v-9`} {...line} stroke={color} strokeWidth="2" />
      <circle cx={x} cy={y - 10} r="2" fill="#ff5a5a" />
    </>
  );
}

function Dish({ x, y }: { x: number; y: number }): React.ReactElement {
  return (
    <>
      <path d={`M${x} ${y}v-6`} {...line} stroke="#dffcf7" strokeWidth="2" />
      <path d={`M${x - 8} ${y - 13}a9 9 0 0 0 14 10z`} fill="#dffcf7" />
      <path d={`M${x - 1} ${y - 8}l6-6`} {...line} stroke="#dffcf7" strokeWidth="1.500" />
    </>
  );
}

/** Drawing of a place, 100 x 72, standing on the bottom edge. */
export function Building({ location }: { location: Location }): React.ReactElement {
  const kind = getPlaceKind(location);
  const { color } = placeKinds[kind];
  let drawing: React.ReactElement;
  switch (kind) {
    case "gym":
      drawing = (
        <>
          <Block x={50} y={70} a={31} h={20} color={color} seed={6} />
          <path d="M36 20h28" {...line} stroke="#fff" strokeWidth="4" />
          <path d="M36 11v18M64 11v18" {...line} stroke="#fff" strokeWidth="6" />
          <path d="M29 15v10M71 15v10" {...line} stroke="#fff" strokeWidth="5" />
        </>
      );
      break;
    case "university":
      drawing = <Columns color={color} />;
      break;
    case "service":
      drawing = drawService(location, color);
      break;
    case "special":
      drawing = drawSpecial(location, color);
      break;
    default:
      drawing = drawTower(location, color, kind === "tech");
  }
  return (
    <svg viewBox="0 0 100 74" width="100%" height="100%" aria-hidden="true" style={{ display: "block" }}>
      <ellipse cx="50" cy="63" rx="40" ry="10" fill="#000" opacity="0.4" />
      {drawing}
    </svg>
  );
}
