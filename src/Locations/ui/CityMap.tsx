import React from "react";
import { Box, ButtonBase, Typography } from "@mui/material";
import { CityName, LocationName, LocationType } from "@enums";
import type { City } from "../City";
import type { Location } from "../Location";
import { Locations } from "../Locations";
import { Building, getPlaceKind, placeKinds, type PlaceKind } from "./CityMapBuildings";

interface Scenery {
  ground: string;
  top?: "sea" | "mountains";
  bottom?: "sea";
  /** The river flows after these rows of buildings */
  rivers: number[];
}

/** Only decoration: each city gets its own landscape. */
const sceneries: Record<CityName, Scenery> = {
  [CityName.Sector12]: { ground: "#16241f", rivers: [3] },
  [CityName.Aevum]: { ground: "#1b2030", rivers: [], bottom: "sea" },
  [CityName.Volhaven]: { ground: "#14261d", rivers: [1, 3] },
  [CityName.Chongqing]: { ground: "#26211a", rivers: [1], top: "mountains" },
  [CityName.NewTokyo]: { ground: "#241a2b", rivers: [], top: "mountains", bottom: "sea" },
  [CityName.Ishima]: { ground: "#1c2820", rivers: [], top: "sea", bottom: "sea" },
};

const columns = 3;
const width = 360;
const columnWidth = width / columns;
const edgeHeight = 38;
const riverHeight = 30;
/** The middle column sits a bit lower, so that the streets are not all straight. */
const middleShift = 12;

const kindOrder = Object.keys(placeKinds) as PlaceKind[];

export function sortPlaces(city: City): Location[] {
  return city.locations
    .filter((name) => name !== LocationName.Void) // Secret place, which the original map does not show either
    .map((name) => Locations[name])
    .sort((a, b) => kindOrder.indexOf(getPlaceKind(a)) - kindOrder.indexOf(getPlaceKind(b)));
}

function Tree({ x, y }: { x: number; y: number }): React.ReactElement {
  return (
    <>
      <path d={`M${x} ${y}v-5`} stroke="#6b4a32" strokeWidth="2" />
      <circle cx={x} cy={y - 9} r="6" fill="#2f7d4b" />
      <circle cx={x - 2} cy={y - 11} r="2.5" fill="#4fae6c" />
    </>
  );
}

interface Layout {
  rowTops: number[];
  rowHeight: number;
  height: number;
  riverTops: number[];
}

function Background({ scenery, layout, places }: { scenery: Scenery; layout: Layout; places: number }) {
  const { rowTops, rowHeight, height, riverTops } = layout;
  // A line across the map which follows the shift of the middle column
  const across = (y: number) => `M-5 ${y}C80 ${y} 90 ${y + middleShift} 180 ${y + middleShift}S280 ${y} 365 ${y}`;
  const back = (y: number) => `L365 ${y}C280 ${y} 270 ${y + middleShift} 180 ${y + middleShift}S80 ${y} -5 ${y}z`;
  const cityTop = rowTops[0];
  const cityBottom = rowTops[rowTops.length - 1] + rowHeight;
  const avenue = (x: number) => `M${x} ${scenery.top ? cityTop : -5}V${cityBottom + 6}`;
  const streets = rowTops.map((top) => across(top + rowHeight));
  if (scenery.top) streets.unshift(across(cityTop));
  const roads = [avenue(columnWidth), avenue(columnWidth * 2), ...streets].join("");
  const parks: React.ReactElement[] = [];
  for (let i = places; i < rowTops.length * columns; i++) {
    const x = (i % columns) * columnWidth;
    const y = rowTops[Math.floor(i / columns)] + (i % columns === 1 ? middleShift : 0);
    parks.push(
      <React.Fragment key={i}>
        <rect x={x + 14} y={y + 14} width={columnWidth - 28} height={rowHeight - 26} rx="12" fill="#1f5135" />
        <ellipse cx={x + 66} cy={y + rowHeight * 0.62} rx="22" ry="9" fill="#1f5f8a" />
        <Tree x={x + 30} y={y + rowHeight * 0.45} />
        <Tree x={x + 50} y={y + rowHeight * 0.38} />
        <Tree x={x + 92} y={y + rowHeight * 0.5} />
        <Tree x={x + 34} y={y + rowHeight * 0.78} />
      </React.Fragment>,
    );
  }
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
    >
      <rect width={width} height={height} fill={scenery.ground} />
      {parks}
      {riverTops.map((top) => (
        <React.Fragment key={top}>
          <path d={across(top + 3) + back(top + riverHeight - 1)} fill="#17496f" />
          <path d={across(top + 12)} fill="none" stroke="#3f86b5" strokeWidth="1.5" strokeDasharray="16 22" />
          <path d={across(top + 20)} fill="none" stroke="#3f86b5" strokeWidth="1.5" strokeDasharray="10 30" />
        </React.Fragment>
      ))}
      <path d={roads} fill="none" stroke="#05080c" strokeWidth="11" />
      <path d={roads} fill="none" stroke="#39424e" strokeWidth="8" />
      <path d={roads} fill="none" stroke="#c9b458" strokeWidth="1" strokeDasharray="6 7" />
      {scenery.top === "sea" && (
        <>
          <path
            d={`M-5 -5H365V${edgeHeight - 12}Q270 ${edgeHeight + 2} 180 ${edgeHeight - 8}T-5 ${edgeHeight - 10}z`}
            fill="#17496f"
          />
          <path d="M20 10h26M90 16h30M170 9h22M240 17h30M310 9h26" stroke="#3f86b5" strokeWidth="1.5" />
        </>
      )}
      {scenery.top === "mountains" && (
        <>
          <path d="M-5 36L30 10L62 34L104 4L150 36L196 12L236 35L290 3L330 30L365 14V37H-5z" fill="#39465a" />
          <path d="M104 4L92 13L101 12L107 16L117 14zM290 3L276 13L286 12L293 16L304 14z" fill="#e6edf7" />
        </>
      )}
      {scenery.bottom === "sea" && (
        <>
          <path
            d={`M-5 ${height + 5}V${height - edgeHeight + 12}Q90 ${height - edgeHeight + 24} 180 ${
              height - edgeHeight + 18
            }T365 ${height - edgeHeight + 12}V${height + 5}z`}
            fill="#17496f"
          />
          <path
            d={`M24 ${height - 10}h28M96 ${height - 6}h22M150 ${height - 12}h30M326 ${height - 9}h24`}
            stroke="#3f86b5"
            strokeWidth="1.5"
          />
          <path d={`M250 ${height - 11}h36l-6 7h-24zM262 ${height - 12}v-6h12v6z`} fill="#dfe7f2" />
        </>
      )}
    </svg>
  );
}

