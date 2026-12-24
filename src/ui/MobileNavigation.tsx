import { mobileMedia } from "./React/ResponsiveLayout";
import { OverviewEvents } from "./React/Overview";
import React, { useState } from "react";
import {
  BottomNavigation,
  BottomNavigationAction,
  Paper,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  ListSubheader,
} from "@mui/material";
import TerminalIcon from "@mui/icons-material/Terminal";
import CodeIcon from "@mui/icons-material/Code";
import CreateIcon from "@mui/icons-material/Create";
import EqualizerIcon from "@mui/icons-material/Equalizer";
import CloseIcon from "@mui/icons-material/Close";
import MenuIcon from "@mui/icons-material/Menu";
import ComputerIcon from "@mui/icons-material/Computer";
import BugReportIcon from "@mui/icons-material/BugReport";
import ContactsIcon from "@mui/icons-material/Contacts";
import DoubleArrowIcon from "@mui/icons-material/DoubleArrow";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import PeopleAltIcon from "@mui/icons-material/PeopleAlt";
import LocationCityIcon from "@mui/icons-material/LocationCity";
import AirplanemodeActiveIcon from "@mui/icons-material/AirplanemodeActive";
import WorkIcon from "@mui/icons-material/Work";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import BusinessIcon from "@mui/icons-material/Business";
import SportsMmaIcon from "@mui/icons-material/SportsMma";
import FormatBoldIcon from "@mui/icons-material/FormatBold";
import CheckIcon from "@mui/icons-material/Check";
import HelpIcon from "@mui/icons-material/Help";
import SettingsIcon from "@mui/icons-material/Settings";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import ShareIcon from "@mui/icons-material/Share";
import BiotechIcon from "@mui/icons-material/Biotech";
import BorderInnerSharpIcon from "@mui/icons-material/BorderInnerSharp";

import { isSimplePage, Page, Router } from "./Router";
import { Player } from "@player";
import { Settings } from "../Settings/Settings";
import { AugmentationName } from "@enums";
import { playerHasDiscoveredGo } from "../Go/effects/effect";
import { iTutorialNextStep } from "../InteractiveTutorial";
import { getTutorialTargetPage } from "./InteractiveTutorial/tutorialTarget";
import { hasDarknetAccess } from "../DarkNet/utils/darknetAuthUtils";

interface IProps {
  page: Page;
}

type MenuEntry = {
  label: string;
  page: Page;
  icon: React.ReactElement;
  context?: Record<string, never>;
};

