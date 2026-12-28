import{t as e}from"./preload-helper-CKgFzLdu.js";var t=`# Bots

A **bot** is a player the game plays for you. In a lobby you host, bots
play every place nobody takes, so you can practise, or play with fewer
friends.

## Who plays a bot

Nobody adds bots: a lobby lists its people only. When the
[Team Lobby](modes.md#team-lobby) ends, each side plays the Team Build it
chose, and every one of its characters nobody claimed is played by a bot,
under that character's name. A side with nobody on it plays a random
preset team, all bots. Someone who leaves during the Team Lobby leaves their
character to a bot.

In the lobby and the Team Lobby a bot looks like anyone else. In the
match it is tagged **BOT** on its nameplate, the target frame, the party
window and the match summary. On a phone the party window drops the tag
and the start of the name the bots share, so each bot reads as its number
and build.

Bots are made for one match: once it is over, the lobby lists its people
again, and the next match's bots are made afresh.

## How bots fight

A bot plays the role its build gives it. One wielding a melee weapon is
**frontline**: it closes in and attacks its target. One with two or more
heals or protections it can cast on an ally is a **healer**: it stands
behind whichever ally is hurt most, away from the foes. When two or more
foes focus one ally, a healer puts its protection on that ally before the
hit lands. A healer keeps enough Energy back for its cheapest heal or
protection, and spends below that only on an ally in real danger. A bot with two
hexes lays its cheap hex over its important one, so a foe's hex removal takes
the cheap one first. A bot with energy denial burns the foe healer's Energy, not
the warrior's. Every
other bot is **ranged**: it keeps where every one of its
attacks reaches, and stands and fights a foe who comes too close. Ranged
bots and healers step to where fewer foes can reach them, and use pillars
as cover. A team turns on any foe in reach who drops below 60% health,
to finish them. In King of the Hill, while your team does not hold the
altar, the other team's Ghostly Hero on the altar comes before even that.
On a team of bots, a bot that gets far ahead of its team waits for the
rest before it pushes on. Bots on your team stay with you instead:
frontliners a step ahead, casters beside you, healers behind, and they
follow where you go. Once you have stood idle a while, they play on as a
team of bots would.
While you are active, a bot that a fight drags far from you walks back to you, unless it is badly hurt or a foe is right on it.
A frontliner turns on a foe that attacks its team's healer or casters, unless it is about to finish its own target.
A bot with an area spell drops it where three or more foes stand together, unless the team is finishing a foe or following a called target.
A bot with a crippling or slowing skill uses it on a foe at its side, or on one diving its healer or casters, before the team's target.

Against a team with area skills, ranged bots and healers keep apart, so one blast can't catch two of them. They never give up cover to do it.

A ranged bot or healer that a foe comes too close to first falls back to its nearest frontliner, if one is near enough, and fights there. A melee attacker that is slowed, Crippled for example, can't keep up, so against one it backs away between shots instead.

A bot under a hex that punishes attacking or casting, such as Empathy or Backfire, stops doing it until the hex ends.

Archers and spearmen take the high ground when it is safe.
A bot that two foes focus on, or that is below half health and losing it fast, ducks out of their sight for up to three seconds: behind a wall, under a deck or onto high ground.
With no foe near, a bot throws a lever that opens a shorter way to the foes. Two bots also break down a wall that hides a much shorter way, striking it with their weapons.

Bot damage dealers hold their big hits, attack skills and damage spells,
and fire them together on the team's target, so the damage lands at once
rather than trickling in for a healer to undo: the slowest spell goes
first, a quicker one as much later as it is quicker. Meanwhile they keep
swinging and casting their hexes and conditions. A bot waits at most four
seconds for its teammates, and doesn't wait at all to finish a foe below
30% health. When the target is under a protective enchantment such as
Protective Spirit or Aegis, a bot with an enchantment strip, like Strip
Enchantment, takes it off first, and the others hold their hits for it.
With no strip on the team, the bots leave a protected foe and turn to
another until the enchantment ends.

A badly hurt bot that is losing its fight falls back behind its healer, or
to its base, and rests out of reach until it has most of its health back.

A bot resurrects a fallen ally only when the foes are not on top of the
body, more of its own team than of theirs standing near it, and never
while a foe close by is targeting the bot itself.

Bots side-step about half the skill shots aimed at them, such as a
Fireball or an attack skill's arrow, so stopping or turning works for
them as it does for you.

Bots walk round burning ground and other harmful patches when the way round
is not much longer, and step out of any they find themselves standing in.
They also step out of a foe's harmful area, such as a well, a ward against them or a storm, and fight from its edge.

A bot with an interrupt saves it for the casts that matter: a
resurrection or a Ghostly Hero claiming the altar first, then a heal or a
protection, an elite skill, or a big
hit such as an attack skill or a damage spell. It lets everything else,
and a plain weapon blow, go through. Like a player, it misses about one
in four of those casts.

A bot takes a human-like moment, a fraction of a second, to react to
what happens, so a quick interrupt or a late dodge can beat it.

When nobody on your team has a target called, one of your bots calls the
foe your bots are focusing, just as you would: you see the marker and the
bot's name, so you can join in. A bot's call only shows where the bots
are going; they still peel for a teammate and finish a dying foe. A call
of yours always wins: every bot on the team focuses your target, no bot
replaces your call, and the bots call again only once its target is dead
or gone.

In a three-team fight, bots fight one foe team at
a time: the team attacking them, or, while nobody is, the most hurt team
within reach. They stay on that team until another sets clearly more
players on them, and do not charge a fresh team while another one is
attacking them. A target their team called comes first, whichever team
it is on. Only players count: a team's ghost or guards standing nearby
do not make bots turn on that team.

## Guild Battle

In a Guild Battle, bots play for the flag and the Guild Lord. One bot
of each team, never a healer, fetches the team's flag and plants it on
the stand; if it dies, another takes over. A bot leaves the flag to you
when you are about to pick it up yourself, and follows you while you
carry it. Bots send a foe's dropped flag home when no foe is near.
They go for the enemy Guild Lord when their team is two or more
players up, or after 20 minutes when their team has not done more
damage to that Lord than the foe has done to theirs. When your own
Guild Lord is attacked, the bots come back to defend it.

## Random Arena

A Random Arena has no bots: every place is a real player, and you wait
until enough are queued.
`,n=`# Combat basics

## Health and energy

You start with 480 **Health** and 20 **Energy**, and your armor adds to the
Energy: nothing for a Warrior, 5 for a Ranger, an Assassin or a Dervish,
10 for everyone else. A staff adds 10 more while you hold it. A Dervish's armor also adds 25 Health. Runes and
morale change both. Skills cost Energy, and it comes back by itself, slowly. ![Warrior](../../apps/web/public/icons/profession/warrior.svg) **Warriors**
and ![Paragon](../../apps/web/public/icons/profession/paragon.svg) **Paragons** regain it slowest, ![Ranger](../../apps/web/public/icons/profession/ranger.svg) **Rangers** a little faster, everyone else
fastest.

The arrows on your bars are **pips**: each one is Health or Energy coming
back, or draining away, a little every second. ![Bleeding](../../apps/web/public/icons/status/bleeding.svg) **Bleeding**, ![Burning](../../apps/web/public/icons/status/burning.svg) **Burning** and
![Poison](../../apps/web/public/icons/status/poison.svg) **Poison** drain Health; Regeneration and healing spells add it. Out of the
fight for 5 seconds, your Health starts coming back on its own, faster
the longer you stay out.

Your Health bar sits left of your Energy bar, and only yours show numbers. Every other bar, in the party window and the target frame, shows just its fill, the profession and name inside it, and marks at its right end: a yellow upward triangle when enchanted, a purple downward triangle when hexed, a brown downward triangle under a condition, and a gold sword under a weapon spell.

## Adrenaline

![Warrior](../../apps/web/public/icons/profession/warrior.svg) **Warriors**, ![Paragon](../../apps/web/public/icons/profession/paragon.svg) **Paragons** and others have skills that cost **adrenaline**
instead of Energy. Each such skill charges on its own: every weapon hit
you land gives each of them a strike, and so does taking a big hit. Using
one empties it and takes a strike from the others. Out of the fight for
25 seconds, they all empty.

## Using a skill

A skill can take a moment to **cast**, and then needs time to
**recharge** before you can use it again. If your target is out of range,
you walk to it first. Moving, or Esc, cancels a cast: the Energy is gone,
but the skill does not recharge. After any skill with a cast time, except
an ![Attack](../../apps/web/public/icons/skill-type/attack.svg) **attack skill**, there is a short pause in which you cannot act.

A skill you press while using another, or in that pause, is **queued**:
it goes next, and its slot pulses until it does. Only one waits; pressing
another replaces it. Moving, Esc, an interrupt or a knockdown drops it.

![Shout](../../apps/web/public/icons/skill-type/shout.svg) **Shouts** and ![Stance](../../apps/web/public/icons/skill-type/stance.svg) **stances** are never queued: they go off at once, even while
you cast another skill, in that pause, or knocked down. The cast keeps
going. Used so, they do not walk you in: out of range, they are refused.

## Interrupts and knockdown

An **interrupt** stops a foe's skill while they are casting it. Their
Energy is spent and the skill recharges; some interrupts also lock the
skill for a while. Interrupt too early or too late and nothing happens.

Each profession's casts have their own sound; listen for your target's. Blocks,
knockdowns, conditions and failed spells each have their own sound too.

Most interrupts also stop a plain attack mid-swing: that blow never
lands and the swing starts over. A foe still walking up to its target
has nothing to interrupt. An interrupt whose card says "a skill" or "a
spell" leaves a plain attack alone.

Some ![Stance](../../apps/web/public/icons/skill-type/stance.svg) **stances**, such as Mantra of Concentration, stop an interrupt aimed
at you. None of them stops a knockdown.

**Knocked down**, you cannot move, attack or use a skill for a moment,
except a ![Shout](../../apps/web/public/icons/skill-type/shout.svg) **shout**, a stance or another skill with no cast time, and a cast in progress fails.

## Conditions, hexes and enchantments

**Conditions** hurt you until they run out or are removed:

| Condition                                                                                | What it does                                                    |
| ---------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| ![Bleeding](../../apps/web/public/icons/status/bleeding.svg) **Bleeding**                | drains Health                                                   |
| ![Burning](../../apps/web/public/icons/status/burning.svg) **Burning**                   | drains Health fast                                              |
| ![Poison](../../apps/web/public/icons/status/poison.svg) **Poison**                      | drains Health                                                   |
| ![Disease](../../apps/web/public/icons/status/disease.svg) **Disease**                   | drains Health, and spreads to the same kind of body next to you |
| ![Crippled](../../apps/web/public/icons/status/crippled.svg) **Crippled**                | you move at half speed                                          |
| ![Blind](../../apps/web/public/icons/status/blind.svg) **Blind**                         | most of your attacks miss                                       |
| ![Weakness](../../apps/web/public/icons/status/weakness.svg) **Weakness**                | your weapon hits much weaker                                    |
| ![Cracked Armor](../../apps/web/public/icons/status/cracked-armor.svg) **Cracked Armor** | less armor                                                      |
| ![Deep Wound](../../apps/web/public/icons/status/deep-wound.svg) **Deep Wound**          | less maximum Health, and healing works less                     |
| ![Dazed](../../apps/web/public/icons/status/dazed.svg) **Dazed**                         | spells cast slowly; any attack interrupts them                  |

Minions (except the Flesh Golem), ghosts and spirits don't bleed, get poisoned or catch Disease, and spirits take no hex and no condition but **Burning**.

![Hex](../../apps/web/public/icons/skill-type/hex.svg) **Hexes** are cast on you by foes; ![Enchantment](../../apps/web/public/icons/skill-type/enchantment.svg) **enchantments** by yourself or your
allies. Each is removed by its own kind of skill. Some enchantments are
**maintained**: they last until you end them, costing an Energy pip while
they run. Double-click its icon, or focus it and press Enter or Delete, to
end one.

A few skills stop working while you are enchanted, and start again once
you are not. A skill that lasts for your "next N attacks" counts every
attack, so a miss or a block uses one up as surely as a hit.

## Armor and damage

![Warrior](../../apps/web/public/icons/profession/warrior.svg) **Warriors** and ![Paragon](../../apps/web/public/icons/profession/paragon.svg) **Paragons** wear the most armor; ![Ranger](../../apps/web/public/icons/profession/ranger.svg) **Rangers**, ![Assassin](../../apps/web/public/icons/profession/assassin.svg) **Assassins** and
![Dervish](../../apps/web/public/icons/profession/dervish.svg) **Dervishes** less; casters the least. Armor makes weapon, elemental, chaos
and dark damage smaller. Holy, shadow and typeless damage, Health drains and life
stealing ignore it. Only weapon hits can be critical.
Some enchantments make their bearer immune to critical hits.

## Death, resurrection and morale

In most modes the dead stay down until an ally **resurrects** them with a
skill, such as Resurrection Signet, which anyone can take. Some modes
bring the dead back in waves, or on their own; see [Modes](modes.md).

While you are dead, a line under the scoreboard counts down to when you
are back, or tells you to wait for a resurrection. Your party window
shows each dead ally's count beside them.
Your skills keep recharging while you are dead.

Every death costs you 15% **morale**, down to -60%: your maximum Health
and Energy shrink with it. Each foe your team kills wins 2% of it back,
up to 0. In a Guild Battle, holding the flag stand lifts it above that,
up to +10%.
`,r=`# Controls

Every key in the table below can be changed in **Options**, under
**Controls**; Esc, Enter, F10 and the mouse buttons are fixed. Pick a
**Preset** there, or click a key cell and press the key you want; a key
already in use moves to the new action, and the screen says which one
lost it. Changes save at once.

An elite skill used anywhere on screen, yours, an ally's or a foe's, gives a short camera punch and a gold glow at the screen's edges; untick **Elite moments** in **Options › Display** to turn them off. The gold ring under anyone who uses an elite always shows.

A key can also be a combination: hold Shift, Ctrl or Alt and press the
key, such as **Shift + X**. Movement and Show names take a single key,
and the browser keeps a few combinations, such as Ctrl + W. Holding
Shift to show names still lets your plain keys work, unless that Shift
combination is bound to something itself.

## Keys

The default preset is **Classic**, for GW1 hands. **VibeWars** casts with
the left hand and moves on the arrow keys.

| Action                     | Classic                | VibeWars         |
| -------------------------- | ---------------------- | ---------------- |
| Skills 1 to 8              | 1 to 8                 | Q W E R, A S D F |
| Move                       | W A S D, or arrow keys | arrow keys       |
| Weapon sets 1 to 4         | F1 to F4               | 1 to 4           |
| Attack, or use a flag      | Space                  | Space            |
| Next foe (Shift: previous) | Tab                    | Tab              |
| Closest foe                | C                      | C                |
| Your team's called foe     | T                      | T                |
| Yourself                   | F or G                 | G                |
| Show names (hold)          | Shift                  | Shift            |
| Mute                       | M                      | M                |
| Drop flag, relic or ashes  | none                   | none             |

These keys are fixed:

- **Esc** cancels what you are doing: a cast, an attack, a walk. Pressed
  again, it clears your target. It also closes Help and Options.
- When your target dies, it clears: pick the next one yourself, with **Tab** or **C**. A fallen ally can still be targeted, to resurrect it.
- **Enter** opens the chat, or click the chat icon at the bottom left;
  Enter sends, and Esc closes it. Start a line with \`!\` to talk to
  everyone, or \`#\` for your team only. Closed, the chat shows only its
  newest lines, which fade after a few seconds, and clicks go through it.
- **F10** asks whether to leave the match.

## Mouse

- **Left click** the ground to walk there, or a body: a single click only walks.
- **Double-click** a foe to target and attack it. Double-click a flag, the flag stand or a lever to target it and walk there to take, plant or flip it, as **Space** does; double-click a cracked wall to attack it.
- On maps with raised platforms, a left click goes to the surface you see, and **Alt + left click** to the ground below it. A ring under the cursor marks a platform, a dashed ring the ground. Over a tunnel, a left click goes to the level you are on. **Alt + left click** never goes above the level you stand on: from the ground it goes into the tunnel, and in a tunnel it stays there.
- Hold **Alt** to see the tunnels under the ground.

![A solid ring marks a click on the deck, a dashed ring a click on the ground below it](img/alt-click.png)

- **Right click** a foe or an ally to target it. A right click only
  targets, even twice.
- **Right click** a flag or the flag stand, in a Guild Battle or on Barrow Field, to target
  it; **Space** walks there and takes the flag up or plants it.
- **Right click** a lever to target it; **Space** walks there and flips it, opening or closing the gates it works.
- Walk into a **portal** and it moves you to its exit. A lever may switch it on or off; after a trip it rests 5 s before it takes you again.
- A **shimmering gate** stops bodies, arrows and other projectiles; a spell cast straight at a target passes. A **cracked wall** can be broken: right-click it, then attack it or hit it with a damage skill.
- **Wheel click** a foe to call it for your team: their **T** targets it.
  On the ground or an ally, it pings that spot. Or click the target bar
  at the top to call the foe, cracked wall or statue you have targeted.
- Click the compass to ping that spot for your team; drag on it to draw a
  line they see for a few seconds.
- **Wheel** zooms. **Right drag** looks around; let go and the view
  glides back to you.
- Click a skill on the bar to use it, and a name in the party window to
  target that ally.
- Hold **Show names** (Shift) and every name shows, each player's with
  their signet before it: a small shield that is always the same for the
  same player, and your own shows in **Options › Player**. While held,
  clicking a character's name works as clicking its body does. A right
  click only targets, even twice; a left click targets and attacks at
  once; a wheel click calls or pings. The name a click would hit is
  highlighted.

## Touch

On a phone or a tablet, in a match and in the Training Ground:

- **Tap** the ground to walk there.
- **Tap** a foe, an ally, a flag, the flag stand, a lever or a cracked
  wall to target it; a tap on a character never walks. Tap the same foe
  again, quickly, to attack it. A tap just beside a character still finds
  it. A tap on yourself walks to that spot, or targets the flag stand or
  lever you stand on.
- **Press and hold** to walk to the ground under a ledge or bridge, as Alt+click.
- **Press and hold** also shows the tunnels under the ground.
- **Drag** one finger to look around; let go and the view glides back to
  you. **Pinch** to zoom.
- **Tap** a skill on the bar to use it on your target.

## Watching a replay

While you [watch one of your matches again](modes.md#match-records):

- **Space** pauses and plays.
- **←** and **→** jump 5 seconds back and forward, with **Shift** 30 seconds.
- **[** and **]** play it slower and faster.
- **Home** goes back to the start.
- **Tab** follows the next player, **Shift + Tab** the one before.
- **Click** or tap a player, or their row in the party window, to follow them.
  Their skill bar, with what recharges, is above the timeline.
- **V** frees the camera: drag with the right mouse button, or a finger, to look
  anywhere. **V** again, or following someone, brings it back.

## The top bar

Outside a match, the top bar holds **[?]** (this Help), **⚙** (Options),
**Lobby** (your invite link, Join lobby, Open/Closed, Leave, and who is in your lobby; its badge counts them),
**♪** (music: what plays, and how loud), the sound mute and fullscreen. In a match the same buttons,
but Lobby, are in **☰** at the top right of the screen, together with **Leave**;
**M** still mutes and **F10** still leaves without it. In a narrow window, these icons and
the screen's other buttons fold into **☰**; only its main button stays out.
⚙ opens Options as a window under the bar, the screen still behind it; Esc, × or a click outside closes it.
[?] opens Help the same way, as a window under it with its pages listed down the left; a match keeps running behind it.
Help closes with its ×, Esc, a click outside, or another press of [?].

In Chrome or Edge, a short Esc in fullscreen does what Esc does in the game; hold Esc to leave fullscreen. In other browsers Esc leaves it, and ⛶ goes back.

**Share a beat with your lobby.** In the beat editor (♪, then **Edit**),
**Share with lobby** sends what you have typed, saved or not, to everyone
else in a lobby you hosted or joined by link (never one the queue found;
at most 8 KB, one share every ten seconds). They see a badge on ♪, and
under **Shared with you** in its window a row per player, "Ann · Ember Deep",
with **Play**. Nothing plays until you press Play, only outside a match;
**Back to my music** returns to yours. A shared beat is never saved: it is
gone when you leave the lobby or reload.

In Auto, the menus share one song that builds as you go deeper, and each map always has its own song.
`,i=`# Cosmetics

Cosmetics change how your name, the ground under you, your swing and your cape look to other players. They are purely for looks: no cosmetic changes how anything plays, and none ever covers a cue you read in a fight. They belong to your player key, so all your characters share them.

## Earning them

You earn cosmetics with verified ranked wins, as the public leaderboard counts them.
Nobody hands them out: anyone can check the leaderboard and see what you earned.

| Item                                                | Earned by              |
| --------------------------------------------------- | ---------------------- |
| Jade frame and the Contender title                  | 5 ranked wins          |
| Moss aura, Moss trail and Moss swing                | 5 ranked wins          |
| Trim emblem frame                                   | 5 ranked wins          |
| Rose frame and the Veteran title                    | 25 ranked wins         |
| Ember aura, Ember trail and Ember swing             | 25 ranked wins         |
| Rising light and Ash dissolve                       | 25 ranked wins         |
| Frost aura, Frost trail and Frost swing             | 75 ranked wins         |
| Leaf swirl and Mist dissolve                        | 75 ranked wins         |
| Iron emblem frame                                   | 75 ranked wins         |
| Teal frame and the Warlord title                    | 200 ranked wins        |
| Petal fall and Shard dissolve                       | 200 ranked wins        |
| Silver emblem frame                                 | 200 ranked wins        |
| Starlight aura, Starlight trail and Starlight swing | 500 ranked wins        |
| Starfall and Stardust dissolve                      | 500 ranked wins        |
| Orchid frame and the Champion title                 | A place in the Top 100 |
| Gilded emblem frame                                 | A place in the Top 100 |

The Top 100 items last only while you hold them. Drop out of the Top 100 and they
go back to the default look until you earn them again. What you picked stays picked.

The win-streak flame is not something you pick. It lights up by itself beside your
name at a ranked win streak of 3, and goes out when the streak ends. Every player
sees it, in the lobby and in the match.

## On the ground

A ground aura is a faint ring at your feet. A footstep trail leaves small motes where you walk, which fade within a moment. Both lie under every ring, mark and telegraph, and never use a team colour. With reduced motion turned on in your system, the aura holds still and no trail is drawn.

## On your weapon

A weapon trail is a ribbon behind your weapon as a melee attack strikes, fading within a fifth of a second of the hit. Bows, spears, wands and staves get none, and no spell or cast ever shows one. With reduced motion turned on in your system, no weapon trail is drawn.

## Coming back and falling

A spawn-in style gathers small motes at your feet as you spawn or are resurrected. A death dissolve scatters them as you fall. Each takes exactly as long as the plain return and fall, lies under your body, and leaves your outline, team ring and corpse as easy to read as ever. With reduced motion turned on in your system, only the plain fade is drawn.

## On your cape

An emblem frame is a thin border round the emblem on your guild cape. It never covers, moves or changes the emblem, and is drawn in your cape's own trim colour or a plain metal, never a team colour. You need a guild cape to wear one: the slot shows in Options once you wear a guild cape.

## Wearing them

Open Options and pick **Cosmetics**. Each slot is one row of swatches, each a
small picture of its item; the first, an empty circle struck through, wears
nothing. Your pick has a blue ring. The line beside the row (under it on a
phone) names the swatch you point at or focus, and what earns it. A locked
swatch is dimmed, with a small padlock. Your choice applies at once. Other
players see it from the next lobby you join.

Beside the rows (above them on a phone), your character wears your look and
wanders about, walking, standing, swinging and casting, so the aura, trail and
weapon trail show in motion. It stays in view while you scroll. The Primary and
Secondary pickers under it work as in the Character Builder, and show the look on
any profession pair; they change only the preview, never your character. Press and hold a swatch to
try it on, even a locked one: the line says what you are previewing and, while
it is locked, what earns it. Let go on an earned item to wear it. Let go on a
locked one, or slide off the swatch, and nothing changes. With a keyboard, hold
Space on a swatch.

## Seeing other players' cosmetics

Other players see your cosmetics only if their copy of the leaderboard shows you
earned them.
`,a=`# Equipment

The **Equipment** part of the build editor holds your weapons and armor.
Drag weapons and off-hands from the library on the right, or click one to
equip it. Armor is picked on the figure, below.

## Weapon sets

You carry up to **four weapon sets**, each a weapon and, if the weapon
leaves a hand free, an off-hand such as a ![Shield](../../apps/web/public/icons/offhand/shield.svg) **shield** or a ![Focus](../../apps/web/public/icons/offhand/focus.svg) **focus**. Set 1 is the
one you start with; the others may stay empty.

In a match, swap sets with **1 to 4** (**F1 to F4** in the Classic keys).
A swap waits for the cast or swing you are in to finish; moving or Esc
swaps at once. There is no cooldown. Your attacks, the skills that need a
certain weapon, and your maximum Energy all follow the set in hand. A staff
holds 10 Energy of its own, and a focus 6, or 12 once you meet its
requirement.

A weapon needs rank 9 in its attribute: below that it hits for a third of
its damage, and the editor says so in red. A ![Sword](../../apps/web/public/icons/weapon/sword.svg) **sword** is always
Swordsmanship, but a ![Staff](../../apps/web/public/icons/weapon/staff.svg) **staff**, a ![Wand](../../apps/web/public/icons/weapon/wand.svg) **wand**, a shield or a focus is made for an
attribute you choose: click its hand on the figure (**6** for the weapon,
**7** for the off-hand) and pick one.

## Weapon mods

Every weapon and off-hand has slots for mods: a **prefix**, a **suffix**
and an **inscription**. Click the hand on the figure, or its row beside
it, to pick them; each says what it does. A ![Wand](../../apps/web/public/icons/weapon/wand.svg) **wand**, a ![Shield](../../apps/web/public/icons/offhand/shield.svg) **shield**
and a ![Focus](../../apps/web/public/icons/offhand/focus.svg) **focus** take no prefix; bare hands take none. A mod is always at its
best value, and each weapon set wears its own, so swapping sets swaps
their mods too: maximum Health and Energy move with the set in hand.
Changing a weapon keeps the mods that still fit it and tells you which it
dropped.

| Mod                       | Slot        | Fits                                                             | Effect                                                                                                         |
| ------------------------- | ----------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Defensive                 | Prefix      | ![Staff](../../apps/web/public/icons/weapon/staff.svg) **Staff** | Armor +5                                                                                                       |
| Hale                      | Prefix      | Staff                                                            | +30 Health                                                                                                     |
| Insightful                | Prefix      | Staff                                                            | Energy +5                                                                                                      |
| of Defense                | Suffix      | any martial weapon, Staff                                        | Armor +5                                                                                                       |
| of Fortitude              | Suffix      | any martial weapon, Staff, Shield, Focus                         | +30 Health                                                                                                     |
| of Shelter                | Suffix      | any martial weapon, Staff                                        | Armor +7 (vs. physical damage)                                                                                 |
| of Warding                | Suffix      | any martial weapon, Staff                                        | Armor +7 (vs. elemental damage)                                                                                |
| "Cast Out the Unclean"    | Inscription | Shield, Focus                                                    | Reduces ![Disease](../../apps/web/public/icons/status/disease.svg) **Disease** duration on you by 20%          |
| "Fear Cuts Deeper"        | Inscription | Shield, Focus                                                    | Reduces ![Bleeding](../../apps/web/public/icons/status/bleeding.svg) **Bleeding** duration on you by 20%       |
| "I Can See Clearly Now"   | Inscription | Shield, Focus                                                    | Reduces ![Blinded](../../apps/web/public/icons/status/blind.svg) **Blinded** duration on you by 20%            |
| "I have the power!"       | Inscription | any martial weapon                                               | Energy +5                                                                                                      |
| "Leaf on the Wind"        | Inscription | Shield, Focus                                                    | Armor +10 (vs. cold damage)                                                                                    |
| "Like a Rolling Stone"    | Inscription | Shield, Focus                                                    | Armor +10 (vs. earth damage)                                                                                   |
| "Live for Today"          | Inscription | Focus                                                            | Energy +15, Energy regeneration -1                                                                             |
| "Not the face!"           | Inscription | Shield, Focus                                                    | Armor +10 (vs. blunt damage)                                                                                   |
| "Only the Strong Survive" | Inscription | Shield, Focus                                                    | Reduces ![Weakness](../../apps/web/public/icons/status/weakness.svg) **Weakness** duration on you by 20%       |
| "Pure of Heart"           | Inscription | Shield, Focus                                                    | Reduces ![Poison](../../apps/web/public/icons/status/poison.svg) **Poison** duration on you by 20%             |
| "Riders on the Storm"     | Inscription | Shield, Focus                                                    | Armor +10 (vs. lightning damage)                                                                               |
| "Seize the Day"           | Inscription | Staff, Wand                                                      | Energy +15, Energy regeneration -1                                                                             |
| "Sleep Now in the Fire"   | Inscription | Shield, Focus                                                    | Armor +10 (vs. fire damage)                                                                                    |
| "Soundness of Mind"       | Inscription | Shield, Focus                                                    | Reduces ![Dazed](../../apps/web/public/icons/status/dazed.svg) **Dazed** duration on you by 20%                |
| "Strength of Body"        | Inscription | Shield, Focus                                                    | Reduces ![Deep Wound](../../apps/web/public/icons/status/deep-wound.svg) **Deep Wound** duration on you by 20% |
| "Swift as the Wind"       | Inscription | Shield, Focus                                                    | Reduces ![Crippled](../../apps/web/public/icons/status/crippled.svg) **Crippled** duration on you by 20%       |
| "The Riddle of Steel"     | Inscription | Shield, Focus                                                    | Armor +10 (vs. slashing damage)                                                                                |
| "Through Thick and Thin"  | Inscription | Shield, Focus                                                    | Armor +10 (vs. piercing damage)                                                                                |

### Martial prefixes on a hit

| Prefix                       | Fits                       | What it does on a hit                                        |
| ---------------------------- | -------------------------- | ------------------------------------------------------------ |
| Vampiric                     | any martial weapon         | steals 3 Health (5 on hammer, scythe, bows); -1 Health regen |
| Zealous                      | any martial weapon         | gains 1 Energy; -1 Energy regen                              |
| Sundering                    | any martial weapon         | 20% chance of +20% armor penetration                         |
| Furious                      | martial, not bows          | 10% chance of double adrenaline                              |
| Barbed, Crippling, Poisonous | martial, not hammer        | Bleeding, Crippled, Poison you cause last 33% longer         |
| Cruel                        | martial, not bows          | Deep Wound you cause lasts 33% longer                        |
| Heavy                        | axe, hammer, scythe, spear | Weakness you cause lasts 33% longer                          |
| Silencing                    | daggers, spear, bows       | Dazed you cause lasts 33% longer                             |
| Ebon, Fiery, Icy, Shocking   | any martial weapon         | its damage becomes earth, fire, cold or lightning            |

"On a hit" means a landed hit of an attack or an attack skill: a blocked
or missed one does nothing. A longer condition is one your attack skill
causes.

### Mods that wait on your state

The mods that wait on your state count only while it holds. "Above" or
"below half Health" is strictly so: at exactly half, neither counts. When a
raised maximum ends, Health or Energy above the new maximum is lost.

| Mod                                                | Slot, fits                   | What it does                                           |
| -------------------------------------------------- | ---------------------------- | ------------------------------------------------------ |
| "Strength and Honor"                               | inscription, martial         | +15% weapon damage above half Health                   |
| "Guided by Fate", "Dance with Death"               | inscription, martial         | +15% weapon damage while enchanted, in a stance        |
| "Too Much Information"                             | inscription, martial         | +15% weapon damage against a hexed foe                 |
| "Vengeance is Mine"                                | inscription, martial         | +20% weapon damage below half Health                   |
| "Don't Fear the Reaper"                            | inscription, martial         | +20% weapon damage while hexed                         |
| "To the Pain!"                                     | inscription, martial         | +15% weapon damage; -10 armor while attacking          |
| "Brawn over Brains"                                | inscription, martial         | +15% weapon damage; -5 Energy                          |
| "Hale and Hearty", "Have Faith"                    | inscription, any weapon      | +5 Energy above half Health, while enchanted           |
| "Don't call it a comeback!", "I am Sorrow."        | inscription, any weapon      | +7 Energy below half Health, while hexed               |
| of Devotion, of Endurance                          | suffix, staff, shield, focus | +45 Health while enchanted, in a stance                |
| of Valor                                           | suffix, staff, shield, focus | +60 Health while hexed                                 |
| "Luck of the Draw"                                 | inscription, shield or focus | 20% chance a physical hit deals 5 less                 |
| "Sheltered by Faith", "Run For Your Life!"         | inscription, shield or focus | physical hits deal 2 less while enchanted, in a stance |
| "Nothing to Fear"                                  | inscription, shield or focus | physical hits deal 3 less while hexed                  |
| "Hail to the King", "Faith is My Shield"           | inscription, focus           | +5 armor above half Health, while enchanted            |
| "Might makes Right", "Knowing is Half the Battle." | inscription, focus           | +5 armor while attacking, while casting a spell        |
| "Man for All Seasons", "Survival of the Fittest"   | inscription, focus           | +5 armor against elemental, physical damage            |
| "Ignorance is Bliss", "Life is Pain"               | inscription, focus           | +5 armor; -5 Energy, -20 Health                        |
| "Down But Not Out", "Be Just and Fear Not"         | inscription, focus           | +10 armor below half Health, while hexed               |

Weapon damage is the weapon's own roll: an attack skill's bonus damage is
not raised.

### Caster mods

The caster mods act on spells only, each by its own chance when you use
one. "The item's attribute" is the attribute the staff, wand or focus is
made for. Two halving mods that both come up still halve once.

| Mod                         | Slot, fits                   | What it does                                                    |
| --------------------------- | ---------------------------- | --------------------------------------------------------------- |
| Adept                       | prefix, staff                | 20% chance to halve the cast of the item's attribute spells     |
| Swift                       | prefix, staff                | 10% chance to halve any spell's cast                            |
| of Aptitude                 | suffix, focus                | 20% chance to halve the cast of the item's attribute spells     |
| of Swiftness                | suffix, focus                | 10% chance to halve any spell's cast                            |
| "Aptitude not Attitude"     | inscription, staff or wand   | 20% chance to halve the cast of the item's attribute spells     |
| "Don't think twice"         | inscription, staff or wand   | 10% chance to halve any spell's cast                            |
| of Memory                   | suffix, wand                 | 20% chance to halve the recharge of the item's attribute spells |
| of Quickening               | suffix, wand                 | 10% chance to halve any spell's recharge                        |
| "Let the Memory Live Again" | inscription, staff or wand   | 10% chance to halve any spell's recharge                        |
| "Forget Me Not"             | inscription, focus           | 20% chance to halve the recharge of the item's attribute spells |
| "Serenity Now"              | inscription, focus           | 10% chance to halve any spell's recharge                        |
| of Mastery                  | suffix, staff                | 20% chance the item's attribute is +1 for a spell               |
| "Master of My Domain"       | inscription, shield or focus | 20% chance the item's attribute is +1 for a spell               |
| of Enchanting               | suffix, martial or staff     | enchantments you cast last 20% longer                           |

## Armor

Armor is five pieces: head, chest, hands, legs and feet. Every piece has
two upgrade slots:

- an **insignia**, a little extra on that piece: more armor against
  physical damage, say, or while you attack;
- a **rune**.

Your **headgear** adds +1 to one attribute you choose.

In the editor, armor is a figure. Click a numbered piece on it, or its
row beside it, to pick its insignia and rune; each choice says what it
does on that piece. **Apply insignia to all 5** puts the one you picked
on every piece. The figure shows each piece's insignia and rune, and
holds the weapons of the set you are looking at, with their mods.

## Runes

| Rune                                                                                                                                                                                                                                                                                               | What it gives                           |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| Minor attribute rune                                                                                                                                                                                                                                                                               | +1 to an attribute                      |
| Major attribute rune                                                                                                                                                                                                                                                                               | +2 to an attribute, -35 Health          |
| Superior attribute rune                                                                                                                                                                                                                                                                            | +3 to an attribute, -75 Health          |
| ![Vigor](../../apps/web/public/icons/rune/vigor.svg) **Vigor**                                                                                                                                                                                                                                     | more Health (+30, +41 or +50)           |
| ![Vitae](../../apps/web/public/icons/rune/vitae.svg) **Vitae**                                                                                                                                                                                                                                     | +10 Health                              |
| ![Attunement](../../apps/web/public/icons/rune/attunement.svg) **Attunement**                                                                                                                                                                                                                      | more Energy (+2)                        |
| ![Clarity](../../apps/web/public/icons/rune/clarity.svg) **Clarity**, ![Purity](../../apps/web/public/icons/rune/purity.svg) **Purity**, ![Recovery](../../apps/web/public/icons/rune/recovery.svg) **Recovery**, ![Restoration](../../apps/web/public/icons/rune/restoration.svg) **Restoration** | two conditions each wear off 20% sooner |
| ![Absorption](../../apps/web/public/icons/rune/absorption.svg) **Absorption** (![Warrior](../../apps/web/public/icons/profession/warrior.svg) **Warrior**)                                                                                                                                         | less physical damage from each hit      |

Vitae and Attunement add up: five Runes of Attunement give +10 Energy.
Any other rune counts once, however many you wear. Shorter conditions
from different sources add up too, each taken off the full duration and
rounded to a whole second: Restoration and "Fear Cuts Deeper" take an
8 second Bleeding down to 4.

The editor will not save two pieces with the same rune, or with runes
of the same attribute: only the strongest bonus would count, while
every Health penalty would. Point at Health in the editor to see where
yours comes from: base, runes, insignia and mods.

You pick a piece's rune in the same place as its insignia: click the piece
on the figure.

The editor adds it all up for you: Health, Energy, armor and damage, as
your first weapon set has them.
`,o=`# Getting started

VibeWars is a team fight in a small arena. Each player brings one
character with eight skills. The team that wins the fight wins the
match. You need no account and nothing to install: the game runs in
this browser tab. Play it with a keyboard and mouse, or on a phone or a
tablet by touch: see [Touch](controls.md#touch).

Without hardware graphics acceleration, the arena is drawn without its
lights and shadows, so that it stays smooth.

## The tutorial

The first time you open VibeWars, it offers a short tutorial: a walk through a canyon that teaches you to move and fight. It then carries on in the menu, one step at a time: change your character's spec, build a team of two, and queue that team for a first 2v2 Team Arena match. While a step points at a control, the rest of the menu is dimmed. You can skip the tutorial at any time with **Skip tutorial**. You can play it again any time from **Help → Restart tutorial**, on the menu. The canyon walk ends in a last fight that lasts two minutes at most. If nobody has won by then, it ends in a draw. The canyon's last stop is a holy hall: carry the relic to the shrine for the ghost's blessing, then pull the hidden lever he shows you and step through the teleporter into that last fight.

## The mode rail

The rail down the left of the main screen holds the
[modes](modes.md), top to bottom: ![Random Arena](../../apps/web/public/icons/mode/random-arena.svg) **Random Arena**, ![Team Arena](../../apps/web/public/icons/mode/team-arena.svg) **Team Arena**,
![Heroes' Ascent](../../apps/web/public/icons/mode/heroes-ascent.svg) **Heroes' Ascent**, ![GvG](../../apps/web/public/icons/mode/gvg.svg) **GvG** and ![Hosted Game](../../apps/web/public/icons/mode/hosted-game.svg) **Hosted Game**. At the bottom of the
modes is the **Team size**, \`‹ 4v4 ›\`: the arrows step to the next
smaller or larger size the screen plays. Each screen remembers its own,
and opens at a size it plays (GvG at 8v8). Below that are ![Character Builder](../../apps/web/public/icons/mode/characters.svg) **Character Builder**, where you
make your characters, and ![Team Builder](../../apps/web/public/icons/mode/teams.svg) **Team Builder**, where you make your
[Team Builds](skills-and-builds.md#team-builds), then
![Matches](../../apps/web/public/icons/mode/matches.svg) **Matches**, the [finished matches](modes.md#match-records) as their
hosts report them, and your own. The game opens on the
one you used last.
On a phone held upright, the rail is tucked away behind the button at the top left of the screen, which shows the current mode's icon.

## Make a character

Your characters are the cards of **Character Builder**, newest first,
with the character your first start rolled always last: a PvX build,
named after it.

1. Press **New character**.
2. Pick a **primary profession**, what your character mainly is, and a
   **secondary profession**, which lends you its skills but not its
   primary attribute.
   Wherever a character is shown, in a match, the menus or the HUD, its profession icon is its primary profession's, in its secondary profession's colour, or pale with none.
3. Fill the **skill bar** with eight skills from the skill library.
4. Spend your **attribute points**. An attribute makes the skills that
   use it stronger; the numbers in a skill's description change as you
   spend.
5. Press **Save**.

The editor tells you when a build cannot be played, for example when two
elite skills are on one bar. Click a character's card, or its **Edit**,
to change it. A character with no skills yet plays too, with auto-attack
only.

A character the game's rules changed under shows red stripes and
**Invalid**. You cannot play as it until you **Edit** it into a legal
build and save.

Not sure what to take? The random starter character is marked
**Random**, with a dashed outline. **Reroll** on it gives you a fresh
random build to try. The random builds are well-rated PvP builds from the
[PvX wiki](https://gwpvx.fandom.com/), each named as the wiki names it,
with its professions: "Gust (E/Me)".

**Team Builder** starts with a random Team Build too, a ready-made team
for a Team Lobby at each size, 2v2, 4v4 and 8v8, marked the same way and
always last. Team Builder lists the Team Builds of the sidebar's **Team
size**, so the random one shown is of the size picked there. **Reroll** puts
another ready-made team in its place. The ready-made teams are the PvX
wiki's well-rated PvP team builds; a size PvX has none of gets PvX solo
builds put together. **Clone** saves a copy of the
team shown as your own Team Build and opens it, to change as you like.
A Team Build's size changes in its editor: a smaller size drops the last
members, a larger one adds blank ones.

## Play a Random Arena

The quickest way into a fight. On **Random Arena**, click the card of
the character you play as, pick a team size, **1v1**, **2v2** or
**4v4**, with the arrows of the rail's **Team size**, then press **Find a match** in the title
bar, and wait: you are put in a team with other players, against
another team, on a random map. The queue waits in the background: you
stay on Random Arena and may go anywhere meanwhile, your builds,
equipment, Options, Help or the music editor, but not change character,
host or join a lobby, or change a mode's team size. Team Arena and the
other lobby screens say you are in a queue; the team size reads the size you
queued at, on every mode. A turning ring left of **Help** in the top bar
shows you are queued; click it for the queue, the time waited, how many
are searching and **Leave Queue**. When a match is found you are taken
to its versus screen from wherever you are. Closing the tab while you
wait takes you out of the queue at once.

When you win, the next match comes by itself. A winning team stays together and queues again as one, unless you press **Leave team**; a winner without a whole team queues again alone after 10 seconds, unless you press **Stop**. After a loss or a draw you can **Queue again**.

Every match ends on its scores, queued, hosted or in a lobby, and beside
them two charts tell the match over time; the queue screen shows them again
after a queued match. **Watch**, above the scores, leaves the match and plays
it again; you find it later on the **Matches** page too. **You** draws your
damage dealt, damage taken, healing and Energy; **Teams** draws each team's
health pool above its total damage. Marks under the time axis show kills,
deaths, interrupts, captures and resurrections: point at one, or Tab to it,
to read what happened. Press a legend entry to hide or show its line. On a
phone the charts sit under the scores, which show you and two others until
**Show all**.

**My matches** on the [Matches](modes.md#match-records) page lists your last 50 matches, newest first: open one for its builds, and under **Stats** and **Diagram** its scores and charts again. They are kept in this browser only, for your current player key.

## Host or join a match

You are always in a lobby: from the moment the page opens it hosts one
of your own. The lobby is your party: **Lobby** in the top bar, between the
Leaderboard and Music, opens a window with the invite link, Open/Closed and
Leave, and a list of who is in it; its badge counts them.

- **Invite:** press **Copy invite link** in the Lobby window and send the
  link to your friends. It holds your lobby's secret key, so share it
  only with people you want in. If your browser refuses to copy, the link
  shows selected: copy it by hand.
- **Open your lobby** before friends join: your lobby starts **Closed**
  (a shut padlock), and nobody can join it, even with the link. Press
  **Closed** in the Lobby window to open it: it turns into a highlighted open
  door, **Open**, and anyone with the link can then join. Press it again
  to close it: friends already in stay, and nobody new gets in. A guest
  sees the padlock and "Lobby closed" in the Lobby window while it is
  closed.
- **Join:** open the invite link you were sent, in a new tab or pasted
  into the address bar of one already open. **Join lobby** in the Lobby window also takes a pasted link. Your own lobby stays open
  until the join is in. Once in, the Lobby window says **Lobby**, and
  its **Leave** takes you back to a fresh lobby of your own, with a new
  invite link. A link opened on a lobby's screen or in a match asks you
  to go back to the menu first. If your connection drops, or you reload or
  reopen the page, your seat is held for 30 seconds and you are put back in.
- **Remove someone:** as the host, press the **×** next to a player's
  name in the Lobby window, outside a match. They are told the host removed
  them, get a fresh lobby of their own, and cannot rejoin yours while it lasts.
- **When the host leaves:** if the host presses **Leave** while the party is in the lobby, not searching and not in a match, the next player in the list becomes the host and the rest of you stay together, with the same mode, map, teams and Open/Closed setting. Bots are not kept, and players the old host removed stay out. Everyone who stays is told who left and who hosts now. A host alone in the lobby just leaves it.
- **Share your relay:** some friends can only reach you through a TURN
  relay. When a friend who runs one sends you its relay link, open it and
  press **Use**: it becomes your relay, and it is offered in any lobby you
  are in, not only ones you host. A player who cannot reach the host
  directly then joins through it after a few seconds, with nothing to set
  up. Each player gets their own login, good for 1 hour and renewed while
  they stay, at most 8 players a lobby. **Options → Relay (TURN)** shows
  it: a player relayed this way reads **Relay shared by** and the sharer's
  name there; while you share, it says **Sharing your relay with** how
  many players. To stop,
  untick **Share my relay with my lobbies** in **Options → Relay (TURN)**. A relay you type in
  there by hand is only ever yours.
- **Your party comes along:** if you had friends in your lobby, the top
  bar asks first (**Join** to go, Esc to stay), and once you are
  in, they follow you into your friend's lobby. Anyone who cannot get in,
  because it is full or was closed meanwhile, gets a fresh lobby of their
  own and is told why.

**The host picks the mode** on the rail, and everyone's screen follows;
a guest's modes are locked. **Character Builder**, **Team Builder** and
**Matches** are open to everyone, and opening one does not leave the lobby. On a
mode's screen, join a team, and when everyone is in, the host presses
**Start match**; bots play every place nobody takes. The lobby lists
players by name: what you play is the character you claim in the Team
Lobby, so you need no character of your own to join. **Random Arena**
queues only while you are alone in your lobby: leave the party, or play
a Hosted Game. It plays the character picked there; pick another, and you
play it from the next match.

**Team Arena**, **Heroes' Ascent** and **GvG** offer only that mode's
maps: **Team Arena** the Annihilation, Kill Count and Priest Annihilation
maps, **Heroes' Ascent** the Relic Run, King of the Hill and Capture
Points maps, and **GvG** the Guild Battle's. **Hosted Game** offers every
map, and its host picks one above the teams. Your **Team Builds** are on **Team Builder** alone, and you pick
none before the lobby. On **Hosted Game**, when the host starts, the lobby
opens the [Team Lobby](modes.md#team-lobby): propose a Team Build there,
click a card, which shows each member's weapons and skills, to vote
for one, or vote for the **Random** card, then click a seat to take
one of its characters. Each step waits until every player has done it. Seats list the
players and their professions; a character's name shows in the match.

On **Team Arena** (2, 4 or 8 a side, the host's **Team size** on the
rail),
**Heroes' Ascent** and **GvG** (8 a side)
your lobby is one side, your party, and there is no Start, bot count or
**Find a match**: the Team Lobby opens the moment the host opens the
mode, for every player in the party, with only Team Builds of exactly
that size; every seat nobody claims is a bot. The rail stays beside it,
and is the way out: any other entry on it leaves the lobby and opens
that entry. The search starts by itself
once the build is picked and every player has taken a seat:
the party is queued, and the same turning ring left of **Help**
shows it: its window names the queue (**Team Arena 2v2**, **Heroes'
Ascent · round 3**, **Guild vs Guild**) with the time waited, and in
Team Arena how many teams are searching, yours included: \`2 teams
searching\`. Only the host has **Leave Queue** there. Closing the
host's tab takes the party out of the queue at once. When another
queued team of the same mode turns up, you play them on one of the
mode's maps, each side with its own builds, and come back to your lobby
afterwards. The host can leave from the ring's window at any time, and
the party is back in its Team Lobby's vote; a guest who leaves takes the whole
party out of it. While no other team comes, the ring's window counts
down 30 s to a **warmup**, shown on its **Start warmup now** button: a
match in your own lobby against
a random preset team of bots. It counts for nothing, no rating and no
Match history, and you stay in the queue the whole time: the match's ☰
turns into a spinning ring that says so, and the host finds **Leave
Queue** first in its list. When a warmup ends you stay on its result, and the next
starts 10 s later; **Back to lobby** takes you to the party lobby meanwhile, still
queued. One warmup follows another until a team is found; then
the warmup ends at once and you go to your match. The host can press
**Start warmup now** rather than wait; a guest sees it greyed out. There are no
warmups in [Heroes' Ascent](modes.md#heroes-ascent), which waits for a
team at your round.

![Team Arena: the Team size arrows at the foot of the rail, and your lobby's team to join](img/team-arena-1.png)

## Your name, guild tag and cape

Open **Options** with the ⚙ in the top bar: its **player** section
holds what is yours whatever you play. The game gives you
a **Name** on your first visit, like \`AshenWolf\`; type over it to change
it. Left empty, you play as \`Player\`. Type a **Guild tag** of 2 to 4 letters
or digits beside it, and everyone sees it after your name, like
\`Ente [VIBE]\`. With a tag set, the **Guild cape** designer appears under
it: pick any cape colour and trim colour, draw an emblem, and your body
wears the cape in every match: it hangs from your shoulders when you
stand, swaying a little in the wind, trails out behind you when you move,
the further the faster you go, swings round late when you turn and swings
forward when you stop. Its emblem shows on
the back of the cape whenever your figure turns away from the camera.
Your characters in the menu show it too. **No cape** takes it off. A colour too close to the
blue of your team or the red of your foes is turned a little away from it
when it is drawn, so no cape looks like a team.

A change applies at once to the lobby you are in.

**Draw your emblem.** The 16×16 emblem grid is always under the cape and trim colours. Pick a colour or **Empty**, then draw with the **Pencil**, rub out with the **Eraser**, or flood an area with **Fill**. **Add colour** gives the emblem another colour, up to 15, and the colour picker beside them changes the picked one, along with everything drawn in it. **Start from** puts one of eight shapes on the grid in the picked colour. **Mirror** paints the left and right halves at once. **Clear** empties the grid and **Undo** goes back a step. The small view beside the grid shows the emblem as big as in a match. Each stroke is kept as you finish it. Arrow keys and Space draw from the keyboard too.

**Copy guild link**, under the cape designer, copies a link that carries
your tag and cape. Whoever opens it is asked **Join guild [VIBE]?**:
**Join** gives them your tag and cape, **No** changes nothing. Anyone can
send such a link and nobody owns a tag, so the game always asks first.

## Language

The game starts in your browser's language when it has it, else in
English. Pick another in **Options → Language**: the page reloads in it, and
keeps it from then on. Skill, map and item names and these Help pages
are in English for now. While you are in a lobby with others, in a
queue or in a match, the choice is locked, since the reload would drop
you out. Player names stay as their players wrote them.

## Watching a match

In a lobby whose match is on, anyone not on a team can press **Watch**.
You see the whole match, both teams, everything **10 seconds late**, so
nobody watching can call the other team's moves. You cannot move,
target or cast. The camera follows one player: **Tab** follows the next
one alive, **Shift+Tab** the one before, and the target frame shows
whom you follow. **Esc** or **Leave** takes you back to the lobby; the
match goes on without you.

## Playing online

Online play is peer to peer: the other players in your match see your
IP address.

## In a match

- Click the ground to walk there, or move with **W A S D** or the arrow keys.
- Right click a foe to target it, or press **Tab** for the next one.
  Press **Space**, or double-click the foe, to attack it.
- Your eight skills are on **1** to **8**, slot 1 first.
  Click a skill on the bar to use it too.
- **Esc** cancels what you are doing. Every key can be changed in
  **Options**, under Controls; the VibeWars preset puts skills on Q W E R
  and A S D F and moves with the arrow keys. All of them are in
  [Controls](controls.md).

The [?] button, top right, opens this Help again; in a match it is in **☰**, top right.
`,s=`# Glossary

|                                                                        | Word               | Meaning                                                                                                                                                                                                     |
| ---------------------------------------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|                                                                        | Adrenaline         | What some skills cost instead of Energy, won by landing hits                                                                                                                                                |
|                                                                        | Aftercast          | The short pause after a cast; a skill pressed in it goes next                                                                                                                                               |
|                                                                        | Build              | A character's professions, eight skills, attributes and equipment                                                                                                                                           |
|                                                                        | Called foe         | The foe your team was told to attack; **T** targets it                                                                                                                                                      |
|                                                                        | Condition          | A harmful effect such as ![Bleeding](../../apps/web/public/icons/status/bleeding.svg) **Bleeding** or ![Crippled](../../apps/web/public/icons/status/crippled.svg) **Crippled**; it wears off or is removed |
|                                                                        | Deep water         | Water you cannot walk into; shots and spells still cross it                                                                                                                                                 |
|                                                                        | Easily interrupted | Any hit that lands while you use it interrupts it, as setting a trap                                                                                                                                        |
|                                                                        | Elite              | A strong skill with a gold frame; one per bar                                                                                                                                                               |
| ![Enchantment](../../apps/web/public/icons/skill-type/enchantment.svg) | Enchantment        | A good effect cast by you or an ally                                                                                                                                                                        |
|                                                                        | Energy             | What most skills cost; it comes back by itself                                                                                                                                                              |
| ![Hex](../../apps/web/public/icons/skill-type/hex.svg)                 | Hex                | A bad effect cast on you by a foe                                                                                                                                                                           |
|                                                                        | Insignia           | An armor upgrade: a little extra on one piece, often more armor                                                                                                                                             |
|                                                                        | Interrupt          | Stopping a foe's skill while they cast it, or their attack mid-swing                                                                                                                                        |
|                                                                        | Knockdown          | Being thrown to the ground: no moving, attacking or casting; skills with no cast time still work                                                                                                            |
|                                                                        | Maintained         | An enchantment that lasts until you end it, costing Energy while it runs                                                                                                                                    |
|                                                                        | Morale             | -15% per death, down to -60%; it shrinks your Health and Energy                                                                                                                                             |
|                                                                        | Pip                | One arrow on a bar: Health or Energy coming back or draining                                                                                                                                                |
|                                                                        | Primary attribute  | The attribute only your primary profession gets, marked ★                                                                                                                                                   |
|                                                                        | Recharge           | The time before a used skill can be used again                                                                                                                                                              |
|                                                                        | Resurrect          | To bring a dead ally back                                                                                                                                                                                   |
|                                                                        | Rune               | An armor upgrade: attribute ranks, Health, Energy or shorter conditions                                                                                                                                     |
|                                                                        | Shallow water      | Water you wade through at three-quarter speed                                                                                                                                                               |
|                                                                        | Signet (shield)    | Your mark, a small shield from your browser's identity, before your name                                                                                                                                    |
|                                                                        | Spawn              | Where your team starts the match                                                                                                                                                                            |
|                                                                        | Touch skill        | A skill used by touching the target; some shouts make foes' touches fail                                                                                                                                    |
|                                                                        | Weapon set         | A weapon and an off-hand; you carry up to four                                                                                                                                                              |
`,c=`# Help

The pages of the in-game Help window, in the order its list of pages shows them. Every
page in this directory is listed here exactly once.

- [Getting started](getting-started.md)
- [Controls](controls.md)
- [Combat basics](combat-basics.md)
- [Skills and builds](skills-and-builds.md)
- [Equipment](equipment.md)
- [Modes](modes.md)
- [Ranking](ranking.md)
- [Cosmetics](cosmetics.md)
- [World elements](world-elements.md)
- [Bots](bots.md)
- [Glossary](glossary.md)
- [Support VibeWars](support.md)
`,l=`# Modes

Each map plays one mode.
The modes are the entries of the rail on the left of the main screen.
Nobody picks a map's mode, but the rail entry you host from picks the
modes its lobby's maps play: ![Team Arena](../../apps/web/public/icons/mode/team-arena.svg) **Team Arena** Annihilation, Kill Count and
Priest Annihilation, ![Heroes' Ascent](../../apps/web/public/icons/mode/heroes-ascent.svg) **Heroes' Ascent** Relic Run, King of the Hill and
Capture Points, and ![GvG](../../apps/web/public/icons/mode/gvg.svg) **GvG** the Guild Battle. ![Hosted Game](../../apps/web/public/icons/mode/hosted-game.svg) **Hosted Game** offers
every map. A ![Random Arena](../../apps/web/public/icons/mode/random-arena.svg) **Random Arena** picks a map for you, and with it the mode,
but never a Guild Battle, a Relic Run, King of the Hill or Capture
Points. Team Arena draws one of its maps for each match, Heroes' Ascent
starts on its first map, and only a Hosted Game lets the host pick, in
the Map list above the teams.
No other mode's screen says which map comes next: the match shows it
as it loads.

Two players behind strict networks cannot be matched with each other in a queue, so the queue counts only players who can match you, and says so. A relay in **Options → Relay (TURN)** helps.

Every map is made for some team sizes, and a mode only plays a map made
for its size: an 8v8 never crowds onto an arena built for a 1v1. The
rail's **Team size** steps only through the sizes the shown mode plays.

| Mode           | Team sizes    | Map                                  |
| -------------- | ------------- | ------------------------------------ |
| Random Arena   | 1v1, 2v2, 4v4 | drawn for you, one made for the size |
| Team Arena     | 2v2, 4v4, 8v8 | drawn for each match, made for size  |
| Heroes' Ascent | 8v8           | its maps in order, up to the Hall    |
| GvG            | 8v8           | Guild Hall Isle                      |
| Hosted Game    | any           | the host picks one made for the size |

In a Guild Battle, a Relic Run, King of the Hill or Capture Points, an
objective off screen or under the HUD gets an outlined arrow at the
screen edge: the stand or a shrine in its owner's colour, grey for
nobody's, the altar in gold. A player's filled arrow draws over it.

On the field, each objective shows its state. A flag is a banner in its
team's colour with its team's shape on it; a relic is a stone urn whose
gem lights in its carrier's colour, with that team's shape on the urn. A
carrier has a ring in its team's colour under it, and a dropped flag or
relic lies on its side in a pulsing ring. The flag stand is
grey stone while empty; held, its sockets glow in the holder's colour
and an arc round it fills clockwise toward the 2-minute boost. The
altar's top is grey while nobody holds it, and glows in the holder's
colour with the holder's shape on its front. A team's resurrection
shrine glows in its colour and shape. A ring flashes out from the stand
when its arc fills, from the altar when its holder changes, and from a
shrine when it brings its dead back. With reduced motion turned on in
your system, nothing sways, breathes or flashes.

A match opens with each team held together in its start area: you can walk anywhere inside it and use any skill, so prepare enchantments, stances, spirits or wards before the doors open; the other team is held far away in its own start area. Energy and Health regenerate while you wait, and bots prepare too. A shimmering wall around your team's start area shows how far you can go. A line at the top counts the players who have loaded the match. Once everyone has loaded, it counts down 10 seconds and the match starts, and its clock with it. A player who has not loaded after 20 seconds is not waited for: the countdown starts without them, and they can still join later.

## Annihilation

**Defeat every foe.** The dead stay down until an ally resurrects them,
and each death costs morale. Wipe the other team to win. After 8 minutes,
the team with the most morale left wins.

Canyon, Crossroads and Long Hall play it, and two small arenas about
Canyon's size: **Sandstone Steps** (1v1, 2600x1940), a terraced desert
town with a sunken well court, rooftops above its streets and a
lever-gated under-pass below them; and **Frozen Crossing** (2v2,
2600x1940), a frozen river between two raised banks, crossed on stepping
stones or a log bridge whose middle plank a lever raises. For the bigger
teams: **Ashen Courtyard** (4v4, 5120x3840), a burnt walled courtyard
with wall-walks and towers above and a sunken well court below, its
gatehouse portcullis worked from the walls; and **Moss Vale** (8v8,
5000x2600), a terraced valley cut in two by a deep mill race, crossed
only at the drawbridge, the mill and the under-pass beneath it.
**Canthan Terraces** (1v1, 2400x2100) is small but steep: rice paddies
stepping up a hillside to a ruined pagoda, with a flooded culvert beneath
that a sluice lever opens as a third way to the centre. **Sunken Bastion**
(2v2, 2700x1900) is small but tall: a half-flooded fortress whose moat
splits the courtyard, crossed by a drawbridge worked by a lever on either
bank, by the wall-walk along the north curtain, or through the flooded
cellar beneath.
And for the bigger teams: **Shiverpeak Pass** (4v4, 5100x3450), a
snowy mountain pass split by a chasm, crossed on a rope bridge between
two cliff ledges that a lever on either ledge pulls, through a cave
beneath it, or round its tip once the ice wall there is broken; and
**Elonian Plateau** (8v8, 5520x3360), a desert
plateau of four mesas round a dry canyon wash: timed lifts climb three of
them, a natural arch joins the two in the north, and a passage runs under
the centre fin, its gate worked by a lever on top.

## Kill Count

**The most kills in 3 minutes.** The dead come back at their spawn after
8 seconds, and dying costs no morale. The first team to 15 kills wins at
once. At time, more kills wins; equal kills go to sudden death: no
clock, and the next kill wins.

Ember Pits plays it: lava rills crossed by stone bridges, a lava tube, a
lever lift up a basalt column and steam vents, for every team size.

## Priest Annihilation

**Defeat every foe and their priest.** Each team has a Priest on a
shrine behind its spawn. It never moves or attacks, but heals everyone
next to it, foes too. Every 2 minutes, a team whose priest lives gets its
dead back on the shrine, at full Health and Energy. Kill the priest first
and the other team stays down.

A team loses when all its players and its priest are dead. After 12
minutes the most morale wins.

Jungle Ruins (2v2 to 8v8, 5400x2800) plays it: overgrown temple ruins split
by a jungle river. Wade a ford, cross a log bridge, climb the stepped pyramid
in the middle, or take the hidden passage under it once a lever in a court
opens its doors; vine walls can be cut down.

## Guild Battle

**Kill the enemy Guild Lord**, 8 against 8. Each base sits behind a wall
with two gates; the Guild Lord stands at the back of its lord room and
shoots any foe it sees with a bow. Guards hold each base: Knights and a
Bodyguard by the lord, an Archer at the back of the lord room, a Footman
and an Archer at each gate. They fight foes near their post and walk back
to it. While the Bodyguard lives, its lord takes 20% less damage, so kill
it first. Every 2 minutes, each team's shrine brings its dead back.

Each team has a **flag** in its base, and the **flag stand** is in the
centre. Target your flag and press **Space** to take it up; carry it to
the stand, target the stand and press **Space** to plant it. A carrier
walks a quarter slower and cannot attack or use attack skills. It walks
through its own team, but a foe still blocks it. It drops the flag when it
dies, swaps weapons or presses **Drop flag** above its Health bar, and the
flag stays where it fell until someone reaches it. Your team takes it up
from there. A foe who reaches it sends it home.
Planting yours on the stand sends a foe's flag there home.
Every 2 minutes your flag holds the stand, your team gains 10% morale.

The team whose Guild Lord dies loses at once, and so does a team whose
players are all dead at the lowest morale. After 28 minutes, the team
that did the most damage to the enemy Guild Lord wins; a tie there is a
loss for both, as there are no draws.

The scoreboard shows each Guild Lord's health, yours first, and the
clock. Under it, a line names whoever carries a flag. A boost pops up as
"Morale boost! +10%", or "Enemy morale boost". On the compass, ♛ marks
each Guild Lord, ⚑ each flag and ◎ the stand.

Guild Hall Isle (8v8, 6000x2600) plays it: an island in the sea. Each Guild Lord stands on top of a hall, behind a rampart; the way out is through the gatehouse, over the rampart or along a pier. A gatehouse door opens from a lever on the enemy's rampart. The flag stand is on a dais in the middle.

## Relic Run

**Carry your relic to the altar.** Each team has a **relic** in its
base, and the **altar** is in the centre, the same run from both bases,
by a north or a south route; the altar shows on the compass as ◆.
Target your relic and press **Space** to take it up. Carry it onto the
altar and you score a point at once, and the relic goes back to your base.
Every point is announced, with a fanfare that rises for yours and falls
for theirs. A carrier walks a quarter slower and cannot
attack or use attack skills. It walks through its own team, but a foe
still blocks it. It drops the relic when it dies or presses
**Drop relic** above its Health bar, and the relic stays where it fell
until someone reaches it. Your team takes it up from there. A foe who
reaches it sends it home. A foe's relic in its base
is not yours to touch.

The dead stay down until an ally resurrects them, and each death costs
morale. Wipe the other team to win at once. After 8 minutes the team
with more points wins; equal points is a draw. Kills score nothing.

The scoreboard shows the points, yours first, and the clock. Under it, a
line for each relic says where it is: \`✦ Name\` on its carrier,
\`✦ dropped\` on the ground or \`✦ at base\`.

Bots run the relic too: the one nearest to your relic fetches it, unless
you are about to pick it up yourself. A bot out of the fight goes first;
when all are in it, the nearest leaves it for the relic, so a stand-off
at the altar never stops the scoring. A healer or a badly hurt bot only
goes when no one else can, and never from a fight. The one nearest to a
dropped foe relic sends it home, and the rest wait by the altar. A bot
carrying your relic walks it straight to the altar; the others leave the
relic only to fight a foe that comes within spell range.

Broken Tower (4v4 and 8v8, 5400x2800) plays it: a fallen tower on a hill
in the heights. Climb the rubble terraces by their stairs to the altar on
the stump, or take the cellar under the hill once a lever on the terrace
opens its doors; rubble walls can be broken.
Beside each rubble wall, a portcullis opens while someone stands on its
plate.

### Cinder Sanctum

Heroes' Ascent's Relic Run is played the other way round here. Each base
holds its team's relic and its Ghostly Hero, and there is no altar. **Take
the foe's relic from their base and bring it to your own Ghostly Hero**
for a point. The ghost must be alive, and it stays at its post. You cannot
carry your own relic: picking it up where it fell sends it home. A team
**3 points ahead wins at once**. At 8 minutes the most points win, and a
tie goes to the last team to score. Each base raises its dead, and its
ghost, every 2 minutes. Bots go for the foe's relic together and bring it
home.

Cinder Sanctum (8v8, 5600x2800) plays it: a temple on a volcano flank between two lava rivers. Cross by a bridge or the causeway to the sanctum on its forecourt; a lever on the forecourt opens the hidden passage under the sanctum, and ash walls can be broken. Lava burns.

## King of the Hill

**Lead your Ghostly Hero onto the altar, and hold it.** Each team has a
**Ghostly Hero** in its base, a ghost that fights with an axe and that
nobody plays. The **altar** is in the centre, the same walk from both
bases. On **Threefold Keep**, three teams (two when no third is free) fight for it
on the tower of a walled keep. At most 12 points a team, and if every foe
stands at -60% morale you win at once. The **Hall of
Heroes** (8v8, 5000x4400), the map that ends the Heroes' Ascent, is a
golden hall for three teams: the altar stands on a pillared dais of six
stairs, on a plinth with a gallery out between each pair of bases, and a
crypt runs under the floor from each base up into the plinth. The crypt
doors start shut, and any team's lever opens all three. Target your ghost with a
**right-click** and press **Space** to tell it to follow you: it walks
with you and fights what you fight. Press Space on it again and it
stays where it stands, fighting any foe who comes near. If you die or
leave, it stays. With your ghost targeted, its frame says whom it
follows, or that it stays. A toast says whom your Ghostly Hero follows
whenever that changes, and its name over its head shows its leader.

Your ghost has 640 Health, and swings its axe with **Cyclone Axe**,
**Disrupting Chop** and **Swift Chop**, following or staying. It is
stronger the higher up the Ascent you are: level 24 on Threefold Keep,
28 in the Hall of Heroes. **Kill the other team's ghost** and every
member of your team gets a **+10% morale boost**, which first wipes out
a death penalty and never goes above +10%. Kill it again after it rises
and you get it again.

Lead it onto or past the altar and it steps onto the altar and keeps
to it. There it fights any foe beside it, but never steps off after
one. A ghost on the altar claims it by itself: 5 seconds standing
still, its cast bar filling, fighting nobody. An interrupt or a knockdown cuts the claim short, and
it starts again once it can. It may claim the altar only while nobody
holds it, or while the holder's ghost is dead. When the claim finishes,
the altar is your team's.

The team that holds the altar scores a point for every 30 seconds it
keeps it, even while its own ghost is dead, until another team claims
it. Every point is announced, as a relic scored is. A dead ghost rises
in its base 2 minutes later, staying put, here and in a Relic Run. In Capture Points it rises with the base's next wave. On a
map with priests it rises instead with the priest's next wave, but only
while its team's priest lives. On any other map a dead ghost stays dead,
and its +10% can be had only once. It is
no player: its death costs no morale and it does not count toward a
wipe.

The dead stay down until an ally resurrects them, and each death costs
morale. Wipe the other team to win at once. After 8 minutes the team
with more points wins; equal points is a draw. Kills score nothing.

The scoreboard shows the points, yours first, and the clock.

Bots go for the altar too: while your team does not hold it, the one
nearest to your Ghostly Hero picks it up, unless you are about to pick it
up yourself; a healer or a badly hurt bot only goes when no one else can.
It leads the ghost onto the altar and tells it to stay there, and the
rest wait by the altar. A bot leading the ghost does not stop to fight on
the way; the others leave the altar only to fight a foe that comes within
spell range. While your team does not hold the altar, every bot kills the other
team's Ghostly Hero first once it stands on the altar in their range:
it is the one foe that keeps your ghost from claiming it.

Threefold Keep (4v4 and 8v8, 5000x4400) plays it: a keep on a hill in the heights, for three teams. Climb the wall-walk by the stairs beside your gate and cross a causeway to the hill, then climb to the altar on the tower. A lever in each court opens all three gates, the passages under the wall.

## Capture Points

**Hold the shrines.** The map has five **shrines**: one by each base
and three between, the centre one out in the open. Stand on a shrine to
capture it. Each of your team on it is a **pip**, your Ghostly Hero
four; pets, minions and spirits count none. With four pips a neutral
shrine is yours in 8 seconds, with two in 16, alone in 32; more than four
go no faster. Foes on it cancel your pips one for one: three of you
against two of them take it at one pip, in 32 seconds, eight against
two at four, and equal pips hold it still. With three teams, the
strongest moves it by its pips less those of both others together; if
the other two outnumber it, nobody captures, and a shrine anyone owns is
only drained back to neutral. A shrine another team owns is first drained to
neutral, then filled for you, so taking it takes twice as long. Walk
away and its progress stays where it was; a shrine you own stays yours
until a foe takes it. The shrines show on the compass as □ in the
owner's colour, blinking in the taker's while one is being captured. Off
screen, an arrow at the edge points to each, with its owner's mark and
how far it is taken.

Every 30 seconds, each shrine your team owns scores a point, and a toast
and a sound announce what each side scored. Every 60 seconds of match clock, your team's dead rise at your base's shrine with full Health and Energy, even if a foe stands there, unless their morale is at the floor. Each death costs morale, and a ghost rises on the same wave, at its own spot.
Get **20 points ahead** of every other team to
win at once. A wipe does not end the match, but a team whose players have all left is out. After 8 minutes the team with more points wins; on equal
points, the one holding more shrines, then the team that was last ahead
alone, and if none ever was, it is a draw. Kills score nothing.

Each shrine is a stone plinth carrying a crystal vessel, in a ring on
the ground that shows where standing counts. Nobody's shrine is unlit
grey in a faint stone ring. While a team takes it, the vessel fills from
the bottom in that team's colour, a beam of light rises from it, and an
arc round the ring shows how far it is; a drain empties it the same
way. When the teams on it cancel each other out, nothing moves: the vessel's
rim and the ring turn to stripes of their colours under a ✕. An owned
shrine glows in its owner's colour, breathing slowly, with a soft glow
inside its ring, and flares when it changes hands. Colour is never the
only cue: your team's mark is ●, the foe's ▲ and a third team's ◆, on
the front of a shrine the team owns and above one it is taking. The
scoreboard shows the points, yours first, and the clock.

Bots spread out over the shrines your team does not own yet and stand
on them until they are taken. A foe in spell range does not draw them
off: they step onto a shrine in reach and fight from it.

Scarred Earth (4v4 and 8v8, 5400x2800) plays it: a cratered battlefield at dusk. The shrines stand on wrecked siege towers, the centre one on the great tower's deck, each beside a crater; levers on the towers open two trenches under the field, and wrecked palisades can be broken.

In the Heroes' Ascent, The Warden's Gallery (8v8, 5200x2500) plays it: a sunlit sculpture gallery under skylights. The centre shrine stands on the great plinth's top, and each team has three near its vestibule, one on a plinth; levers on the great plinth open two undercrofts under the floor, and toppled statues can be broken.

## Team Lobby

A hosted lobby does not start the match when everyone is ready. It opens the Team Lobby first, where each side picks one Team
Build together and then splits its characters. In Heroes' Ascent and
GvG a side is as big as the mode's team (8), which the sidebar's **Team
size** shows, locked. In Team Arena the party leader picks 2v2, 4v4 or
8v8 with its arrows while the party is not queued, and the rest of
the party sees it locked. It starts at the size the leader last picked
in Team Arena, 4v4 at first. A party never picks a size smaller than its players,
and a party with as many players as its size takes nobody more ("Party
is full"). Two parties only ever meet at the same size, and the queue
icon's window in the top bar names it: "Team Arena 2v2". In a Hosted Game the host sets
the team size with its arrows, 1v1 to 8v8, before the Team Lobby,
and both sides play exactly that many; the Team Lobby shows no Team size. A guest sees the host's, locked. The host's map list,
above the teams, shows only maps made for that size, and a size the map does not suit
moves the lobby to the first map that does. It never goes below a side's
players, and a side that has as many players as the team size takes
nobody more. A 1v1 lists all your characters, team members labelled with
their team, your active one marked: click one to play it.
**Leave** on your team
takes you off it without leaving the lobby.
A party on Team Arena, Heroes' Ascent or GvG ([Host or join a
match](getting-started.md#host-or-join-a-match)) gets a Team Lobby of its
own side only, as big as the mode's team (Team Arena's picked size, 8
for the others) however many are in the party, the moment its host opens
the mode; bots play the seats nobody claims, and the party is queued once
it ends. The rail stays beside it, with the Team size: any other entry
on it leaves the Team Lobby and opens that entry.
While it is queued you may browse the other modes: the party keeps its
mode and size until it leaves the queue. In Team Arena and GvG, a party
that has waited 30 s plays warmups against bots, still in the queue, until
a team is found ([warmups](getting-started.md#host-or-join-a-match)).
Once everyone in the party has left a warmup, it ends and no new one starts
on its own: the host presses **Start warmup now** to play another.
Each stage ends once everyone in the Team Lobby is ready, however long
that takes: there is no clock. Voting and taking a seat mark you ready.

![Team Arena: the Team size arrows at the foot of the rail, and your lobby's team to join](img/team-arena-1.png)

![After Join: you are on your team as its host, not ready yet](img/team-arena-2.png)

**Vote.** Anyone on a side may propose a Team Build of exactly that
side's size, one proposal each. Your Team Builds open from the **Your
Team Builds** tab on the right: search them by name, and click one to
propose it, or your proposed one again to withdraw it. **Edit**, beside
each, opens it in Team Builder while you keep your seat: Save or Back
returns you to the lobby, and saving your proposed build proposes it
again as it is now. Esc closes the drawer. Only your Team Builds of that size and with
no problems are listed; the drawer says how many of other sizes it
leaves out. Anyone may vote for one of their
side's proposals, their own included, or for the **Random** card,
always the last, even when nobody proposed. After it, a **Not Voted**
card lists who on your side has not voted yet. Each proposal is a card
showing its name, who proposed it, each member holding its weapons, with its skills, and the
initials of who voted for it: click a card to vote, or another to
change your vote; a vote cannot be taken back. Nothing is proposed for you: the menu only
makes and edits Team Builds. A new proposal replaces your old one, and
the votes for it go back to none. The most votes wins. On a tie the captain's
vote decides: the host on the host's side, the earliest to
join on the other. Otherwise one of the tied is picked at random.
If the Random card wins, or the side has no player, the side plays a
random preset team of its size, the kind Team Builder starts you with; a
side of one plays a random starter build. A queued party whose team plan is not accepted (a seat missing, an
illegal build) also plays a random preset team, and is told so as the
match opens. Each side rolls its own, so both may play the same one.
Neither side sees the other's proposals, votes or choice.

**Claim.** The chosen build's characters are seats, each the character
holding its weapons over its skills: click a free seat
to take it, or another free one to move, first come, first served, one each. A **Not Chosen** card after the seats lists who has no seat yet. The claim waits until every player has a seat, and
bots play the rest, under their character's name. Then the match starts, or a queued party
joins the queue.

Anyone who leaves during the Team Lobby leaves their character to a bot,
so the side keeps its size, and the stage no longer waits for them.
Someone who loses their connection is waited for 30 seconds, then
counts as having left. Someone joining then only watches.

After a queued team match, its winners queue again on their own after
20 seconds, and its losers (a draw too) return to the menu; a coded
lobby's match returns everyone to the lobby. A button under the result
skips the wait, or, for winners, leaves without queueing.
Team Arena winners keep their Team Build and each player's seat for
that next match, with no Team Lobby, unless the party changed since:
someone left, went away or joined. Then they pick their team again.
If your team did not win, Stop halts that countdown so you can read the result; the button then takes you on when you are ready.

## Heroes' Ascent

A queued Heroes' Ascent is a run up GW1's maps, in their order: Elite
Zaishen Battle, The Underworld, Fetid River, Burial Mounds, Unholy
Temples, Forgotten Shrines, Golden Gates, The Courtyard, Antechamber,
(The Vault,) then the Hall of Heroes. Only the maps built so far are in
it, so today it is nine rounds: The Hollow Deep (Annihilation), Blackwater Ford (Priest Annihilation), Barrow Field (Priest Annihilation), Cinder Sanctum (Relic Run, in Unholy
Temples' place), Mosslit Cairns (Capture Points, in Forgotten Shrines'),
The Brazen Causeway (Priest Annihilation), Threefold Keep (King of the Hill), The Warden's Gallery (Capture Points, in Antechamber's), then the Hall of Heroes. While you look for a team, the queue icon in the top bar says where you are, \`Heroes' Ascent · round 2\`, and the Lobby window shows that round's map.
You only ever meet a team at the same round, and you wait for one as
long as it takes: no bots fill in. The one exception: from round 2 on, a team
alone at its round for 60 seconds may skip ahead. It meets a team waiting at
any later round before the Hall, both play the later team's map, and the
winner goes on from there. A round on a map made for three
teams waits for three; two teams that have waited 30 seconds for a third
play each other instead, and so do two whose third never shows up in the
lobby. Win, and your party ascends to the next map on its own after 20
seconds; win in the Hall, and you stay to defend it. Lose, or leave a match before it ends, and your next Ascent
starts again at round 1; so does leaving the queue or the party. A match
lost to its host leaving keeps your round.

The Hall draws one of three modes for each match: King of the Hill, Relic Run or Capture Points, for two or three teams. With two, the third base stays closed, and with it the capture points on its two galleries. A Hall match runs 11 minutes and the most points win; Capture Points also ends early on a lead of 20. Death costs no morale. The dead return together at their base on every full minute of the match clock, so a wiped team is not beaten, but a team whose players have all left is out. In King of the Hill, the team holding the altar keeps scoring after its ghost dies, until another team claims it, and its dead return on the altar. A tie goes to the team that scored last, or in Capture Points to the team with the most recent kill.

**The Vault.** The Hall forms only every 12 minutes on the UTC clock, at :00, :12, :24, :36 and :48. Until then your party waits in the Vault: the queue icon shows the time to the next opening and who holds the Hall. At each opening the holder meets up to two challengers, or up to three challengers meet if nobody holds it. Only parties waiting before the opening take part, and any beyond those seats wait for the next one. A holder with nobody to fight keeps the Hall and waits, with no win counted, and a lone challenger waits too. When a party wins the Hall, every open game says who holds it now: its leader, or its guild tag when more than half the party shares one.

Every run starts with the **Elite Zaishen Battle**, with no queue: your party against six Zaishen played by bots (2 Monks, an Elementalist and 3 others). It is fought in a ceremonial arena (8v8, 5400x2400): tiered stands to the north and south, statues on plinths on the sunken floor, and an undercroft under each stand, its portcullis opened by a lever on the far stand. The clock starts when one of you crosses the start line in the middle of the arena or the first Zaishen dies, whichever comes first. Kill all six in under 30 seconds and the party starts the run at +10% morale; under 60, +8%; under 80, +6%; under 100, +4%; under 120, +2%; slower, nothing. Win and your party queues for its first map on its own. Wipe, or still have a Zaishen alive when the 8-minute limit is reached, and the run is over.

Every win in a run earns **fame**: 1, 2, 3, 4, 6, 8, 12, 16, 20, 24, 28, 32, 36 for the first thirteen, then 40 each, at most 300 a day (the day turns at 15:00 UTC). The Elite Zaishen Battle earns none. Your total fame sets your **hero rank**, from 1 at 25 fame to 15 at 100,000, shown as ★ and a number beside your name. Options > Player shows both. Both are kept on your device.

Your morale carries through the run: the death penalty or boost you end
a won map with is what you start the next one with, from −60% to +10%.
A run that ends, or a player who joins mid-run, starts at 0. Your own
tab remembers it, until you close it.

The team picks once, in the Team Lobby of its first map, and keeps its
Team Build and seats for the rest of the run: after a win it queues
again with no vote and no claim. Someone who leaves mid-run frees their
seat but not its build. A newcomer to the party between maps gets a
claim of the vacant seats only (**Open: Monk build**), and plays that
seat's build; a vacant seat nobody claims is a bot's. A loss starts
over: the next run votes again. So does following your host to another
party, whose host cannot vouch for the old run. The round is remembered by
the host of your party, and only until you close the tab. A Heroes'
Ascent lobby joined by code plays round 1's map.

A party of fewer than 8 queues with bots in its empty seats, using its Team Build, but a side always has at least one human, and no team of bots is ever an opponent. If the last human of a side leaves a match, that side forfeits and its run ends.

**Barrow Field** (8v8, 5400x2600) is an Ascent arena, and a Hosted Game's pick too: Priest
Annihilation on a moor of burial mounds at dusk, the priest raising its dead every 2 minutes.
Climb a barrow for the high ground, or walk the barrow way under it once a lever on
the far barrow opens its gate. Carry your flag
onto the **Storm Beacon** in the middle and it strikes one random foe within
earshot of it for 50 lightning damage every 2.5 seconds, until the other team
plants its flag there. Each strike is a bolt from the beacon to whoever it hit,
visible to both teams.

Three Ascent arenas are a Hosted Game's pick too: **The Hollow Deep** (8v8, 6200x2400, Annihilation in a dark cavern: cross a rope bridge over a chasm, climb over a mid ledge, or take the undercroft beneath it once a lever on a shelf opens its gate),
**Blackwater Ford** (8v8, 5200x2800, Priest Annihilation at a dark river
ford: wade a shallow ford, cross the broken bridge over the mill on its piers,
or take a culvert under the bridge once a lever on the mill opens its gate;
the priest raises its dead every 2 minutes) and
**Mosslit Cairns** (8v8, 5400x3000, Capture Points on five cairn hills
glowing with moss at dusk: climb a cairn by its stairs, hold the great cairn
in the middle, or take the root tunnel under the south hills once a lever on
a north cairn opens its gates; root walls can be broken). A fourth is **The Brazen Causeway** (8v8, 5600x2800, Priest Annihilation on a raised stone causeway over a marsh at dusk: march along the causeway once a lever in the far gatehouse opens its bronze gate, cross the marsh to the stairs at its middle, or slip through a culvert under it; the priest raises its dead every 2 minutes).

A map may have **gates**: walls that stop bodies, shots and sight while
closed. Stand on a gate's pressure plate to open it. It closes when
nobody is left on the plate, shoving anyone in the doorway to the nearer
side and stopping shots still on their way through, and cannot be opened
again for half a second. A plate in a team's colour answers only to that
team. Bots stand on their own team's plate when no foe is near.

## Three teams

In a three-team match the third team is drawn lemon-lime, beside the blue
of your side and the red of the other, and carries a ◆ before its name tags,
score rows and end-of-match table, so it is never told apart by colour alone.
The scoreboard reads your team first, then the others in order, and the end-of-match tables put your
team first, then the winner.

## Match records

Every match that is played to its end, in any mode and bots included,
is published by its host as a public match record on the Nostr relays
the game uses. Anyone can read it, and there is no opting out. A record
holds the mode, the map, when the match ended and how long it ran, who
won and why, and each player's in-game name, guild tag and build (its
GW1 template code: professions, attributes and skill bar, no
equipment), with bots marked as bots. Every human's public player key is
in it too, and draws their signet, the shield beside their name; a signet
is only the key the match's host reported. Your in-game name and key are
in every record of a match you play, so anyone can link those matches to
each other. Nothing else that could identify you is: no address, no peer
id, no lobby. A match that ends because its host left, or that everyone
left, is not published. Records are reported by the host, so a host can
get one wrong; nothing checks them against the match.

See them on the **Matches** page, below Team Builder: the 50 most recent from the past 7 days,
newest first, with new ones appearing as they are played. A row is one
line: the humans who played, each as their signet and primary
profession's icon, no names and no bots. The winners come first,
underlined, then a divider and the losers, dimmed; a draw shows each team
in turn. A side with more than fit ends in **+N** for the rest: one a
side on a phone, more as the row widens, up to eight. Then the map, duration and when; a phone
leaves the duration to the opened row and shortens when to 5m or 2h. Every row is marked **host-reported**. Click one to
see the teams, one tab each, the winner's first: the team card. **Clone** copies a team from
a finished match into your Team Builds, each player's build under
their name, and opens it. On a 1v1 side, Clone saves the player's build as a new character and opens that, because a Team Build is 2, 4 or 8.

Each row starts with its mode's icon, and the icon and the row's left
edge are in the mode's colour: orange Random, blue Team, gold Ascent,
violet GvG, green Hosted. Above the list, chips filter it by **Kind**
(Random, Team, Ascent, GvG, Hosted) and **Size** (1v1, 2v2, 4v4, 8v8):
press any number, and a match shows if it fits one pressed kind and one
pressed size; a group with none pressed lets all through. Size is the
largest team, bots included, so a 3v2 Hosted Game fits no size. The
chips stay as you left them until the page reloads.

**My matches**, after the chips, lists your own matches instead: the
last 50 this browser kept for your current player key, newest first, of
any age, and published or not, an Elite Zaishen Battle too. Kind and
Size still filter them, and your team is marked **You**. Open one for
three tabs: **Builds**, its teams with Clone as above; **Stats**, the
score table its end panel showed; and **Diagram**, its charts. They are
kept in this browser only.

**Watch**, beside those tabs, plays the match again, from your character's
side. Press **Pause** or Space to stop it and go on, and pick a speed: 0.5x,
1x, 2x or 4x. Click or drag the timeline to jump to any moment; each mark on it
is a death, your team's in its colour. Jumping back in a long match can take a
while. Tab follows the next player. At its end, **Watch again** starts
it over and **Back to Matches** leaves; the ☰ menu leaves at any time. This
browser keeps the replays of your last 50 matches. A match without one shows no
**Watch**: you left before it ended, or its replay is gone. A replay plays
only on the game version it was recorded on, so after an update the match says
which version it needs instead. Capes and cosmetics are not recorded.

Above the chips, the **Hall of Heroes** strip lists the last 20 holds, newest first: the holder (a guild tag or the leader's name), the winning team's people, when the newest win ended and, from two wins on, how many in a row. A hold is an unbroken run of Hall wins by one holder. The strip reads the records on this page, ignores the chips, and is hidden when none of them is a Hall win. Like every record, it is what each match's host reported, and nothing checks it.

## Ranked

A queued match with no bots is ranked: see [Ranking](ranking.md).
`,u=`# Ranking

## What is ranked

Every queued match with no bots in it is ranked: Random Arena and Team
Arena. A Hosted Game, Training and any match with a bot in it are
unranked. There is no switch for it and no separate queue. A ranked
match never fills an empty seat with a bot.

## Your rating

Your rating belongs to your player key, the one this browser keeps.
Every character you play on it shares that one rating.

Ranked queues pair players of similar rating, and split them into teams
with similar average ratings. The search starts within 100 points of
your rating and widens by 10 points for every second you wait, up to
600, so nobody waits forever. While you wait, the queue shows your
rating.

Your first 10 rated matches are provisional: the queue says
**Provisional (3/10 matches)** and you have no rank yet. After that the
main menu shows your rank. Ratings decay: each day without a rated
match makes yours less certain, and the leaderboard ranks by a cautious
value, so if you stop playing your rank sinks within weeks.

Once the ladder has 20 established players, a ranked match counts only
when at least one player in it is established (10 or more rated
matches): a match between new players alone is unrated. Play someone
established and your matches count.

The **Leaderboard** button in the top bar lists the top 100 by rank,
name and rating, your own row highlighted.

Hero rank (★) is not this rating: it comes from fame, see
[Heroes' Ascent](modes.md#heroes-ascent).

## Starting the match

When a ranked match is found, everyone confirms it within 15 seconds,
and the screen says **Confirming ranked match…**. If anyone does not,
the match is cancelled and everyone goes back to the queue.

## Ending the match

At the end, everyone signs the result within 30 seconds. Not signing
counts as leaving, and leaving a ranked match counts as a loss, the
host's too. The leave button says so. A result counts only when more
than half the seats signed it.

## What is published

The match's receipt goes to public Nostr relays. It holds each
player's public key and character name (a player with no character is
named as a starter), and who played whom. Anyone can read it, and it
cannot be taken back. Unranked matches publish nothing.

## When it updates

Your rating moves within the hour, and the leaderboard with it.
`,d=`# Skills and builds

A **build** is what a character brings to a fight: two professions, eight
skills and the attribute points behind them. Open one with **Edit** on
the main menu, or **New character**.

## Professions

There are ten: ![Warrior](../../apps/web/public/icons/profession/warrior.svg) **Warrior**, ![Ranger](../../apps/web/public/icons/profession/ranger.svg) **Ranger**, ![Monk](../../apps/web/public/icons/profession/monk.svg) **Monk**, ![Necromancer](../../apps/web/public/icons/profession/necromancer.svg) **Necromancer**, ![Mesmer](../../apps/web/public/icons/profession/mesmer.svg) **Mesmer**,
![Elementalist](../../apps/web/public/icons/profession/elementalist.svg) **Elementalist**, ![Assassin](../../apps/web/public/icons/profession/assassin.svg) **Assassin**, ![Ritualist](../../apps/web/public/icons/profession/ritualist.svg) **Ritualist**, ![Paragon](../../apps/web/public/icons/profession/paragon.svg) **Paragon** and ![Dervish](../../apps/web/public/icons/profession/dervish.svg) **Dervish**. Your **primary**
profession is what you are: its skills, and its **primary attribute**
(marked ★), which only a primary gets. Your **secondary** lends you its
skills, but not its primary attribute.

## The skill bar

The bar has **eight slots**. Only one **elite** skill (gold frame) fits on
a bar: equip a second and it replaces the first. Press **×** on a slot to
empty it.

![Enchantment](../../apps/web/public/icons/skill-type/enchantment.svg) **Flash enchantments** (![Dervish](../../apps/web/public/icons/profession/dervish.svg) **Dervish**) are instant: using one keeps your
swing and your stride, so you can weave them between blows. Each one
turns your other flash enchantments off for 1 second.

![Form](../../apps/web/public/icons/skill-type/form.svg) **Forms** (the five Dervish Avatars: Balthazar, Dwayna, Grenth, Lyssa
and Melandru) change you for over a minute. A form is
not an enchantment, so nobody can strip it, and you can be in one form
at a time. Using one disables it for 45 seconds. When a form ends, you
stop what you were doing: your attack, your walk and any skill you were
activating. Press a movement key again to walk on.

**Some shots disable your other attacks.** Focused Shot and Needling
Shot fly faster than an arrow should, but each one that hits turns your
other ![Attack](../../apps/web/public/icons/skill-type/attack.svg) **attack skills** off for a few seconds. ![Spell](../../apps/web/public/icons/skill-type/spell.svg) **Spells** are unaffected.

## Attributes

You have **200 points** to spend. Each rank of an attribute costs more
than the last, up to rank 12; the row shows what the next one costs.
Twelve, twelve and three spends all of it. Runes and headgear can add up
to four more ranks on top; see [Equipment](equipment.md). Raising the
attribute a skill uses makes it stronger: numbers that grow with the
attribute are shown in green and bold, at your current ranks including
runes and headgear.

In a fight your ranks can change for a while. ![Weakness](../../apps/web/public/icons/status/weakness.svg) **Weakness** takes one off
each. Some ![Hex](../../apps/web/public/icons/skill-type/hex.svg) **hexes** set a foe's attributes to 0, and Master of Magic sets
your elemental ones to 13: a rank set this way overrides runes and
Weakness alike. Signet of Illusions lets your next ![Spell](../../apps/web/public/icons/skill-type/spell.svg) **spells** of other
attributes use your Illusion Magic rank. Some skills raise your
attributes for a time or for your next spells, as Glyph of Elemental
Power and Ritual Lord do, even one you left at 0; a set rank, as Master
of Magic's, beats such a boost.

## Echoes

A ![Paragon](../../apps/web/public/icons/profession/paragon.svg) **Paragon**'s ![Echo](../../apps/web/public/icons/skill-type/echo.svg) **echoes** are long buffs on one ally. A **refrain** renews
to its full length, and a **finale** takes effect, whenever a ![Chant](../../apps/web/public/icons/skill-type/chant.svg) **chant** or a
![Shout](../../apps/web/public/icons/skill-type/shout.svg) **shout** ends on that ally. A chant or shout reapplied before it ends has not
ended. Nothing removes an echo: it ends when it runs out or its bearer
dies. Most cannot target a spirit.

## Skills that become another skill

Some ![Mesmer](../../apps/web/public/icons/profession/mesmer.svg) **Mesmer** skills put another skill in their own slot for a while.
![Arcane Echo](../../apps/web/public/icons/status/arcane-echo.svg) **Arcane Echo** and ![Echo](../../apps/web/public/icons/status/echo.svg) **Echo** copy the next skill you use. **Inspired
Enchantment** and **Inspired Hex** become the skill that cast the
![Enchantment](../../apps/web/public/icons/skill-type/enchantment.svg) **enchantment** or ![Hex](../../apps/web/public/icons/skill-type/hex.svg) **hex** they removed, for 20 seconds. **Arcane Thievery**
becomes the ![Spell](../../apps/web/public/icons/skill-type/spell.svg) **spell** it disabled on your foe, for as long as the disable
lasts. The copy has its own recharge. When it ends, the original skill
comes back and starts its own recharge, and a cast of the copy still in
progress fails. A status put on by a spirit or by another status cannot
be copied, though removing it still gives you the Energy.

## Wells and glyphs

A ![Necromancer](../../apps/web/public/icons/profession/necromancer.svg) **Necromancer**'s ![Well](../../apps/web/public/icons/skill-type/well.svg) **wells** exploit the nearest corpse. With none near, a
well sacrifices 66% of your Health instead and appears where you stand.

An ![Elementalist](../../apps/web/public/icons/profession/elementalist.svg) **Elementalist**'s ![Glyph](../../apps/web/public/icons/skill-type/glyph.svg) **glyphs** change your next ![Spell](../../apps/web/public/icons/skill-type/spell.svg) **spell**: it cannot be
interrupted, casts instantly, recharges at once, or costs less. A new
glyph replaces the one you had.

## Interventions

A skill that answers "the next time damage drops Health below N%"
answers any blow or life steal that leaves you alive and below the
line, even when you were already below it before the hit, and never
health you sacrifice or lose to degeneration. Fatal-damage protection, as ![Judge's Intervention](../../apps/web/public/icons/status/judges-intervention.svg) **Judge's Intervention**,
drops the whole killing blow: no damage, no death. ![Faithful Intervention](../../apps/web/public/icons/status/faithful-intervention.svg) **Faithful Intervention**
and ![Illusion of Weakness](../../apps/web/public/icons/status/illusion-of-weakness.svg) **Illusion of Weakness** have no duration: they last until damage, a
strip or death ends them, and heal you as they go.

## The library

The skill library lists every skill your two professions can use,
grouped by attribute. Search names and text beside the **Filters**
button. Filters opens a window where you pick skill types or **Elite
only** to narrow the list; **Done**, Esc or a click outside closes it.
The button counts what is on (**Filters · 2**), and each filter shows
beside it as a tag: click a tag to turn that filter off, or **clear** to
turn them all off. Skills of other professions wait, folded, under
**Other professions**.

The attribute groups start folded: click a group's name to open it. A
search or a filter opens every group it finds something in.

Beside the editor (below it on a narrow screen), the **Training Ground**
lets you try your bar on practice targets before a match. Its log shows
every skill you or a bot use, the adrenaline you gain, and a skill that
had no effect, with what it was waiting for. Some targets move: in
**Moving targets** one walks a loop, one flees from you and one chases
you. Its meter counts the damage and healing of your spirits, minions
and pet as yours.

## Item spells

A ![Ritualist](../../apps/web/public/icons/profession/ritualist.svg) **Ritualist**'s ![Item spell](../../apps/web/public/icons/skill-type/item-spell.svg) **item spells** put a spirit's **ashes** in your hands: a
bonus while you hold them, and a **drop effect** when they fall. They
drop when they run out, when you die, when you press **Drop ashes** above
your Health bar, cast another item spell, shadow step, swap weapons or
take up a flag or relic. Your hands are full while you hold them: no
attacks and no ![Attack](../../apps/web/public/icons/skill-type/attack.svg) **attack skills**, but you walk at full speed and still cast
![Spell](../../apps/web/public/icons/skill-type/spell.svg) **spells**. Nothing removes ashes; every end is a drop.

## Shadow steps

A **shadow step** moves you at once, no walk in between. Most step you to
your target; some take you back to where you cast them when they end, as
Shadow of Haste and Shadow Walk do. ![Recall](../../apps/web/public/icons/status/recall.svg) **Recall** steps you to its ally only
when it ends, and disables all your skills for 3 seconds. **Swap** trades
places with one of your side's spirits or minions.

## Sharing builds

In the editor's **⋯** menu, **Share** gives your build as a line of
text, and **Share as GW1 code** as a GW1 template code. Press **Copy**
and send it.

To take one in, choose **Load GW1 code** under **⋯**, paste the code
and press **Load**. If it cannot load, it says why under the field. As a
shortcut, you can also paste a code anywhere in the editor that is not a
text field. Both kinds of code work either way. A GW1 skill VibeWars
does not have yet arrives as an empty slot. The build is yours once you
press **Save**.

**Save** keeps your build and takes you back to where you came from.
**Esc** leaves without saving, and asks first if you changed anything.
**Share**, **Load GW1 code**, **Duplicate** and **Delete** are under **⋯**.

A build with a problem cannot be saved, and the **Training Ground**
will not start with one. If such a build still reaches a match, you
play a starter build there, and a message says why.

A team code loads on **Team Builder** instead: paste it anywhere there, or
open a team build and use its **⋯** → **Load team**.

## Team Builds

A **team build** is a team of its own characters, made on **Team
Builder** and kept apart from your own characters. Each one is a card
there, and only there: **New team build** makes one, a team code pasted
there loads one shared with you, and a click on a card, or its **Edit**, opens it. You propose one in the
[Team Lobby](modes.md#team-lobby).

Every team build has a size, 2v2, 4v4 or 8v8 (there are no 1v1 team builds): the **Team size** in
the sidebar. Team Builder lists the team builds of the size picked there,
and **New team build** makes one of that size. Its editor's **Team size**
changes it: a smaller size drops the last members, a larger one adds
blank ones, and Save brings the sidebar to the size it was saved at. A
pasted team keeps its size, and the sidebar switches to it.

A team build always has as many members as its size: a new one starts
with a blank character in each place. You never add or remove a member,
you replace one. Each row shows the member's character with the weapons
it holds, a dot for each weapon set when it has more than one, its
maximum Health and Energy, and its eight skills; drag a row by its ⠿ to
reorder. Hold **Shift** as you drop a row on another member to copy
its whole build onto that member instead; the row you dragged stays as it was.
The panel on the right is the Character Builder's library,
with a **My characters** tab before **Skills** and **Gear**. On **My characters**, drag
one of your characters onto a member, or tap it and then **Put here** on a
member, to make that member a copy of it. Tap it again, or press Esc, to
let it go. A
copy is the team's own: changing it, or the character it came from,
leaves the other as it was. The other way round, drag a member onto
**My characters**, or onto its tab, to save it as a new character of your
own; one whose name is taken gets " (copy)", and the team keeps the member
as it is. On **Skills**, the skill library shows the
skills of the member you last clicked; drag one onto any member's slot
to equip it there. On that member's own bar, a skill already on it moves
to the slot. A drop a member cannot take, a skill of another profession
or one already on another member's bar, is marked with a dashed slot and
the reason, and does nothing. Drag a skill already on a member's bar
onto any slot to move it there, trading places with what it lands on;
hold **Shift** as you drop it on another member to copy it instead. A
bar still holds one elite and no skill twice, so a drop that would break
that is refused the same way. Each member's skills show as icons; hover
one for its details, click it to find every copy on the team.
A member's **▼** opens it in place (**▲** closes it), under its row: its professions, name,
attribute ranks, skill bar and equipment change right there. As in the
Character Builder, click one of its bar slots and **Equip** puts a skill in
that slot; with none picked it goes to the first empty one. **Gear** holds
the weapons and off-hands of the open member, and is there only while one
is open: click one to equip it, or drag it onto its hands. One
member is open at a time; **Esc** closes it. A new profession drops the
skills and ranks it cannot use, with an **Undo**.
Press a member's name, or its **✎** button, to edit it in
the build editor;
its **Save** puts it back in the team, and the team's own **Save** keeps it all
and takes you back to Team Builder. **Esc** leaves
without saving, and asks first. The team's **Share**, **Load team**,
**Duplicate** and **Delete** are under **⋯**. **Load team** there opens the
loaded team in place of this one.
You can save a team at any time, problems and all, but only a team
without problems can be proposed in a Team Lobby: a card says
**Not playable** and why, and a team with no name shows as **Unnamed team**.
Your first start rolls one ready-made team at the picked size, 4v4 unless you
changed it, marked **Random**: its
**Reroll** swaps in another, and **Clone** gives you a copy to edit.
`,f=`# Support VibeWars

VibeWars is developed fully open source: every line of it is on
[GitHub](https://github.com/Enteee/VibeWars).

It is built by a company of AI agents, and running that company is not
free. If you enjoy the game and want to help keep it going, you can
[sponsor VibeWars on GitHub](https://github.com/sponsors/Enteee).
`,p=`# World elements

Some maps are more than walls and open ground. The ground itself can
burn you, slow you or heal you, and some things on the map strike on a
timer, open, move you or break. This page says what each one does to
you and how to tell it apart on the ground.

## Ground that hurts or helps

Stand in one of these patches and it works on you; its effect stays a
short while after you step out. Foes and allies are affected the same
way you are.

- **Scorched ground** sets you burning. Charred earth with glowing
  embers and an orange edge.
- **Lava** burns and cripples you. A dark crust split by flowing, glowing
  cracks that flicker.
- **Toxic fog** poisons you. Drifting acid-green puffs you can see
  through. Green on the ground always means poison.
- **Mire** slows you, and every attack or skill you use there costs you
  Energy. Brown mud with puddles and slow bubbles.
- **Foul water** lowers your Health regeneration. Murky dark teal water
  flecked with scum.
- **Tainted water** costs you Health for every skill you use in it. Dark
  olive water with an amber, oily sheen.
- **A draining spire** lowers your Energy regeneration near it. A stone
  obelisk with a glowing rune, standing in a violet wash with rings.
- **A spring** raises your Health regeneration. Clear blue water that
  sparkles and lights the ground around it.
- **A grove** makes you move faster. Grass tufts and small flowers.
- **Shallow water** slows you to three quarters of your speed, only
  while you are in it. Clear, light water you can see the ground through.
  Deep water stops you.

## Hazards on a timer

These strike again and again at their spot, and hit whoever stands
there when they do.

- **A vent** throws up a column of flame that burns you. Between strikes
  it is a smouldering stone collar.
- **A gas spout** puffs out green gas that poisons you.
- **Rockfall** drops rocks that cripple you. Some fall in one place,
  others roll along a path and back.

Each one warns you just before it strikes: its edge ring swells in its
colour, and you also see sparks over a vent, wisps over a gas spout or a
darkening shadow under rockfall. Step out when you see it.

## Levers and gates

![A lever on the deck works the shut gate below it](img/world-lever-gate.png)

A **gate** is an oak door banded with iron. Shut, it blocks the way;
open, its doors swing aside onto a dark passage. A **lever** opens or
closes the gates it works: a stone base with a wooden arm, its brass
knob glowing when up and grey when down. Right click a lever to target
it, then press **Space** to walk there and throw it.

Hover over or target a lever and what it works is outlined in brass,
with a dotted line from the lever to it, even through the ground above
it. When anyone throws the lever, what it works flashes. The target
frame says what the next throw does, such as _Lever · opens Portcullis_.

Some gates open from a **pressure plate** instead: a stone disc that
sinks and turns brass while someone stands on it. The gate closes when
the last one steps off, and its plate opens it again half a second
later. Some plates answer only to one team: such a plate wears that
team's shape and colour, and the gate it opens shows the same shape.

A **hidden lever** is not there at first: nobody can see, target or
throw it until something in the match reveals it. Then it rises out of
the floor and works like any other lever.

## Portals

Walk into a **portal** and you appear at once at its exit. A portal only
goes one way. A working portal is a ring of rune stones round a glowing
swirl, and its exit glows in the same colour, so on a map with several
portals you can tell which exit is whose. One that is switched off is a dark dish with a dashed grey ring,
and a lever may switch it on. When you arrive, a white burst and a
spreading ring mark the moment. After a jump, no portal takes you again
for a few seconds, so you cannot bounce straight back; anyone else can
still go through. While you wait, portals look dim to you, with a thin
arc filling up round each; when it closes, they take you again.

## Shimmering gates and cracked walls

![A cracked wall beside a patch of mire](img/world-wall-mire.png)

A **shimmering gate** stops bodies, arrows and other projectiles, but
not sight: a spell cast straight at a target passes through it. It is a
shimmering aqua curtain between two stone posts with aqua lamps. When it
is open, only the posts and a faint dashed outline are left.

A **cracked wall** can be broken. It is warm, chiselled stone, unlike
the blue-grey walls that never break. Right click it, then attack it or
hit it with a damage skill. Its health bar shows while you point at it
or target it; cracks spread as it weakens, and it falls to rubble.

A **statue** is a pale stone figure on a darker plinth. It never cracks
or falls, but every hit on it counts. Some gates open only when two or
more statues are all struck within a few seconds of each other, and
once open they stay open.

## Heights

![A raised deck with stairs down to the ground: one player up on the deck, one on the ground below](img/layers-deck.png)

Some ground is raised, and you can only get up by its ramps, stairs,
rough steps or ladders: the edge of a raised deck stops you like a wall.
Where its edge is broken, though, you can step off it and drop to the
ground below at once, but never climb back up there. Ramps and stairs
are crossed at full speed, rough steps a little slower, and a ladder at
half speed: jumping down is fast, climbing back is slow. A **tower** is
a small stone platform on a masonry body, with room for a few players,
reached by a narrow stair or a ladder. A **wall-walk** runs along the
top of a thick wall, with a parapet and stairs at its ends. A ladder is
wide enough for one player at a time. A **bridge** of stone, planks or a
fallen log spans a gap, and players below can walk underneath it. Being
higher up does not change your range or your damage.

## Tunnels

![With Alt held, a line shows where a tunnel runs; the dashed ring is a player down in it](img/layers-tunnel.png)

Some passages run under the ground. Hold **Alt**, or press and hold on a
touch screen, to see where they run. The lights at a tunnel's two ends
match: go down by a warm light and you come out by a warm light.

A player in a tunnel or under a bridge cannot be hit or targeted from above, and cannot hit anyone up there either; at a tunnel's mouth, both can.

## Drawbridges, rope bridges and hidden passages

Some ways across change during a match, for everyone at once. A
**drawbridge** is raised and lowered by a lever. Raised, it stands up
at its hinge as an oak slab and nobody can cross; anyone on it as it
rises is pushed off its nearer end. A **rope bridge** can be cut by its
lever, once: its two halves hang from their anchors, and whoever was on
it falls to the ground or pit below. A **crumbling floor** cracks a
little more each time someone steps onto it, and gives way after a set
number of steps; whoever is on it then falls as from a cut bridge.

A **portcullis** is an iron grid in a stone arch that a lever or plate
raises. A **hidden passage** looks exactly like the rock wall around
it until it opens onto a dark gap.

## Lifts

A **lift** is a plank platform in an iron frame that carries you between
a lower floor and a raised one. Step on while it rests at your level.
Some lifts go up and down on their own, resting a few seconds at each
end; others go to the other level each time their lever is pulled, and a
pull while one moves does nothing. While a lift moves, iron bars close
both its ends and a brass chevron points the way it goes: nobody can get
on or off, and nothing can knock you off it. When it stops, step off.

## Weather and atmosphere

Fog banks, smoke, steam, rain and snow are only for the eye. They never
hurt you, slow you or hide you. Fog is always pale and cool, never
green, so it cannot be mistaken for toxic fog.

## Try them

In the build editor's **Training Ground**, pick the **Wilds** scenario:
every kind of ground, hazard and portal on this page is there, and a
door and a shimmering gate, with practice targets standing in the
dangerous ones, so you can see what each does before you meet it in a
match.
`,m=`/VibeWars/next/assets/alt-click-B0vSagrf.png`,h=`/VibeWars/next/assets/layers-deck-BOnL1GCl.png`,ee=`/VibeWars/next/assets/layers-tunnel-CmputYvU.png`,te=`/VibeWars/next/assets/team-arena-1-BII18TX9.png`,ne=`/VibeWars/next/assets/team-arena-2-d1_MXuJ1.png`,re=`/VibeWars/next/assets/world-lever-gate-D2jrrMWZ.png`,ie=`/VibeWars/next/assets/world-wall-mire-CRHwzmdD.png`;function g(){return{async:!1,breaks:!1,extensions:null,gfm:!0,hooks:null,pedantic:!1,renderer:null,silent:!1,tokenizer:null,walkTokens:null}}var _=g();function ae(e){_=e}var v={exec:()=>null};function y(e){let t=[];return n=>{let r=Math.max(0,Math.min(3,n-1)),i=t[r];return i||(i=e(r),t[r]=i),i}}function b(e,t=``){let n=typeof e==`string`?e:e.source,r={replace:(e,t)=>{let i=typeof t==`string`?t:t.source;return i=i.replace(x.caret,`$1`),n=n.replace(e,i),r},getRegex:()=>new RegExp(n,t)};return r}var oe=((e=``)=>{try{return!!RegExp(`(?<=1)(?<!1)`+e)}catch{return!1}})(),x={codeRemoveIndent:/^(?: {0,3}\t| {1,4})/gm,outputLinkReplace:/\\([\[\]])/g,indentCodeCompensation:/^(\s+)(?:```)/,beginningSpace:/^\s+/,endingHash:/#$/,startingSpaceChar:/^ /,endingSpaceChar:/ $/,endingSpaceTabChar:/[ \t]$/,nonSpaceChar:/[^ ]/,newLineCharGlobal:/\n/g,tabCharGlobal:/\t/g,leadingSpaceTab:/^[ \t]+/,multipleSpaceGlobal:/\s+/g,blankLine:/^[ \t]*$/,doubleBlankLine:/\n[ \t]*\n[ \t]*$/,blockquoteStart:/^ {0,3}>/,blockquoteSetextReplace:/\n {0,3}((?:=+|-+) *)(?=\n|$)/g,blockquoteSetextReplace2:/^ {0,3}>[ \t]?/gm,listReplaceNesting:/^ {1,4}(?=( {4})*[^ ])/g,listIsTask:/^\[[ xX]\] +\S/,listReplaceTask:/^\[[ xX]\] +/,listTaskCheckbox:/\[[ xX]\]/,anyLine:/\n.*\n/,hrefBrackets:/^<(.*)>$/,tableDelimiter:/[:|]/,tableAlignChars:/^\||\| *$/g,tableRowBlankLine:/\n[ \t]*$/,tableAlignRight:/^ *-+: *$/,tableAlignCenter:/^ *:-+: *$/,tableAlignLeft:/^ *:-+ *$/,startATag:/^<a /i,endATag:/^<\/a>/i,startPreScriptTag:/^<(pre|code|kbd|script)(\s|>)/i,endPreScriptTag:/^<\/(pre|code|kbd|script)(\s|>)/i,startAngleBracket:/^</,endAngleBracket:/>$/,pedanticHrefTitle:/^([^'"]*[^\s])\s+(['"])(.*)\2/,unicodeAlphaNumeric:/[\p{L}\p{N}]/u,numericCharacterReference:/&#(?:(\d{1,7})|[Xx]([A-Fa-f0-9]{1,6}));/,numericCharacterReferenceOrAmpersand:/&#(?:(\d{1,7})|[Xx]([A-Fa-f0-9]{1,6}));|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/g,escapeTest:/[&<>"']/,escapeReplace:/[&<>"']/g,escapeTestNoEncode:/[<>"']|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/,escapeReplaceNoEncode:/[<>"']|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/g,caret:/(^|[^\[])\^/g,percentDecode:/%25/g,findPipe:/\|/g,splitPipe:/ \|/,slashPipe:/\\\|/g,carriageReturn:/\r\n|\r/g,spaceLine:/^ +$/gm,notSpaceStart:/^\S*/,endingNewline:/\n$/,listItemRegex:e=>RegExp(`^( {0,3}${e})((?:[	 ][^\\n]*)?(?:\\n|$))`),nextBulletRegex:y(e=>RegExp(`^ {0,${e}}(?:[*+-]|\\d{1,9}[.)])((?:[ 	][^\\n]*)?(?:\\n|$))`)),hrRegex:y(e=>RegExp(`^ {0,${e}}((?:-[ 	]*){3,}|(?:_[ 	]*){3,}|(?:\\*[ 	]*){3,})(?:\\n+|$)`)),fencesBeginRegex:y(e=>RegExp(`^ {0,${e}}(?:\`\`\`|~~~)`)),headingBeginRegex:y(e=>RegExp(`^ {0,${e}}#`)),htmlBeginRegex:y(e=>RegExp(`^ {0,${e}}(?:</?(?:${T})(?: +|$|/?>)|<(?:(?:script|pre|style|textarea)(?:[\\s>]|$)|!--)|<\\?|<![A-Za-z]|<!\\[CDATA\\[)`,`i`)),blockquoteBeginRegex:y(e=>RegExp(`^ {0,${e}}>`))},se=/^(?:[ \t]*(?:\n|$))+/,ce=/^((?: {4}| {0,3}\t)[^\n]+(?:\n(?:[ \t]*(?:\n|$))*)?)+/,le=/^ {0,3}(`{3,}(?=[^`\n]*(?:\n|$))|~{3,})([^\n]*)(?:\n|$)(?:|([\s\S]*?)(?:\n|$))(?: {0,3}\1[~`]* *(?=\n|$)|$)/,S=/^ {0,3}((?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/,ue=/^ {0,3}(#{1,6})(?=\s|$)(.*)(?:\n+|$)/,C=/ {0,3}(?:[*+-]|\d{1,9}[.)])/,de=/^(?!bull |blockCode|fences|blockquote|heading|html|table)((?:.|\n(?!\s*?\n|bull |fences|blockquote|heading|hr|html|table))+?)\n {0,3}(=+|-+) *(?:\n+|$)/,fe=b(de).replace(/bull/g,C).replace(/blockCode/g,/(?: {4}| {0,3}\t)/).replace(/fences/g,/ {0,3}(?:`{3,}|~{3,})/).replace(/blockquote/g,/ {0,3}>/).replace(/heading/g,/ {0,3}#{1,6}(?:\s|$)/).replace(/hr/g,/ {0,3}(?:(?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/).replace(/html/g,/ {0,3}<[^\n>]+>\n/).replace(/\|table/g,``).getRegex(),pe=b(de).replace(/bull/g,C).replace(/blockCode/g,/(?: {4}| {0,3}\t)/).replace(/fences/g,/ {0,3}(?:`{3,}|~{3,})/).replace(/blockquote/g,/ {0,3}>/).replace(/heading/g,/ {0,3}#{1,6}(?:\s|$)/).replace(/hr/g,/ {0,3}(?:(?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/).replace(/html/g,/ {0,3}<[^\n>]+>\n/).replace(/table/g,/ {0,3}\|?(?:[:\- ]*\|)+[\:\- ]*\n/).getRegex(),w=/^([^\n]+(?:\n(?!hr|heading|lheading|blockquote|fences|list|html|table|[ \t]+\n)[^\n]+)*)/,me=/^[^\n]+/,he=/(?!\s*\])(?:\\[\s\S]|[^\[\]\\])+/,ge=b(/^ {0,3}\[(label)\]: *(?:\n[ \t]*)?([^<\s][^\s]*|<.*?>)(?:(?: +(?:\n[ \t]*)?| *\n[ \t]*)(title))? *(?:\n+|$)/).replace(`label`,he).replace(`title`,/(?:"(?:\\"?|[^"\\])*"|'[^'\n]*(?:\n[^'\n]+)*\n?'|\([^()]*\))/).getRegex(),_e=b(/^(bull)([ \t][^\n]*?)?(?:\n|$)/).replace(/bull/g,C).getRegex(),T=`address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h[1-6]|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|meta|nav|noframes|ol|optgroup|option|p|param|search|section|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul`,E=/<!--(?:-?>|[\s\S]*?(?:-->|$))/,ve=b(`^ {0,3}(?:<(script|pre|style|textarea)[\\s>][\\s\\S]*?(?:</\\1>[^\\n]*\\n*|$)|comment[^\\n]*(\\n+|$)|<\\?[\\s\\S]*?(?:\\?>[^\\n]*\\n*|$)|<![A-Z][\\s\\S]*?(?:>[^\\n]*\\n*|$)|<!\\[CDATA\\[[\\s\\S]*?(?:\\]\\]>[^\\n]*\\n*|$)|</?(tag)(?: +|\\n|/?>)[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$)|<(?!(?:script|pre|style|textarea)(?![a-z0-9-]))([a-z][a-z0-9-]*)(?:attribute)*? */?>(?=[ \\t]*(?:\\n|$))[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$)|</[a-z][a-z0-9-]*\\s*>(?=[ \\t]*(?:\\n|$))[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$))`,`i`).replace(`comment`,E).replace(`tag`,T).replace(`attribute`,/ +[a-zA-Z:_][\w.:-]*(?: *= *"[^"\n]*"| *= *'[^'\n]*'| *= *[^\s"'=<>`]+)?/).getRegex(),ye=e=>b(w).replace(`hr`,S).replace(`heading`,` {0,3}#{1,6}(?:\\s|$)`).replace(`|lheading`,``).replace(`|table`,``).replace(`blockquote`,` {0,3}>`).replace(`fences`," {0,3}(?:`{3,}(?=[^`\\n]*(?:\\n|$))|~~~)[^\\n]*(?:\\n|$)").replace(`list`,e).replace(`html`,` {0,3}(?:</?(?:tag)(?: +|\\n|/?>)|<(?:(?:script|pre|style|textarea)(?:[\\s>]|$)|!--)|<\\?|<![A-Za-z]|<!\\[CDATA\\[)`).replace(`tag`,T).getRegex(),be=ye(/ {0,3}(?:[*+-]|1[.)])[ \t]+[^ \t\n]/),xe=ye(/ {0,3}(?:[*+-]|\d{1,9}[.)])(?:[ \t]|\n|$)/),D={blockquote:b(/^( {0,3}> ?(paragraph|[^\n]*)(?:\n|$))+/).replace(`paragraph`,xe).getRegex(),code:ce,def:ge,fences:le,heading:ue,hr:S,html:ve,lheading:fe,list:_e,newline:se,paragraph:be,table:v,text:me},Se=b(`^ *([^\\n ].*)\\n {0,3}((?:\\| *)?:?-+:? *(?:\\| *:?-+:? *)*(?:\\| *)?)(?:\\n((?:(?! *\\n|hr|heading|blockquote|code|fences|list|html).*(?:\\n|$))*)\\n*|$)`).replace(`hr`,S).replace(`heading`,` {0,3}#{1,6}(?:\\s|$)`).replace(`blockquote`,` {0,3}>`).replace(`code`,`(?: {4}| {0,3}	)[^\\n]`).replace(`fences`," {0,3}(?:`{3,}(?=[^`\\n]*(?:\\n|$))|~~~)[^\\n]*(?:\\n|$)").replace(`list`,` {0,3}(?:[*+-]|1[.)])[ \\t]`).replace(`html`,` {0,3}(?:</?(?:tag)(?: +|\\n|/?>)|<(?:(?:script|pre|style|textarea)(?:[\\s>]|$)|!--)|<\\?|<![A-Za-z]|<!\\[CDATA\\[)`).replace(`tag`,T).getRegex(),Ce={...D,lheading:pe,table:Se,paragraph:b(w).replace(`hr`,S).replace(`heading`,` {0,3}#{1,6}(?:\\s|$)`).replace(`|lheading`,``).replace(`table`,Se).replace(`blockquote`,` {0,3}>`).replace(`fences`," {0,3}(?:`{3,}(?=[^`\\n]*(?:\\n|$))|~~~)[^\\n]*(?:\\n|$)").replace(`list`,` {0,3}(?:[*+-]|1[.)])[ \\t]+[^ \\t\\n]`).replace(`html`,` {0,3}(?:</?(?:tag)(?: +|\\n|/?>)|<(?:(?:script|pre|style|textarea)(?:[\\s>]|$)|!--)|<\\?|<![A-Za-z]|<!\\[CDATA\\[)`).replace(`tag`,T).getRegex()},we={...D,html:b(`^ *(?:comment *(?:\\n|\\s*$)|<(tag)[\\s\\S]+?</\\1> *(?:\\n{2,}|\\s*$)|<tag(?:"[^"]*"|'[^']*'|\\s[^'"/>\\s]*)*?/?> *(?:\\n{2,}|\\s*$))`).replace(`comment`,E).replace(/tag/g,`(?!(?:a|em|strong|small|s|cite|q|dfn|abbr|data|time|code|var|samp|kbd|sub|sup|i|b|u|mark|ruby|rt|rp|bdi|bdo|span|br|wbr|ins|del|img)\\b)\\w+(?!:|[^\\w\\s@]*@)\\b`).getRegex(),def:/^ *\[([^\]]+)\]: *<?([^\s>]+)>?(?: +(["(][^\n]+[")]))? *(?:\n+|$)/,heading:/^(#{1,6})(.*)(?:\n+|$)/,fences:v,lheading:/^(.+?)\n {0,3}(=+|-+) *(?:\n+|$)/,paragraph:b(w).replace(`hr`,S).replace(`heading`,` *#{1,6} *[^
]`).replace(`lheading`,fe).replace(`|table`,``).replace(`blockquote`,` {0,3}>`).replace(`|fences`,``).replace(`|list`,``).replace(`|html`,``).replace(`|tag`,``).getRegex()},Te=/^\\([!"#$%&'()*+,\-./:;<=>?@\[\]\\^_`{|}~])/,Ee=/^(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/,De=/^( {2,}|\\)\n(?!\s*$)[ \t]*/,Oe=/^(`+|[^`])(?:(?= {2,}\n)|[\s\S]*?(?:(?=[\\<!\[`*_]|\b_|$)|[^ ](?= {2,}\n)))/,O=/[\p{P}\p{S}]/u,k=/[\s\p{P}\p{S}]/u,A=/[^\s\p{P}\p{S}]/u,ke=b(/^((?![*_])punctSpace)/,`u`).replace(/punctSpace/g,k).getRegex(),Ae=/[\p{Pi}\p{Ps}"']/u,je=/(?!~)[\p{P}\p{S}]/u,Me=/(?!~)[\s\p{P}\p{S}]/u,Ne=/(?:[^\s\p{P}\p{S}]|~)/u,Pe=b(/link|precode-code|html/,`g`).replace(`link`,/\[(?:[^\[\]`]|(?<a>`+)[^`]+\k<a>(?!`))*?\]\((?:\\[\s\S]|[^\\\(\)]|\((?:\\[\s\S]|[^\\\(\)])*\))*\)/).replace(`precode-`,oe?"(?<!`)()":"(^^|[^`])").replace(`code`,/(?<b>`+)[^`]+\k<b>(?!`)/).replace(`html`,/<(?! )[^<>]*?>/).getRegex(),Fe=/^(?:\*+(?:((?!\*)punct)|([^\s*]))?)|^_+(?:((?!_)punct)|([^\s_]))?/,Ie=b(Fe,`u`).replace(/punct/g,O).getRegex(),Le=b(Fe,`u`).replace(/punct/g,je).getRegex(),Re=b(/^(?:\*+(?:((?!\*)(?!openQuote)punct)|([^\s*]))?)|^_+(?:((?!_)(?!openQuote)punct)|([^\s_]))?/,`u`).replace(/openQuote/g,Ae).replace(/punct/g,O).getRegex(),ze=`^[^_*]*?__[^_*]*?\\*[^_*]*?(?=__)|[^*]+(?=[^*])|(?!\\*)punct(\\*+)(?=[\\s]|$)|notPunctSpace(\\*+)(?!\\*)(?=punctSpace|$)|(?!\\*)punctSpace(\\*+)(?=notPunctSpace)|[\\s](\\*+)(?!\\*)(?=punct)|(?!\\*)punct(\\*+)(?!\\*)(?=punct)|notPunctSpace(\\*+)(?=notPunctSpace)`,Be=b(ze,`gu`).replace(/notPunctSpace/g,A).replace(/punctSpace/g,k).replace(/punct/g,O).getRegex(),Ve=b(ze,`gu`).replace(/notPunctSpace/g,Ne).replace(/punctSpace/g,Me).replace(/punct/g,je).getRegex(),He=b(`^[^_*]*?__[^_*]*?\\*[^_*]*?(?=__)|[^*]+(?=[^*])|(?!\\*)punct(\\*+)(?=[\\s]|$)|notPunctSpace(\\*+)(?!\\*)(?=punctSpace|$)|(?!\\*)[\\s](\\*+)(?=notPunctSpace)|[\\s](\\*+)(?!\\*)(?=punct)|(?!\\*)punct(\\*+)(?!\\*)(?=punct)|(?:(?!\\*)punct|notPunctSpace)(\\*+)(?!\\*)(?=notPunctSpace)`,`gu`).replace(/notPunctSpace/g,A).replace(/punctSpace/g,k).replace(/punct/g,O).getRegex(),Ue=b(`^[^_*]*?\\*\\*[^_*]*?_[^_*]*?(?=\\*\\*)|[^_]+(?=[^_])|(?!_)punct(_+)(?=[\\s]|$)|notPunctSpace(_+)(?!_)(?=punctSpace|$)|(?!_)punctSpace(_+)(?=notPunctSpace)|[\\s](_+)(?!_)(?=punct)|(?!_)punct(_+)(?!_)(?=punct)`,`gu`).replace(/notPunctSpace/g,A).replace(/punctSpace/g,k).replace(/punct/g,O).getRegex(),We=b(`^[^_*]*?\\*\\*[^_*]*?_[^_*]*?(?=\\*\\*)|[^_]+(?=[^_])|(?!_)punct(_+)(?=[\\s]|$)|notPunctSpace(_+)(?!_)(?=punctSpace|$)|(?!_)[\\s](_+)(?=notPunctSpace)|[\\s](_+)(?!_)(?=punct)|(?!_)punct(_+)(?!_)(?=punct)|(?:(?!_)punct|notPunctSpace)(_+)(?!_)(?=notPunctSpace)`,`gu`).replace(/notPunctSpace/g,A).replace(/punctSpace/g,k).replace(/punct/g,O).getRegex(),Ge=b(/^~~?(?:((?!~)punct)|[^\s~])/,`u`).replace(/punct/g,O).getRegex(),Ke=b(`^[^~]+(?=[^~])|(?!~)punct(~~?)(?=[\\s]|$)|notPunctSpace(~~?)(?!~)(?=punctSpace|$)|(?!~)punctSpace(~~?)(?=notPunctSpace)|[\\s](~~?)(?!~)(?=punct)|(?!~)punct(~~?)(?!~)(?=punct)|notPunctSpace(~~?)(?=notPunctSpace)`,`gu`).replace(/notPunctSpace/g,A).replace(/punctSpace/g,k).replace(/punct/g,O).getRegex(),qe=b(/\\(punct)/,`gu`).replace(/punct/g,O).getRegex(),Je=b(/(`+)(?:[^`]|[^`][\s\S]*?[^`])\1(?!`)|`+|\\(punct)/,`gu`).replace(/punct/g,O).getRegex(),Ye=b(/^<(scheme:[^\s\x00-\x1f<>]*|email)>/).replace(`scheme`,/[a-zA-Z][a-zA-Z0-9+.-]{1,31}/).replace(`email`,/[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+(@)[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+(?![-_])/).getRegex(),Xe=b(E).replace(`(?:-->|$)`,`-->`).getRegex(),Ze=b(`^comment|^</[a-zA-Z][a-zA-Z0-9-]*\\s*>|^<[a-zA-Z][a-zA-Z0-9-]*(?:attribute)*?\\s*/?>|^<\\?[\\s\\S]*?\\?>|^<![a-zA-Z]+\\s[\\s\\S]*?>|^<!\\[CDATA\\[[\\s\\S]*?\\]\\]>`).replace(`comment`,Xe).replace(`attribute`,/\s+[a-zA-Z:_][\w.:-]*(?:\s*=\s*"[^"]*"|\s*=\s*'[^']*'|\s*=\s*[^\s"'=<>`]+)?/).getRegex(),Qe=/\[(?:\\[\s\S]|[^\[\]\\])*\]/,j=b(/(?:\[(?:brackets|\\[\s\S]|[^\[\]\\])*\]|\\[\s\S]|`+(?!`)[^`]*?`+(?!`)|``+(?=\])|[^\[\]\\`])*?/).replace(`brackets`,Qe).getRegex(),$e=b(/^!?\[(label)\]\([ \t\n]*(href)(?:(?:[ \t]+(?:\n[ \t]*)?|\n[ \t]*)(title))?[ \t\n]*\)/).replace(`label`,j).replace(`href`,/<(?:\\.|[^\n<>\\])+>|[^ \t\n\x00-\x1f]+|(?=\))/).replace(`title`,/"(?:\\"?|[^"\\])*"|'(?:\\'?|[^'\\])*'|\((?:\\\)?|[^)\\])*\)/).getRegex(),et=b(/^!?\[(label)\]\[(ref)\]/).replace(`label`,j).replace(`ref`,he).getRegex(),tt=b(/^!?\[(ref)\](?:\[\])?/).replace(`ref`,he).getRegex(),nt=/(?!\s*\])(?:\\[\s\S]|[^\[\]\\]){1,999}/,rt=b(/(?:[^\[\]\\`]*(?:\[(?:brackets|\\[\s\S]|[^\[\]\\])*\]|\\[\s\S]|`+(?!`)[^`]*?`+(?!`)|``+(?=\]))){0,999}?[^\[\]\\`]*?/).replace(`brackets`,Qe).getRegex(),it=b(`reflink|nolink(?!\\()`,`g`).replace(`reflink`,b(/^!?\[(label)\]\[(ref)\]/).replace(`label`,rt).replace(`ref`,nt).getRegex()).replace(`nolink`,b(/^!?\[(ref)\](?:\[\])?/).replace(`ref`,nt).getRegex()).getRegex(),at=/[hH][tT][tT][pP][sS]?|[fF][tT][pP]/,ot=b(/(?:mailto:email|xmpp:email(?:\/[A-Za-z0-9@.]+)?)/).replace(/email/g,/[A-Za-z0-9._+-]+@[a-zA-Z0-9-_]+(?:\.[a-zA-Z0-9-_]*[a-zA-Z0-9])+(?![\w-])/).getRegex(),M={_backpedal:v,anyPunctuation:qe,anyPunctuationOutsideCode:Je,autolink:Ye,blockSkip:Pe,br:De,code:Ee,del:v,delLDelim:v,delRDelim:v,emStrongLDelim:Ie,emStrongRDelimAst:Be,emStrongRDelimUnd:Ue,escape:Te,link:$e,nolink:tt,punctuation:ke,reflink:et,reflinkSearch:it,tag:Ze,text:Oe,url:v},st={...M,emStrongLDelim:Re,emStrongRDelimAst:He,emStrongRDelimUnd:We,link:b(/^!?\[(label)\]\((.*?)\)/).replace(`label`,j).getRegex(),reflink:b(/^!?\[(label)\]\s*\[([^\]]*)\]/).replace(`label`,j).getRegex()},N={...M,emStrongRDelimAst:Ve,emStrongLDelim:Le,delLDelim:Ge,delRDelim:Ke,url:b(/^emailProtocol|^((?:protocol):\/\/|www\.)(?:[a-zA-Z0-9\-]+\.?)+[^\s<]*|^email/).replace(`emailProtocol`,ot).replace(`protocol`,at).replace(`email`,/[A-Za-z0-9._+-]+(@)[a-zA-Z0-9-_]+(?:\.[a-zA-Z0-9-_]*[a-zA-Z0-9])+(?![\w-])/).getRegex(),_backpedal:/(?:[^?!.,:;*_'"~()&]+|\([^)]*\)|&(?![a-zA-Z0-9]+;$)|[?!.,:;*_'"~)]+(?!$))+/,del:/^(~~?)(?=[^\s~])((?:\\[\s\S]|[^\\])*?(?:\\[\s\S]|[^\s~\\]))\1(?=[^~]|$)/,text:b(/^(?:[^a-zA-Z0-9](?=emailProtocol)|(`+|~+|[^`~])(?:(?=[`~])|(?= {2,}\n)|(?=[a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-]+@)|[\s\S]*?(?:(?=[\\<!\[`*~_]|\b_|protocol:\/\/|www\.|$)|[^ ](?= {2,}\n)|[^a-zA-Z0-9](?=emailProtocol)|[^a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-](?=[a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-]+@))))/).replace(`protocol`,at).replace(/emailProtocol/g,/(?:mailto|xmpp):/).getRegex()},ct={...N,br:b(De).replace(`{2,}`,`*`).getRegex(),text:b(N.text).replace(`\\b_`,`\\b_| {2,}\\n`).replace(/\{2,\}/g,`*`).getRegex()},P={normal:D,gfm:Ce,pedantic:we},F={normal:M,gfm:N,breaks:ct,pedantic:st},lt={"&":`&amp;`,"<":`&lt;`,">":`&gt;`,'"':`&quot;`,"'":`&#39;`},ut=e=>lt[e];function I(e,t){if(t){if(x.escapeTest.test(e))return e.replace(x.escapeReplace,ut)}else if(x.escapeTestNoEncode.test(e))return e.replace(x.escapeReplaceNoEncode,ut);return e}function dt(e){return x.numericCharacterReference.test(e)?e.replace(x.numericCharacterReferenceOrAmpersand,(e,t,n)=>{if(t===void 0&&n===void 0)return`&amp;`;let r=t===void 0?Number.parseInt(n,16):Number.parseInt(t,10);return r===0||r>1114111||r>=55296&&r<=57343?`�`:r===38?`&amp;`:String.fromCodePoint(r)}):e}function ft(e){try{e=encodeURI(e).replace(x.percentDecode,`%`)}catch{return null}return e}function pt(e,t){let n=e.replace(x.findPipe,(e,t,n)=>{let r=!1,i=t;for(;--i>=0&&n[i]===`\\`;)r=!r;return r?`|`:` |`}).split(x.splitPipe),r=0;if(n[0].trim()||n.shift(),n.length>0&&!n.at(-1)?.trim()&&n.pop(),t){if(n.length>t)n.splice(t);else for(;n.length<t;)n.push(``)}for(;r<n.length;r++)n[r]=n[r].trim().replace(x.slashPipe,`|`);return n}function L(e,t,n){let r=e.length;if(r===0)return``;let i=0;for(;i<r;){let a=e.charAt(r-i-1);if(a===t&&!n)i++;else if(a!==t&&n)i++;else break}return e.slice(0,r-i)}function mt(e){let t=e.split(`
`),n=t.length-1;for(;n>=0&&x.blankLine.test(t[n]);)n--;return t.length-n<=2?e:t.slice(0,n+1).join(`
`)}function R(e){return e.trim().toLowerCase().toUpperCase().toLowerCase()}function ht(e,t){if(e.indexOf(t[0])===-1&&e.indexOf(t[1])===-1)return-1;let n=0;for(let r=0;r<e.length;r++)if(e[r]===`\\`)r++;else if(e[r]===t[0])n++;else if(e[r]===t[1]&&(n--,n<0))return r;return n>0?-2:-1}function z(e,t=0){let n=t,r=``;for(let t of e)if(t===`	`){let e=4-n%4;r+=` `.repeat(e),n+=e}else r+=t,n++;return r}function gt(e,t,n,r,i){let a=t.href,o=t.title||null,s=e[1].replace(i.other.outputLinkReplace,`$1`),c=e[0].charAt(0)===`!`,l=r.state.inLink,u=r.state.linkEmitted,d=r.state.inRawBlock;r.state.inLink=!0,r.state.linkEmitted=!1;let f=r.inlineTokens(s),p=r.state.linkEmitted;if(r.state.linkEmitted=u,r.state.inLink=l,!c){if(p){r.state.inRawBlock=d;return}r.state.linkEmitted=!0}return{type:c?`image`:`link`,raw:n,href:a,title:o,text:s,tokens:f}}function _t(e,t,n){let r=e.match(n.other.indentCodeCompensation);if(r===null)return t;let i=r[1];return t.split(`
`).map(e=>{let t=e.match(n.other.beginningSpace);if(t===null)return e;let[r]=t;return e.slice(Math.min(r.length,i.length))}).join(`
`)}function vt(e,t,n,r){if(!t.includes(`<`))return!1;for(let i=0;i<t.length;i++){if(t[i]===`\\`){i++;continue}if(t[i]==="`"){let e=r.inline.code.exec(t.slice(i));if(e){i+=e[0].length-1;continue}}if(t[i]!==`<`)continue;let a=e.slice(n+i),o=r.inline.tag.exec(a)||r.inline.autolink.exec(a);if(o){if(o[0].length>t.length-i)return!0;i+=o[0].length-1}}return!1}var B=class{options;rules;lexer;constructor(e){this.options=e||_}space(e){let t=this.rules.block.newline.exec(e);if(t&&t[0].length>0)return{type:`space`,raw:t[0]}}code(e){let t=this.rules.block.code.exec(e);if(t){let e=this.options.pedantic?t[0]:mt(t[0]);return{type:`code`,raw:e,codeBlockStyle:`indented`,text:e.replace(this.rules.other.codeRemoveIndent,``)}}}fences(e){let t=this.rules.block.fences.exec(e);if(t){let e=t[0],n=_t(e,t[3]||``,this.rules);return{type:`code`,raw:e,lang:t[2]?t[2].trim().replace(this.rules.inline.anyPunctuation,`$1`):t[2],text:n}}}heading(e){let t=this.rules.block.heading.exec(e);if(t){let e=t[2].trim();if(this.rules.other.endingHash.test(e)){let t=L(e,`#`);(this.options.pedantic||!t||this.rules.other.endingSpaceTabChar.test(t))&&(e=t.trim())}return{type:`heading`,raw:L(t[0],`
`),depth:t[1].length,text:e,tokens:this.lexer.inline(e)}}}hr(e){let t=this.rules.block.hr.exec(e);if(t)return{type:`hr`,raw:L(t[0],`
`)}}blockquote(e){let t=this.rules.block.blockquote.exec(e);if(t){let e=L(t[0],`
`).split(`
`),n=``,r=``,i=[];for(;e.length>0;){let t=!1,a=[],o=0;for(;o<e.length;o++)if(this.rules.other.blockquoteStart.test(e[o]))a.push(e[o]),t=!0;else if(!t)a.push(e[o]);else break;e=e.slice(o);let s=a.join(`
`),c=s.replace(this.rules.other.blockquoteSetextReplace,`
    $1`).replace(this.rules.other.blockquoteSetextReplace2,``);n=n?`${n}
${s}`:s,r=r?`${r}
${c}`:c;let l=this.lexer.state.top;if(this.lexer.state.top=!0,this.lexer.blockTokens(c,i,!0),this.lexer.state.top=l,e.length===0)break;let u=i.at(-1);if(u?.type===`code`||u?.type===`heading`||u?.type===`hr`||u?.type===`html`)break;if(u?.type===`blockquote`){let t=u,a=e.join(`
`),o=t.raw+`
`+a.replace(this.rules.other.blockquoteSetextReplace2,``),s=this.blockquote(o);i[i.length-1]=s;let c=o.substring(s.raw.length).replace(/^\n/,``),l=c?c.split(`
`).length:0,d=l?e.slice(0,-l):e;d.length>0&&(n=`${n}
${d.join(`
`)}`),r=r.substring(0,r.length-t.text.length)+s.text;break}if(u?.type===`list`){let t=u,a=t.raw+`
`+e.join(`
`),o=this.list(a);i[i.length-1]=o,n=n.substring(0,n.length-u.raw.length)+o.raw,r=r.substring(0,r.length-t.raw.length)+o.raw,e=a.substring(i.at(-1).raw.length).split(`
`)}}return{type:`blockquote`,raw:n,tokens:i,text:r}}}list(e){let t=this.rules.block.list.exec(e);if(t){let n=e,r=()=>n.length-e.length,i=t[1].trim(),a=i.length>1,o={type:`list`,raw:``,ordered:a,start:a?+i.slice(0,-1):``,loose:!1,items:[]};i=a?`\\d{1,9}\\${i.slice(-1)}`:`\\${i}`,this.options.pedantic&&(i=a?i:`[*+-]`);let s=this.rules.other.listItemRegex(i),c=!1;for(;e;){let i=!1,a=``;if(!(t=s.exec(e))||this.rules.block.hr.test(e))break;let l=r();e=e.substring(t[0].length);let u=t[2].split(`
`,1)[0],d=t[1].length,f=this.options.pedantic?z(u,d):u.replace(this.rules.other.leadingSpaceTab,e=>z(e,d)),p=e.split(`
`,1)[0],m=!f.trim(),h=0;if(this.options.pedantic?(h=2,a=f.trimStart()):m?h=d+1:(h=f.search(this.rules.other.nonSpaceChar),h=h>4?1:h,a=f.slice(h),h+=d),m&&this.rules.other.blankLine.test(p)&&(e=e.substring(p.length+1),i=!0),!i){let t=this.rules.other.nextBulletRegex(h),n=this.rules.other.hrRegex(h),r=this.rules.other.fencesBeginRegex(h),i=this.rules.other.headingBeginRegex(h),o=this.rules.other.htmlBeginRegex(h),s=this.rules.other.blockquoteBeginRegex(h);for(;e;){let c=e.split(`
`,1)[0],l;if(p=c,this.options.pedantic?(p=p.replace(this.rules.other.listReplaceNesting,`  `),l=p):l=p.replace(this.rules.other.leadingSpaceTab,e=>z(e)),r.test(p)||i.test(p)||o.test(p)||s.test(p)||t.test(p)||n.test(p))break;if(l.search(this.rules.other.nonSpaceChar)>=h||!p.trim())a+=`
`+l.slice(h);else{if(m||f.replace(this.rules.other.tabCharGlobal,`    `).search(this.rules.other.nonSpaceChar)>=4||r.test(f)||i.test(f)||n.test(f))break;a+=`
`+p}m=!p.trim(),e=e.substring(c.length+1),f=l.slice(h)}}let ee=n.slice(l,r());o.loose||(c?o.loose=!0:this.rules.other.doubleBlankLine.test(ee)&&(c=!0)),o.items.push({type:`list_item`,raw:ee,task:!!this.options.gfm&&this.rules.other.listIsTask.test(a),loose:!1,text:a,tokens:[]})}let l=o.items.at(-1);if(l)l.raw=l.raw.trimEnd(),l.text=l.text.trimEnd();else return;o.raw=n.slice(0,r()).trimEnd();for(let e of o.items)if(this.lexer.state.top=!1,e.tokens=this.lexer.blockTokens(e.text,[]),!o.loose){let t=e.tokens.filter(e=>e.type===`space`);o.loose=t.length>0&&t.some(e=>this.rules.other.anyLine.test(e.raw))}for(let e of o.items){let t=e.tokens[0];if(e.task&&(t?.type===`text`||t?.type===`paragraph`)){e.text=e.text.replace(this.rules.other.listReplaceTask,``),t.raw=t.raw.replace(this.rules.other.listReplaceTask,``),t.text=t.text.replace(this.rules.other.listReplaceTask,``);for(let e=this.lexer.inlineQueue.length-1;e>=0;e--)if(this.rules.other.listIsTask.test(this.lexer.inlineQueue[e].src)){this.lexer.inlineQueue[e].src=this.lexer.inlineQueue[e].src.replace(this.rules.other.listReplaceTask,``);break}let n=this.rules.other.listTaskCheckbox.exec(e.raw);if(n){let t={type:`checkbox`,raw:n[0]+` `,checked:n[0]!==`[ ]`};e.checked=t.checked,o.loose?e.tokens[0]&&[`paragraph`,`text`].includes(e.tokens[0].type)&&`tokens`in e.tokens[0]&&e.tokens[0].tokens?(e.tokens[0].raw=t.raw+e.tokens[0].raw,e.tokens[0].text=t.raw+e.tokens[0].text,e.tokens[0].tokens.unshift(t)):e.tokens.unshift({type:`paragraph`,raw:t.raw,text:t.raw,tokens:[t]}):e.tokens.unshift(t)}}else e.task&&=!1}if(o.loose)for(let e of o.items){e.loose=!0;for(let t of e.tokens)t.type===`text`&&(t.type=`paragraph`)}return o}}html(e){let t=this.rules.block.html.exec(e);if(t){let e=mt(t[0]);return{type:`html`,block:!0,raw:e,pre:t[1]===`pre`||t[1]===`script`||t[1]===`style`,text:e}}}def(e){let t=this.rules.block.def.exec(e);if(t){if(!this.rules.other.startAngleBracket.test(t[2])&&ht(t[2],`()`)!==-1)return;let e=R(t[1]).replace(this.rules.other.multipleSpaceGlobal,` `),n=t[2]?t[2].replace(this.rules.other.hrefBrackets,`$1`).replace(this.rules.inline.anyPunctuation,`$1`):``,r=t[3]?t[3].substring(1,t[3].length-1).replace(this.rules.inline.anyPunctuation,`$1`):t[3];return{type:`def`,tag:e,raw:L(t[0],`
`),href:n,title:r}}}table(e){let t=this.rules.block.table.exec(e);if(!t||!this.rules.other.tableDelimiter.test(t[2]))return;let n=pt(t[1]),r=t[2].replace(this.rules.other.tableAlignChars,``).split(`|`),i=t[3]?.trim()?t[3].replace(this.rules.other.tableRowBlankLine,``).split(`
`):[],a={type:`table`,raw:L(t[0],`
`),header:[],align:[],rows:[]};if(n.length===r.length){for(let e of r)this.rules.other.tableAlignRight.test(e)?a.align.push(`right`):this.rules.other.tableAlignCenter.test(e)?a.align.push(`center`):this.rules.other.tableAlignLeft.test(e)?a.align.push(`left`):a.align.push(null);for(let e=0;e<n.length;e++)a.header.push({text:n[e],tokens:this.lexer.inline(n[e]),header:!0,align:a.align[e]});for(let e of i)a.rows.push(pt(e,a.header.length).map((e,t)=>({text:e,tokens:this.lexer.inline(e),header:!1,align:a.align[t]})));return a}}lheading(e){let t=this.rules.block.lheading.exec(e);if(t){let e=t[1].trim();return{type:`heading`,raw:L(t[0],`
`),depth:t[2].charAt(0)===`=`?1:2,text:e,tokens:this.lexer.inline(e)}}}paragraph(e){let t=this.rules.block.paragraph.exec(e);if(t){let e=t[1].charAt(t[1].length-1)===`
`?t[1].slice(0,-1):t[1];return{type:`paragraph`,raw:t[0],text:e,tokens:this.lexer.inline(e)}}}text(e){let t=this.rules.block.text.exec(e);if(t)return{type:`text`,raw:t[0],text:t[0],tokens:this.lexer.inline(t[0])}}escape(e){let t=this.rules.inline.escape.exec(e);if(t)return{type:`escape`,raw:t[0],text:t[1]}}tag(e){let t=this.rules.inline.tag.exec(e);if(t)return!this.lexer.state.inLink&&this.rules.other.startATag.test(t[0])?this.lexer.state.inLink=!0:this.lexer.state.inLink&&this.rules.other.endATag.test(t[0])&&(this.lexer.state.inLink=!1),!this.lexer.state.inRawBlock&&this.rules.other.startPreScriptTag.test(t[0])?this.lexer.state.inRawBlock=!0:this.lexer.state.inRawBlock&&this.rules.other.endPreScriptTag.test(t[0])&&(this.lexer.state.inRawBlock=!1),{type:`html`,raw:t[0],inLink:this.lexer.state.inLink,inRawBlock:this.lexer.state.inRawBlock,block:!1,text:t[0]}}link(e){if(this.lexer.state.linkParenPossible===!1)return;let t=this.rules.inline.link.exec(e);if(t){let n=t[0].charAt(0)===`!`?2:1;if(!this.options.pedantic&&vt(e,t[1],n,this.rules))return;let r=t[2].trim();if(!this.options.pedantic&&this.rules.other.startAngleBracket.test(r)){if(!this.rules.other.endAngleBracket.test(r))return;let e=L(r.slice(0,-1),`\\`);if((r.length-e.length)%2==0)return}else{let e=ht(t[2],`()`);if(e===-2)return;if(e>-1){let n=(t[0].indexOf(`!`)===0?5:4)+t[1].length+e;t[2]=t[2].substring(0,e),t[0]=t[0].substring(0,n).trim(),t[3]=``}}let i=t[2],a=``;if(this.options.pedantic){let e=this.rules.other.pedanticHrefTitle.exec(i);e&&(i=e[1],a=e[3])}else a=t[3]?t[3].slice(1,-1):``;return i=i.trim(),this.rules.other.startAngleBracket.test(i)&&(i=this.options.pedantic&&!this.rules.other.endAngleBracket.test(r)?i.slice(1):i.slice(1,-1)),gt(t,{href:i&&i.replace(this.rules.inline.anyPunctuation,`$1`),title:a&&a.replace(this.rules.inline.anyPunctuation,`$1`)},t[0],this.lexer,this.rules)}}reflink(e,t){let n;if((n=this.rules.inline.reflink.exec(e))||(n=this.rules.inline.nolink.exec(e))){let r=n[0].charAt(0)===`!`?2:1;if(!this.options.pedantic&&vt(e,n[1],r,this.rules))return;let i=t[R((n[2]||n[1]).replace(this.rules.other.multipleSpaceGlobal,` `))];if(!i){let e=n[0].charAt(0);return{type:`text`,raw:e,text:e}}return gt(n,i,n[0],this.lexer,this.rules)}}emStrong(e,t,n=``){let r=this.rules.inline.emStrongLDelim.exec(e);if(!(!r||!r[1]&&!r[2]&&!r[3]&&!r[4]||r[4]&&n.match(this.rules.other.unicodeAlphaNumeric))&&(!(r[1]||r[3])||!n||this.rules.inline.punctuation.exec(n))){let i=[...r[0]].length-1,a,o,s=i,c=0,l=r[0][0],u=n===l,d=l===`*`?this.rules.inline.emStrongRDelimAst:this.rules.inline.emStrongRDelimUnd;for(d.lastIndex=0,t=t.slice(-1*e.length+i);(r=d.exec(t))!==null;){if(a=r[1]||r[2]||r[3]||r[4]||r[5]||r[6],!a)continue;if(o=[...a].length,r[3]||r[4]){s+=o;continue}if(r[5]||r[6]){if(i%3&&!((i+o)%3)){c+=o;continue}if(u)break}if(s-=o,s>0)continue;o=Math.min(o,o+s+c);let t=[...r[0]][0].length,n=e.slice(0,i+r.index+t+o);if(Math.min(i,o)%2){let e=n.slice(1,-1);return{type:`em`,raw:n,text:e,tokens:this.lexer.inlineTokens(e)}}let l=n.slice(2,-2);return{type:`strong`,raw:n,text:l,tokens:this.lexer.inlineTokens(l)}}}}codespan(e){let t=this.rules.inline.code.exec(e);if(t){let e=t[2].replace(this.rules.other.newLineCharGlobal,` `),n=this.rules.other.nonSpaceChar.test(e),r=this.rules.other.startingSpaceChar.test(e)&&this.rules.other.endingSpaceChar.test(e);return n&&r&&(e=e.substring(1,e.length-1)),{type:`codespan`,raw:t[0],text:e}}}br(e){let t=this.rules.inline.br.exec(e);if(t)return{type:`br`,raw:t[0]}}del(e,t,n=``){let r=this.rules.inline.delLDelim.exec(e);if(r&&(!r[1]||!n||this.rules.inline.punctuation.exec(n))){let n=[...r[0]].length-1,i,a,o=n,s=this.rules.inline.delRDelim;for(s.lastIndex=0,t=t.slice(-1*e.length+n);(r=s.exec(t))!==null;){if(i=r[1]||r[2]||r[3]||r[4]||r[5]||r[6],!i||(a=[...i].length,a!==n))continue;if(r[3]||r[4]){o+=a;continue}if(o-=a,o>0)continue;a=Math.min(a,a+o);let t=[...r[0]][0].length,s=e.slice(0,n+r.index+t+a),c=s.slice(n,-n);return{type:`del`,raw:s,text:c,tokens:this.lexer.inlineTokens(c)}}}}autolink(e){let t=this.rules.inline.autolink.exec(e);if(t){let e,n;return t[2]===`@`?(e=t[1],n=`mailto:`+e):(e=t[1],n=e),{type:`link`,raw:t[0],text:e,href:n,autolink:!0,tokens:[{type:`text`,raw:e,text:e}]}}}url(e){let t;if(t=this.rules.inline.url.exec(e)){let e,n;if(t[2]===`@`)e=t[0],n=`mailto:`+e;else{let r;do r=t[0],t[0]=this.rules.inline._backpedal.exec(t[0])?.[0]??``;while(r!==t[0]);e=t[0],n=t[1]===`www.`?`http://`+t[0]:t[0]}return{type:`link`,raw:t[0],text:e,href:n,autolink:!0,tokens:[{type:`text`,raw:e,text:e}]}}}inlineText(e){let t=this.rules.inline.text.exec(e);if(t){let e=this.lexer.state.inRawBlock;return{type:`text`,raw:t[0],text:e?t[0]:dt(t[0]),escaped:e}}}},V=class e{tokens;options;state;inlineQueue;tokenizer;constructor(e){this.tokens=[],this.tokens.links=Object.create(null),this.options=e||_,this.options.tokenizer=this.options.tokenizer||new B,this.tokenizer=this.options.tokenizer,this.tokenizer.options=this.options,this.tokenizer.lexer=this,this.inlineQueue=[],this.state={inLink:!1,inRawBlock:!1,linkEmitted:!1,linkParenPossible:!0,top:!0};let t={other:x,block:P.normal,inline:F.normal};this.options.pedantic?(t.block=P.pedantic,t.inline=F.pedantic):this.options.gfm&&(t.block=P.gfm,t.inline=this.options.breaks?F.breaks:F.gfm),this.tokenizer.rules=t}static get rules(){return{block:P,inline:F}}static lex(t,n){return new e(n).lex(t)}static lexInline(t,n){return new e(n).inlineTokens(t)}lex(e){e=e.replace(x.carriageReturn,`
`),this.blockTokens(e,this.tokens);for(let e=0;e<this.inlineQueue.length;e++){let t=this.inlineQueue[e];this.inlineTokens(t.src,t.tokens)}return this.inlineQueue=[],this.tokens}blockTokens(e,t=[],n=!1){this.tokenizer.lexer=this,this.options.pedantic&&(e=e.replace(x.tabCharGlobal,`    `).replace(x.spaceLine,``));let r=1/0;for(;e;){if(e.length<r)r=e.length;else{this.infiniteLoopError(e.charCodeAt(0));break}let i;if(this.options.extensions?.block?.some(n=>(i=n.call({lexer:this},e,t))?(e=e.substring(i.raw.length),t.push(i),!0):!1))continue;if(i=this.tokenizer.space(e)){e=e.substring(i.raw.length);let n=t.at(-1);i.raw.length===1&&n!==void 0?n.raw+=`
`:t.push(i);continue}if(i=this.tokenizer.code(e)){e=e.substring(i.raw.length);let n=t.at(-1);n?.type===`paragraph`||n?.type===`text`?(n.raw+=(n.raw.endsWith(`
`)?``:`
`)+i.raw,n.text+=`
`+i.text,this.inlineQueue.at(-1).src=n.text):t.push(i);continue}if((i=this.tokenizer.fences(e))||(i=this.tokenizer.heading(e))||(i=this.tokenizer.hr(e))||(i=this.tokenizer.blockquote(e))||(i=this.tokenizer.list(e))||(i=this.tokenizer.html(e))){e=e.substring(i.raw.length),t.push(i);continue}if(i=this.tokenizer.def(e)){e=e.substring(i.raw.length);let n=t.at(-1);n?.type===`paragraph`||n?.type===`text`?(n.raw+=(n.raw.endsWith(`
`)?``:`
`)+i.raw,n.text+=`
`+i.raw,this.inlineQueue.at(-1).src=n.text):this.tokens.links[i.tag]||(this.tokens.links[i.tag]={href:i.href,title:i.title},t.push(i));continue}if((i=this.tokenizer.table(e))||(i=this.tokenizer.lheading(e))){e=e.substring(i.raw.length),t.push(i);continue}let a=e;if(this.options.extensions?.startBlock){let t=1/0,n=e.slice(1),r;this.options.extensions.startBlock.forEach(e=>{r=e.call({lexer:this},n),typeof r==`number`&&r>=0&&(t=Math.min(t,r))}),t<1/0&&t>=0&&(a=e.substring(0,t+1))}if(this.state.top&&(i=this.tokenizer.paragraph(a))){let r=t.at(-1);n&&r?.type===`paragraph`?(r.raw+=(r.raw.endsWith(`
`)?``:`
`)+i.raw,r.text+=`
`+i.text,this.inlineQueue.pop(),this.inlineQueue.at(-1).src=r.text):t.push(i),n=a.length!==e.length,e=e.substring(i.raw.length)}else if(i=this.tokenizer.text(e)){e=e.substring(i.raw.length);let n=t.at(-1);n?.type===`text`?(n.raw+=(n.raw.endsWith(`
`)?``:`
`)+i.raw,n.text+=`
`+i.text,this.inlineQueue.pop(),this.inlineQueue.at(-1).src=n.text):t.push(i)}else if(e){this.infiniteLoopError(e.charCodeAt(0));break}}return this.state.top=!0,t}inline(e,t=[]){return this.inlineQueue.push({src:e,tokens:t}),t}linkInText(e){if(!e.includes(`[`))return!1;let t=this.tokenizer.rules.inline.link;for(let n of e.matchAll(this.tokenizer.rules.inline.blockSkip))if(t.test(n[0])&&e.charAt(n.index-1)!==`!`)return!0;for(let t of e.matchAll(this.tokenizer.rules.inline.reflinkSearch)){let e=t[0],n=e.lastIndexOf(`[`);if(e.charAt(0)!==`!`&&Object.hasOwn(this.tokens.links,R(e.slice(n+1,-1)))&&!(n>1&&this.linkInText(e.slice(1,n-1))))return!0}return!1}inlineTokens(e,t=[]){this.tokenizer.lexer=this;let n=this.state.linkParenPossible;this.state.linkParenPossible=n&&e.includes(`)`);try{return this.#e(e,t)}finally{this.state.linkParenPossible=n}}#e(e,t){let n=e;if(this.tokens.links&&e.includes(`[`)){let e=this.tokenizer.rules.inline.reflinkSearch,t=n=>{let r=n.lastIndexOf(`[`);if(!Object.hasOwn(this.tokens.links,R(n.slice(r+1,-1))))return n;if(r>1&&n.charAt(0)!==`!`){let i=n.slice(1,r-1);if(this.linkInText(i))return`[`+i.replace(e,t)+`][`+`a`.repeat(n.length-r-2)+`]`}return`[`+`a`.repeat(n.length-2)+`]`};n=n.replace(e,t)}n=n.replace(this.tokenizer.rules.inline.anyPunctuationOutsideCode,(e,t,n)=>n?`+`.repeat(e.length):t?t+e.slice(t.length,-t.length).replace(/`/g,`+`)+t:e),n=n.replace(this.tokenizer.rules.inline.blockSkip,(e,t,n)=>{let r=n?n.length:0;return e.slice(0,r)+`[`+`a`.repeat(e.length-r-2)+`]`}),n=this.options.hooks?.emStrongMask?.call({lexer:this},n)??n;let r=!1,i=``,a=1/0;for(;e;){if(e.length<a)a=e.length;else{this.infiniteLoopError(e.charCodeAt(0));break}r||(i=``),r=!1;let o;if(this.options.extensions?.inline?.some(n=>(o=n.call({lexer:this},e,t))?(e=e.substring(o.raw.length),t.push(o),!0):!1))continue;if((o=this.tokenizer.escape(e))||(o=this.tokenizer.tag(e))||(o=this.tokenizer.link(e))){e=e.substring(o.raw.length),t.push(o);continue}if(o=this.tokenizer.reflink(e,this.tokens.links)){e=e.substring(o.raw.length);let n=t.at(-1);o.type===`text`&&n?.type===`text`?(n.raw+=o.raw,n.text+=o.text):t.push(o);continue}if((o=this.tokenizer.emStrong(e,n,i))||(o=this.tokenizer.codespan(e))||(o=this.tokenizer.br(e))||(o=this.tokenizer.del(e,n,i))||(o=this.tokenizer.autolink(e))||!this.state.inLink&&(o=this.tokenizer.url(e))){e=e.substring(o.raw.length),t.push(o);continue}let s=e;if(this.options.extensions?.startInline){let t=1/0,n=e.slice(1),r;this.options.extensions.startInline.forEach(e=>{r=e.call({lexer:this},n),typeof r==`number`&&r>=0&&(t=Math.min(t,r))}),t<1/0&&t>=0&&(s=e.substring(0,t+1))}if(o=this.tokenizer.inlineText(s)){e=e.substring(o.raw.length),o.raw.slice(-1)!==`_`&&(i=o.raw.slice(-1)),r=!0;let n=t.at(-1);n?.type===`text`?(n.raw+=o.raw,n.text+=o.text):t.push(o)}else if(e){this.infiniteLoopError(e.charCodeAt(0));break}}return t}infiniteLoopError(e){let t=`Infinite loop on byte: `+e;if(this.options.silent)console.error(t);else throw Error(t)}},H=class{options;parser;constructor(e){this.options=e||_}space(e){return``}code({text:e,lang:t,escaped:n}){let r=(t||``).match(x.notSpaceStart)?.[0],i=e?e.replace(x.endingNewline,``)+`
`:``;return r?`<pre><code class="language-`+I(r)+`">`+(n?i:I(i,!0))+`</code></pre>
`:`<pre><code>`+(n?i:I(i,!0))+`</code></pre>
`}blockquote({tokens:e}){return`<blockquote>
${this.parser.parse(e)}</blockquote>
`}html({text:e}){return e}def(e){return``}heading({tokens:e,depth:t}){return`<h${t}>${this.parser.parseInline(e)}</h${t}>
`}hr(e){return`<hr>
`}list(e){let t=e.ordered,n=e.start,r=``;for(let t=0;t<e.items.length;t++){let n=e.items[t];r+=this.listitem(n)}let i=t?`ol`:`ul`,a=t&&n!==1?` start="`+n+`"`:``;return`<`+i+a+`>
`+r+`</`+i+`>
`}listitem(e){return`<li>${this.parser.parse(e.tokens)}</li>
`}checkbox({checked:e}){return`<input `+(e?`checked="" `:``)+`disabled="" type="checkbox"> `}paragraph({tokens:e}){return`<p>${this.parser.parseInline(e)}</p>
`}table(e){let t=``,n=``;for(let t=0;t<e.header.length;t++)n+=this.tablecell(e.header[t]);t+=this.tablerow({text:n});let r=``;for(let t=0;t<e.rows.length;t++){let i=e.rows[t];n=``;for(let e=0;e<i.length;e++)n+=this.tablecell(i[e]);r+=this.tablerow({text:n})}return r&&=`<tbody>${r}</tbody>`,`<table>
<thead>
`+t+`</thead>
`+r+`</table>
`}tablerow({text:e}){return`<tr>
${e}</tr>
`}tablecell(e){let t=this.parser.parseInline(e.tokens),n=e.header?`th`:`td`;return(e.align?`<${n} align="${e.align}">`:`<${n}>`)+t+`</${n}>
`}strong({tokens:e}){return`<strong>${this.parser.parseInline(e)}</strong>`}em({tokens:e}){return`<em>${this.parser.parseInline(e)}</em>`}codespan({text:e}){return`<code>${I(e,!0)}</code>`}br(e){return`<br>`}del({tokens:e}){return`<del>${this.parser.parseInline(e)}</del>`}link({href:e,title:t,text:n,tokens:r,autolink:i}){let a=i?I(n,!0):this.parser.parseInline(r),o=ft(e);if(o===null)return a;e=I(o,i);let s=`<a href="`+e+`"`;return t&&(s+=` title="`+I(t)+`"`),s+=`>`+a+`</a>`,s}image({href:e,title:t,text:n,tokens:r}){r&&(n=this.parser.parseInline(r,this.parser.textRenderer));let i=ft(e);if(i===null)return I(n);e=i;let a=`<img src="${I(e)}" alt="${I(n)}"`;return t&&(a+=` title="${I(t)}"`),a+=`>`,a}text(e){return`tokens`in e&&e.tokens?this.parser.parseInline(e.tokens):`escaped`in e&&e.escaped?e.text:I(e.text)}},U=class{strong({text:e}){return e}em({text:e}){return e}codespan({text:e}){return e}del({text:e}){return e}html({text:e}){return e}text({text:e}){return e}link({text:e}){return``+e}image({text:e}){return``+e}br(){return``}checkbox({raw:e}){return e}},W=class e{options;renderer;textRenderer;constructor(e){this.options=e||_,this.options.renderer=this.options.renderer||new H,this.renderer=this.options.renderer,this.renderer.options=this.options,this.renderer.parser=this,this.textRenderer=new U}static parse(t,n){return new e(n).parse(t)}static parseInline(t,n){return new e(n).parseInline(t)}parse(e){this.renderer.parser=this;let t=``;for(let n=0;n<e.length;n++){let r=e[n];if(this.options.extensions?.renderers?.[r.type]){let e=r,n=this.options.extensions.renderers[e.type].call({parser:this},e);if(n!==!1||![`space`,`hr`,`heading`,`code`,`table`,`blockquote`,`list`,`checkbox`,`html`,`def`,`paragraph`,`text`].includes(e.type)){t+=n||``;continue}}let i=r;switch(i.type){case`space`:t+=this.renderer.space(i);break;case`hr`:t+=this.renderer.hr(i);break;case`heading`:t+=this.renderer.heading(i);break;case`code`:t+=this.renderer.code(i);break;case`table`:t+=this.renderer.table(i);break;case`blockquote`:t+=this.renderer.blockquote(i);break;case`list`:t+=this.renderer.list(i);break;case`checkbox`:t+=this.renderer.checkbox(i);break;case`html`:t+=this.renderer.html(i);break;case`def`:t+=this.renderer.def(i);break;case`paragraph`:t+=this.renderer.paragraph(i);break;case`text`:t+=this.renderer.text(i);break;default:{let e=`Token with "`+i.type+`" type was not found.`;if(this.options.silent)return console.error(e),``;throw Error(e)}}}return t}parseInline(e,t=this.renderer){this.renderer.parser=this;let n=``;for(let r=0;r<e.length;r++){let i=e[r];if(this.options.extensions?.renderers?.[i.type]){let e=this.options.extensions.renderers[i.type].call({parser:this},i);if(e!==!1||![`escape`,`html`,`link`,`image`,`checkbox`,`strong`,`em`,`codespan`,`br`,`del`,`text`].includes(i.type)){n+=e||``;continue}}let a=i;switch(a.type){case`escape`:n+=t.text(a);break;case`html`:n+=t.html(a);break;case`link`:n+=t.link(a);break;case`image`:n+=t.image(a);break;case`checkbox`:n+=t.checkbox(a);break;case`strong`:n+=t.strong(a);break;case`em`:n+=t.em(a);break;case`codespan`:n+=t.codespan(a);break;case`br`:n+=t.br(a);break;case`del`:n+=t.del(a);break;case`text`:n+=t.text(a);break;default:{let e=`Token with "`+a.type+`" type was not found.`;if(this.options.silent)return console.error(e),``;throw Error(e)}}}return n}},G=class{options;block;constructor(e){this.options=e||_}static passThroughHooks=new Set([`preprocess`,`postprocess`,`processAllTokens`,`emStrongMask`]);static passThroughHooksRespectAsync=new Set([`preprocess`,`postprocess`,`processAllTokens`]);preprocess(e){return e}postprocess(e){return e}processAllTokens(e){return e}emStrongMask(e){return e}provideLexer(e=this.block){return e?V.lex:V.lexInline}provideParser(e=this.block){return e?W.parse:W.parseInline}};function K(e,t){if(Array.isArray(t))for(let n=0;n<t.length;n++)e.push(t[n]);else e.push(t)}var q=new class{defaults=g();options=this.setOptions;parse=this.parseMarkdown(!0);parseInline=this.parseMarkdown(!1);Parser=W;Renderer=H;TextRenderer=U;Lexer=V;Tokenizer=B;Hooks=G;constructor(...e){this.use(...e)}walkTokens(e,t){let n=[];for(let r of e)switch(K(n,t.call(this,r)),r.type){case`table`:{let e=r;for(let r of e.header)K(n,this.walkTokens(r.tokens,t));for(let r of e.rows)for(let e of r)K(n,this.walkTokens(e.tokens,t));break}case`list`:{let e=r;K(n,this.walkTokens(e.items,t));break}default:{let e=r;this.defaults.extensions?.childTokens?.[e.type]?this.defaults.extensions.childTokens[e.type].forEach(r=>{let i=e[r].flat(1/0);K(n,this.walkTokens(i,t))}):e.tokens&&K(n,this.walkTokens(e.tokens,t))}}return n}use(...e){let t=this.defaults.extensions||{renderers:{},childTokens:{}};return e.forEach(e=>{let n={...e};if(n.async=this.defaults.async||n.async||!1,e.extensions&&(e.extensions.forEach(e=>{if(!e.name)throw Error(`extension name required`);if(`renderer`in e){let n=t.renderers[e.name];n?t.renderers[e.name]=function(...t){let r=e.renderer.apply(this,t);return r===!1&&(r=n.apply(this,t)),r}:t.renderers[e.name]=e.renderer}if(`tokenizer`in e){if(!e.level||e.level!==`block`&&e.level!==`inline`)throw Error(`extension level must be 'block' or 'inline'`);let n=t[e.level];n?n.unshift(e.tokenizer):t[e.level]=[e.tokenizer],e.start&&(e.level===`block`?t.startBlock?t.startBlock.push(e.start):t.startBlock=[e.start]:e.level===`inline`&&(t.startInline?t.startInline.push(e.start):t.startInline=[e.start]))}`childTokens`in e&&e.childTokens&&(t.childTokens[e.name]=e.childTokens)}),n.extensions=t),e.renderer){let t=this.defaults.renderer||new H(this.defaults);for(let n in e.renderer){if(!(n in t))throw Error(`renderer '${n}' does not exist`);if([`options`,`parser`].includes(n))continue;let r=n,i=e.renderer[r],a=t[r];t[r]=(...e)=>{let n=i.apply(t,e);return n===!1&&(n=a.apply(t,e)),n||``}}n.renderer=t}if(e.tokenizer){let t=this.defaults.tokenizer||new B(this.defaults);for(let n in e.tokenizer){if(!(n in t))throw Error(`tokenizer '${n}' does not exist`);if([`options`,`rules`,`lexer`].includes(n))continue;let r=n,i=e.tokenizer[r],a=t[r];t[r]=(...e)=>{let n=i.apply(t,e);return n===!1&&(n=a.apply(t,e)),n}}n.tokenizer=t}if(e.hooks){let t=this.defaults.hooks||new G;for(let n in e.hooks){if(!(n in t))throw Error(`hook '${n}' does not exist`);if([`options`,`block`].includes(n))continue;let r=n,i=e.hooks[r],a=t[r];t[r]=G.passThroughHooks.has(n)?e=>{if(this.defaults.async&&G.passThroughHooksRespectAsync.has(n))return(async()=>{let n=await i.call(t,e);return a.call(t,n)})();let r=i.call(t,e);return a.call(t,r)}:(...e)=>{if(this.defaults.async)return(async()=>{let n=await i.apply(t,e);return n===!1&&(n=await a.apply(t,e)),n})();let n=i.apply(t,e);return n===!1&&(n=a.apply(t,e)),n}}n.hooks=t}if(e.walkTokens){let t=this.defaults.walkTokens,r=e.walkTokens;n.walkTokens=function(e){let n=[];return n.push(r.call(this,e)),t&&K(n,t.call(this,e)),n}}this.defaults={...this.defaults,...n}}),this}setOptions(e){return this.defaults={...this.defaults,...e},this}lexer(e,t){return V.lex(e,t??this.defaults)}parser(e,t){return W.parse(e,t??this.defaults)}parseMarkdown(e){return(t,n)=>{let r={...n},i={...this.defaults,...r},a=this.onError(!!i.silent,!!i.async);if(this.defaults.async===!0&&r.async===!1)return a(Error(`marked(): The async option was set to true by an extension. Remove async: false from the parse options object to return a Promise.`));if(typeof t>`u`||t===null)return a(Error(`marked(): input parameter is undefined or null`));if(typeof t!=`string`)return a(Error(`marked(): input parameter is of type `+Object.prototype.toString.call(t)+`, string expected`));if(i.hooks&&(i.hooks.options=i,i.hooks.block=e),i.async)return(async()=>{let n=i.hooks?await i.hooks.preprocess(t):t,r=await(i.hooks?await i.hooks.provideLexer(e):e?V.lex:V.lexInline)(n,i),a=i.hooks?await i.hooks.processAllTokens(r):r;i.walkTokens&&await Promise.all(this.walkTokens(a,i.walkTokens));let o=await(i.hooks?await i.hooks.provideParser(e):e?W.parse:W.parseInline)(a,i);return i.hooks?await i.hooks.postprocess(o):o})().catch(a);try{i.hooks&&(t=i.hooks.preprocess(t));let n=(i.hooks?i.hooks.provideLexer(e):e?V.lex:V.lexInline)(t,i);i.hooks&&(n=i.hooks.processAllTokens(n)),i.walkTokens&&this.walkTokens(n,i.walkTokens);let r=(i.hooks?i.hooks.provideParser(e):e?W.parse:W.parseInline)(n,i);return i.hooks&&(r=i.hooks.postprocess(r)),r}catch(e){return a(e)}}}onError(e,t){return n=>{if(n.message+=`
Please report this to https://github.com/markedjs/marked.`,e){let e=`<p>An error occurred:</p><pre>`+I(n.message+``,!0)+`</pre>`;return t?Promise.resolve(e):e}if(t)return Promise.reject(n);throw n}}};function J(e,t){return q.parse(e,t)}J.options=J.setOptions=function(e){return q.setOptions(e),J.defaults=q.defaults,ae(J.defaults),J},J.getDefaults=g,J.defaults=_;function yt(...e){return q.use(...e),J.defaults=q.defaults,ae(J.defaults),J}J.use=yt,J.walkTokens=function(e,t){return q.walkTokens(e,t)},J.parseInline=q.parseInline,J.Parser=W,J.parser=W.parse,J.Renderer=H,J.TextRenderer=U,J.Lexer=V,J.lexer=V.lex,J.Tokenizer=B,J.Hooks=G,J.parse=J,J.options,J.setOptions,J.walkTokens,J.parseInline,W.parse,V.lex;var bt=Ct(Object.assign({"../../../../docs/player/bots.md":t,"../../../../docs/player/combat-basics.md":n,"../../../../docs/player/controls.md":r,"../../../../docs/player/cosmetics.md":i,"../../../../docs/player/equipment.md":a,"../../../../docs/player/getting-started.md":o,"../../../../docs/player/glossary.md":s,"../../../../docs/player/index.md":c,"../../../../docs/player/modes.md":l,"../../../../docs/player/ranking.md":u,"../../../../docs/player/skills-and-builds.md":d,"../../../../docs/player/support.md":f,"../../../../docs/player/world-elements.md":p})),xt=Object.assign({"../../../../docs/player/ar/bots.md":()=>e(()=>import(`./bots-DM8ePP6w.js`).then(e=>e.default),[]),"../../../../docs/player/ar/combat-basics.md":()=>e(()=>import(`./combat-basics-BER1C1o0.js`).then(e=>e.default),[]),"../../../../docs/player/ar/controls.md":()=>e(()=>import(`./controls-Bp42zeAx.js`).then(e=>e.default),[]),"../../../../docs/player/ar/cosmetics.md":()=>e(()=>import(`./cosmetics-C1DQfmU5.js`).then(e=>e.default),[]),"../../../../docs/player/ar/equipment.md":()=>e(()=>import(`./equipment-BXWZeyp6.js`).then(e=>e.default),[]),"../../../../docs/player/ar/getting-started.md":()=>e(()=>import(`./getting-started-CyotgQfj.js`).then(e=>e.default),[]),"../../../../docs/player/ar/glossary.md":()=>e(()=>import(`./glossary-Bxt0eLin.js`).then(e=>e.default),[]),"../../../../docs/player/ar/index.md":()=>e(()=>import(`./ar-B8l81rPu.js`).then(e=>e.default),[]),"../../../../docs/player/ar/modes.md":()=>e(()=>import(`./modes-Dome7nqm.js`).then(e=>e.default),[]),"../../../../docs/player/ar/ranking.md":()=>e(()=>import(`./ranking-DdHFv__I.js`).then(e=>e.default),[]),"../../../../docs/player/ar/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-kGKO0x7c.js`).then(e=>e.default),[]),"../../../../docs/player/ar/support.md":()=>e(()=>import(`./support-CD6KiKQG.js`).then(e=>e.default),[]),"../../../../docs/player/ar/world-elements.md":()=>e(()=>import(`./world-elements-DMhExSLS.js`).then(e=>e.default),[]),"../../../../docs/player/bg/bots.md":()=>e(()=>import(`./bots-BwzrVeeh.js`).then(e=>e.default),[]),"../../../../docs/player/bg/combat-basics.md":()=>e(()=>import(`./combat-basics-DhOaPR-o.js`).then(e=>e.default),[]),"../../../../docs/player/bg/controls.md":()=>e(()=>import(`./controls-qzWyqSQD.js`).then(e=>e.default),[]),"../../../../docs/player/bg/cosmetics.md":()=>e(()=>import(`./cosmetics-Bg4Hrfmt.js`).then(e=>e.default),[]),"../../../../docs/player/bg/equipment.md":()=>e(()=>import(`./equipment-ijJwt0br.js`).then(e=>e.default),[]),"../../../../docs/player/bg/getting-started.md":()=>e(()=>import(`./getting-started-DCaw9sjB.js`).then(e=>e.default),[]),"../../../../docs/player/bg/glossary.md":()=>e(()=>import(`./glossary-CnCwM0b1.js`).then(e=>e.default),[]),"../../../../docs/player/bg/index.md":()=>e(()=>import(`./bg-ChJPsjU4.js`).then(e=>e.default),[]),"../../../../docs/player/bg/modes.md":()=>e(()=>import(`./modes-B2jerQZ1.js`).then(e=>e.default),[]),"../../../../docs/player/bg/ranking.md":()=>e(()=>import(`./ranking-C2O5AB4_.js`).then(e=>e.default),[]),"../../../../docs/player/bg/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-BwSZOW4D.js`).then(e=>e.default),[]),"../../../../docs/player/bg/support.md":()=>e(()=>import(`./support-DY_Qgnp3.js`).then(e=>e.default),[]),"../../../../docs/player/bg/world-elements.md":()=>e(()=>import(`./world-elements-BFcHoRBI.js`).then(e=>e.default),[]),"../../../../docs/player/cs/bots.md":()=>e(()=>import(`./bots-kKca17hx.js`).then(e=>e.default),[]),"../../../../docs/player/cs/combat-basics.md":()=>e(()=>import(`./combat-basics-uLTt615-.js`).then(e=>e.default),[]),"../../../../docs/player/cs/controls.md":()=>e(()=>import(`./controls-Cp-FSnCI.js`).then(e=>e.default),[]),"../../../../docs/player/cs/cosmetics.md":()=>e(()=>import(`./cosmetics-DRwTyExC.js`).then(e=>e.default),[]),"../../../../docs/player/cs/equipment.md":()=>e(()=>import(`./equipment-DFrFj_YJ.js`).then(e=>e.default),[]),"../../../../docs/player/cs/getting-started.md":()=>e(()=>import(`./getting-started-CIidEwKU.js`).then(e=>e.default),[]),"../../../../docs/player/cs/glossary.md":()=>e(()=>import(`./glossary-CeF3PCzR.js`).then(e=>e.default),[]),"../../../../docs/player/cs/index.md":()=>e(()=>import(`./cs-BOyx497A.js`).then(e=>e.default),[]),"../../../../docs/player/cs/modes.md":()=>e(()=>import(`./modes-AgnpkvNR.js`).then(e=>e.default),[]),"../../../../docs/player/cs/ranking.md":()=>e(()=>import(`./ranking-GMEXZX-_.js`).then(e=>e.default),[]),"../../../../docs/player/cs/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-B1xDPkic.js`).then(e=>e.default),[]),"../../../../docs/player/cs/support.md":()=>e(()=>import(`./support-DxC9-Eq_.js`).then(e=>e.default),[]),"../../../../docs/player/cs/world-elements.md":()=>e(()=>import(`./world-elements-De3Tya-n.js`).then(e=>e.default),[]),"../../../../docs/player/da/bots.md":()=>e(()=>import(`./bots-DsXmZheY.js`).then(e=>e.default),[]),"../../../../docs/player/da/combat-basics.md":()=>e(()=>import(`./combat-basics-CWhgifpf.js`).then(e=>e.default),[]),"../../../../docs/player/da/controls.md":()=>e(()=>import(`./controls-D7A1bLUA.js`).then(e=>e.default),[]),"../../../../docs/player/da/cosmetics.md":()=>e(()=>import(`./cosmetics-3XskaIhq.js`).then(e=>e.default),[]),"../../../../docs/player/da/equipment.md":()=>e(()=>import(`./equipment-CQTr3JXh.js`).then(e=>e.default),[]),"../../../../docs/player/da/getting-started.md":()=>e(()=>import(`./getting-started-ayJpVdG0.js`).then(e=>e.default),[]),"../../../../docs/player/da/glossary.md":()=>e(()=>import(`./glossary-CqyY9nhb.js`).then(e=>e.default),[]),"../../../../docs/player/da/index.md":()=>e(()=>import(`./da-Ci3UNLj1.js`).then(e=>e.default),[]),"../../../../docs/player/da/modes.md":()=>e(()=>import(`./modes-BaVMy9zg.js`).then(e=>e.default),[]),"../../../../docs/player/da/ranking.md":()=>e(()=>import(`./ranking-C5b_Sctp.js`).then(e=>e.default),[]),"../../../../docs/player/da/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-IHf6z0-Z.js`).then(e=>e.default),[]),"../../../../docs/player/da/support.md":()=>e(()=>import(`./support-zu6XQzKP.js`).then(e=>e.default),[]),"../../../../docs/player/da/world-elements.md":()=>e(()=>import(`./world-elements-ClkrV_YL.js`).then(e=>e.default),[]),"../../../../docs/player/de/bots.md":()=>e(()=>import(`./bots-DMAesXYQ.js`).then(e=>e.default),[]),"../../../../docs/player/de/combat-basics.md":()=>e(()=>import(`./combat-basics-ffG2Ac-J.js`).then(e=>e.default),[]),"../../../../docs/player/de/controls.md":()=>e(()=>import(`./controls-C_JeW_Sj.js`).then(e=>e.default),[]),"../../../../docs/player/de/cosmetics.md":()=>e(()=>import(`./cosmetics-IKf3fEp7.js`).then(e=>e.default),[]),"../../../../docs/player/de/equipment.md":()=>e(()=>import(`./equipment-DcTqxRl_.js`).then(e=>e.default),[]),"../../../../docs/player/de/getting-started.md":()=>e(()=>import(`./getting-started-BuS4GY4j.js`).then(e=>e.default),[]),"../../../../docs/player/de/glossary.md":()=>e(()=>import(`./glossary-CKOC1x2J.js`).then(e=>e.default),[]),"../../../../docs/player/de/index.md":()=>e(()=>import(`./de-D6wfrUMa.js`).then(e=>e.default),[]),"../../../../docs/player/de/modes.md":()=>e(()=>import(`./modes-BoCCWYja.js`).then(e=>e.default),[]),"../../../../docs/player/de/ranking.md":()=>e(()=>import(`./ranking-BFlwSEJW.js`).then(e=>e.default),[]),"../../../../docs/player/de/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-DwecEWeX.js`).then(e=>e.default),[]),"../../../../docs/player/de/support.md":()=>e(()=>import(`./support-Dk0qeCHs.js`).then(e=>e.default),[]),"../../../../docs/player/de/world-elements.md":()=>e(()=>import(`./world-elements-Kv9z5Ia-.js`).then(e=>e.default),[]),"../../../../docs/player/el/bots.md":()=>e(()=>import(`./bots-D3N--mrl.js`).then(e=>e.default),[]),"../../../../docs/player/el/combat-basics.md":()=>e(()=>import(`./combat-basics-ecs0Tk0M.js`).then(e=>e.default),[]),"../../../../docs/player/el/controls.md":()=>e(()=>import(`./controls-FJQIxFci.js`).then(e=>e.default),[]),"../../../../docs/player/el/cosmetics.md":()=>e(()=>import(`./cosmetics-BjvJKU6J.js`).then(e=>e.default),[]),"../../../../docs/player/el/equipment.md":()=>e(()=>import(`./equipment-DpA6QS6l.js`).then(e=>e.default),[]),"../../../../docs/player/el/getting-started.md":()=>e(()=>import(`./getting-started-soUi_q_K.js`).then(e=>e.default),[]),"../../../../docs/player/el/glossary.md":()=>e(()=>import(`./glossary-Ch3aFxPu.js`).then(e=>e.default),[]),"../../../../docs/player/el/index.md":()=>e(()=>import(`./el-BvimUbjn.js`).then(e=>e.default),[]),"../../../../docs/player/el/modes.md":()=>e(()=>import(`./modes-9Vx5pFor.js`).then(e=>e.default),[]),"../../../../docs/player/el/ranking.md":()=>e(()=>import(`./ranking-BQFMhhBP.js`).then(e=>e.default),[]),"../../../../docs/player/el/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-BBbz7eDj.js`).then(e=>e.default),[]),"../../../../docs/player/el/support.md":()=>e(()=>import(`./support-Dw2EzYfx.js`).then(e=>e.default),[]),"../../../../docs/player/el/world-elements.md":()=>e(()=>import(`./world-elements-fcZ3Fbmz.js`).then(e=>e.default),[]),"../../../../docs/player/es/bots.md":()=>e(()=>import(`./bots-BqiA9yEA.js`).then(e=>e.default),[]),"../../../../docs/player/es/combat-basics.md":()=>e(()=>import(`./combat-basics-DxczqfLL.js`).then(e=>e.default),[]),"../../../../docs/player/es/controls.md":()=>e(()=>import(`./controls-CRT4PO3l.js`).then(e=>e.default),[]),"../../../../docs/player/es/cosmetics.md":()=>e(()=>import(`./cosmetics-8pq3Gcbm.js`).then(e=>e.default),[]),"../../../../docs/player/es/equipment.md":()=>e(()=>import(`./equipment-B8voE9iw.js`).then(e=>e.default),[]),"../../../../docs/player/es/getting-started.md":()=>e(()=>import(`./getting-started-Bb4emteO.js`).then(e=>e.default),[]),"../../../../docs/player/es/glossary.md":()=>e(()=>import(`./glossary-DYkC0cHq.js`).then(e=>e.default),[]),"../../../../docs/player/es/index.md":()=>e(()=>import(`./es-BW6Xcg8L.js`).then(e=>e.default),[]),"../../../../docs/player/es/modes.md":()=>e(()=>import(`./modes-0CNWOxNb.js`).then(e=>e.default),[]),"../../../../docs/player/es/ranking.md":()=>e(()=>import(`./ranking-D_tbsFeV.js`).then(e=>e.default),[]),"../../../../docs/player/es/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-CxnBi-Q9.js`).then(e=>e.default),[]),"../../../../docs/player/es/support.md":()=>e(()=>import(`./support-C1b4Jv2w.js`).then(e=>e.default),[]),"../../../../docs/player/es/world-elements.md":()=>e(()=>import(`./world-elements-BznbEm1f.js`).then(e=>e.default),[]),"../../../../docs/player/fa/bots.md":()=>e(()=>import(`./bots-C59hz8_l.js`).then(e=>e.default),[]),"../../../../docs/player/fa/combat-basics.md":()=>e(()=>import(`./combat-basics-RyqVgKV8.js`).then(e=>e.default),[]),"../../../../docs/player/fa/controls.md":()=>e(()=>import(`./controls-DT99-afD.js`).then(e=>e.default),[]),"../../../../docs/player/fa/cosmetics.md":()=>e(()=>import(`./cosmetics-SbK5aapw.js`).then(e=>e.default),[]),"../../../../docs/player/fa/equipment.md":()=>e(()=>import(`./equipment-gmcA9Nwt.js`).then(e=>e.default),[]),"../../../../docs/player/fa/getting-started.md":()=>e(()=>import(`./getting-started-DJRUOJpU.js`).then(e=>e.default),[]),"../../../../docs/player/fa/glossary.md":()=>e(()=>import(`./glossary-C2DCtKvI.js`).then(e=>e.default),[]),"../../../../docs/player/fa/index.md":()=>e(()=>import(`./fa-BYg52Kn9.js`).then(e=>e.default),[]),"../../../../docs/player/fa/modes.md":()=>e(()=>import(`./modes-CO5zq9Qc.js`).then(e=>e.default),[]),"../../../../docs/player/fa/ranking.md":()=>e(()=>import(`./ranking-DLkI-o4s.js`).then(e=>e.default),[]),"../../../../docs/player/fa/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-32tLs-JK.js`).then(e=>e.default),[]),"../../../../docs/player/fa/support.md":()=>e(()=>import(`./support-COojXq58.js`).then(e=>e.default),[]),"../../../../docs/player/fa/world-elements.md":()=>e(()=>import(`./world-elements-o3amCdoH.js`).then(e=>e.default),[]),"../../../../docs/player/fi/bots.md":()=>e(()=>import(`./bots-CSURW-ya.js`).then(e=>e.default),[]),"../../../../docs/player/fi/combat-basics.md":()=>e(()=>import(`./combat-basics-CveX7kSx.js`).then(e=>e.default),[]),"../../../../docs/player/fi/controls.md":()=>e(()=>import(`./controls-nmfnc_H9.js`).then(e=>e.default),[]),"../../../../docs/player/fi/cosmetics.md":()=>e(()=>import(`./cosmetics-C_pJFmjL.js`).then(e=>e.default),[]),"../../../../docs/player/fi/equipment.md":()=>e(()=>import(`./equipment-jRkyf2Jm.js`).then(e=>e.default),[]),"../../../../docs/player/fi/getting-started.md":()=>e(()=>import(`./getting-started-CGOsjNNb.js`).then(e=>e.default),[]),"../../../../docs/player/fi/glossary.md":()=>e(()=>import(`./glossary-CRVmXQPK.js`).then(e=>e.default),[]),"../../../../docs/player/fi/index.md":()=>e(()=>import(`./fi-C_esh3hH.js`).then(e=>e.default),[]),"../../../../docs/player/fi/modes.md":()=>e(()=>import(`./modes-DlgWm3-D.js`).then(e=>e.default),[]),"../../../../docs/player/fi/ranking.md":()=>e(()=>import(`./ranking-xEWUVx-g.js`).then(e=>e.default),[]),"../../../../docs/player/fi/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-BWctRn-E.js`).then(e=>e.default),[]),"../../../../docs/player/fi/support.md":()=>e(()=>import(`./support-Dji7woNj.js`).then(e=>e.default),[]),"../../../../docs/player/fi/world-elements.md":()=>e(()=>import(`./world-elements-Q3Wll3vR.js`).then(e=>e.default),[]),"../../../../docs/player/fr/bots.md":()=>e(()=>import(`./bots-DdDZjxum.js`).then(e=>e.default),[]),"../../../../docs/player/fr/combat-basics.md":()=>e(()=>import(`./combat-basics-C3FfRarT.js`).then(e=>e.default),[]),"../../../../docs/player/fr/controls.md":()=>e(()=>import(`./controls-9yVmJn2F.js`).then(e=>e.default),[]),"../../../../docs/player/fr/cosmetics.md":()=>e(()=>import(`./cosmetics-CzX2yqH5.js`).then(e=>e.default),[]),"../../../../docs/player/fr/equipment.md":()=>e(()=>import(`./equipment-CzYL3jlI.js`).then(e=>e.default),[]),"../../../../docs/player/fr/getting-started.md":()=>e(()=>import(`./getting-started-DE_5q_kv.js`).then(e=>e.default),[]),"../../../../docs/player/fr/glossary.md":()=>e(()=>import(`./glossary-CQ_kyyTn.js`).then(e=>e.default),[]),"../../../../docs/player/fr/index.md":()=>e(()=>import(`./fr-2X7wATIU.js`).then(e=>e.default),[]),"../../../../docs/player/fr/modes.md":()=>e(()=>import(`./modes-Q91oKzeF.js`).then(e=>e.default),[]),"../../../../docs/player/fr/ranking.md":()=>e(()=>import(`./ranking-BaoGRLGm.js`).then(e=>e.default),[]),"../../../../docs/player/fr/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-Rdy8ziiO.js`).then(e=>e.default),[]),"../../../../docs/player/fr/support.md":()=>e(()=>import(`./support-C5iYjuUv.js`).then(e=>e.default),[]),"../../../../docs/player/fr/world-elements.md":()=>e(()=>import(`./world-elements-BevKFkXE.js`).then(e=>e.default),[]),"../../../../docs/player/he/bots.md":()=>e(()=>import(`./bots-DZJ8TlJ3.js`).then(e=>e.default),[]),"../../../../docs/player/he/combat-basics.md":()=>e(()=>import(`./combat-basics-BwL6w8ZT.js`).then(e=>e.default),[]),"../../../../docs/player/he/controls.md":()=>e(()=>import(`./controls-C8mWQTfE.js`).then(e=>e.default),[]),"../../../../docs/player/he/cosmetics.md":()=>e(()=>import(`./cosmetics-CUGzMo2B.js`).then(e=>e.default),[]),"../../../../docs/player/he/equipment.md":()=>e(()=>import(`./equipment-B5zqT9RY.js`).then(e=>e.default),[]),"../../../../docs/player/he/getting-started.md":()=>e(()=>import(`./getting-started-C_B5R_z7.js`).then(e=>e.default),[]),"../../../../docs/player/he/glossary.md":()=>e(()=>import(`./glossary-CAjdth0j.js`).then(e=>e.default),[]),"../../../../docs/player/he/index.md":()=>e(()=>import(`./he-4v8UwM13.js`).then(e=>e.default),[]),"../../../../docs/player/he/modes.md":()=>e(()=>import(`./modes-Bc7ge_2G.js`).then(e=>e.default),[]),"../../../../docs/player/he/ranking.md":()=>e(()=>import(`./ranking-nqa6rvKg.js`).then(e=>e.default),[]),"../../../../docs/player/he/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-DwLyl60F.js`).then(e=>e.default),[]),"../../../../docs/player/he/support.md":()=>e(()=>import(`./support-cWvRq-o9.js`).then(e=>e.default),[]),"../../../../docs/player/he/world-elements.md":()=>e(()=>import(`./world-elements-DRg8WTKU.js`).then(e=>e.default),[]),"../../../../docs/player/hr/bots.md":()=>e(()=>import(`./bots-DRQBZyJo.js`).then(e=>e.default),[]),"../../../../docs/player/hr/combat-basics.md":()=>e(()=>import(`./combat-basics-Cnnc4DPh.js`).then(e=>e.default),[]),"../../../../docs/player/hr/controls.md":()=>e(()=>import(`./controls-DGYznF06.js`).then(e=>e.default),[]),"../../../../docs/player/hr/cosmetics.md":()=>e(()=>import(`./cosmetics-DJ5Ho6pM.js`).then(e=>e.default),[]),"../../../../docs/player/hr/equipment.md":()=>e(()=>import(`./equipment-C3bkqF3D.js`).then(e=>e.default),[]),"../../../../docs/player/hr/getting-started.md":()=>e(()=>import(`./getting-started-LO4SL4LQ.js`).then(e=>e.default),[]),"../../../../docs/player/hr/glossary.md":()=>e(()=>import(`./glossary-BDVUFdoO.js`).then(e=>e.default),[]),"../../../../docs/player/hr/index.md":()=>e(()=>import(`./hr-DYcATlov.js`).then(e=>e.default),[]),"../../../../docs/player/hr/modes.md":()=>e(()=>import(`./modes-BtR6mpmI.js`).then(e=>e.default),[]),"../../../../docs/player/hr/ranking.md":()=>e(()=>import(`./ranking-Bwb57Lqj.js`).then(e=>e.default),[]),"../../../../docs/player/hr/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-Cxcx74wv.js`).then(e=>e.default),[]),"../../../../docs/player/hr/support.md":()=>e(()=>import(`./support-R_DBsfEx.js`).then(e=>e.default),[]),"../../../../docs/player/hr/world-elements.md":()=>e(()=>import(`./world-elements-CyLiXBfM.js`).then(e=>e.default),[]),"../../../../docs/player/hu/bots.md":()=>e(()=>import(`./bots-BbP1HSN3.js`).then(e=>e.default),[]),"../../../../docs/player/hu/combat-basics.md":()=>e(()=>import(`./combat-basics-FByUzRBU.js`).then(e=>e.default),[]),"../../../../docs/player/hu/controls.md":()=>e(()=>import(`./controls-Czfh_InS.js`).then(e=>e.default),[]),"../../../../docs/player/hu/cosmetics.md":()=>e(()=>import(`./cosmetics-CMAoIomE.js`).then(e=>e.default),[]),"../../../../docs/player/hu/equipment.md":()=>e(()=>import(`./equipment-De-NMZOg.js`).then(e=>e.default),[]),"../../../../docs/player/hu/getting-started.md":()=>e(()=>import(`./getting-started-DniM1fNe.js`).then(e=>e.default),[]),"../../../../docs/player/hu/glossary.md":()=>e(()=>import(`./glossary-CPG3YlM5.js`).then(e=>e.default),[]),"../../../../docs/player/hu/index.md":()=>e(()=>import(`./hu-Dm0rTiPW.js`).then(e=>e.default),[]),"../../../../docs/player/hu/modes.md":()=>e(()=>import(`./modes-B5g8xwiZ.js`).then(e=>e.default),[]),"../../../../docs/player/hu/ranking.md":()=>e(()=>import(`./ranking-ge8JRocV.js`).then(e=>e.default),[]),"../../../../docs/player/hu/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-D-Ua-Et4.js`).then(e=>e.default),[]),"../../../../docs/player/hu/support.md":()=>e(()=>import(`./support-IM3Vctyk.js`).then(e=>e.default),[]),"../../../../docs/player/hu/world-elements.md":()=>e(()=>import(`./world-elements-D9S4MhZb.js`).then(e=>e.default),[]),"../../../../docs/player/id/bots.md":()=>e(()=>import(`./bots-DSNwVnHV.js`).then(e=>e.default),[]),"../../../../docs/player/id/combat-basics.md":()=>e(()=>import(`./combat-basics-D4CIJLCS.js`).then(e=>e.default),[]),"../../../../docs/player/id/controls.md":()=>e(()=>import(`./controls-CT-X2pcI.js`).then(e=>e.default),[]),"../../../../docs/player/id/cosmetics.md":()=>e(()=>import(`./cosmetics-CiJwLrHh.js`).then(e=>e.default),[]),"../../../../docs/player/id/equipment.md":()=>e(()=>import(`./equipment-CuGBVtEy.js`).then(e=>e.default),[]),"../../../../docs/player/id/getting-started.md":()=>e(()=>import(`./getting-started-Cyt_Ity-.js`).then(e=>e.default),[]),"../../../../docs/player/id/glossary.md":()=>e(()=>import(`./glossary-CxoP7mKR.js`).then(e=>e.default),[]),"../../../../docs/player/id/index.md":()=>e(()=>import(`./id-Dk9Dk8Rz.js`).then(e=>e.default),[]),"../../../../docs/player/id/modes.md":()=>e(()=>import(`./modes-CSbow_r1.js`).then(e=>e.default),[]),"../../../../docs/player/id/ranking.md":()=>e(()=>import(`./ranking-D7DVcOl9.js`).then(e=>e.default),[]),"../../../../docs/player/id/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-6_KdNEXD.js`).then(e=>e.default),[]),"../../../../docs/player/id/support.md":()=>e(()=>import(`./support-nhhzaPUJ.js`).then(e=>e.default),[]),"../../../../docs/player/id/world-elements.md":()=>e(()=>import(`./world-elements-DsnwEpSf.js`).then(e=>e.default),[]),"../../../../docs/player/it/bots.md":()=>e(()=>import(`./bots-BWpDFX7m.js`).then(e=>e.default),[]),"../../../../docs/player/it/combat-basics.md":()=>e(()=>import(`./combat-basics-BH2s0K-F.js`).then(e=>e.default),[]),"../../../../docs/player/it/controls.md":()=>e(()=>import(`./controls-D1drkIxY.js`).then(e=>e.default),[]),"../../../../docs/player/it/cosmetics.md":()=>e(()=>import(`./cosmetics-JGorH_PW.js`).then(e=>e.default),[]),"../../../../docs/player/it/equipment.md":()=>e(()=>import(`./equipment-B1J2jpOo.js`).then(e=>e.default),[]),"../../../../docs/player/it/getting-started.md":()=>e(()=>import(`./getting-started-l1DRZs72.js`).then(e=>e.default),[]),"../../../../docs/player/it/glossary.md":()=>e(()=>import(`./glossary-BQ7gW6Bu.js`).then(e=>e.default),[]),"../../../../docs/player/it/index.md":()=>e(()=>import(`./it-CmfkdaIS.js`).then(e=>e.default),[]),"../../../../docs/player/it/modes.md":()=>e(()=>import(`./modes-CNeNoGA_.js`).then(e=>e.default),[]),"../../../../docs/player/it/ranking.md":()=>e(()=>import(`./ranking-bRXumgS7.js`).then(e=>e.default),[]),"../../../../docs/player/it/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-DPw6pHJ7.js`).then(e=>e.default),[]),"../../../../docs/player/it/support.md":()=>e(()=>import(`./support-dDjOV_u_.js`).then(e=>e.default),[]),"../../../../docs/player/it/world-elements.md":()=>e(()=>import(`./world-elements-P4I-1Zlb.js`).then(e=>e.default),[]),"../../../../docs/player/ja/bots.md":()=>e(()=>import(`./bots-BN9DTXQe.js`).then(e=>e.default),[]),"../../../../docs/player/ja/combat-basics.md":()=>e(()=>import(`./combat-basics-DZIoCZa8.js`).then(e=>e.default),[]),"../../../../docs/player/ja/controls.md":()=>e(()=>import(`./controls-DhZ8VeUu.js`).then(e=>e.default),[]),"../../../../docs/player/ja/cosmetics.md":()=>e(()=>import(`./cosmetics-BbXzQn7H.js`).then(e=>e.default),[]),"../../../../docs/player/ja/equipment.md":()=>e(()=>import(`./equipment-CcicTZx5.js`).then(e=>e.default),[]),"../../../../docs/player/ja/getting-started.md":()=>e(()=>import(`./getting-started-CKYeJkra.js`).then(e=>e.default),[]),"../../../../docs/player/ja/glossary.md":()=>e(()=>import(`./glossary-tLz9RrC9.js`).then(e=>e.default),[]),"../../../../docs/player/ja/index.md":()=>e(()=>import(`./ja-C-4UMCxD.js`).then(e=>e.default),[]),"../../../../docs/player/ja/modes.md":()=>e(()=>import(`./modes-jkqiSNbL.js`).then(e=>e.default),[]),"../../../../docs/player/ja/ranking.md":()=>e(()=>import(`./ranking-CPSeoEke.js`).then(e=>e.default),[]),"../../../../docs/player/ja/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-Bgfg8Zoa.js`).then(e=>e.default),[]),"../../../../docs/player/ja/support.md":()=>e(()=>import(`./support-g4IjFnuD.js`).then(e=>e.default),[]),"../../../../docs/player/ja/world-elements.md":()=>e(()=>import(`./world-elements-DpQQfNpT.js`).then(e=>e.default),[]),"../../../../docs/player/ko/bots.md":()=>e(()=>import(`./bots-DlplAtwP.js`).then(e=>e.default),[]),"../../../../docs/player/ko/combat-basics.md":()=>e(()=>import(`./combat-basics-28cXGFmQ.js`).then(e=>e.default),[]),"../../../../docs/player/ko/controls.md":()=>e(()=>import(`./controls-D0xqQiYe.js`).then(e=>e.default),[]),"../../../../docs/player/ko/cosmetics.md":()=>e(()=>import(`./cosmetics-Co-tMpbQ.js`).then(e=>e.default),[]),"../../../../docs/player/ko/equipment.md":()=>e(()=>import(`./equipment-o2aHX-Cd.js`).then(e=>e.default),[]),"../../../../docs/player/ko/getting-started.md":()=>e(()=>import(`./getting-started-D1cXMcne.js`).then(e=>e.default),[]),"../../../../docs/player/ko/glossary.md":()=>e(()=>import(`./glossary-BF7sEeu-.js`).then(e=>e.default),[]),"../../../../docs/player/ko/index.md":()=>e(()=>import(`./ko-CnL4fmCM.js`).then(e=>e.default),[]),"../../../../docs/player/ko/modes.md":()=>e(()=>import(`./modes-DrXCfy3Q.js`).then(e=>e.default),[]),"../../../../docs/player/ko/ranking.md":()=>e(()=>import(`./ranking-DH63lLoD.js`).then(e=>e.default),[]),"../../../../docs/player/ko/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-CDejYqiC.js`).then(e=>e.default),[]),"../../../../docs/player/ko/support.md":()=>e(()=>import(`./support-CWjvJ-qy.js`).then(e=>e.default),[]),"../../../../docs/player/ko/world-elements.md":()=>e(()=>import(`./world-elements-DjxFBIls.js`).then(e=>e.default),[]),"../../../../docs/player/nl/bots.md":()=>e(()=>import(`./bots-CAPp9ap5.js`).then(e=>e.default),[]),"../../../../docs/player/nl/combat-basics.md":()=>e(()=>import(`./combat-basics-Btim4V2a.js`).then(e=>e.default),[]),"../../../../docs/player/nl/controls.md":()=>e(()=>import(`./controls-BBEJ0b1X.js`).then(e=>e.default),[]),"../../../../docs/player/nl/cosmetics.md":()=>e(()=>import(`./cosmetics-EEpv7any.js`).then(e=>e.default),[]),"../../../../docs/player/nl/equipment.md":()=>e(()=>import(`./equipment-CrzKxB23.js`).then(e=>e.default),[]),"../../../../docs/player/nl/getting-started.md":()=>e(()=>import(`./getting-started-BTYZWCcz.js`).then(e=>e.default),[]),"../../../../docs/player/nl/glossary.md":()=>e(()=>import(`./glossary-D1fSDd_D.js`).then(e=>e.default),[]),"../../../../docs/player/nl/index.md":()=>e(()=>import(`./nl-Cc9TtRZ6.js`).then(e=>e.default),[]),"../../../../docs/player/nl/modes.md":()=>e(()=>import(`./modes-BgJJyu__.js`).then(e=>e.default),[]),"../../../../docs/player/nl/ranking.md":()=>e(()=>import(`./ranking-DmilNS7a.js`).then(e=>e.default),[]),"../../../../docs/player/nl/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-h2mzocAy.js`).then(e=>e.default),[]),"../../../../docs/player/nl/support.md":()=>e(()=>import(`./support-BBwJmxIL.js`).then(e=>e.default),[]),"../../../../docs/player/nl/world-elements.md":()=>e(()=>import(`./world-elements-BflsF0VJ.js`).then(e=>e.default),[]),"../../../../docs/player/pl/bots.md":()=>e(()=>import(`./bots-DVgxB3Gl.js`).then(e=>e.default),[]),"../../../../docs/player/pl/combat-basics.md":()=>e(()=>import(`./combat-basics-CUo89h5s.js`).then(e=>e.default),[]),"../../../../docs/player/pl/controls.md":()=>e(()=>import(`./controls-B1e9sADr.js`).then(e=>e.default),[]),"../../../../docs/player/pl/cosmetics.md":()=>e(()=>import(`./cosmetics-HAtjcUb8.js`).then(e=>e.default),[]),"../../../../docs/player/pl/equipment.md":()=>e(()=>import(`./equipment-B9m2e4Cf.js`).then(e=>e.default),[]),"../../../../docs/player/pl/getting-started.md":()=>e(()=>import(`./getting-started-CVh4QixV.js`).then(e=>e.default),[]),"../../../../docs/player/pl/glossary.md":()=>e(()=>import(`./glossary-C972h8zw.js`).then(e=>e.default),[]),"../../../../docs/player/pl/index.md":()=>e(()=>import(`./pl-LEoJJG8y.js`).then(e=>e.default),[]),"../../../../docs/player/pl/modes.md":()=>e(()=>import(`./modes-Cf61fXWq.js`).then(e=>e.default),[]),"../../../../docs/player/pl/ranking.md":()=>e(()=>import(`./ranking-BjNEieNm.js`).then(e=>e.default),[]),"../../../../docs/player/pl/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-C2Kg5LBr.js`).then(e=>e.default),[]),"../../../../docs/player/pl/support.md":()=>e(()=>import(`./support-C4g4rx63.js`).then(e=>e.default),[]),"../../../../docs/player/pl/world-elements.md":()=>e(()=>import(`./world-elements-C8fwUVMp.js`).then(e=>e.default),[]),"../../../../docs/player/pt/bots.md":()=>e(()=>import(`./bots-CStwBBpW.js`).then(e=>e.default),[]),"../../../../docs/player/pt/combat-basics.md":()=>e(()=>import(`./combat-basics-BZTCkUdQ.js`).then(e=>e.default),[]),"../../../../docs/player/pt/controls.md":()=>e(()=>import(`./controls-B0ts0TI6.js`).then(e=>e.default),[]),"../../../../docs/player/pt/cosmetics.md":()=>e(()=>import(`./cosmetics-CJbBiVki.js`).then(e=>e.default),[]),"../../../../docs/player/pt/equipment.md":()=>e(()=>import(`./equipment-Bpvg2S8O.js`).then(e=>e.default),[]),"../../../../docs/player/pt/getting-started.md":()=>e(()=>import(`./getting-started-DjFR0Yfi.js`).then(e=>e.default),[]),"../../../../docs/player/pt/glossary.md":()=>e(()=>import(`./glossary-DD7i7nBB.js`).then(e=>e.default),[]),"../../../../docs/player/pt/index.md":()=>e(()=>import(`./pt-CvkbYWMw.js`).then(e=>e.default),[]),"../../../../docs/player/pt/modes.md":()=>e(()=>import(`./modes-D4oH9o4h.js`).then(e=>e.default),[]),"../../../../docs/player/pt/ranking.md":()=>e(()=>import(`./ranking-DCZSj4-L.js`).then(e=>e.default),[]),"../../../../docs/player/pt/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-BcYGE-Kc.js`).then(e=>e.default),[]),"../../../../docs/player/pt/support.md":()=>e(()=>import(`./support-DixbFRnQ.js`).then(e=>e.default),[]),"../../../../docs/player/pt/world-elements.md":()=>e(()=>import(`./world-elements-BAMyAy3k.js`).then(e=>e.default),[]),"../../../../docs/player/ro/bots.md":()=>e(()=>import(`./bots-CrOqLnIy.js`).then(e=>e.default),[]),"../../../../docs/player/ro/combat-basics.md":()=>e(()=>import(`./combat-basics-Dw2-ttzI.js`).then(e=>e.default),[]),"../../../../docs/player/ro/controls.md":()=>e(()=>import(`./controls-xZWyNk_o.js`).then(e=>e.default),[]),"../../../../docs/player/ro/cosmetics.md":()=>e(()=>import(`./cosmetics-DJcgnrvQ.js`).then(e=>e.default),[]),"../../../../docs/player/ro/equipment.md":()=>e(()=>import(`./equipment-CzUV1jWi.js`).then(e=>e.default),[]),"../../../../docs/player/ro/getting-started.md":()=>e(()=>import(`./getting-started-DnflnmYx.js`).then(e=>e.default),[]),"../../../../docs/player/ro/glossary.md":()=>e(()=>import(`./glossary-LvPQKgC5.js`).then(e=>e.default),[]),"../../../../docs/player/ro/index.md":()=>e(()=>import(`./ro-C6MLUHyt.js`).then(e=>e.default),[]),"../../../../docs/player/ro/modes.md":()=>e(()=>import(`./modes-B7wOT1MZ.js`).then(e=>e.default),[]),"../../../../docs/player/ro/ranking.md":()=>e(()=>import(`./ranking-hUdcUAZL.js`).then(e=>e.default),[]),"../../../../docs/player/ro/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-Dn6RRWhz.js`).then(e=>e.default),[]),"../../../../docs/player/ro/support.md":()=>e(()=>import(`./support-BoRTbQT-.js`).then(e=>e.default),[]),"../../../../docs/player/ro/world-elements.md":()=>e(()=>import(`./world-elements-D4j4XwQj.js`).then(e=>e.default),[]),"../../../../docs/player/ru/bots.md":()=>e(()=>import(`./bots-tUUeUND9.js`).then(e=>e.default),[]),"../../../../docs/player/ru/combat-basics.md":()=>e(()=>import(`./combat-basics-BEiqzuhe.js`).then(e=>e.default),[]),"../../../../docs/player/ru/controls.md":()=>e(()=>import(`./controls-Bb4T89mr.js`).then(e=>e.default),[]),"../../../../docs/player/ru/cosmetics.md":()=>e(()=>import(`./cosmetics-DW7sLBAf.js`).then(e=>e.default),[]),"../../../../docs/player/ru/equipment.md":()=>e(()=>import(`./equipment-Dv6-GKQc.js`).then(e=>e.default),[]),"../../../../docs/player/ru/getting-started.md":()=>e(()=>import(`./getting-started-DfsNF8-0.js`).then(e=>e.default),[]),"../../../../docs/player/ru/glossary.md":()=>e(()=>import(`./glossary-CCVb4hXw.js`).then(e=>e.default),[]),"../../../../docs/player/ru/index.md":()=>e(()=>import(`./ru-CYpWsXIx.js`).then(e=>e.default),[]),"../../../../docs/player/ru/modes.md":()=>e(()=>import(`./modes-Dl469V88.js`).then(e=>e.default),[]),"../../../../docs/player/ru/ranking.md":()=>e(()=>import(`./ranking-D9OvG3yq.js`).then(e=>e.default),[]),"../../../../docs/player/ru/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-B-rqRFja.js`).then(e=>e.default),[]),"../../../../docs/player/ru/support.md":()=>e(()=>import(`./support-BrtaL143.js`).then(e=>e.default),[]),"../../../../docs/player/ru/world-elements.md":()=>e(()=>import(`./world-elements-C581_r-6.js`).then(e=>e.default),[]),"../../../../docs/player/sk/bots.md":()=>e(()=>import(`./bots-CmICxw2t.js`).then(e=>e.default),[]),"../../../../docs/player/sk/combat-basics.md":()=>e(()=>import(`./combat-basics-CfioJRoR.js`).then(e=>e.default),[]),"../../../../docs/player/sk/controls.md":()=>e(()=>import(`./controls-CXxfkK9I.js`).then(e=>e.default),[]),"../../../../docs/player/sk/cosmetics.md":()=>e(()=>import(`./cosmetics-BDxhWu68.js`).then(e=>e.default),[]),"../../../../docs/player/sk/equipment.md":()=>e(()=>import(`./equipment-aDeEDTmZ.js`).then(e=>e.default),[]),"../../../../docs/player/sk/getting-started.md":()=>e(()=>import(`./getting-started-BCtfMat6.js`).then(e=>e.default),[]),"../../../../docs/player/sk/glossary.md":()=>e(()=>import(`./glossary-BRr88xik.js`).then(e=>e.default),[]),"../../../../docs/player/sk/index.md":()=>e(()=>import(`./sk-lYMJBeLF.js`).then(e=>e.default),[]),"../../../../docs/player/sk/modes.md":()=>e(()=>import(`./modes-BKNYkM0o.js`).then(e=>e.default),[]),"../../../../docs/player/sk/ranking.md":()=>e(()=>import(`./ranking-231QDhtz.js`).then(e=>e.default),[]),"../../../../docs/player/sk/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-B9BzWUvk.js`).then(e=>e.default),[]),"../../../../docs/player/sk/support.md":()=>e(()=>import(`./support-C2oyUwyR.js`).then(e=>e.default),[]),"../../../../docs/player/sk/world-elements.md":()=>e(()=>import(`./world-elements-jgaEr9CX.js`).then(e=>e.default),[]),"../../../../docs/player/sv/bots.md":()=>e(()=>import(`./bots-D5DjgG85.js`).then(e=>e.default),[]),"../../../../docs/player/sv/combat-basics.md":()=>e(()=>import(`./combat-basics-D8ktFt_6.js`).then(e=>e.default),[]),"../../../../docs/player/sv/controls.md":()=>e(()=>import(`./controls-DjyzJsYH.js`).then(e=>e.default),[]),"../../../../docs/player/sv/cosmetics.md":()=>e(()=>import(`./cosmetics-BK83QDLu.js`).then(e=>e.default),[]),"../../../../docs/player/sv/equipment.md":()=>e(()=>import(`./equipment-_1PqFdUM.js`).then(e=>e.default),[]),"../../../../docs/player/sv/getting-started.md":()=>e(()=>import(`./getting-started-D1gkjldV.js`).then(e=>e.default),[]),"../../../../docs/player/sv/glossary.md":()=>e(()=>import(`./glossary-Ca4BAeg1.js`).then(e=>e.default),[]),"../../../../docs/player/sv/index.md":()=>e(()=>import(`./sv-x4GMm38k.js`).then(e=>e.default),[]),"../../../../docs/player/sv/modes.md":()=>e(()=>import(`./modes-BekYoIVf.js`).then(e=>e.default),[]),"../../../../docs/player/sv/ranking.md":()=>e(()=>import(`./ranking-D86VOXLD.js`).then(e=>e.default),[]),"../../../../docs/player/sv/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-wRlNI4oz.js`).then(e=>e.default),[]),"../../../../docs/player/sv/support.md":()=>e(()=>import(`./support-BLz9KhPo.js`).then(e=>e.default),[]),"../../../../docs/player/sv/world-elements.md":()=>e(()=>import(`./world-elements-x4Dhq8Sc.js`).then(e=>e.default),[]),"../../../../docs/player/th/bots.md":()=>e(()=>import(`./bots-CwwIOZ4D.js`).then(e=>e.default),[]),"../../../../docs/player/th/combat-basics.md":()=>e(()=>import(`./combat-basics-C_y_e6TQ.js`).then(e=>e.default),[]),"../../../../docs/player/th/controls.md":()=>e(()=>import(`./controls-B2h9fg5K.js`).then(e=>e.default),[]),"../../../../docs/player/th/cosmetics.md":()=>e(()=>import(`./cosmetics-bwu7CbFl.js`).then(e=>e.default),[]),"../../../../docs/player/th/equipment.md":()=>e(()=>import(`./equipment-D1xZhEI5.js`).then(e=>e.default),[]),"../../../../docs/player/th/getting-started.md":()=>e(()=>import(`./getting-started-DzqlH0UK.js`).then(e=>e.default),[]),"../../../../docs/player/th/glossary.md":()=>e(()=>import(`./glossary-CZkiCDF3.js`).then(e=>e.default),[]),"../../../../docs/player/th/index.md":()=>e(()=>import(`./th-Bwb2LY7o.js`).then(e=>e.default),[]),"../../../../docs/player/th/modes.md":()=>e(()=>import(`./modes-DlGdcbdo.js`).then(e=>e.default),[]),"../../../../docs/player/th/ranking.md":()=>e(()=>import(`./ranking-Bq0ZBCfv.js`).then(e=>e.default),[]),"../../../../docs/player/th/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-tbv1R-Sz.js`).then(e=>e.default),[]),"../../../../docs/player/th/support.md":()=>e(()=>import(`./support-C2rvESk7.js`).then(e=>e.default),[]),"../../../../docs/player/th/world-elements.md":()=>e(()=>import(`./world-elements-GBvC0NDN.js`).then(e=>e.default),[]),"../../../../docs/player/tr/bots.md":()=>e(()=>import(`./bots-DFI2VXKC.js`).then(e=>e.default),[]),"../../../../docs/player/tr/combat-basics.md":()=>e(()=>import(`./combat-basics-DrWCA-5a.js`).then(e=>e.default),[]),"../../../../docs/player/tr/controls.md":()=>e(()=>import(`./controls-CTYDKe33.js`).then(e=>e.default),[]),"../../../../docs/player/tr/cosmetics.md":()=>e(()=>import(`./cosmetics-Bgp64u9i.js`).then(e=>e.default),[]),"../../../../docs/player/tr/equipment.md":()=>e(()=>import(`./equipment-bcRiIVWn.js`).then(e=>e.default),[]),"../../../../docs/player/tr/getting-started.md":()=>e(()=>import(`./getting-started-BUbPde0K.js`).then(e=>e.default),[]),"../../../../docs/player/tr/glossary.md":()=>e(()=>import(`./glossary-CuCalA3a.js`).then(e=>e.default),[]),"../../../../docs/player/tr/index.md":()=>e(()=>import(`./tr-CMI93WCb.js`).then(e=>e.default),[]),"../../../../docs/player/tr/modes.md":()=>e(()=>import(`./modes-Dh0j-KHl.js`).then(e=>e.default),[]),"../../../../docs/player/tr/ranking.md":()=>e(()=>import(`./ranking-c4NyPf0b.js`).then(e=>e.default),[]),"../../../../docs/player/tr/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-o7g0tGkV.js`).then(e=>e.default),[]),"../../../../docs/player/tr/support.md":()=>e(()=>import(`./support-fhsjSiEf.js`).then(e=>e.default),[]),"../../../../docs/player/tr/world-elements.md":()=>e(()=>import(`./world-elements-CHT3WOhF.js`).then(e=>e.default),[]),"../../../../docs/player/uk/bots.md":()=>e(()=>import(`./bots-Cou7EhVJ.js`).then(e=>e.default),[]),"../../../../docs/player/uk/combat-basics.md":()=>e(()=>import(`./combat-basics-rab2-SWZ.js`).then(e=>e.default),[]),"../../../../docs/player/uk/controls.md":()=>e(()=>import(`./controls-H8mjMJTn.js`).then(e=>e.default),[]),"../../../../docs/player/uk/cosmetics.md":()=>e(()=>import(`./cosmetics-CnfePbG7.js`).then(e=>e.default),[]),"../../../../docs/player/uk/equipment.md":()=>e(()=>import(`./equipment-DLV2fKV5.js`).then(e=>e.default),[]),"../../../../docs/player/uk/getting-started.md":()=>e(()=>import(`./getting-started-VvWcgENB.js`).then(e=>e.default),[]),"../../../../docs/player/uk/glossary.md":()=>e(()=>import(`./glossary-ChFlWBCc.js`).then(e=>e.default),[]),"../../../../docs/player/uk/index.md":()=>e(()=>import(`./uk-MncJfx8o.js`).then(e=>e.default),[]),"../../../../docs/player/uk/modes.md":()=>e(()=>import(`./modes-DvgHFne6.js`).then(e=>e.default),[]),"../../../../docs/player/uk/ranking.md":()=>e(()=>import(`./ranking-k2vv7e_L.js`).then(e=>e.default),[]),"../../../../docs/player/uk/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-HbMzz_cq.js`).then(e=>e.default),[]),"../../../../docs/player/uk/support.md":()=>e(()=>import(`./support-CwKotCDq.js`).then(e=>e.default),[]),"../../../../docs/player/uk/world-elements.md":()=>e(()=>import(`./world-elements-nCGst49f.js`).then(e=>e.default),[]),"../../../../docs/player/vi/bots.md":()=>e(()=>import(`./bots-8u82HphQ.js`).then(e=>e.default),[]),"../../../../docs/player/vi/combat-basics.md":()=>e(()=>import(`./combat-basics-Dyy4o2aS.js`).then(e=>e.default),[]),"../../../../docs/player/vi/controls.md":()=>e(()=>import(`./controls-DrJRWPGn.js`).then(e=>e.default),[]),"../../../../docs/player/vi/cosmetics.md":()=>e(()=>import(`./cosmetics-CZwKNKFf.js`).then(e=>e.default),[]),"../../../../docs/player/vi/equipment.md":()=>e(()=>import(`./equipment-CMk8o_50.js`).then(e=>e.default),[]),"../../../../docs/player/vi/getting-started.md":()=>e(()=>import(`./getting-started-BvdL6Ei8.js`).then(e=>e.default),[]),"../../../../docs/player/vi/glossary.md":()=>e(()=>import(`./glossary-oJ1bPrgV.js`).then(e=>e.default),[]),"../../../../docs/player/vi/index.md":()=>e(()=>import(`./vi-Ba35ySth.js`).then(e=>e.default),[]),"../../../../docs/player/vi/modes.md":()=>e(()=>import(`./modes-zuvx0GUc.js`).then(e=>e.default),[]),"../../../../docs/player/vi/ranking.md":()=>e(()=>import(`./ranking-BoQI3COX.js`).then(e=>e.default),[]),"../../../../docs/player/vi/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-BIq0WeXc.js`).then(e=>e.default),[]),"../../../../docs/player/vi/support.md":()=>e(()=>import(`./support-CQP--1v3.js`).then(e=>e.default),[]),"../../../../docs/player/vi/world-elements.md":()=>e(()=>import(`./world-elements-CgsSnkAm.js`).then(e=>e.default),[]),"../../../../docs/player/zh/bots.md":()=>e(()=>import(`./bots-BgA-8K8T.js`).then(e=>e.default),[]),"../../../../docs/player/zh/combat-basics.md":()=>e(()=>import(`./combat-basics-2wA3QCiK.js`).then(e=>e.default),[]),"../../../../docs/player/zh/controls.md":()=>e(()=>import(`./controls-Z2cApBmP.js`).then(e=>e.default),[]),"../../../../docs/player/zh/cosmetics.md":()=>e(()=>import(`./cosmetics-C0k95W7D.js`).then(e=>e.default),[]),"../../../../docs/player/zh/equipment.md":()=>e(()=>import(`./equipment-DWfTp259.js`).then(e=>e.default),[]),"../../../../docs/player/zh/getting-started.md":()=>e(()=>import(`./getting-started-BNv8qaZd.js`).then(e=>e.default),[]),"../../../../docs/player/zh/glossary.md":()=>e(()=>import(`./glossary-BvwHCHfA.js`).then(e=>e.default),[]),"../../../../docs/player/zh/index.md":()=>e(()=>import(`./zh-B7BTvM-X.js`).then(e=>e.default),[]),"../../../../docs/player/zh/modes.md":()=>e(()=>import(`./modes-BMaIYWRU.js`).then(e=>e.default),[]),"../../../../docs/player/zh/ranking.md":()=>e(()=>import(`./ranking-cH__iA73.js`).then(e=>e.default),[]),"../../../../docs/player/zh/skills-and-builds.md":()=>e(()=>import(`./skills-and-builds-BBjA4s4A.js`).then(e=>e.default),[]),"../../../../docs/player/zh/support.md":()=>e(()=>import(`./support-B0cB7SOK.js`).then(e=>e.default),[]),"../../../../docs/player/zh/world-elements.md":()=>e(()=>import(`./world-elements-DTvLkXNJ.js`).then(e=>e.default),[])}),St=new Map([...Ct(Object.assign({"../../../../docs/player/img/alt-click.png":m,"../../../../docs/player/img/layers-deck.png":h,"../../../../docs/player/img/layers-tunnel.png":ee,"../../../../docs/player/img/team-arena-1.png":te,"../../../../docs/player/img/team-arena-2.png":ne,"../../../../docs/player/img/world-lever-gate.png":re,"../../../../docs/player/img/world-wall-mire.png":ie}))].map(([e,t])=>[`img/${e}`,t]));function Ct(e){return new Map(Object.entries(e).map(([e,t])=>[e.slice(e.lastIndexOf(`/`)+1),t]))}function wt(e){let t=[],n=r=>{for(let i of r)if(i.type===`link`){let n=i,r=n.href,a=e.get(r);r.endsWith(`.md`)&&a!==void 0&&t.push({id:r.slice(0,-3),title:n.text,markdown:a})}else i.type===`list`?n(i.items):`tokens`in i&&Array.isArray(i.tokens)&&n(i.tokens)};for(let t of V.lex(e.get(`index.md`)??``))t.type===`list`&&n([t]);return t}var Tt=wt(bt);async function Et(e,t=xt){let n=Object.entries(t).filter(([t])=>t.split(`/`).at(-2)===e);if(n.length===0)return Tt;let r=await Promise.all(n.map(async([e,t])=>[e.slice(e.lastIndexOf(`/`)+1),await t()]));return wt(new Map(r))}async function Dt(e){let t=await Et(e),n={pages:new Set(t.map(e=>e.id)),images:St,base:`/VibeWars/next/`};return{pages:t,render:e=>Ot(e.markdown,n)}}function Ot(e,t){return Q(V.lex(e),{...t,anchor:kt()})}function kt(){let e=new Map;return t=>{let n=t.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s_-]/gu,``).replace(/\s/g,`-`),r=e.get(n)??0;return e.set(n,r+1),r===0?n:`${n}-${String(r)}`}}function Y(e,t,n={},r){return{kind:`element`,tag:e,attrs:r===void 0?n:{...n,class:r},children:t}}function X(e){return{kind:`text`,text:e}}var At={amp:`&`,lt:`<`,gt:`>`,quot:`"`,apos:`'`,nbsp:`\xA0`};function Z(e){return X(e.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi,(e,t)=>{if(t.startsWith(`#`)){let n=t[1]===`x`||t[1]===`X`,r=Number.parseInt(t.slice(n?2:1),n?16:10);return r>0&&r<=1114111?String.fromCodePoint(r):e}return At[t]??e}))}function Q(e,t){return e.flatMap(e=>jt(e,t))}function jt(e,t){switch(e.type){case`heading`:{let n=e;return[Y([`h1`,`h2`,`h3`,`h4`][Math.min(n.depth,4)-1]??`h4`,$(n.tokens,t,!1),{id:t.anchor(n.text)})]}case`paragraph`:{let n=e;return[zt(n.tokens,t)??Y(`p`,$(n.tokens,t))]}case`list`:{let n=e,r=n.items.map(e=>Y(`li`,Q(e.tokens,t)));return[Y(n.ordered?`ol`:`ul`,r)]}case`table`:{let n=e,r=(e,n)=>Y(`tr`,e.map(e=>Y(n,$(e.tokens,t))));return[Y(`div`,[Y(`table`,[Y(`thead`,[r(n.header,`th`)]),Y(`tbody`,n.rows.map(e=>r(e,`td`)))])],{},`doc-table`)]}case`code`:return[Y(`pre`,[Y(`code`,[X(e.text)])])];case`blockquote`:return[Y(`blockquote`,Q(e.tokens,t))];case`hr`:return[Y(`hr`,[])];case`text`:{let n=e;return n.tokens===void 0?[Z(n.text)]:$(n.tokens,t)}default:return[]}}function $(e,t,n=!0){let r=[];for(let i=0;i<e.length;i+=1){let a=e[i];if(a===void 0)continue;let o=a.type===`image`?Rt(a,t):[],s=e[i+1],c=s?.type===`text`&&/^[ \t]+$/.test(s.raw),l=e[c?i+2:i+1];n&&Lt(o)&&l?.type===`strong`?(r.push(Y(`span`,[...o,...Mt(l,t,n)],{},`doc-chip`)),i+=c?2:1):r.push(...Mt(a,t,n))}return r}function Mt(e,t,n){switch(e.type){case`text`:{let r=e;return r.tokens===void 0?[Z(r.text)]:$(r.tokens,t,n)}case`escape`:return[X(e.text)];case`strong`:return[Y(`strong`,$(e.tokens,t,n))];case`em`:return[Y(`em`,$(e.tokens,t,n))];case`del`:return[Y(`del`,$(e.tokens,t,n))];case`codespan`:return[Y(`code`,[X(e.text)])];case`br`:return[Y(`br`,[])];case`link`:return Pt(e,t);case`image`:return Rt(e,t);default:return[]}}function Nt(e){try{return decodeURIComponent(e)}catch{return e}}function Pt(e,t){let n=$(e.tokens,t),r=e.href.trim(),[,i,a]=/^([a-z0-9-]+)\.md(?:#(.+))?$/.exec(r)??[];return i!==void 0&&t.pages.has(i)?[Y(`a`,n,{href:`#${i}`,"data-page":i,...a===void 0?{}:{"data-anchor":Nt(a)}})]:/^https?:\/\//i.test(r)?[Y(`a`,n,{href:r,target:`_blank`,rel:`noopener noreferrer`})]:n}var Ft=/^(?:\.\.\/){2,3}apps\/web\/public\/icons\/([a-z0-9/._-]+\.svg)$/,It=/^(?:\.\.\/)?(img\/[^/]+)$/;function Lt(e){let[t]=e;return e.length===1&&t?.kind===`element`&&t.attrs.class===`doc-icon`}function Rt(e,t){let n=e.href.trim(),r=e.text.trim(),i=Ft.exec(n)?.[1],a=It.exec(n)?.[1],o=a===void 0?void 0:t.images.get(a);return r===``?[]:i!==void 0&&!i.split(`/`).some(e=>e===`.`||e===`..`)?[Y(`img`,[],{src:`${t.base}icons/${i}`,alt:r,title:r},`doc-icon`)]:o===void 0?[]:[Y(`img`,[],{src:o,alt:r})]}function zt(e,t){let[n,...r]=e.filter(e=>e.type!==`text`||e.raw.trim()!==``);if(n?.type!==`image`||r.length>0)return;let i=Rt(n,t);if(!(i.length===0||Lt(i)))return Y(`figure`,[...i,Y(`figcaption`,[Z(n.text.trim())])],{},`doc-figure`)}export{Dt as playerDocsIn};
//# sourceMappingURL=player-docs-source-DGGviPKq.js.map