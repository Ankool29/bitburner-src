import React from "react";

import Typography from "@mui/material/Typography";

import useMediaQuery from "@mui/material/useMediaQuery";
import { mobileQuery } from "../../ui/React/ResponsiveLayout";
import { Settings } from "../../Settings/Settings";

export function NoOpenScripts() {
  const mobile = useMediaQuery(mobileQuery);
  if (mobile) {
    return (
      <>
        <Typography variant="h4">Aucun script ouvert</Typography>
        <Typography>
          Pour créer ou rouvrir un script, touche « Terminal » et tape <code>nano</code> suivi de son nom, par exemple :
        </Typography>
        <Typography color="warning.main">nano essai.js</Typography>
      </>
    );
  }
  return (
    <div
      style={{
        display: "flex",
        height: "100%",
        width: "100%",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <span style={{ color: Settings.theme.primary, fontSize: "20px", textAlign: "center" }}>
        <Typography variant="h4">No open files</Typography>
        <Typography variant="h5">
          Use <code>nano FILENAME</code> in
          <br />
          the terminal to open files
        </Typography>
      </span>
    </div>
  );
}
