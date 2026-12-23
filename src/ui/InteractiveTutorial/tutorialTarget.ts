import { ITutorial, iTutorialSteps } from "../../InteractiveTutorial";
import { Page } from "../Router";

/** Page that the current tutorial step asks the player to open, if any. */
export function getTutorialTargetPage(): Page | null {
  switch (ITutorial.currStep) {
    case iTutorialSteps.CharacterGoToTerminalPage:
    case iTutorialSteps.ActiveScriptsDescription:
      return Page.Terminal;
    case iTutorialSteps.GoToCharacterStatsPage:
      return Page.Stats;
    case iTutorialSteps.TerminalGoToActiveScriptsPage:
      return Page.ActiveScripts;
    case iTutorialSteps.GoToHacknetNodesPage:
      return Page.Hacknet;
    case iTutorialSteps.HacknetNodesGoToWorldPage:
      return Page.City;
    case iTutorialSteps.WorldDescription:
      return Page.Documentation;
  }
  return null;
}
