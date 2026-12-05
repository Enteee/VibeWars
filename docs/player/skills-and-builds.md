# Skills and builds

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
