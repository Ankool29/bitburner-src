import React from "react";
import * as monaco from "monaco-editor";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Table from "@mui/material/Table";
import TableCell from "@mui/material/TableCell";
import TableRow from "@mui/material/TableRow";
import TableBody from "@mui/material/TableBody";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";

import SettingsIcon from "@mui/icons-material/Settings";
import DeleteSweepIcon from "@mui/icons-material/DeleteSweep";

import { makeTheme } from "./themes";

import { Modal } from "../../ui/React/Modal";
import { Page, Router } from "../../ui/Router";
import { mobileQuery } from "../../ui/React/ResponsiveLayout";
import { useBoolean } from "../../ui/React/hooks";
import { Settings } from "../../Settings/Settings";
import { OptionsModal, OptionsModalProps } from "./OptionsModal";
import { useScriptEditorContext } from "./ScriptEditorContext";
import { CurrentKeyBindings, parseKeyCombinationsToString, ScriptEditorAction } from "../../utils/KeyBindingUtils";
import { DocumentationAutocomplete } from "../../Documentation/ui/DocumentationAutocomplete";
import { openDocumentationPopUp } from "../../Documentation/root";
import { defaultNsApiPage, openDocExternally } from "../../ui/React/Documentation";
import { DocumentationLink } from "../../ui/React/DocumentationLink";

type IStandaloneCodeEditor = monaco.editor.IStandaloneCodeEditor;

interface IProps {
  editor: IStandaloneCodeEditor | null;
  onSave: () => Promise<void>;
  onRun: () => Promise<void>;
  onBeautify: () => Promise<void>;
}

export function Toolbar({ editor, onSave, onRun, onBeautify }: IProps) {
  const mobile = useMediaQuery(mobileQuery);
  const [ramInfoOpen, { on: openRAMInfo, off: closeRAMInfo }] = useBoolean(false);
  const [optionsOpen, { on: openOptions, off: closeOptions }] = useBoolean(false);

  const { ram, ramEntries, isUpdatingRAM, options, saveOptions } = useScriptEditorContext();

  const onOptionChange: OptionsModalProps["onOptionChange"] = (option, value) => {
    const newOptions = { ...options, [option]: value };
    saveOptions(newOptions);
    // delaying editor options update to avoid an issue
    // where switching between vim and regular modes causes some settings to be reset
    setTimeout(() => {
      editor?.updateOptions(newOptions);
    }, 100);
  };

  const onThemeChange = () => {
    monaco.editor.defineTheme("customTheme", makeTheme(Settings.EditorTheme));
  };

  return (
    <>
      <Box
        display="flex"
        flexDirection="row"
        sx={{ m: 1, flexWrap: { xs: "wrap", sm: "nowrap" }, gap: { xs: 0.5, sm: 0 } }}
        alignItems="center"
      >
        <Button startIcon={<SettingsIcon />} onClick={openOptions} sx={{ mr: 1 }}>
          Options
        </Button>
        <Button
          onClick={() => {
            onBeautify().catch((error) => console.error(error));
          }}
        >
          {mobile ? "Mettre en forme" : "Beautify"}
        </Button>
        <Button
          color="error"
          startIcon={<DeleteSweepIcon />}
          disabled={!editor || editor.getValue().length === 0}
          onClick={() => {
            if (
              editor &&
              window.confirm("Effacer tout le contenu de ce script ? Cette action ne supprimera pas le fichier.")
            ) {
              const model = editor.getModel();
              if (!model) return;
              // A normal edit, unlike setValue, can be undone.
              editor.pushUndoStop();
              editor.executeEdits("clear-script", [{ range: model.getFullModelRange(), text: "" }]);
              editor.pushUndoStop();
              editor.focus();
            }
          }}
        >
          {mobile ? "Tout effacer" : "Effacer"}
        </Button>
        <Button
          color={isUpdatingRAM ? "secondary" : "primary"}
          sx={{ mx: 1, whiteSpace: "nowrap" }}
          onClick={openRAMInfo}
        >
          {mobile ? "Détail de la RAM" : ram}
        </Button>
        {/* On phones these actions already have their own buttons. */}
        {!mobile && (
          <>
            <Tooltip title={parseKeyCombinationsToString(CurrentKeyBindings[ScriptEditorAction.Save])}>
              <Button
                onClick={() => {
                  onSave().catch((error) => console.error(error));
                }}
              >
                Save
              </Button>
            </Tooltip>
            <Tooltip title={parseKeyCombinationsToString(CurrentKeyBindings[ScriptEditorAction.GoToTerminal])}>
              <Button sx={{ mx: 1 }} onClick={() => Router.toPage(Page.Terminal)}>
                Terminal
              </Button>
            </Tooltip>
            <Tooltip title={parseKeyCombinationsToString(CurrentKeyBindings[ScriptEditorAction.Run])}>
              <Button
                sx={{ mr: 1 }}
                onClick={() => {
                  onRun().catch((error) => console.error(error));
                }}
              >
                Run
              </Button>
            </Tooltip>
          </>
        )}
        <DocumentationAutocomplete
          sx={{ marginRight: "10px", maxWidth: "100%", flex: { xs: "1 1 100%", sm: "0 0 auto" } }}
          onChange={(path, external) => {
            if (external) {
              openDocExternally(path);
              return;
            }
            openDocumentationPopUp(path);
          }}
          width={350}
        />
        <Typography>
          <DocumentationLink
            page={defaultNsApiPage}
            fontSize="1.2rem"
            sx={{
              textDecorationThickness: "3px",
              textUnderlineOffset: "5px",
            }}
          >
            NS API documentation
          </DocumentationLink>
        </Typography>
      </Box>
      <OptionsModal
        open={optionsOpen}
        options={options}
        onClose={closeOptions}
        onOptionChange={onOptionChange}
        onThemeChange={onThemeChange}
      />
      <Modal open={ramInfoOpen} onClose={closeRAMInfo}>
        <Tooltip
          title={
            "Static RAM costs of individual functions used by this script. " +
            "Calling `ns.ramOverride()` with a constant number as the first statement in " +
            "your script will override the value here, as well."
          }
        >
          <Table>
            <TableBody>
              {ramEntries.map(([n, r]) => (
                <React.Fragment key={n + r}>
                  <TableRow>
                    <TableCell sx={{ color: Settings.theme.primary }}>{n}</TableCell>
                    <TableCell align="right" sx={{ color: Settings.theme.primary }}>
                      {r}
                    </TableCell>
                  </TableRow>
                </React.Fragment>
              ))}
            </TableBody>
          </Table>
        </Tooltip>
      </Modal>
    </>
  );
}
