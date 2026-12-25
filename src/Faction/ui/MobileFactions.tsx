import React from "react";
import { Box, Button, Paper, Typography } from "@mui/material";
import WorkIcon from "@mui/icons-material/Work";
import MemoryIcon from "@mui/icons-material/Memory";
import { Player } from "@player";
import { FactionDiscovery } from "@enums";
import { Settings } from "../../Settings/Settings";
import { Augmentations } from "../../Augmentation/Augmentations";
import { getAugCost } from "../../Augmentation/AugmentationHelpers";
import { CorruptibleText } from "../../ui/React/CorruptibleText";
import { Requirement } from "../../ui/Components/Requirement";
import { formatFavor, formatReputation } from "../../ui/formatNumber";
import { Page, Router } from "../../ui/Router";
import type { Faction } from "../Faction";
import { getFactionAugmentationsFiltered, hasAugmentationPrereqs, joinFaction } from "../FactionHelpers";
import { ShareOption } from "./ShareOption";

/** On phones there is no mouse to hover the icons of the desktop page: everything is written on the card. */
function describeWork(faction: Faction): string {
  const info = faction.getInfo();
  const kinds = [
    info.offerHackingWork && "piratage",
    info.offerFieldWork && "terrain",
    info.offerSecurityWork && "sécurité",
  ].filter((kind) => kind !== false);
  return kinds.length > 0 ? `Travail : ${kinds.join(", ")}` : "Pas de travail proposé";
}

function countAugmentations(faction: Faction): { left: number; affordable: number } {
  const left = getFactionAugmentationsFiltered(faction).filter((name) => !Player.hasAugmentation(name));
  const affordable = left.filter((name) => {
    const aug = Augmentations[name];
    const { moneyCost, repCost } = getAugCost(aug);
    return hasAugmentationPrereqs(aug) && faction.playerReputation >= repCost && Player.money >= moneyCost;
  });
  return { left: left.length, affordable: affordable.length };
}

const cardSx = { mb: 1, p: 1, borderLeft: 4 } as const;
const nameSx = { "&&&": { fontSize: "1.15rem", fontWeight: "bold" }, overflowWrap: "anywhere" } as const;

function JoinedCard({ faction }: { faction: Faction }): React.ReactElement {
  const { left, affordable } = countAugmentations(faction);
  const isGang = Player.hasGangWith(faction.name);
  return (
    <Paper data-faction={faction.name} sx={{ ...cardSx, borderLeftColor: "success.main" }}>
      <Typography sx={nameSx}>
        {faction.name}
        {isGang && " (ton gang)"}
      </Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", columnGap: 2, "& p": { color: Settings.theme.rep } }}>
        <Typography>Réputation {formatReputation(faction.playerReputation)}</Typography>
        <Typography>Faveur {formatFavor(faction.favor)}</Typography>
      </Box>
      <Typography variant="body2" color="secondary">
        {!isGang && `${describeWork(faction)} · `}
        {left === 0 ? "toutes les augmentations sont achetées" : `${left} augmentation${left > 1 ? "s" : ""} à acheter`}
      </Typography>
      {affordable > 0 && (
        <Typography variant="body2" color="warning.main">
          {affordable} à ta portée maintenant
        </Typography>
      )}
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 1, mt: 1 }}>
        <Button startIcon={<WorkIcon />} onClick={() => Router.toPage(Page.Faction, { faction })}>
          {isGang ? "Détails" : "Travailler"}
        </Button>
        <Button startIcon={<MemoryIcon />} onClick={() => Router.toPage(Page.FactionAugmentations, { faction })}>
          Augmentations
        </Button>
      </Box>
    </Paper>
  );
}

function InvitedCard({ faction, rerender }: { faction: Faction; rerender: () => void }): React.ReactElement {
  const { enemies } = faction.getInfo();
  return (
    <Paper data-faction={faction.name} sx={{ ...cardSx, borderLeftColor: "warning.main" }}>
      <Typography sx={nameSx}>{faction.name}</Typography>
      <Typography variant="body2" color="secondary">
        {describeWork(faction)} · {countAugmentations(faction).left} augmentations
      </Typography>
      {enemies.length > 0 && (
        <Typography variant="body2" color="warning.main">
          Attention : tu ne pourras plus rejoindre {enemies.join(", ")} avant ta prochaine installation d’augmentations.
        </Typography>
      )}
      <Button
        fullWidth
        sx={{ mt: 1 }}
        onClick={(event) => {
          if (!event.isTrusted || !faction.alreadyInvited || faction.isBanned) return;
          joinFaction(faction);
          rerender();
        }}
      >
        Rejoindre
      </Button>
    </Paper>
  );
}

function RumoredCard({ faction }: { faction: Faction }): React.ReactElement {
  const info = faction.getInfo();
  const known = faction.discovery === FactionDiscovery.known;
  return (
    <Paper data-faction={faction.name} sx={{ ...cardSx, borderLeftColor: "secondary.main" }}>
      <Typography component="div" sx={nameSx}>
        {known ? faction.name : <CorruptibleText content={faction.name} spoiler={false} />}
      </Typography>
      {faction.isBanned && (
        <Typography variant="body2" color="warning.main">
          Impossible pour l’instant : tu as rejoint une faction ennemie.
        </Typography>
      )}
      <Typography variant="body2" component="div" color="secondary">
        <i>{info.rumorText}</i>
      </Typography>
      {known && (
        <Box sx={{ mt: 0.5 }}>
          <Typography variant="body2">Pour être invité :</Typography>
          {[...info.inviteReqs].map((condition, i) => (
            <Requirement key={i} fulfilled={condition.isSatisfied(Player)} value={condition.toString()} />
          ))}
        </Box>
      )}
    </Paper>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }): React.ReactElement {
  return (
    <Box component="section" aria-label={title} sx={{ mt: 1.5 }}>
      <Typography variant="h5" color="primary" sx={{ mb: 0.5 }}>
        {title}
      </Typography>
      {children}
    </Box>
  );
}

interface Props {
  joined: Faction[];
  invited: Faction[];
  rumored: Faction[];
  rerender: () => void;
}

/** Phone version of the list of factions. */
export function MobileFactions({ joined, invited, rumored, rerender }: Props): React.ReactElement {
  return (
    <>
      <Typography variant="h4">Factions</Typography>
      {invited.length > 0 && (
        <Section title="Invitations">
          {invited.map((faction) => (
            <InvitedCard key={faction.name} faction={faction} rerender={rerender} />
          ))}
        </Section>
      )}
      <Section title="Tes factions">
        {joined.length === 0 && (
          <Typography>
            Tu n’as rejoint aucune faction. Les invitations arrivent quand tu remplis leurs conditions.
          </Typography>
        )}
        {joined.map((faction) => (
          <JoinedCard key={faction.name} faction={faction} />
        ))}
      </Section>
      {rumored.length > 0 && (
        <Section title="Rumeurs">
          {rumored.map((faction) => (
            <RumoredCard key={faction.name} faction={faction} />
          ))}
        </Section>
      )}
      {joined.length > 0 && (
        <Section title="Prêter de la RAM">
          <ShareOption rerender={rerender} />
        </Section>
      )}
    </>
  );
}
