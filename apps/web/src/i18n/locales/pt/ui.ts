import type { Catalog } from "../../en.js";
import shell from "./ui/shell.js";
import audio from "./ui/audio.js";
import builds from "./ui/builds.js";
import teams from "./ui/teams.js";
import lobby from "./ui/lobby.js";
import match from "./ui/match.js";
import results from "./ui/results.js";
import training from "./ui/training.js";

/* Glossary (one translation each, used consistently): Energy = energia, Adrenaline = adrenalina, Health = vida, hex = maldição, enchantment = encantamento, condition = condição, spell = feitiço, attack = ataque, elite = elite, recharge = recarga, skill = habilidade, build = build, lobby = sala, relay = relay, host = host, party = grupo, team = equipe, foe = inimigo, pet = mascote, minion = lacaio, spirit = espírito, shrine = santuário, priest = sacerdote, signet = sinete, stance = postura, shout = grito, chant = cântico, glyph = glifo, morale boost = bônus de moral */
export default {
  ...shell,
  ...audio,
  ...builds,
  ...teams,
  ...lobby,
  ...match,
  ...results,
  ...training,
} satisfies Catalog;
