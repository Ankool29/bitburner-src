/**
 * Root React Component for displaying a Faction's UI.
 * This is the component for displaying a single faction's UI, not the list of all
 * accessible factions
 */
import React from "react";

import { DonateOption } from "./DonateOption";
import { Info } from "./Info";
import { Option } from "./Option";

import { Faction } from "../Faction";

import { Page, Router } from "../../ui/Router";
import { Player } from "@player";
import { Paper, Typography, Button, useMediaQuery } from "@mui/material";
import { mobileQuery } from "../../ui/React/ResponsiveLayout";
import { FavorInfo } from "../../ui/React/FavorInfo";
import { ReputationInfo } from "../../ui/React/ReputationInfo";

import { FactionWorkType } from "@enums";
import { FactionWork } from "../../Work/FactionWork";
import { useCycleRerender } from "../../ui/React/hooks";
import { favorNeededToDonate } from "../formulas/donation";
import { knowAboutBitverse } from "../../BitNode/BitNodeUtils";

type FactionRootProps = {
  faction: Faction;
};

// Info text for all options on the UI
const hackingContractsInfo =
  "Complete hacking contracts for your faction. " +
  "Your effectiveness, which determines how much " +
  "reputation you gain for this faction, is based completely on your hacking skill. " +
  "You will gain hacking exp.";
const fieldWorkInfo =
  "Carry out field missions for your faction. " +
  "Your effectiveness, which determines how much " +
  "reputation you gain for this faction, is based on all of your stats equally. " +
  "You will gain exp for all stats.";
const securityWorkInfo =
  "Serve in a security detail for your faction. " +
  "Your effectiveness, which determines how much " +
  "reputation you gain for this faction, is based on your combat stats and your hacking skill. " +
  "You will gain exp for all combat stats and hacking.";
const augmentationsInfo =
  "As your reputation with this faction rises, you will " +
  "unlock augmentations, which you can purchase to enhance " +
  "your abilities.";

interface IMainProps {
  faction: Faction;
  rerender: () => void;
  onAugmentations: () => void;
}

function MainPage({ faction, rerender, onAugmentations }: IMainProps): React.ReactElement {
  const factionInfo = faction.getInfo();
  const mobile = useMediaQuery(mobileQuery);

  function startFieldWork(faction: Faction): void {
    Player.startWork(
      new FactionWork({
        singularity: false,
        faction: faction.name,
        factionWorkType: FactionWorkType.field,
      }),
    );
  }

  function startHackingContracts(faction: Faction): void {
    Player.startWork(
      new FactionWork({
        singularity: false,
        faction: faction.name,
        factionWorkType: FactionWorkType.hacking,
      }),
    );
  }

  function startSecurityWork(faction: Faction): void {
    Player.startWork(
      new FactionWork({
        singularity: false,
        faction: faction.name,
        factionWorkType: FactionWorkType.security,
      }),
    );
  }

  // We have a special flag for whether this faction is the player's
  // gang faction because if the player has a gang, they cannot do any other action
  const isPlayersGang = Player.gang && Player.getGangName() === faction.name;

  // Flags for whether special options (gang, sleeve purchases, donate, etc.)
  // should be shown
  const favorToDonate = favorNeededToDonate();
  const canDonate = faction.favor >= favorToDonate;

  if (mobile) {
    // What the player comes for goes first, the long description last.
    return (
      <>
        <Button onClick={() => Router.toPage(Page.Factions)}>← Factions</Button>
        <Typography variant="h4" color="primary" sx={{ my: 1 }}>
          {faction.name}
        </Typography>
        <Paper sx={{ p: 1, mb: 1 }}>
          <ReputationInfo favor={faction.favor} playerReputation={faction.playerReputation} />
          <FavorInfo favor={faction.favor} />
        </Paper>
        <Option
          buttonText="Augmentations"
          infoText="Des améliorations permanentes, à acheter avec ta réputation et ton argent."
          onClick={onAugmentations}
        />
        {!isPlayersGang && factionInfo.offersWork() && (
          <>
            <Typography variant="h5" color="primary" sx={{ mt: 2 }}>
              Travailler pour gagner de la réputation
            </Typography>
            {factionInfo.offerHackingWork && (
              <Option
                buttonText="Piratage"
                infoText="Dépend de ton niveau de piratage, et le fait progresser."
                onClick={() => startHackingContracts(faction)}
              />
            )}
            {factionInfo.offerFieldWork && (
              <Option
                buttonText="Terrain"
                infoText="Dépend de toutes tes compétences, et les fait toutes progresser."
                onClick={() => startFieldWork(faction)}
              />
            )}
            {factionInfo.offerSecurityWork && (
              <Option
                buttonText="Sécurité"
                infoText="Dépend de tes compétences de combat et de piratage, et les fait progresser."
                onClick={() => startSecurityWork(faction)}
              />
            )}
            <Typography variant="h5" color="primary" sx={{ mt: 2 }}>
              Faire un don
            </Typography>
            <DonateOption faction={faction} rerender={rerender} favorToDonate={favorToDonate} disabled={!canDonate} />
          </>
        )}
        <Typography variant="h5" color="primary" sx={{ mt: 2 }}>
          À propos
        </Typography>
        <Info faction={faction} factionInfo={factionInfo} descriptionOnly />
      </>
    );
  }

  return (
    <>
      <Button onClick={() => Router.toPage(Page.Factions)}>Back</Button>
      <Typography variant="h4" color="primary">
        {faction.name}
      </Typography>
      <Info faction={faction} factionInfo={factionInfo} />
      {!isPlayersGang && (
        <>
          {factionInfo.offersWork() && (
            <Typography>
              Perform work/carry out assignments for your faction to help further its cause! By doing so, you will earn
              reputation for your faction. You will also gain reputation passively over time, although at a very slow
              rate.&nbsp;
              {knowAboutBitverse() && <>Note that the passive reputation gain is disabled in some BitNodes. </>}
              Earning reputation will allow you to purchase augmentations through this faction, which are powerful
              upgrades that enhance your abilities.
            </Typography>
          )}
          {factionInfo.offerHackingWork && (
            <Option
              buttonText={"Hacking Contracts"}
              infoText={hackingContractsInfo}
              onClick={() => startHackingContracts(faction)}
            />
          )}
          {factionInfo.offerFieldWork && (
            <Option buttonText={"Field Work"} infoText={fieldWorkInfo} onClick={() => startFieldWork(faction)} />
          )}
          {factionInfo.offerSecurityWork && (
            <Option
              buttonText={"Security Work"}
              infoText={securityWorkInfo}
              onClick={() => startSecurityWork(faction)}
            />
          )}
          {factionInfo.offersWork() && (
            <DonateOption faction={faction} rerender={rerender} favorToDonate={favorToDonate} disabled={!canDonate} />
          )}
        </>
      )}
      <Option buttonText={"Purchase Augmentations"} infoText={augmentationsInfo} onClick={onAugmentations} />
    </>
  );
}

export function FactionRoot({ faction }: FactionRootProps): React.ReactElement {
  const rerender = useCycleRerender();

  if (!Player.factions.includes(faction.name)) {
    return (
      <>
        <Typography variant="h4" color="primary">
          You have not joined {faction.name} yet!
        </Typography>
        <Button onClick={() => Router.toPage(Page.Factions)}>Back to Factions</Button>
      </>
    );
  }

  return (
    <MainPage
      rerender={rerender}
      faction={faction}
      onAugmentations={() => Router.toPage(Page.FactionAugmentations, { faction })}
    />
  );
}