export function MobileNavigation({ page }: IProps): React.ReactElement {
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const items = [
    { page: Page.Terminal, label: "Terminal", icon: <TerminalIcon /> },
    { page: Page.ScriptEditor, label: "Éditeur", icon: <CreateIcon /> },
    { page: Page.ActiveScripts, label: "Scripts", icon: <CodeIcon /> },
    { page: Page.Stats, label: "Stats", icon: <EqualizerIcon /> },
  ];
  // Same behavior as the desktop sidebar: opening the requested page completes the tutorial step.
  const tutorialTarget = getTutorialTargetPage();
  const targetInMenu = tutorialTarget !== null && !items.some((item) => item.page === tutorialTarget);
  const advanceTutorial = (destination: Page): void => {
    if (tutorialTarget === destination) iTutorialNextStep();
  };
  const selected = items.findIndex((item) => item.page === page);

  const canOpenAugmentations =
    Player.augmentations.length > 0 || Player.queuedAugmentations.length > 0 || Player.exploits.length > 0;
  const entries: { title: string; pages: MenuEntry[] }[] = [
    {
      title: "PIRATAGE",
      pages: [
        { label: "Terminal", page: Page.Terminal, icon: <TerminalIcon /> },
        { label: "Éditeur", page: Page.ScriptEditor, icon: <CreateIcon /> },
        { label: "Mes scripts", page: Page.ActiveScripts, icon: <CodeIcon /> },
        { label: "Programmes", page: Page.CreateProgram, icon: <BugReportIcon /> },
        { label: "Erreurs récentes", page: Page.RecentErrors, icon: <BugReportIcon /> },
        { label: "Historique des scripts", page: Page.RecentlyKilledScripts, icon: <ComputerIcon /> },
      ],
    },
    {
      title: "PERSONNAGE",
      pages: [
        { label: "Statistiques", page: Page.Stats, icon: <EqualizerIcon /> },
        { label: "Factions", page: Page.Factions, icon: <ContactsIcon /> },
        ...(canOpenAugmentations
          ? [{ label: "Augmentations", page: Page.Augmentations, icon: <DoubleArrowIcon /> }]
          : []),
        { label: "Hacknet", page: Page.Hacknet, icon: <AccountTreeIcon /> },
        ...(Player.sleeves.length > 0 ? [{ label: "Sleeves", page: Page.Sleeves, icon: <PeopleAltIcon /> }] : []),
        ...(Player.canAccessGrafting() ? [{ label: "Greffe", page: Page.Grafting, icon: <BiotechIcon /> }] : []),
        ...(Player.augmentations.some((aug) => aug.name === AugmentationName.StaneksGift1)
          ? [{ label: "Cadeau de Stanek", page: Page.StaneksGift, icon: <DoubleArrowIcon /> }]
          : []),
      ],
    },
    {
      title: "MONDE",
      pages: [
        { label: "Ville", page: Page.City, icon: <LocationCityIcon /> },
        { label: "Voyage", page: Page.Travel, icon: <AirplanemodeActiveIcon /> },
        ...(Object.values(Player.jobs).length > 0 ? [{ label: "Emploi", page: Page.Job, icon: <WorkIcon /> }] : []),
        ...(Player.hasWseAccount ? [{ label: "Bourse", page: Page.StockMarket, icon: <TrendingUpIcon /> }] : []),
        ...(Player.bladeburner ? [{ label: "Bladeburner", page: Page.Bladeburner, icon: <FormatBoldIcon /> }] : []),
        ...(Player.corporation ? [{ label: "Corporation", page: Page.Corporation, icon: <BusinessIcon /> }] : []),
        ...(Player.gang ? [{ label: "Gang", page: Page.Gang, icon: <SportsMmaIcon /> }] : []),
        ...(playerHasDiscoveredGo() ? [{ label: "IPvGO", page: Page.Go, icon: <BorderInnerSharpIcon /> }] : []),
        ...(hasDarknetAccess() ? [{ label: "Darknet", page: Page.DarkNet, icon: <ShareIcon /> }] : []),
      ],
    },
    {
      title: "AIDE ET PARAMÈTRES",
      pages: [
        { label: "Jalons", page: Page.Milestones, icon: <CheckIcon /> },
        { label: "Documentation", page: Page.Documentation, icon: <HelpIcon /> },
        { label: "Succès", page: Page.Achievements, icon: <EmojiEventsIcon /> },
        { label: "Options", page: Page.Options, icon: <SettingsIcon /> },
      ],
    },
  ];

  const navigate = (destination: Page): void => {
    setMenuAnchor(null);
    if (destination === Page.ScriptEditor) {
      Router.toPage(Page.ScriptEditor, {
        files: new Map(),
        options: { vim: Settings.MonacoDefaultToVim, hostname: Player.currentServer },
      });
    } else if (
      destination === Page.ActiveScripts ||
      destination === Page.Options ||
      destination === Page.Documentation
    ) {
      Router.toPage(destination, {});
    } else if (isSimplePage(destination)) {
      Router.toPage(destination);
    }
    advanceTutorial(destination);
  };

  return (
    <>
      <Paper
        className="bb-mobile-navigation"
        elevation={8}
        sx={{
          display: "none",
          [mobileMedia]: {
            display: "block",
            top: "calc(var(--bb-ui-top, 0px) + var(--bb-ui-height, 100dvh) - 60px - env(safe-area-inset-bottom, 0px))",
            bottom: "auto",
            left: "var(--bb-ui-left, 0px)",
            right: "auto",
            width: "var(--bb-ui-width, 100vw)",
          },
          position: "fixed",
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: (theme) => theme.zIndex.drawer + 1,
          paddingBottom: "env(safe-area-inset-bottom)",
          backgroundColor: "background.paper",
        }}
      >
        <BottomNavigation
          showLabels
          value={selected < 0 ? false : selected}
          onChange={(event, value: number) => {
            if (value === items.length) setMenuAnchor(event.currentTarget as HTMLElement);
            else navigate(items[value].page);
          }}
          sx={{
            height: 60,
            backgroundColor: "transparent",
            "& .MuiBottomNavigationAction-root": { minWidth: 0, padding: "6px 0", color: "secondary.main" },
            "& .MuiBottomNavigationAction-root.Mui-selected": { color: "primary.main" },
            "& .MuiBottomNavigationAction-label, & .MuiBottomNavigationAction-label.Mui-selected": {
              fontSize: "0.72rem",
            },
          }}
        >
          {items.map((item) => (
            <BottomNavigationAction
              key={item.label}
              label={item.label}
              icon={item.icon}
              sx={item.page === tutorialTarget ? { "&&&": { color: "error.main" } } : undefined}
            />
          ))}
          <BottomNavigationAction
            label="Menu"
            icon={<MenuIcon />}
            aria-haspopup="menu"
            sx={targetInMenu ? { "&&&": { color: "error.main" } } : undefined}
          />
        </BottomNavigation>
      </Paper>
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={() => setMenuAnchor(null)}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
        transformOrigin={{ vertical: "bottom", horizontal: "right" }}
        PaperProps={{ sx: { width: "100%" } }}
        MenuListProps={{
          sx: {
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            "& .MuiMenuItem-root": { px: 1 },
            "& .MuiSvgIcon-root": { color: "secondary.main" },
            "& .MuiTypography-body1": { fontSize: "0.9rem" },
          },
        }}
      >
        <MenuItem
          onClick={() => {
            setMenuAnchor(null);
            OverviewEvents.emit();
          }}
        >
          <ListItemIcon sx={{ minWidth: 34 }}>
            <EqualizerIcon />
          </ListItemIcon>
          <ListItemText primary="Résumé du personnage" />
        </MenuItem>
        <MenuItem onClick={() => setMenuAnchor(null)}>
          <ListItemIcon sx={{ minWidth: 34 }}>
            <CloseIcon />
          </ListItemIcon>
          <ListItemText primary="Fermer le menu" />
        </MenuItem>
        {entries.map((group) => [
          <ListSubheader
            key={group.title}
            disableSticky
            sx={{
              gridColumn: "1 / -1",
              px: 1,
              lineHeight: "32px",
              bgcolor: "transparent",
              borderTop: 1,
              borderColor: "divider",
              color: "secondary.main",
            }}
          >
            {group.title}
          </ListSubheader>,
          ...group.pages.map((entry) => (
            <MenuItem
              key={entry.label}
              selected={page === entry.page}
              onClick={() => navigate(entry.page)}
              sx={tutorialTarget === entry.page ? { "&&&, &&& .MuiSvgIcon-root": { color: "error.main" } } : undefined}
            >
              <ListItemIcon sx={{ minWidth: 34 }}>{entry.icon}</ListItemIcon>
              <ListItemText primary={entry.label} />
            </MenuItem>
          )),
        ])}
      </Menu>
    </>
  );
}
