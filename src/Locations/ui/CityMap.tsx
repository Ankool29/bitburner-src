import React from "react";
import { Box, ButtonBase, Typography } from "@mui/material";
import { LocationName } from "@enums";
import { Settings } from "../../Settings/Settings";
import type { City } from "../City";
import type { Location } from "../Location";
import { drawCity, getLocationLetter, mapColumns, mapWidth, type Ink } from "./cityMapArt";

/** Only the letters which the drawing and the name of the place do not already explain. */
const legend = [
  ["C", "entreprise"],
  ["T", "vend serveurs et RAM"],
  ["?", "lieu spécial"],
];

const lineHeight = 1.15;
/** Width of a character of the font of the game, for a size of 1 */
const charWidth = 0.6;

interface Props {
  city: City;
  /** Names of the companies the player works for */
  employers: string[];
  onVisit: (location: Location) => void;
}

/** Phone version of the city map: drawn with text like the original, but with every place named and easy to touch. */
export function CityMap({ city, employers, onVisit }: Props): React.ReactElement {
  const { lines, places } = drawCity(city, employers);
  // The travel agency shares its letter with the shops, but its drawing is a plane without any letter.
  const letters = places
    .filter(({ location }) => location.name !== LocationName.TravelAgency)
    .map(({ location }) => getLocationLetter(location));
  const { theme } = Settings;
  const colors: Record<Ink, string> = {
    scenery: theme.primarydark,
    building: theme.primary,
    letter: theme.maplocation,
    name: theme.maplocation,
    job: theme.money,
  };

  return (
    <Box sx={{ maxWidth: 500, mx: "auto", containerType: "inline-size" }}>
      <Typography component="div" sx={{ "&&&": { fontSize: "0.75rem" }, mb: 1 }}>
        {legend
          .filter(([letter]) => letters.includes(letter))
          .map(([letter, label]) => (
            <Box key={letter} component="span" sx={{ mr: 1.5, whiteSpace: "nowrap" }}>
              <b style={{ color: colors.letter }}>{letter}</b> {label}
            </Box>
          ))}
      </Typography>
      <Typography
        component="div"
        role="group"
        aria-label={`Carte de ${city.name}`}
        sx={{
          "&&&": { fontSize: `calc(100cqw / ${mapWidth * charWidth})`, lineHeight },
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div aria-hidden="true">
          {lines.map((runs, i) => (
            <div key={i} style={{ whiteSpace: "pre", height: `${lineHeight}em` }}>
              {runs.map(({ text, ink }, k) => (
                <span
                  key={k}
                  style={{ color: colors[ink], fontWeight: ink === "letter" || ink === "name" ? "bold" : undefined }}
                >
                  {text}
                </span>
              ))}
            </div>
          ))}
        </div>
        {places.map(({ location, column, top, height }) => (
          <ButtonBase
            key={location.name}
            data-place={location.name}
            aria-label={location.name}
            onClick={() => onVisit(location)}
            sx={{
              "&&&": {
                position: "absolute",
                fontSize: "inherit",
                left: `${(column * 100) / mapColumns}%`,
                width: `${100 / mapColumns}%`,
                top: `${top * lineHeight}em`,
                height: `${height * lineHeight}em`,
              },
              "&:active": { outline: `1px solid ${theme.maplocation}`, outlineOffset: "-1px" },
            }}
          />
        ))}
      </Typography>
    </Box>
  );
}