function computeLayout(scenery: Scenery, places: number): Layout {
  const rows = Math.ceil(places / columns);
  // Small towns get bigger buildings, large ones stay close to the height of one screen.
  const rowHeight = Math.min(150, Math.max(98, Math.floor(560 / rows)));
  const rowTops: number[] = [];
  const riverTops: number[] = [];
  let y = scenery.top ? edgeHeight : 0;
  for (let row = 0; row < rows; row++) {
    if (row > 0 && scenery.rivers.includes(row)) {
      riverTops.push(y + 4);
      y += riverHeight + 6;
    }
    rowTops.push(y);
    y += rowHeight;
  }
  return { rowTops, rowHeight, riverTops, height: y + middleShift + (scenery.bottom ? edgeHeight : 8) };
}

interface Props {
  city: City;
  /** Names of the companies the player works for */
  employers: string[];
  onVisit: (location: Location) => void;
}

/** Phone version of the city: an illustrated map where every place shows its name. */
export function CityMap({ city, employers, onVisit }: Props): React.ReactElement {
  const places = sortPlaces(city);
  const scenery = sceneries[city.name];
  const layout = computeLayout(scenery, places.length);
  const kinds = kindOrder.filter((kind) => places.some((place) => getPlaceKind(place) === kind));

  return (
    <Box sx={{ maxWidth: 560, mx: "auto" }}>
      <Box sx={{ display: "flex", flexWrap: "wrap", columnGap: 1.5, mb: 0.5 }}>
        {kinds.map((kind) => (
          <Typography key={kind} component="span" sx={{ "&&&": { fontSize: "0.75rem" }, whiteSpace: "nowrap" }}>
            <Box
              component="span"
              sx={{ display: "inline-block", width: 9, height: 9, mr: 0.5, bgcolor: placeKinds[kind].color }}
            />
            {placeKinds[kind].label}
          </Typography>
        ))}
      </Box>
      <Box
        role="group"
        aria-label={`Carte de ${city.name}`}
        sx={{ position: "relative", height: layout.height, borderRadius: 1, overflow: "hidden" }}
      >
        <Background scenery={scenery} layout={layout} places={places.length} />
        {places.map((place, i) => {
          const column = i % columns;
          const kind = getPlaceKind(place);
          const employed = employers.includes(place.name);
          const extraAction = kind !== "special" && place.types.includes(LocationType.Special);
          return (
            <ButtonBase
              key={place.name}
              data-place={place.name}
              onClick={() => onVisit(place)}
              sx={{
                "&&&": {
                  position: "absolute",
                  left: `${(column * 100) / columns}%`,
                  top: layout.rowTops[Math.floor(i / columns)] + (column === 1 ? middleShift : 0) + 5,
                  width: `${100 / columns}%`,
                  height: layout.rowHeight - 10,
                  minHeight: 0,
                  p: "0 7px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "flex-end",
                },
                "&:active": { bgcolor: "rgba(255,255,255,0.15)" },
              }}
            >
              <Box sx={{ flex: "1 1 0", minHeight: 0, width: "100%" }}>
                <Building location={place} />
              </Box>
              <Box
                component="span"
                sx={{
                  maxWidth: "100%",
                  px: "3px",
                  borderRadius: "3px",
                  bgcolor: "rgba(5,8,12,0.78)",
                  color: "#fff",
                  fontFamily: "inherit",
                  fontSize: "12px",
                  fontWeight: "bold",
                  lineHeight: 1.12,
                  overflowWrap: "anywhere",
                }}
              >
                {place.name}
                {employed && <Box sx={{ color: "#8dff9f" }}>Ton emploi</Box>}
                {extraAction && <Box sx={{ color: placeKinds.special.color }}>+ lieu spécial</Box>}
              </Box>
            </ButtonBase>
          );
        })}
      </Box>
    </Box>
  );
}
