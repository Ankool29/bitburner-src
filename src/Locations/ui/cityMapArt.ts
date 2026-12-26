import { CityName, LocationName, LocationType } from "@enums";
import type { City } from "../City";
import type { Location } from "../Location";
import { Locations } from "../Locations";

/** Letter which stands for a location on the maps. */
export function getLocationLetter(location: Location): string {
  let letter = "X";
  if (location.types.includes(LocationType.Company)) letter = "C";
  if (location.types.includes(LocationType.Gym)) letter = "G";
  if (location.types.includes(LocationType.Hospital)) letter = "H";
  if (location.types.includes(LocationType.Slums)) letter = "S";
  if (location.types.includes(LocationType.StockMarket)) letter = "$";
  if (location.types.includes(LocationType.TechVendor)) letter = "T";
  if (location.types.includes(LocationType.TravelAgency)) letter = "T";
  if (location.types.includes(LocationType.University)) letter = "U";
  if (location.types.includes(LocationType.Casino)) letter = "¢";
  if (location.types.includes(LocationType.Special)) letter = "?";
  return letter;
}

// In the drawings, @ is replaced with the letter of the location.
const towers = [
  String.raw`
     _|_
  __|:::|
 |::|:::|__
 |::|:@:|::|
_|::|:::|::|_`,
  String.raw`
   .---.
   |: :|
 .-|: :|-.
 |:|:@:|:|
 |_|:_:|_|`,
  String.raw`
  ______
 |::::::|
 |::::::|__
 |:: @ :|::|
 |::|_|:|::|`,
  String.raw`
     ^
    /:\
   |:::|
 __|:@:|__
|::|:::|::|`,
];
const techTowers = [
  String.raw`
  \_)
 __|_____
|==|:::|=|
|==|:@:|=|
|==|:::|=|`,
  String.raw`
     (_/
 _____|__
|:::::|==|
|::@::|==|
|:|_|:|==|`,
];
const gym = String.raw`
[]=======[]
 _________
|::|   |::|
|::| @ |::|
|::|___|::|`;
const university = String.raw`
     _
  .-' '-.
 /___@___\
  || || ||
 _||_||_||_`;
const hospital = String.raw`
    ___
  _| + |_
 |::   ::|
 |:: @ ::|
 |::|_|::|`;
const slums = String.raw`
    ___  |-
 __/___\_|_
/_\|   |/__\
|#|| @ ||##|
|_||___||_#|`;
const stockMarket = String.raw`
         _/
  /\  __/
_/  \/
|::| @ |::|
|::|___|::|`;
const casino = String.raw`
   \ * /
  .-"""-.
 /* * * *\
 |#  @  #|
 |#_|_|_#|`;
const plane = String.raw`
     .
 ___/ \___
'---. .---'
    | |
   '-^-'`;
const cityHall = String.raw`
    |>
   _|_
 /__@__\
 | | | |
_|_|_|_|_`;
const church = String.raw`
    +
   / \
 _/ o \_
|:: @ ::|
|::|_|::|`;
const arcade = String.raw`
 _________
| ARCADE  |
| [  @  ] |
|  +  ..  |
|_________|`;
const glitch = String.raw`
  __ ___
 |##_/##|
   |# @#|
 |#_# ##|
 |##|#_#|`;
const strange = String.raw`
  _____
 |#####|
 |# @ #|
 |#####|
 |##_##|`;

const specialArt: Partial<Record<LocationName, string>> = {
  [LocationName.Sector12CityHall]: cityHall,
  [LocationName.ChongqingChurchOfTheMachineGod]: church,
  [LocationName.NewTokyoArcade]: arcade,
  [LocationName.IshimaGlitch]: glitch,
};

const artHeight = 5;

function getArt(location: Location): string[] {
  const { name, types } = location;
  // Same name, same number: a building keeps its look from one visit to the next.
  let seed = 0;
  for (const char of name) seed = (seed * 31 + char.charCodeAt(0)) % 100003;
  let art = specialArt[name] ?? strange;
  if (types.includes(LocationType.TechVendor)) art = techTowers[seed % techTowers.length];
  else if (types.includes(LocationType.Company)) art = towers[seed % towers.length];
  else if (types.includes(LocationType.Gym)) art = gym;
  else if (types.includes(LocationType.University)) art = university;
  else if (types.includes(LocationType.Hospital)) art = hospital;
  else if (types.includes(LocationType.Slums)) art = slums;
  else if (types.includes(LocationType.StockMarket)) art = stockMarket;
  else if (types.includes(LocationType.Casino)) art = casino;
  else if (types.includes(LocationType.TravelAgency)) art = plane;
  return art.split("\n").slice(1);
}

/** What a character of the map belongs to, which decides its color. */
export type Ink = "scenery" | "building" | "letter" | "name" | "job";
export interface MapPlace {
  location: Location;
  column: number;
  /** First line, and number of lines */
  top: number;
  height: number;
}
export interface DrawnMap {
  lines: { text: string; ink: Ink }[][];
  places: MapPlace[];
}

export const mapWidth = 54;
export const mapColumns = 3;
const columnWidth = mapWidth / mapColumns;
/** The two outer characters of a column stay free for the metro line. */
const nameWidth = columnWidth - 2;

