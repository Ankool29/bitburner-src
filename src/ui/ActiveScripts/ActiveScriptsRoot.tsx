/**
 * Root React Component for the "Active Scripts" UI page. This page displays
 * and provides information about all of the player's scripts that are currently running
 */
import React, { useEffect, useState } from "react";
import { Box, Button, Tab, Tabs, useMediaQuery } from "@mui/material";

import { MyScriptsPage } from "./MyScriptsPage";
import { ActiveScriptsPage } from "./ActiveScriptsPage";
import { RecentScriptsPage } from "./RecentScriptsPage";
import { RecentErrorsPage } from "../../ErrorHandling/RecentErrorsPage";
import { useRerender } from "../React/hooks";
import { mobileMedia, mobileQuery } from "../React/ResponsiveLayout";
import { errorModalsAreSuppressed, ErrorState, toggleSuppressErrorModals } from "../../ErrorHandling/ErrorState";
import { OptionSwitch } from "../React/OptionSwitch";
import { killAllScripts } from "../../Netscript/killWorkerScript";
import { ComplexPage, SimplePage } from "@enums";
import { Router } from "../Router";
import { Settings } from "../../Settings/Settings";

type ActiveScriptsTab = ComplexPage.ActiveScripts | SimplePage.RecentlyKilledScripts | SimplePage.RecentErrors;

export type ComponentProps = {
  page: ActiveScriptsTab;
  serverName?: string;
};

export function ActiveScriptsRoot({ page, serverName }: ComponentProps): React.ReactElement {
  const [tab, setTab] = useState<ActiveScriptsTab>(page);
  const mobile = useMediaQuery(mobileQuery);
  useRerender(400);

  useEffect(() => {
    // On phones, the number of errors is shown on the tab, and the list of scripts always comes first.
    if (ErrorState.UnreadErrors > 0 && !window.matchMedia(mobileQuery).matches) {
      handleChange(null, SimplePage.RecentErrors);
    }
  }, []);

  function handleChange(
    __event: React.SyntheticEvent | null,
    tab: ComplexPage.ActiveScripts | SimplePage.RecentlyKilledScripts | SimplePage.RecentErrors,
  ): void {
    setTab(tab);
    if (tab === ComplexPage.ActiveScripts) {
      Router.toPage(tab, {});
    } else {
      Router.toPage(tab);
    }
  }

  function errorTabText(): string {
    const label = mobile ? "Erreurs" : "Recent Errors";
    if (!ErrorState.UnreadErrors || tab === SimplePage.RecentErrors) {
      return label;
    }
    return `${label} (${ErrorState.UnreadErrors})`;
  }

  return (
    <>
      <Box sx={{ display: "flex", alignItems: "center", [mobileMedia]: { flexWrap: "wrap", gap: 1 } }}>
        <Tabs
          variant={mobile ? "fullWidth" : "standard"}
          value={tab}
          onChange={handleChange}
          sx={{
            minHeight: "fit-content",
            [mobileMedia]: { flexBasis: "100%" },
            "& .MuiButtonBase-root.MuiTab-root": {
              margin: 0,
              padding: "10px",
              whiteSpace: "pre",
              minHeight: "40px",
            },
          }}
        >
          <Tab label={mobile ? "Mes scripts" : "Active"} value={ComplexPage.ActiveScripts} />
          <Tab label={mobile ? "Historique" : "Recently Killed"} value={SimplePage.RecentlyKilledScripts} />
          <Tab label={errorTabText()} value={SimplePage.RecentErrors} />
        </Tabs>
        {mobile && tab !== SimplePage.RecentErrors ? null : Settings.SuppressErrorModals ? (
          !mobile && <div style={{ width: "15%" }}></div>
        ) : (
          <OptionSwitch
            checked={errorModalsAreSuppressed()}
            onChange={(newValue) => toggleSuppressErrorModals(newValue)}
            text={mobile ? "Masquer les fenêtres d’erreur (5 min)" : "Suppress error modals (5 min)"}
            tooltip={
              <>
                If this is set, no error modals will be shown for the next five minutes, and only log errors to the
                Recent Errors page.
              </>
            }
            wrapperStyles={{ marginLeft: mobile ? 0 : "20px" }}
          />
        )}
        {!mobile && (
          <Button color="error" onClick={killAllScripts} sx={{ margin: 0 }}>
            Kill All Scripts
          </Button>
        )}
      </Box>

      {tab === ComplexPage.ActiveScripts &&
        (mobile ? <MyScriptsPage serverName={serverName} /> : <ActiveScriptsPage serverName={serverName} />)}
      {tab === SimplePage.RecentlyKilledScripts && <RecentScriptsPage />}
      {tab === SimplePage.RecentErrors && <RecentErrorsPage />}
    </>
  );
}
