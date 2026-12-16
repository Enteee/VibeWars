var e=`# Botlar

**Bot**, oyunun senin yerine oynattığı bir oyuncudur. Kurduğun bir
lobide kimsenin almadığı her yeri botlar oynar; böylece pratik
yapabilir ya da daha az arkadaşla oynayabilirsin.

## Botu kim oynar

Kimse bot eklemez: bir lobi yalnızca insanlarını listeler.
[Takım Lobisi](modes.md#takım-lobisi) bitince her taraf seçtiği Takım
Dizilimini oynar ve onun kimsenin almadığı her karakterini, o
karakterin adı altında bir bot oynar. Kimsenin olmadığı bir taraf,
tamamı botlardan oluşan rastgele hazır bir takım oynar. Takım Lobisi
sırasında ayrılan biri karakterini bir bota bırakır.

Lobide ve Takım Lobisi'nde bir bot herkes gibi görünür. Maçta ad
plakasında, hedef çerçevesinde, grup penceresinde ve maç özetinde
**BOT** etiketi taşır. Telefonda grup penceresi etiketi ve botların
ortak ad başlangıcını göstermez, böylece her bot numarası ve
dizilimiyle okunur.

Botlar tek bir maç için yapılır: maç bitince lobi yine insanlarını
listeler ve sonraki maçın botları baştan yapılır.

## Botlar nasıl dövüşür

Bir bot, diziliminin ona verdiği rolü oynar. Yakın dövüş silahı
kullanan bir bot **ön saf**tır: yaklaşır ve hedefine saldırır. Bir
müttefike yapabileceği iki ya da daha fazla iyileştirmesi veya koruması
olan bir bot **şifacı**dır: en çok yaralanan müttefikin arkasında,
düşmanlardan uzakta durur. İki ya da daha fazla düşman tek bir müttefike
yüklendiğinde şifacı, darbe inmeden önce korumasını o müttefike koyar.
Şifacı en ucuz iyileştirmesi veya koruması için yeterli Enerjiyi elinde
tutar ve bunun altına yalnızca gerçekten tehlikedeki bir müttefik için iner. İki
laneti olan bir bot ucuz lanetini önemli lanetinin üstüne koyar, böylece bir
düşmanın lanet kaldırması önce ucuz olanı alır. Enerji engellemesi olan bir bot,
Warrior'ın değil, düşman şifacının Enerjisini yakar.
Diğer her bot **menzilli**dir: tüm saldırılarının erişebildiği yerde
durur, çok yaklaşan bir düşmanla da yerinde durup dövüşür. Menzilli
botlar ve şifacılar daha az düşmanın erişebileceği yere geçer ve
sütunları siper olarak kullanır. Bir takım, onu bitirmek için erişimdeki
canı %60'ın altına düşen her düşmana yönelir. Tepenin Kralı'nda, takımın
sunağı elinde tutmuyorken, diğer takımın sunaktaki Ghostly Hero'su bundan
bile önce gelir. Yalnızca botlardan oluşan bir takımda, takımının çok
önüne geçen bir bot ilerlemeden önce diğerlerini bekler. Senin
takımındaki botlar ise seninle kalır: ön saf bir adım önünde, menzilliler
yanında, şifacılar arkanda durur ve gittiğin her yere seni izler. Bir
süre boşta durduğunda, yalnızca botlardan oluşan bir takım nasıl oynarsa
öyle oynamaya devam ederler.
Sen aktif olduğun sürece, bir çatışmanın senden uzağa sürüklediği bir bot, ağır yaralı değilse ya da hemen yanında bir düşman yoksa sana geri döner.
Ön saftaki bir bot, takımının şifacısına ya da büyücülerine saldıran bir düşmana döner; kendi hedefini bitirmek üzere değilse.
Alan büyüsü olan bir bot onu üç ya da daha fazla düşmanın bir arada durduğu yere bırakır; takım bir düşmanı bitirmiyor ya da çağrılmış bir hedefi izlemiyorsa.
Sakatlayan ya da yavaşlatan bir becerisi olan bot, onu takımın hedefinden önce yanındaki bir rakibe ya da takımın şifacısına veya büyücülerine dalan bir rakibe kullanır.

Alan becerileri olan bir takıma karşı menzilli botlar ve şifacılar birbirinden uzak durur, böylece tek bir patlama ikisini birden vurmaz. Bunun için siperden asla vazgeçmezler.

Bir düşmanın fazla yaklaştığı uzak menzilli bir bot ya da şifacı, yeterince yakında biri varsa önce en yakın ön saf takım arkadaşına geri çekilir ve orada savaşır. Yavaşlatılmış, örneğin sakatlanmış bir yakın dövüşçü ise yetişemez; bu yüzden ona karşı bot bunun yerine atışlar arasında geri çekilir.

Saldırmayı ya da büyü yapmayı cezalandıran bir lanet altındaki bot, örneğin Empathy veya Backfire, lanet bitene kadar bunu yapmayı bırakır.

Okçular ve mızrakçılar güvenli olduğunda yüksek yeri tutar.
İki rakibin odaklandığı ya da canı yarının altında olup hızla azalan bir bot, en fazla üç saniye onların görüşünden saklanır: bir duvarın arkasına, bir platformun altına ya da yüksek yere.
Yakında düşman yoksa bot, düşmanlara daha kısa bir yol açan kolu çeker. İki bot ayrıca çok daha kısa bir yolu gizleyen bir duvarı silahlarıyla vurarak yıkar.

Hasar veren botlar büyük vuruşlarını, saldırı becerilerini ve hasar
büyülerini bekletir ve hepsini birlikte takımın hedefine ateşler; böylece
hasar, bir şifacının geri alabileceği şekilde damla damla değil, bir
anda iner: en yavaş büyü önce gider, daha hızlısı ne kadar hızlıysa o
kadar sonra. Bu arada savurmaya ve lanetlerini, rahatsızlıklarını
yapmaya devam ederler. Bir bot takım arkadaşlarını en fazla dört saniye
bekler ve canı %30'un altındaki bir düşmanı bitirmek için hiç beklemez.
Hedef Protective Spirit ya da Aegis gibi koruyucu bir tılsımın
altındaysa, Strip Enchantment gibi tılsım sökme becerisi olan bir bot
önce onu söker, diğerleri de vuruşlarını onun için bekletir. Takımda
tılsım sökme yoksa botlar korunan düşmanı bırakır ve tılsım bitene
kadar başka birine yönelir.

Dövüşü kaybeden ağır yaralı bir bot şifacısının arkasına ya da üssüne
çekilir ve canının çoğu geri gelene kadar erişim dışında dinlenir.

Bir bot düşmüş bir müttefiki yalnızca düşmanlar bedenin tepesinde
değilken, yakınında kendi takımından onlarınkinden daha çok kişi
dururken diriltir; yakındaki bir düşman botun kendisini hedef alıyorsa
asla diriltmez.

Botlar kendilerine yöneltilen, Fireball ya da bir saldırı becerisinin
oku gibi beceri atışlarının yaklaşık yarısından yana kaçar; yani durmak
ya da dönmek onlara karşı da sana karşı olduğu gibi işe yarar.

Botlar, dolaşmak çok daha uzun değilse yanan zeminin ve diğer zararlı
alanların çevresinden dolaşır, içinde durdukları alandan da çıkarlar.
Rakibin kuyu, onlara karşı bir koruma ya da fırtına gibi zararlı bir alanından da çıkar ve kenarından savaşırlar.

Kesintisi olan bir bot onu önemli yapımlar için saklar: önce bir
diriliş ya da sunağı ele geçiren bir Ghostly Hero, sonra bir
iyileştirme ya da koruma, elit bir beceri ya da saldırı becerisi veya
hasar büyüsü gibi büyük bir vuruş. Diğer her şeyin ve sıradan bir silah
darbesinin geçmesine izin verir. Bir oyuncu gibi, bu yapımların
yaklaşık dörtte birini kaçırır.

Bir bot, olanlara tepki vermek için insan gibi bir an, saniyenin bir
kesri kadar süre alır; bu yüzden hızlı bir kesinti ya da geç bir kaçış
onu alt edebilir.

Takımında kimse bir hedef bildirmemişse, botlarından biri botlarının
yoğunlaştığı düşmanı tıpkı senin yapacağın gibi bildirir: işareti ve
botun adını görürsün, böylece sen de katılabilirsin. Bir botun
bildirimi yalnızca botların nereye gittiğini gösterir; yine de bir
takım arkadaşını korur ve can çekişen bir düşmanı bitirirler. Senin
bildirdiğin hedef her zaman kazanır: takımdaki her bot senin hedefine
yoğunlaşır, hiçbir bot senin bildirdiğinin yerine geçmez ve botlar
ancak bildirilen hedef öldüğünde ya da gittiğinde yeniden bildirir.

Üç takımlı bir dövüşte botlar aynı anda tek bir düşman takımıyla
dövüşür: onlara saldıran takımla ya da kimse saldırmıyorken erişimdeki
en yaralı takımla. Başka bir takım açıkça daha fazla oyuncuyu üzerlerine
salana kadar o takımda kalırlar ve başka biri onlara saldırırken taze
bir takıma hücum etmezler. Takımlarının bildirdiği bir hedef, hangi
takımda olursa olsun, önce gelir. Yalnızca oyuncular sayılır: bir
takımın yakında duran hayaleti ya da muhafızları botları o takıma
yöneltmez.

## Lonca Savaşı

Lonca Savaşı'nda botlar bayrak ve Lonca Lordu için oynar. Her takımdan,
asla şifacı olmayan bir bot, takımın bayrağını getirir ve direğe diker;
ölürse başka biri devralır. Bayrağı kendin almak üzereyken bot onu sana
bırakır ve sen taşırken seni takip eder. Yakında düşman yokken botlar
düşmanın düşen bayrağını evine gönderir. Takımları iki ya da daha fazla
oyuncu öndeyken veya 20 dakikadan sonra, takımları o Lord'a düşmanın
kendi Lord'larına verdiğinden fazla hasar vermemişse, düşman Lonca
Lordu'na giderler. Senin Lonca Lordu'na saldırıldığında botlar onu
savunmak için geri döner.

## Rastgele Arena

Rastgele Arena'da bot yoktur: her yer gerçek bir oyuncudur ve yeterince
kişi sıraya girene kadar beklersin.
`;export{e as default};
//# sourceMappingURL=bots-DFI2VXKC.js.map