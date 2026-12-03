var e=`# 战斗基础

## 生命和能量

你一开始有 480 **生命** 和 20 **能量**，护甲会增加能量：Warrior 不加，Ranger、Assassin 或 Dervish 加 5，其他所有人加 10。手持法杖时再加 10。Dervish 的护甲还会增加 25 生命。符文和士气会改变这两者。技能消耗能量，而能量会自行缓慢恢复。![Warrior](../../../apps/web/public/icons/profession/warrior.svg) **Warrior** 和 ![Paragon](../../../apps/web/public/icons/profession/paragon.svg) **Paragon** 恢复得最慢，![Ranger](../../../apps/web/public/icons/profession/ranger.svg) **Ranger** 稍快，其他所有人最快。

你的条上的箭头是 **pip**：每一个都代表生命或能量每秒一点一点地恢复或流失。![Bleeding](../../../apps/web/public/icons/status/bleeding.svg) **Bleeding**、![Burning](../../../apps/web/public/icons/status/burning.svg) **Burning** 和 ![Poison](../../../apps/web/public/icons/status/poison.svg) **Poison** 会使生命流失；Regeneration 和治疗法术会增加生命。脱离战斗 5 秒后，你的生命会开始自行恢复，脱离战斗越久恢复越快。

你的生命条在能量条左边，只有你的条显示数字。队伍窗口和目标框里的其他条只显示填充、条内的职业和名字，以及右端的标记：受附魔时是向上的黄色三角，受诅咒时是向下的紫色三角，受状态影响时是向下的棕色三角，受武器法术时是金色的剑。

## 肾上腺素

![Warrior](../../../apps/web/public/icons/profession/warrior.svg) **Warrior**、![Paragon](../../../apps/web/public/icons/profession/paragon.svg) **Paragon** 和其他职业有一些消耗 **肾上腺素** 而非能量的技能。每个这样的技能都独立充能：你每命中一次武器攻击，就会给它们每一个增加一格，受到一次重击也是如此。使用其中一个会将其清空，并从其他技能各扣除一格。脱离战斗 25 秒后，它们都会清空。

## 使用技能

技能可能需要片刻来 **施放**，然后需要时间 **冷却**，才能再次使用。如果你的目标超出射程，你会先走向它。移动或按 Esc 会取消施放：能量已经消耗，但技能不会进入冷却。在任何有施放时间的技能之后（![攻击技能](../../../apps/web/public/icons/skill-type/attack.svg) **攻击技能** 除外），会有一个短暂的停顿，在此期间你无法行动。

在使用另一个技能时或在该停顿中按下的技能会被 **排入队列**：它会接着施放，在此之前它的栏位会闪烁。只有一个技能可以等待；按下另一个会替换它。移动、Esc、打断或击倒会丢弃它。

![呐喊](../../../apps/web/public/icons/skill-type/shout.svg) **呐喊** 和 ![架势](../../../apps/web/public/icons/skill-type/stance.svg) **架势** 从不排队：它们会立即生效，即使你正在施放另一个技能、处于那个停顿中或被击倒时也是如此。施放会继续进行。以这种方式使用时，它们不会让你走过去：超出射程时会被拒绝。

## 打断和击倒

**打断** 会在敌人施放技能时阻止它。他们的能量已经消耗，技能进入冷却；有些打断还会将该技能锁定一段时间。打断得太早或太晚都不会有任何效果。

每个职业使用技能的声音都不同；留意你目标的声音。

大多数打断也会在挥击中途阻止普通攻击：那一击不会命中，挥击重新开始。仍在走向目标的敌人没有可打断的东西。卡片上写着"技能"或"法术"的打断不会影响普通攻击。

有些 ![架势](../../../apps/web/public/icons/skill-type/stance.svg) **架势**，例如 Mantra of Concentration，可以阻止针对你的打断。它们都无法阻止击倒。

**被击倒** 时，你会有片刻无法移动、攻击或使用技能，![呐喊](../../../apps/web/public/icons/skill-type/shout.svg) **呐喊** 和架势除外，而正在进行的施放会失败。

## 异常状态、咒术和附魔

**异常状态** 会伤害你，直到它们结束或被移除：

| 异常状态                                                                                    | 效果                                 |
| ------------------------------------------------------------------------------------------- | ------------------------------------ |
| ![Bleeding](../../../apps/web/public/icons/status/bleeding.svg) **Bleeding**                | 使生命流失                           |
| ![Burning](../../../apps/web/public/icons/status/burning.svg) **Burning**                   | 使生命快速流失                       |
| ![Poison](../../../apps/web/public/icons/status/poison.svg) **Poison**                      | 使生命流失                           |
| ![Disease](../../../apps/web/public/icons/status/disease.svg) **Disease**                   | 使生命流失，并传染给你身边同类的身体 |
| ![Crippled](../../../apps/web/public/icons/status/crippled.svg) **Crippled**                | 你以一半速度移动                     |
| ![Blind](../../../apps/web/public/icons/status/blind.svg) **Blind**                         | 你的大多数攻击会落空                 |
| ![Weakness](../../../apps/web/public/icons/status/weakness.svg) **Weakness**                | 你的武器攻击弱得多                   |
| ![Cracked Armor](../../../apps/web/public/icons/status/cracked-armor.svg) **Cracked Armor** | 护甲降低                             |
| ![Deep Wound](../../../apps/web/public/icons/status/deep-wound.svg) **Deep Wound**          | 最大生命降低，治疗效果减弱           |
| ![Dazed](../../../apps/web/public/icons/status/dazed.svg) **Dazed**                         | 法术施放缓慢；任何攻击都会打断它们   |

仆从（血肉魔像除外）、幽灵和灵魂不会流血、中毒或染病，灵魂也不受任何咒术，除 **Burning** 外不受任何状态。

![咒术](../../../apps/web/public/icons/skill-type/hex.svg) **咒术** 由敌人施加在你身上；![附魔](../../../apps/web/public/icons/skill-type/enchantment.svg) **附魔** 由你自己或你的队友施加。每一种都由其对应类型的技能移除。有些附魔是 **维持** 的：它们会一直持续到你结束它们，持续期间消耗一个能量 pip。双击其图标，或将焦点移到图标上并按 Enter 或 Delete，即可结束。

少数技能在你受到附魔时会停止生效，在你不再受附魔时恢复。持续"接下来 N 次攻击"的技能会计算每一次攻击，所以未命中或被格挡和命中一样会消耗一次。

## 护甲和伤害

![Warrior](../../../apps/web/public/icons/profession/warrior.svg) **Warrior** 和 ![Paragon](../../../apps/web/public/icons/profession/paragon.svg) **Paragon** 穿着最多的护甲；![Ranger](../../../apps/web/public/icons/profession/ranger.svg) **Ranger**、![Assassin](../../../apps/web/public/icons/profession/assassin.svg) **Assassin** 和 ![Dervish](../../../apps/web/public/icons/profession/dervish.svg) **Dervish** 较少；施法者最少。护甲会减少武器、元素、混沌和黑暗伤害。神圣、暗影和无类型伤害、生命流失以及生命窃取会无视护甲。只有武器攻击可以暴击。有些附魔会使其持有者免疫暴击。

## 死亡、复活和士气

在大多数模式中，死者会一直倒地，直到队友用技能 **复活** 他们，例如任何人都能携带的 Resurrection Signet。有些模式会让死者分批复活，或自行复活；参见[模式](modes.md)。

阵亡时，记分板下方的一行会倒数到你复活，或提示你等待复活。队伍窗口会在每位阵亡队友旁显示同样的倒数。

每次死亡会让你损失 15% **士气**，最低到 -60%：你的最大生命和能量会随之降低。你的队伍每击杀一个敌人，就会恢复 2%，最高到 0。在公会战中，占据旗台可以将其提升到 0 以上，最高 +10%。
`;export{e as default};
//# sourceMappingURL=combat-basics-Bbqa-GjZ.js.map