const landscapes: Record<CityName, { top?: string[]; bottom?: string[]; rivers: number[] }> = {
  [CityName.Sector12]: { rivers: [3] },
  [CityName.Aevum]: { rivers: [], bottom: ["sea"] },
  [CityName.Volhaven]: { rivers: [1, 3] },
  [CityName.Chongqing]: { rivers: [1], top: ["mountains"] },
  [CityName.NewTokyo]: { rivers: [], top: ["mountains"], bottom: ["sea"] },
  [CityName.Ishima]: { rivers: [], top: ["sea"], bottom: ["sea"] },
};
const sceneryArt: Record<string, string[]> = {
  sea: [
    String.raw`                                      _|_             `,
    String.raw` ~~  ~~~   ~~    ~~~~   ~~   ~~~  ~~  \___/  ~~~   ~~ `,
    String.raw`~~~~   ~~~~~   ~~~    ~~~~~    ~~~~~  ~~~   ~~~~  ~~~~`,
  ],
  mountains: [
    String.raw`       /\                  /\              /\         `,
    String.raw`   /\ /**\     /\     /\  /**\    /\      /**\   /\   `,
    String.raw`  /  \    \_  /  \   /  \/    \  /  \  __/    \ /  \  `,
    String.raw`_/    \     \/    \_/          \/    \/        \    \_`,
  ],
  river: [
    String.raw` ~~~~   ~~   ~~~~~~   ~~~   ~~~~   ~~~~~~   ~~   ~~~~~`,
    String.raw`~~   ~~~~~~   ~~   ~~~~~   ~~~   ~~~   ~~~~~~   ~~~~  `,
  ],
};

const kindOrder = ["C", "T", "G", "U", "H", "S", "$", "¢"];

function sortPlaces(city: City): Location[] {
  const rank = (location: Location) => {
    if (location.types.includes(LocationType.TravelAgency)) return kindOrder.length;
    if (location.types.includes(LocationType.Company) && !location.types.includes(LocationType.TechVendor)) return 0;
    const index = kindOrder.indexOf(getLocationLetter(location));
    return index === -1 ? kindOrder.length + 1 : index;
  };
  return city.locations
    .filter((name) => name !== LocationName.Void) // Secret place, which the original map does not show either
    .map((name) => Locations[name])
    .sort((a, b) => rank(a) - rank(b));
}

function wrap(name: string): string[] {
  const lines: string[] = [];
  for (const word of name.split(" ")) {
    const last = lines[lines.length - 1];
    if (last !== undefined && last.length + 1 + word.length <= nameWidth) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

/** Draw a city as text, for the width of a phone. The metro line winds past every place. */
export function drawCity(city: City, employers: string[]): DrawnMap {
  const chars: string[][] = [];
  const inks: Ink[][] = [];
  const write = (x: number, y: number, text: string, ink: Ink) => {
    while (chars.length <= y) {
      chars.push(new Array<string>(mapWidth).fill(" "));
      inks.push(new Array<Ink>(mapWidth).fill("scenery"));
    }
    [...text].forEach((char, i) => {
      if (char === " " || x + i < 0 || x + i >= mapWidth) return;
      chars[y][x + i] = char;
      inks[y][x + i] = ink;
    });
  };
  const landscape = landscapes[city.name];
  let y = 0;
  const writeScenery = (kind: string) => {
    for (const text of sceneryArt[kind]) write(0, y++, text, "scenery");
  };

  landscape.top?.forEach(writeScenery);
  const sorted = sortPlaces(city);
  const places: MapPlace[] = [];
  const rows = Math.ceil(sorted.length / mapColumns);
  for (let row = 0; row < rows; row++) {
    const start = y;
    if (landscape.rivers.includes(row)) writeScenery("river");
    const top = y;
    const inRow = sorted.slice(row * mapColumns, (row + 1) * mapColumns);
    const captions = inRow.map((location) => wrap(location.name));
    const jobs = inRow.map((location) => employers.includes(location.name));
    const captionHeight = Math.max(...captions.map((caption, i) => caption.length + (jobs[i] ? 1 : 0)));
    const track = top + artHeight + captionHeight;
    inRow.forEach((location, column) => {
      const left = column * columnWidth;
      const art = getArt(location);
      const artLeft = left + Math.floor((columnWidth - Math.max(...art.map((text) => text.length))) / 2);
      art.forEach((text, i) => {
        write(artLeft, top + i, text.replace("@", " "), "building");
        if (text.includes("@")) write(artLeft + text.indexOf("@"), top + i, getLocationLetter(location), "letter");
      });
      const center = (text: string) => left + Math.floor((columnWidth - text.length) / 2);
      captions[column].forEach((text, i) => write(center(text), top + artHeight + i, text, "name"));
      if (jobs[column]) {
        write(center("*ton emploi*"), top + artHeight + captions[column].length, "*ton emploi*", "job");
      }
      places.push({ location, column, top, height: artHeight + captionHeight + 1 });
    });

    // The metro goes down on the right, then on the left, and so on.
    const isLast = row === rows - 1;
    const goesRight = row % 2 === 0;
    const from = 1;
    const to = mapWidth - 2;
    write(from, track, "-".repeat(to - from + 1), "scenery");
    inRow.forEach((_, column) => write(column * columnWidth + columnWidth / 2 - 1, track, "x", "scenery"));
    if (row === 0) write(from, track, "o", "scenery");
    else write(goesRight ? 0 : to + 1, track, goesRight ? "\\" : "/", "scenery");
    if (isLast) write(goesRight ? to : from, track, "o", "scenery");
    else write(goesRight ? to + 1 : 0, track, goesRight ? "\\" : "/", "scenery");
    if (row > 0) {
      for (let line = start; line < track; line++) {
        const side = goesRight ? 0 : mapWidth - 1;
        write(side, line, "|", "scenery");
      }
    }
    y = track + 1;
  }
  landscape.bottom?.forEach(writeScenery);

  const lines = chars.map((row, i) => {
    const runs: { text: string; ink: Ink }[] = [];
    row.forEach((char, x) => {
      const last = runs[runs.length - 1];
      if (last?.ink === inks[i][x]) last.text += char;
      else runs.push({ text: char, ink: inks[i][x] });
    });
    return runs;
  });
  return { lines, places };
}
