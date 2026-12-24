var e=`# Grunderna i strid

## Hälsa och energi

Du börjar med 480 **Hälsa** och 20 **Energi**, och din rustning lägger till
energi: inget för en Krigare, 5 för en Jägare, en Lönnmördare eller en Dervisch,
10 för alla andra. En stav ger 10 till medan du håller den. En Dervishs rustning ger också 25 Hälsa. Runor och moral
ändrar båda. Förmågor kostar energi, och den kommer tillbaka av sig själv,
långsamt. ![Krigare](../../../apps/web/public/icons/profession/warrior.svg) **Krigare** och ![Paragon](../../../apps/web/public/icons/profession/paragon.svg) **Paragon** återfår den långsammast, ![Jägare](../../../apps/web/public/icons/profession/ranger.svg) **Jägare** lite
snabbare, alla andra snabbast.

Pilarna på dina mätare är **pips**: varje pip är hälsa eller energi som
kommer tillbaka, eller rinner bort, lite varje sekund. ![Blödning](../../../apps/web/public/icons/status/bleeding.svg) **Blödning**, ![Brännskada](../../../apps/web/public/icons/status/burning.svg) **Brännskada**
och ![Gift](../../../apps/web/public/icons/status/poison.svg) **Gift** tömmer hälsa; Återväxt och helande besvärjelser fyller på
den. Är du utanför striden i 5 sekunder börjar din hälsa komma tillbaka
av sig själv, snabbare ju längre du håller dig utanför.

Din Hälsomätare sitter till vänster om din Energimätare, och bara dina visar siffror. Varje annan mätare, i gruppfönstret och målramen, visar bara fyllningen, yrke och namn inuti och märken i högra änden: en gul triangel uppåt vid förtrollning, en lila triangel nedåt vid förbannelse, en brun triangel nedåt vid ett tillstånd och ett guldsvärd vid en vapenbesvärjelse.

## Adrenalin

![Krigare](../../../apps/web/public/icons/profession/warrior.svg) **Krigare**, ![Paragon](../../../apps/web/public/icons/profession/paragon.svg) **Paragon** och andra har förmågor som kostar **adrenalin** i
stället för energi. Varje sådan förmåga laddas för sig: varje vapenträff
du landar ger var och en av dem ett slag, och det gör också en stor träff
du tar. Att använda en tömmer den och tar ett slag från de andra. Är du
utanför striden i 25 sekunder töms alla.

## Använda en förmåga

En förmåga kan ta en stund att **kasta**, och behöver sedan tid för
**återladdning** innan du kan använda den igen. Om ditt mål är utom
räckhåll går du först fram till det. Att röra dig, eller Esc, avbryter en
kastning: energin är borta, men förmågan återladdas inte. Efter varje
förmåga med kasttid, utom en ![Attackförmåga](../../../apps/web/public/icons/skill-type/attack.svg) **attackförmåga**, kommer en kort paus då du
inte kan agera.

En förmåga du trycker på medan du använder en annan, eller under den
pausen, **köas**: den går härnäst, och dess plats pulserar tills den gör
det. Bara en väntar; trycker du på en annan ersätter den. Att röra dig,
Esc, ett avbrott eller att bli nedslagen släpper den.

![Rop](../../../apps/web/public/icons/skill-type/shout.svg) **Rop** och ![Ställning](../../../apps/web/public/icons/skill-type/stance.svg) **ställningar** köas aldrig: de utlöses direkt, även medan du
kastar en annan förmåga, under den pausen, eller när du är nedslagen.
Kastningen fortsätter. Använda så går du inte fram till målet: utom
räckhåll nekas de.

## Avbrott och nedslagning

Ett **avbrott** stoppar en fiendes förmåga medan hen kastar den. Fiendens
energi är förbrukad och förmågan återladdas; vissa avbrott låser dessutom
förmågan en stund. Avbryter du för tidigt eller för sent händer ingenting.

Varje yrke har sitt eget ljud när det använder en färdighet; lyssna efter ditt måls.
Blockeringar, nedslagningar, åkommor och misslyckade besvärjelser har också
var sitt eget ljud.

De flesta avbrott stoppar också en vanlig attack mitt i svingen: det
slaget landar aldrig och svingen börjar om. En fiende som fortfarande går
fram mot sitt mål har inget att avbryta. Ett avbrott vars kort säger "en
förmåga" eller "en besvärjelse" lämnar en vanlig attack i fred.

Vissa ![Ställning](../../../apps/web/public/icons/skill-type/stance.svg) **ställningar**, som Mantra of Concentration, stoppar ett avbrott som
riktas mot dig. Ingen av dem stoppar en nedslagning.

**Nedslagen** kan du inte röra dig, attackera eller använda en förmåga en
stund, utom ett ![Rop](../../../apps/web/public/icons/skill-type/shout.svg) **rop**, en ställning eller en annan förmåga utan kasttid, och en pågående kastning misslyckas.

## Åkommor, förbannelser och förtrollningar

**Åkommor** skadar dig tills de tar slut eller tas bort:

| Åkomma                                                                                              | Vad den gör                                                 |
| --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| ![Blödning](../../../apps/web/public/icons/status/bleeding.svg) **Blödning**                        | tömmer hälsa                                                |
| ![Brännskada](../../../apps/web/public/icons/status/burning.svg) **Brännskada**                     | tömmer hälsa snabbt                                         |
| ![Gift](../../../apps/web/public/icons/status/poison.svg) **Gift**                                  | tömmer hälsa                                                |
| ![Sjukdom](../../../apps/web/public/icons/status/disease.svg) **Sjukdom**                           | tömmer hälsa, och sprids till samma sorts kropp bredvid dig |
| ![Lamslagen](../../../apps/web/public/icons/status/crippled.svg) **Lamslagen**                      | du rör dig med halv fart                                    |
| ![Blind](../../../apps/web/public/icons/status/blind.svg) **Blind**                                 | de flesta av dina attacker missar                           |
| ![Svaghet](../../../apps/web/public/icons/status/weakness.svg) **Svaghet**                          | ditt vapen slår mycket svagare                              |
| ![Sprucken rustning](../../../apps/web/public/icons/status/cracked-armor.svg) **Sprucken rustning** | mindre rustning                                             |
| ![Djupt sår](../../../apps/web/public/icons/status/deep-wound.svg) **Djupt sår**                    | lägre maximal hälsa, och helande fungerar sämre             |
| ![Omtöcknad](../../../apps/web/public/icons/status/dazed.svg) **Omtöcknad**                         | besvärjelser kastas långsamt; varje attack avbryter dem     |

Tjänare (utom Köttgolemen), gastar och andar blöder inte, blir inte förgiftade eller sjuka, och andar tar ingen förbannelse och inget tillstånd utom **Brännskada**.

![Förbannelse](../../../apps/web/public/icons/skill-type/hex.svg) **Förbannelser** kastas på dig av fiender; ![Förtrollning](../../../apps/web/public/icons/skill-type/enchantment.svg) **förtrollningar** av dig själv
eller dina allierade. Var och en tas bort av sin egen sorts förmåga. Vissa
förtrollningar är **underhållna**: de varar tills du avslutar dem och
kostar en energipip medan de pågår. Dubbelklicka på ikonen, eller fokusera
den och tryck på Enter eller Delete, för att avsluta en.

Några förmågor slutar fungera medan du är förtrollad, och börjar igen när
du inte längre är det. En förmåga som varar för dina "nästa N attacker"
räknar varje attack, så en miss eller en blockering förbrukar en lika
säkert som en träff.

## Rustning och skada

![Krigare](../../../apps/web/public/icons/profession/warrior.svg) **Krigare** och ![Paragon](../../../apps/web/public/icons/profession/paragon.svg) **Paragon** bär mest rustning; ![Jägare](../../../apps/web/public/icons/profession/ranger.svg) **Jägare**, ![Lönnmördare](../../../apps/web/public/icons/profession/assassin.svg) **Lönnmördare** och ![Dervisch](../../../apps/web/public/icons/profession/dervish.svg) **Dervisch**
mindre; besvärjare minst. Rustning minskar vapen-, element-, kaos- och
mörkerskada. Helig skada, skuggskada och typlös skada, hälsotömning och
livsstöld bryr sig inte om den. Bara vapenträffar kan vara kritiska.
Vissa förtrollningar gör sin bärare immun mot kritiska träffar.

## Död, återupplivning och moral

I de flesta lägen ligger de döda kvar tills en allierad **återupplivar**
dem med en förmåga, som Resurrection Signet, som vem som helst kan ta.
Vissa lägen tar tillbaka de döda i vågor, eller av sig själva; se
[Lägen](modes.md).

Medan du är död räknar en rad under resultattavlan ned tills du är
tillbaka, eller säger åt dig att vänta på att bli återupplivad.
Gruppfönstret visar nedräkningen bredvid varje död allierad.
Dina förmågor fortsätter att återladdas medan du är död.

Varje död kostar dig 15 % **moral**, ned till -60 %: din maximala hälsa
och energi krymper med den. Varje fiende ditt lag dödar vinner tillbaka
2 % av den, upp till 0. I en gillestrid lyfter innehavet av flaggstället
den över det, upp till +10 %.
`;export{e as default};
//# sourceMappingURL=combat-basics-D8ktFt_6.js.map