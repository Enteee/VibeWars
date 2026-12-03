var e=`# 전투 기초

## 체력과 에너지

**체력** 480, **에너지** 20으로 시작하고, 방어구가 에너지를 더해 줘요. Warrior는
0, Ranger, Assassin, Dervish는 5, 나머지는 모두 10이에요. Staff는 들고 있는 동안
10을 더 줘요. Dervish의 방어구는 체력도 25 더해 줘요. 룬과 사기가 둘 다 바꿔요. 스킬은
에너지를 소모하고, 에너지는 저절로 천천히 차올라요. ![Warrior](../../../apps/web/public/icons/profession/warrior.svg) **Warrior**와 ![Paragon](../../../apps/web/public/icons/profession/paragon.svg) **Paragon**이 가장
느리게, ![Ranger](../../../apps/web/public/icons/profession/ranger.svg) **Ranger**가 조금 더 빠르게, 나머지는 모두 가장 빠르게 회복해요.

바 위의 화살표는 **핍**이에요. 핍 하나하나가 매초 조금씩 차오르거나 빠져나가는
체력이나 에너지예요. ![Bleeding](../../../apps/web/public/icons/status/bleeding.svg) **Bleeding**, ![Burning](../../../apps/web/public/icons/status/burning.svg) **Burning**, ![Poison](../../../apps/web/public/icons/status/poison.svg) **Poison**은 체력을 빼앗고, Regeneration과
치유 주문은 체력을 더해요. 5초 동안 전투에서 벗어나 있으면 체력이 저절로
차오르기 시작하고, 오래 벗어나 있을수록 빨라져요.

체력 바는 에너지 바 왼쪽에 있고, 숫자는 내 바에만 나옵니다. 파티 창과 대상 창의 다른 모든 바는 채움, 안쪽의 직업과 이름, 오른쪽 끝의 표시만 보여 줍니다. 마법 부여 중에는 위쪽 노란 삼각형, 저주 중에는 아래쪽 보라 삼각형, 상태 이상 중에는 아래쪽 갈색 삼각형, 무기 주문 중에는 금색 검입니다.

## 아드레날린

![Warrior](../../../apps/web/public/icons/profession/warrior.svg) **Warrior**, ![Paragon](../../../apps/web/public/icons/profession/paragon.svg) **Paragon** 등은 에너지 대신 **아드레날린**을 소모하는 스킬을 가지고
있어요. 그런 스킬은 각자 따로 충전돼요. 무기 공격을 적중시킬 때마다 각 스킬이
한 칸씩 충전되고, 큰 타격을 받아도 마찬가지예요. 하나를 쓰면 그 스킬은 비고
다른 스킬에서도 한 칸씩 빠져요. 25초 동안 전투에서 벗어나 있으면 모두 비워져요.

## 스킬 사용

스킬은 **시전**하는 데 잠깐 걸릴 수 있고, 다시 쓰려면 **재충전** 시간이
필요해요. 대상이 사거리 밖이면 먼저 대상에게 걸어가요. 이동하거나 Esc를 누르면
시전이 취소돼요. 에너지는 사라지지만 스킬은 재충전되지 않아요. 시전 시간이 있는
스킬을 쓴 뒤에는, ![공격 스킬](../../../apps/web/public/icons/skill-type/attack.svg) **공격 스킬**을 빼고, 아무것도 할 수 없는 짧은 멈춤이 있어요.

다른 스킬을 쓰는 동안이나 그 멈춤 동안 누른 스킬은 **대기**해요. 다음 차례로
나가고, 나갈 때까지 슬롯이 깜박여요. 하나만 대기할 수 있고, 다른 스킬을 누르면
그 스킬로 바뀌어요. 이동, Esc, 차단, 넉다운이 대기를 없애요.

![외침](../../../apps/web/public/icons/skill-type/shout.svg) **외침**과 ![태세](../../../apps/web/public/icons/skill-type/stance.svg) **태세**는 절대 대기하지 않아요. 다른 스킬을 시전하는 중에도, 그 멈춤
중에도, 넉다운 상태에서도 바로 발동해요. 시전은 계속 이어져요. 이렇게 쓸 때는
대상에게 걸어가지 않아요. 사거리 밖이면 거부돼요.

## 차단과 넉다운

**차단**은 적이 시전 중인 스킬을 멈춰요. 적의 에너지는 소모되고 스킬은
재충전돼요. 어떤 차단은 그 스킬을 한동안 잠그기도 해요. 너무 이르거나 너무 늦게
차단하면 아무 일도 일어나지 않아요.

직업마다 스킬을 쓰는 소리가 다릅니다. 대상의 소리에 귀 기울이세요.

대부분의 차단은 휘두르는 중인 일반 공격도 멈춰요. 그 공격은 맞지 않고 휘두르기가
처음부터 다시 시작돼요. 아직 대상에게 걸어가는 중인 적에게는 차단할 것이 없어요.
카드에 "a skill"이나 "a spell"이라고 적힌 차단은 일반 공격을 건드리지 않아요.

Mantra of Concentration 같은 일부 ![태세](../../../apps/web/public/icons/skill-type/stance.svg) **태세**는 나를 노린 차단을 막아요. 넉다운을 막는
태세는 없어요.

**넉다운**되면 잠깐 동안 이동, 공격, 스킬 사용을 할 수 없어요. ![외침](../../../apps/web/public/icons/skill-type/shout.svg) **외침**과 태세는
예외예요. 진행 중이던 시전은 실패해요.

## 상태이상, 저주, 인챈트

**상태이상**은 시간이 다 되거나 제거될 때까지 피해를 줘요.

| 상태이상                                                                                    | 효과                                             |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| ![Bleeding](../../../apps/web/public/icons/status/bleeding.svg) **Bleeding**                | 체력을 빼앗아요                                  |
| ![Burning](../../../apps/web/public/icons/status/burning.svg) **Burning**                   | 체력을 빠르게 빼앗아요                           |
| ![Poison](../../../apps/web/public/icons/status/poison.svg) **Poison**                      | 체력을 빼앗아요                                  |
| ![Disease](../../../apps/web/public/icons/status/disease.svg) **Disease**                   | 체력을 빼앗고, 옆에 있는 같은 종류의 몸에 퍼져요 |
| ![Crippled](../../../apps/web/public/icons/status/crippled.svg) **Crippled**                | 이동 속도가 절반이 돼요                          |
| ![Blind](../../../apps/web/public/icons/status/blind.svg) **Blind**                         | 공격이 대부분 빗나가요                           |
| ![Weakness](../../../apps/web/public/icons/status/weakness.svg) **Weakness**                | 무기 공격이 훨씬 약해져요                        |
| ![Cracked Armor](../../../apps/web/public/icons/status/cracked-armor.svg) **Cracked Armor** | 방어력이 줄어요                                  |
| ![Deep Wound](../../../apps/web/public/icons/status/deep-wound.svg) **Deep Wound**          | 최대 체력이 줄고, 치유 효과가 줄어요             |
| ![Dazed](../../../apps/web/public/icons/status/dazed.svg) **Dazed**                         | 주문 시전이 느려지고, 어떤 공격에도 차단돼요     |

하수인(살점 골렘 제외), 유령, 정령은 출혈, 중독, 질병에 걸리지 않고, 정령은 저주도 받지 않으며 **Burning** 외의 상태 이상도 받지 않아요.

![저주](../../../apps/web/public/icons/skill-type/hex.svg) **저주**는 적이 나에게 걸고, ![인챈트](../../../apps/web/public/icons/skill-type/enchantment.svg) **인챈트**는 나 자신이나 아군이 걸어요. 각각 그에
맞는 종류의 스킬로 제거돼요. 일부 인챈트는 **유지형**이에요. 직접 끝낼 때까지
지속되고, 그동안 에너지 핍 하나를 소모해요. 끝내려면 아이콘을 더블클릭하거나,
아이콘에 포커스를 두고 Enter나 Delete를 누르세요.

몇몇 스킬은 인챈트 중에는 작동하지 않다가, 인챈트가 없어지면 다시 작동해요.
"다음 N번의 공격" 동안 지속되는 스킬은 모든 공격을 세기 때문에, 빗나가거나
막힌 공격도 적중과 똑같이 한 번을 써요.

## 방어력과 피해

![Warrior](../../../apps/web/public/icons/profession/warrior.svg) **Warrior**와 ![Paragon](../../../apps/web/public/icons/profession/paragon.svg) **Paragon**이 방어력이 가장 높고, ![Ranger](../../../apps/web/public/icons/profession/ranger.svg) **Ranger**, ![Assassin](../../../apps/web/public/icons/profession/assassin.svg) **Assassin**, ![Dervish](../../../apps/web/public/icons/profession/dervish.svg) **Dervish**가 그보다
낮고, 주문 시전자가 가장 낮아요. 방어력은 무기, 원소, 혼돈, 암흑 피해를
줄여요. 신성, 그림자, 무속성 피해와 체력 흡수, 생명력 강탈은 방어력을
무시해요. 무기 공격만 치명타가 될 수 있어요. 일부 인챈트는 지닌 사람을 치명타에
면역으로 만들어요.

## 죽음, 부활, 사기

대부분의 모드에서 죽은 사람은 아군이 Resurrection Signet 같은 스킬로
**부활**시킬 때까지 쓰러져 있어요. Resurrection Signet은 누구나 가져갈 수
있어요. 일부 모드는 죽은 사람을 웨이브로, 또는 저절로 되살려요.
[모드](modes.md)를 보세요.

죽어 있는 동안 점수판 아래 줄이 복귀까지 남은 시간을 세거나, 부활을 기다리라고 알려 줘요. 파티 창에는 죽은 아군마다 옆에
같은 카운트가 표시돼요.

죽을 때마다 **사기**가 15%씩 깎이고, 최저 -60%까지 내려가요. 그만큼 최대 체력과
에너지가 줄어요. 팀이 적을 하나 처치할 때마다 2%씩 되찾고, 최대 0까지예요. 길드
대전에서는 깃발대를 차지하면 그 위로, 최대 +10%까지 올라가요.
`;export{e as default};
//# sourceMappingURL=combat-basics-CJ1wuZCB.js.map