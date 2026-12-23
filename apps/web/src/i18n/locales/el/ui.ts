import type { Catalog } from "../../en.js";
import shell from "./ui/shell.js";
import audio from "./ui/audio.js";
import builds from "./ui/builds.js";
import teams from "./ui/teams.js";
import lobby from "./ui/lobby.js";
import match from "./ui/match.js";
import results from "./ui/results.js";
import training from "./ui/training.js";

/* Glossary (one translation each, used consistently): Energy = Ενέργεια, Adrenaline = Αδρεναλίνη, Health = Υγεία, hex = κατάρα, enchantment = μάγεμα, condition = πάθηση, spell = ξόρκι, attack = επίθεση, elite = ελίτ, recharge = επαναφόρτιση, skill = ικανότητα, attribute = χαρακτηριστικό, profession = επάγγελμα, build = σύνθεση, party = παρέα, relay = αναμεταδότης, host = οικοδεσπότης */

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
