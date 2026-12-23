import React, { useState, useEffect, useRef, useMemo } from "react";
import Draggable, { DraggableEventHandler } from "react-draggable";
import { makeStyles } from "tss-react/mui";
import Collapse from "@mui/material/Collapse";
import Paper from "@mui/material/Paper";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import EqualizerIcon from "@mui/icons-material/Equalizer";
import SchoolIcon from "@mui/icons-material/School";
import { Page, Router } from "../Router";
import { Settings } from "../../Settings/Settings";
import { Box, Button, Typography } from "@mui/material";
import { debounce } from "lodash";
import { useMediaQuery } from "@mui/material";
import { mobileMedia, mobileQuery } from "./ResponsiveLayout";
import { EventEmitter } from "../../utils/EventEmitter";

export const OverviewEvents = new EventEmitter<[]>();

const useStyles = makeStyles()({
  overviewContainer: {
    position: "fixed",
    top: 0,
    right: 0,
    zIndex: 1500,
    display: "flex",
    justifyContent: "flex-end",
    flexDirection: "column",
  },

  header: {
    cursor: "grab",
    textAlign: "center",
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
  },

  visibilityToggle: {
    padding: "2px",
    minWidth: "inherit",
    backgroundColor: "transparent",
    border: "none",
    "&:hover": {
      backgroundColor: "rgba(255, 255, 255, 0.1)",
    },
  },

  collapse: {
    borderTop: `1px solid ${Settings.theme.welllight}`,
    margin: "0 auto",
  },

  icon: {
    fontSize: "24px",
  },
});

interface IProps {
  children: (
    parentOpen: boolean,
  ) => React.JSX.Element[] | React.JSX.Element | React.ReactElement[] | React.ReactElement;
  mode: "tutorial" | "overview";
}

export interface OverviewSettings {
  opened: boolean;
  x: number;
  y: number;
}

export function Overview({ children, mode }: IProps): React.ReactElement {
  const mobile = useMediaQuery(mobileQuery);
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => OverviewEvents.subscribe(() => setMobileOpen(true)), []);
  const draggableRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const docked = mobile && mode === "tutorial";

  // On phones the tutorial is docked above the page, which moves down instead of being covered.
  useEffect(() => {
    const node = paperRef.current;
    if (!docked || !node || typeof ResizeObserver === "undefined") return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() => {
      root.style.setProperty("--bb-tutorial-height", `${node.offsetHeight}px`);
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--bb-tutorial-height");
    };
  }, [docked]);
  const [open, setOpen] = useState(Settings.overview.opened);
  const [x, setX] = useState(Settings.overview.x);
  const [y, setY] = useState(Settings.overview.y);
  const { classes } = useStyles();

  const expanded = mobile && mode === "overview" ? mobileOpen : open;
  const toggle = () => (mobile && mode === "overview" ? setMobileOpen((value) => !value) : setOpen((value) => !value));
  const CurrentIcon = expanded ? KeyboardArrowUpIcon : KeyboardArrowDownIcon;
  const LeftIcon = mode === "tutorial" ? SchoolIcon : EqualizerIcon;
  const header = mobile
    ? mode === "tutorial"
      ? "Tutoriel"
      : "Résumé du personnage"
    : mode === "tutorial"
    ? "Tutorial"
    : "Overview";
  const handleStop: DraggableEventHandler = (e, data) => {
    setX(data.x);
    setY(data.y);
  };

  useEffect(() => {
    Settings.overview = { x, y, opened: open };
  }, [open, x, y]);

  const fakeDrag = useMemo(
    () =>
      debounce((): void => {
        const node = draggableRef.current;
        if (!node) return;

        // No official way to trigger an onChange to recompute the bounds
        // See: https://github.com/react-grid-layout/react-draggable/issues/363#issuecomment-947751127
        triggerMouseEvent(node, "mouseover");
        triggerMouseEvent(node, "mousedown");
        triggerMouseEvent(document, "mousemove");
        triggerMouseEvent(node, "mouseup");
        // According to a comment in the above GitHub issue, apparently mousemove is important,
        // but click probably isn't. This click causes a runtime error in Safari (NotAllowedError),
        // but not Chromium. If further errors occur, a more thorough fix, possibly using
        // navigator.userActivation.isActive, might be necessary.
        // triggerMouseEvent(node, "click");
      }, 100),
    [],
  );

  // Trigger fakeDrag once to make sure loaded data is not outside bounds
  useEffect(() => fakeDrag(), [fakeDrag]);

  // And trigger fakeDrag when the window is resized
  useEffect(() => {
    window.addEventListener("resize", fakeDrag);
    return () => {
      window.removeEventListener("resize", fakeDrag);
    };
  }, [fakeDrag]);

  const triggerMouseEvent = (node: HTMLDivElement | Document, eventType: string): void => {
    const clickEvent = new MouseEvent(eventType, { bubbles: true, cancelable: true });
    node.dispatchEvent(clickEvent);
  };

  if (Router.page() === Page.BitVerse || Router.page() === Page.Loading || Router.page() === Page.Recovery)
    return <></>;
  return (
    <Draggable
      handle=".drag"
      cancel="button"
      bounds="body"
      disabled={mobile}
      onStop={handleStop}
      position={mobile ? { x: 0, y: 0 } : { x, y }}
    >
      <Paper
        ref={paperRef}
        className={classes.overviewContainer}
        square
        style={mobile && mode === "overview" && !mobileOpen ? { display: "none" } : undefined}
        sx={{
          maxHeight: "100vh",
          overflowY: "auto",
          [mobileMedia]: {
            top: "var(--bb-ui-top, 0px)",
            right: "auto",
            left: docked ? "var(--bb-ui-left, 0px)" : "calc(var(--bb-ui-left, 0px) + 8px)",
            width: docked ? "var(--bb-ui-width, 100vw)" : undefined,
            maxWidth: docked ? "var(--bb-ui-width, 100vw)" : "calc(var(--bb-ui-width, 100vw) - 16px)",
            maxHeight: "calc(var(--bb-ui-height, 100dvh) - 92px)",
            "& > .drag": { flexShrink: 0 },
            "& > .MuiCollapse-root": { overflowY: "auto" },
          },
        }}
      >
        <Box className="drag" onDoubleClick={toggle} ref={draggableRef}>
          <Box className={classes.header}>
            <LeftIcon color="secondary" className={classes.icon} sx={{ padding: "2px" }} />
            <Typography flexGrow={1} color="secondary">
              {header}
            </Typography>
            <Button
              aria-label="expand or collapse character overview"
              aria-expanded={expanded}
              onClick={toggle}
              variant="text"
              size="small"
              className={classes.visibilityToggle}
            >
              <CurrentIcon className={classes.icon} color="secondary" />
            </Button>
          </Box>
        </Box>
        <Collapse in={expanded} className={classes.collapse} sx={docked ? { width: "100%" } : undefined}>
          {children(expanded)}
        </Collapse>
      </Paper>
    </Draggable>
  );
}
