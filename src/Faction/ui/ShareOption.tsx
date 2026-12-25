import React, { useState } from "react";

import { Box, TextField, useMediaQuery } from "@mui/material";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import Tooltip from "@mui/material/Tooltip";
import InfoIcon from "@mui/icons-material/Info";

import { Player } from "@player";
import {
  calculateCurrentShareBonus,
  calculateShareBonusWithAdditionalThreads,
  pendingUIShareJobIds,
  ShareBonusTime,
  startSharing,
} from "../../NetworkShare/Share";
import { formatRam, formatNumber } from "../../ui/formatNumber";
import { dialogBoxCreate } from "../../ui/React/DialogBox";
import { useCycleRerender } from "../../ui/React/hooks";
import { mobileQuery } from "../../ui/React/ResponsiveLayout";
import { roundToTwo } from "../../utils/helpers/roundToTwo";

export function ShareOption({ rerender }: { rerender: () => void }): React.ReactElement {
  const [ram, setRam] = useState<number>(0);
  useCycleRerender();
  const mobile = useMediaQuery(mobileQuery);

  const home = Player.getHomeComputer();
  const threads = Math.floor(ram / 4);
  const ramUsage = roundToTwo(4 * threads);

  function onShare(): void {
    if (threads === 0) {
      return;
    }
    if (!Number.isFinite(threads) || threads < 0) {
      dialogBoxCreate("Invalid RAM amount.");
      return;
    }
    const freeRAM = home.maxRam - home.ramUsed;
    if (ramUsage > freeRAM + 0.001) {
      dialogBoxCreate("Not enough RAM.");
      return;
    }

    home.updateRamUsed(roundToTwo(home.ramUsed + ramUsage));
    const end = startSharing(threads, home.cpuCores);
    const jobId = window.setTimeout(() => {
      end();
      if (pendingUIShareJobIds.includes(jobId)) {
        home.updateRamUsed(roundToTwo(home.ramUsed - ramUsage));
      }
      rerender();
    }, ShareBonusTime);
    pendingUIShareJobIds.push(jobId);
    rerender();
  }

  if (mobile) {
    const freeRam = Math.max(0, home.maxRam - home.ramUsed);
    return (
      <Paper sx={{ p: 1 }}>
        <Typography variant="body2" color="secondary">
          Prête la RAM libre de home pendant {ShareBonusTime / 1000} secondes : ta réputation monte plus vite. Elle est
          prêtée par tranches de 4 Go, puis rendue.
        </Typography>
        <Typography>
          RAM libre : {formatRam(freeRam)}
          <br />
          Bonus actuel : ×{formatNumber(calculateCurrentShareBonus(), 3)}
          {threads > 0 &&
            `, avec ${formatRam(ramUsage)} : ×${formatNumber(
              calculateShareBonusWithAdditionalThreads(threads, home.cpuCores),
              3,
            )}`}
        </Typography>
        <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto auto", gap: 1, mt: 1 }}>
          <TextField
            size="small"
            value={ram}
            inputProps={{ inputMode: "decimal", "aria-label": "RAM à prêter, en Go" }}
            onChange={(event) => {
              const value = event.target.value === "" ? 0 : Number.parseFloat(event.target.value);
              if (Number.isFinite(value) && value >= 0) setRam(value);
            }}
          />
          <Button onClick={() => setRam(Math.floor(freeRam / 4) * 4)}>Maximum</Button>
          <Button onClick={onShare} disabled={threads === 0} sx={{ "&&&.Mui-disabled": { opacity: 0.4 } }}>
            Prêter
          </Button>
        </Box>
      </Paper>
    );
  }

  return (
    <Paper sx={{ my: 1, p: 1 }}>
      <Typography>
        You can share free RAM of your home computer with your factions to get a bonus multiplier for reputation gain.
        Each time you share your free RAM, you get a boost for {ShareBonusTime / 1000} seconds. After that, you lose the
        boost and get back your shared RAM. You can share free RAM of other servers that you have admin rights to by
        using the ns.share() API.
        <br />
        Free RAM on home computer: {formatRam(home.maxRam - home.ramUsed)}.
        <br />
        Current bonus: {formatNumber(calculateCurrentShareBonus(), 6)}. Bonus with {formatRam(ramUsage)}:{" "}
        {formatNumber(calculateShareBonusWithAdditionalThreads(threads, home.cpuCores), 6)}
      </Typography>

      <Typography component="div" style={{ display: "flex" }}>
        <TextField
          value={ram}
          onChange={(event) => {
            if (event.target.value === "") {
              setRam(0);
              return;
            }
            const value = Number.parseFloat(event.target.value);
            if (!Number.isFinite(value) || value < 0) {
              return;
            }
            setRam(value);
          }}
        />
        <Tooltip
          title={
            <Typography>
              RAM shared via this tool is rounded down to the nearest multiple of 4.
              <br />
              For example, a value of 18 GB results in 16 GB.
            </Typography>
          }
        >
          <Typography component="div" style={{ display: "flex", alignItems: "center" }}>
            <Button onClick={onShare}>Share</Button>
            <InfoIcon sx={{ fontSize: "1.5em", marginLeft: "10px" }} />
          </Typography>
        </Tooltip>
      </Typography>
    </Paper>
  );
}
