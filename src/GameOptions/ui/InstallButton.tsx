import React, { useEffect, useState } from "react";
import { Button, useMediaQuery } from "@mui/material";
import InstallMobileIcon from "@mui/icons-material/InstallMobile";
import { mobileQuery } from "../../ui/React/ResponsiveLayout";

/** Not in the standard DOM types: only Chromium browsers have it. */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
}

declare global {
  interface Window {
    /** Set by index.html while the browser offers to install the game. */
    bitburnerInstallPrompt?: InstallPromptEvent;
  }
}

/** Shown on phones, only while the game can be installed. */
export function InstallButton(): React.ReactElement | null {
  const mobile = useMediaQuery(mobileQuery);
  const [offer, setOffer] = useState(window.bitburnerInstallPrompt);
  useEffect(() => {
    const update = () => setOffer(window.bitburnerInstallPrompt);
    update();
    window.addEventListener("bitburner-install-change", update);
    return () => window.removeEventListener("bitburner-install-change", update);
  }, []);

  if (!mobile || !offer) return null;
  return (
    <Button
      fullWidth
      startIcon={<InstallMobileIcon />}
      sx={{ mb: 1 }}
      onClick={() => {
        // An offer can only be used once.
        window.bitburnerInstallPrompt = undefined;
        setOffer(undefined);
        offer.prompt().catch(console.error);
      }}
    >
      Installer sur l’écran d’accueil
    </Button>
  );
}
