import type { Catalog } from "../../en.js";
import shell from "./ui/shell.js";
import audio from "./ui/audio.js";
import builds from "./ui/builds.js";
import teams from "./ui/teams.js";
import lobby from "./ui/lobby.js";
import match from "./ui/match.js";
import results from "./ui/results.js";
import training from "./ui/training.js";

/* Glossary (one translation each, used consistently): Energy = energía, Adrenaline = adrenalina, Health = salud, hex = maleficio, enchantment = encantamiento, condition = condición, spell = hechizo, attack = ataque, elite = élite, recharge = recarga, skill = habilidad, build = build, lobby = sala, match = partida, party = grupo, host = anfitrión, relay = relay, guild = gremio, signet = sello, shout = grito, chant = cántico, stance = postura, shrine = santuario, foe = enemigo, slot = hueco, pip = marca */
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
