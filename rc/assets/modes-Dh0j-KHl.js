var e=`# Modlar

Her harita tek bir mod oynatır. Modlar, ana ekranın solundaki şeridin
girdileridir. Bir haritanın modunu kimse seçmez, ama lobiyi kurduğun
şerit girdisi, lobisinin haritalarının hangi modları oynatacağını
seçer: ![Takım Arenası](../../../apps/web/public/icons/mode/team-arena.svg) **Takım Arenası** İmha, Leş Sayısı ve Rahip İmhası;
![Kahramanların Yükselişi](../../../apps/web/public/icons/mode/heroes-ascent.svg) **Kahramanların Yükselişi** Kalıntı Koşusu, Tepenin Kralı ve Nokta Ele
Geçirme; ![GvG](../../../apps/web/public/icons/mode/gvg.svg) **GvG** ise Lonca Savaşı. ![Özel Oyun](../../../apps/web/public/icons/mode/hosted-game.svg) **Özel Oyun** her haritayı sunar.
![Rastgele Arena](../../../apps/web/public/icons/mode/random-arena.svg) **Rastgele Arena** senin için bir harita ve onunla birlikte modu seçer,
ama asla Lonca Savaşı, Kalıntı Koşusu, Tepenin Kralı ya da Nokta Ele
Geçirme seçmez. Takım Arenası her maç için haritalarından birini çeker,
Kahramanların Yükselişi ilk haritasında başlar ve kurucunun seçmesine
yalnızca Özel Oyun izin verir; kurucu, takımların üstündeki Harita listesinden seçer. Başka hiçbir modun ekranı sıradaki haritayı
söylemez: maç, yüklenirken onu gösterir.

Katı ağların arkasındaki iki oyuncu bir kuyrukta birbiriyle eşleşemez, bu yüzden kuyruk yalnızca seninle eşleşebilecek oyuncuları sayar ve bunu söyler. **Ayarlar → relay (TURN)** altındaki bir relay yardımcı olur.

Her harita belirli takım boyutları için yapılmıştır ve bir mod
yalnızca kendi boyutu için yapılmış bir haritayı oynatır: bir 8v8 asla
1v1 için yapılmış bir arenaya tıkışmaz. Şeridin **Takım boyutu**
yalnızca gösterilen modun oynadığı boyutlar arasında geçiş yapar.

| Mod                     | Takım boyutları | Harita                                     |
| ----------------------- | --------------- | ------------------------------------------ |
| Rastgele Arena          | 1v1, 2v2, 4v4   | senin için çekilir, o boyut için yapılmış  |
| Takım Arenası           | 2v2, 4v4, 8v8   | her maç için çekilir, boyuta göre yapılmış |
| Kahramanların Yükselişi | 8v8             | sırayla haritaları, Salon'a kadar          |
| GvG                     | 8v8             | Guild Hall Isle                            |
| Özel Oyun               | hepsi           | kurucu boyuta göre yapılmış birini seçer   |

Lonca Savaşı, Kalıntı Koşusu, Tepenin Kralı ya da Nokta Ele Geçirme'de,
ekran dışındaki ya da HUD'ın altındaki bir hedef, ekranın kenarında
çerçeveli bir ok alır: direk ya da bir tapınak sahibinin renginde,
kimsenin değilse gri, sunak ise altın renginde. Bir oyuncunun dolu oku
onun üstüne çizilir.

Sahada her hedef durumunu gösterir. Bayrak, takımının renginde ve
üstünde takımının şekli olan bir sancaktır; kalıntı, mücevheri
taşıyanının renginde yanan, üstünde o takımın şekli olan taştan bir
küptür. Taşıyanın altında takımının renginde bir halka vardır, düşmüş bir
bayrak ya da kalıntı ise atan bir halkanın içinde yan yatar. Bayrak
Direği boşken gri taştır; tutulduğunda yuvaları tutanın renginde parlar
ve çevresindeki bir yay saat yönünde 2 dakikalık artışa doğru dolar.
Sunağın tepesi kimse tutmuyorken gridir, tutulduğunda tutanın renginde
parlar ve önünde tutanın şekli olur. Bir takımın diriliş tapınağı o
takımın renginde ve şeklinde parlar. Yayı dolduğunda direkten, tutanı
değiştiğinde sunaktan ve ölülerini geri getirdiğinde bir tapınaktan bir
halka parlayarak yayılır. Sisteminde azaltılmış hareket açıksa hiçbir şey
sallanmaz, nefes almaz ya da yanıp sönmez.

Bir maç, her takım kendi başlangıç alanında bir arada tutularak açılır: bu alanın içinde istediğin yere yürüyebilir ve her beceriyi kullanabilirsin, o yüzden kapılar açılmadan önce tılsımlarını, duruşlarını, ruhlarını ya da korumalarını hazırla; öteki takım uzakta, kendi başlangıç alanında tutulur. Beklerken Enerji ve Can yenilenir, botlar da hazırlanır. Takımının başlangıç alanının çevresindeki parıldayan bir duvar, ne kadar uzağa gidebileceğini gösterir. Üstteki bir satır maçı yüklemiş oyuncuları sayar. Herkes yükleyince 10 saniye geri sayar ve maç başlar, saati de onunla. 20 saniye sonra hâlâ yüklememiş bir oyuncu beklenmez: geri sayım onsuz başlar ve o yine de sonradan katılabilir.

## İmha

**Tüm düşmanları yen.** Ölüler bir müttefik onları diriltene kadar
yerde kalır ve her ölüm moral kaybettirir. Kazanmak için diğer takımı
sil süpür. 8 dakika sonra en çok morali kalan takım kazanır.

Canyon, Crossroads ve Long Hall bunu oynatır, ayrıca aşağı yukarı Canyon
büyüklüğünde iki küçük arena: **Sandstone Steps** (1v1, 2600x1940), çökük bir
kuyu avlusu, sokaklarının üstünde damları ve altlarında kolla açılan bir alt
geçidi olan basamaklı bir çöl kasabası; ve **Frozen Crossing** (2v2, 2600x1940),
iki yüksek kıyı arasında, basamak taşlarıyla ya da orta tahtasını bir kolun
kaldırdığı bir kütük köprüyle geçilen donmuş bir nehir. Daha büyük takımlar
için: **Ashen Courtyard** (4v4, 5120x3840), yukarıda sur yolları ve kuleler,
aşağıda çökük bir kuyu avlusu bulunan, kapı kulesinin parmaklıklı kapısı
surlardan işletilen yanık, duvarlı bir avlu; ve **Moss Vale** (8v8, 5000x2600),
derin bir değirmen arkıyla ikiye bölünmüş, yalnızca asma köprüden, değirmenden
ve onun altındaki alt geçitten geçilebilen basamaklı bir vadi. **Canthan Terraces** (1v1, 2400x2100)
küçük ama diktir:
bir yamaçtan yıkık bir pagodaya basamak basamak yükselen pirinç tarlaları ve altlarında, bir
savak kolunun merkeze üçüncü bir yol olarak açtığı su basmış bir menfez. **Sunken Bastion** (2v2,
2700x1900) küçük ama yüksektir: hendeği avluyu
ikiye bölen, yarı su basmış bir hisar. Hendeğin karşısına, her iki
kıyıdaki bir kolla çalışan asma köprüden, kuzey sur boyunca uzanan
seğirdim yolundan ya da altındaki su basmış mahzenden geçilir.
Ve daha büyük takımlar için: **Shiverpeak Pass** (4v4, 5100x3450), derin
bir yarıkla ikiye bölünmüş karlı bir dağ geçidi; yarık, her iki çıkıntıdaki
bir kolla çekilen, iki kayalık çıkıntı arasındaki bir halat köprüden,
altındaki bir mağaradan ya da oradaki buz duvarı kırıldıktan sonra
ucunun çevresinden aşılır; ve **Elonian Plateau** (8v8, 5520x3360), kuru
bir kanyon yatağının çevresinde dört masa dağı olan bir çöl platosu: zamanlı
asansörler üçüne çıkar, doğal bir kemer kuzeydeki ikisini birleştirir ve
ortadaki sırtın altından, kapısını tepedeki bir kolun açtığı bir geçit
uzanır.

## Leş Sayısı

**3 dakikada en çok leş.** Ölüler 8 saniye sonra doğma noktalarında
geri gelir ve ölmek moral kaybettirmez. 15 leşe ilk ulaşan takım hemen
kazanır. Süre dolunca daha çok leş kazanır; eşit leşte ani ölüme
gidilir: süre yoktur ve sonraki leş kazanır.

Ember Pits bunu oynatır: her takım boyutu için, taş köprülerle geçilen lav
derecikleri, bir lav tüneli, bir bazalt sütuna çıkan kollu asansör ve buhar bacaları.

## Rahip İmhası

**Tüm düşmanları ve rahiplerini yen.** Her takımın doğma noktasının
arkasında bir tapınakta bir Rahibi vardır. Asla hareket etmez ya da
saldırmaz, ama yanındaki herkesi, düşmanları da, iyileştirir. Her 2
dakikada bir, rahibi yaşayan bir takım ölülerini tapınakta tam Can ve
Enerjiyle geri alır. Önce rahibi öldürürsen diğer takım yerde kalır.

Bir takım, tüm oyuncuları ve rahibi ölünce kaybeder. 12 dakika sonra en
çok moral kazanır.

Jungle Ruins (2v2'den 8v8'e, 5400x2800) bunu oynatır: bir orman
nehriyle bölünmüş, bitkilerle kaplı tapınak kalıntıları. Bir sığlıktan
yürüyerek karşıya geç, kütük köprüden yürü, ortadaki basamaklı piramide
tırman ya da bir avludaki kol kapılarını açınca altındaki gizli geçidi
kullan; sarmaşık duvarlar kesilip yıkılabilir.

## Lonca Savaşı

**Düşman Lonca Lordu'nu öldür**, 8'e karşı 8. Her üs iki kapılı bir
duvarın arkasındadır; Lonca Lordu lord odasının arkasında durur ve
gördüğü her düşmanı yayla vurur. Her üssü muhafızlar tutar: lordun
yanında Şövalyeler ve bir Koruma, lord odasının arkasında bir Okçu, her
kapıda bir Piyade ve bir Okçu. Görev yerlerinin yakınındaki düşmanlarla
dövüşür ve oraya geri yürürler. Koruma yaşadığı sürece lordu %20 daha
az hasar alır, bu yüzden önce onu öldür. Her 2 dakikada bir her takımın
tapınağı ölülerini geri getirir.

Her takımın üssünde bir **bayrak** vardır ve **Bayrak Direği**
merkezdedir. Bayrağını hedef al ve almak için **Space**'e bas; onu
direğe taşı, direği hedef al ve dikmek için **Space**'e bas. Bayrak
taşıyan dörtte bir daha yavaş yürür ve saldıramaz ya da saldırı
becerisi kullanamaz. Kendi takımının içinden geçer, ama bir düşman
yine de onu durdurur. Öldüğünde, silah değiştirdiğinde ya da Can
çubuğunun üstündeki **Bayrağı bırak**'a bastığında bayrağı düşürür ve
bayrak biri ona ulaşana kadar düştüğü yerde kalır. Takımın onu oradan
alır. Ona ulaşan bir düşman onu üssüne geri gönderir.
Seninkini direğe dikmek, oradaki düşman bayrağını üssüne geri
gönderir. Bayrağın direği tuttuğu her 2 dakikada takımın %10 moral
kazanır.

Lonca Lordu ölen takım hemen kaybeder; tüm oyuncuları en düşük moralde
ölü olan takım da öyle. 28 dakika sonra düşman Lonca Lordu'na en çok
hasarı veren takım kazanır; orada eşitlik iki taraf için de yenilgidir,
çünkü beraberlik yoktur.

Skor tablosu her Lonca Lordu'nun canını, seninki önce, ve saati
gösterir. Altında bir satır bayrak taşıyan
kişinin adını verir. Bir artış "Moral Artışı! +%10" ya da "Düşmana Moral
Artışı" olarak belirir. Pusulada ♛ her Lonca Lordu'nu, ⚑ her bayrağı, ◎
da direği işaretler.

Guild Hall Isle (8v8, 6000x2600) bunu oynatır: denizde bir ada. Her Guild Lord bir surun ardında, bir salonun tepesinde durur; dışarı kapı kulesinden, surun üstünden ya da bir iskele boyunca çıkılır. Kapı kulesinin kapısı, düşmanın surundaki bir kolla açılır. Bayrak sehpası ortadaki bir kürsünün üstündedir.

## Kalıntı Koşusu

**Kalıntını sunağa taşı.** Her takımın üssünde bir **kalıntı** vardır
ve **sunak** merkezdedir; iki üsten de, kuzey ya da güney yolundan, aynı
uzaklıkta; sunak pusulada ◆ olarak görünür. Kalıntını hedef al ve almak
için **Space**'e bas. Onu sunağa taşı, hemen bir puan alırsın ve kalıntı
üssüne geri döner. Her puan, seninki için yükselen, onlarınki için
alçalan bir fanfarla duyurulur. Kalıntı taşıyan dörtte bir daha yavaş
yürür ve saldıramaz ya da saldırı becerisi kullanamaz. Kendi takımının
içinden geçer, ama bir düşman yine de onu durdurur. Öldüğünde ya da Can
çubuğunun üstündeki **Kalıntıyı bırak**'a bastığında kalıntıyı düşürür
ve kalıntı biri ona ulaşana kadar düştüğü yerde kalır. Takımın onu
oradan alır. Ona ulaşan bir düşman onu üssüne geri gönderir.
Düşmanın üssündeki kalıntısına dokunmak sana düşmez.

Ölüler bir müttefik onları diriltene kadar yerde kalır ve her ölüm
moral kaybettirir. Hemen kazanmak için diğer takımı sil süpür. 8 dakika
sonra daha çok puanı olan takım kazanır; eşit puan beraberliktir.
Leşler puan getirmez.

Skor tablosu puanları, seninki önce, ve saati gösterir. Altında her
kalıntı için bir satır onun nerede olduğunu söyler: taşıyanın üstündeyse
\`✦ Ad\`, yerdeyse \`✦ yerde\`, üsteyse \`✦ üste\`.

Kalıntıyı botlar da taşır: sen almak üzere değilsen, kalıntına en yakın
olan onu getirir. Dövüş dışındaki bir bot önce gider; hepsi dövüşteyse
en yakını onu kalıntı için bırakır, böylece sunaktaki bir çıkmaz puan
almayı asla durdurmaz. Bir şifacı ya da ağır yaralı bir bot yalnızca
başka kimse gidemiyorsa gider, bir dövüşten de asla. Düşmüş bir düşman
kalıntısına en yakın olan onu üssüne geri gönderir, diğerleri sunağın
yanında bekler. Kalıntını taşıyan bir bot onu doğruca sunağa götürür;
diğerleri kalıntıyı yalnızca büyü menziline giren bir düşmanla dövüşmek
için bırakır.

Broken Tower bunu oynatır (4v4 ve 8v8, 5400x2800): yaylalarda bir tepenin üstünde yıkılmış bir kule. Moloz teraslarının merdivenlerinden kule kütüğünün üstündeki sunağa çık ya da terastaki bir kol kapılarını açınca tepenin altındaki mahzenden geç; moloz duvarlar kırılabilir. Her moloz duvarın yanında, biri basınç plakasının üstünde durduğu sürece açık kalan bir demir parmaklık var.

### Cinder Sanctum

Kahramanların Yükselişi'nin Kalıntı Koşusu burada tersine oynanır. Her
üs takımının kalıntısını ve Hayalet Kahramanını tutar, sunak yoktur. Bir
puan için **düşmanın kalıntısını üssünden al ve kendi Hayalet
Kahramanına getir**. Hayalet canlı olmalıdır ve görev yerinde kalır.
Kendi kalıntını taşıyamazsın: düştüğü yerden almak onu üssüne geri
gönderir. **3 puan öne geçen** takım **hemen kazanır**. 8 dakikada en
çok puan kazanır, eşitlikte ise son puanı alan takım kazanır. Her üs
ölülerini ve hayaletini her 2 dakikada bir diriltir. Botlar düşmanın
kalıntısına birlikte gider ve onu eve getirir.

Cinder Sanctum (8v8, 5600x2800) bunu oynatır: iki lav nehri arasında, bir yanardağın yamacında bir tapınak. Bir köprüden ya da set yolundan geçerek avlusundaki mabede ulaş; avludaki bir kol mabedin altındaki gizli geçidi açar, kül duvarlar da kırılabilir. Lav yakar.

## Tepenin Kralı

**Hayalet Kahramanını sunağa götür ve orayı tut.** Her takımın üssünde
bir **Hayalet Kahraman** vardır: baltayla dövüşen ve kimsenin oynamadığı
bir hayalet. **Sunak** merkezdedir, iki üsten de aynı yürüme
mesafesinde. **Threefold Keep**'te üç takım (üçüncüsü boşta değilse iki)
duvarlı bir kalenin kulesinde onun için dövüşür.
Takım başına en fazla 12 puan; her düşman -%60 moraldeyse hemen
kazanırsın. Kahramanların Yükselişi'ni bitiren harita
**Kahramanlar Salonu** (8v8, 5000x4400), üç takım için altın bir salondur:
sunak, altı merdivenli, sütunlu bir kürsünün üstünde durur; kürsü, her iki
üs arasına bir galeri uzanan bir kaidenin üstündedir ve her üsten zeminin
altından kaideye çıkan bir mahzen geçer. Mahzen kapıları kapalı başlar ve
herhangi bir takımın kolu üçünü birden açar. Hayaletini **sağ tıkla** hedef al ve seni izlemesini söylemek
için **Space**'e bas: seninle yürür ve senin dövüştüğünle dövüşür. Ona
tekrar Space'e basarsan durduğu yerde kalır ve yaklaşan her düşmanla
dövüşür. Ölür ya da ayrılırsan yerinde kalır. Hayaletin hedefliyken
çerçevesi kimi izlediğini ya da beklediğini söyler. Hayalet Kahramanının
kimi izlediği her değiştiğinde bir bildirim bunu söyler ve başının
üstündeki adı liderini gösterir.

Hayaletinin 640 Can'ı vardır ve izlerken de beklerken de baltasını
**Cyclone Axe**, **Disrupting Chop** ve **Swift Chop** ile savurur.
Yükselişte ne kadar yukarıdaysan o kadar güçlüdür: Threefold Keep'te 24. seviye, Kahramanlar Salonu'nda 28. **Diğer takımın hayaletini
öldür**, takımının her üyesi önce bir ölüm cezasını silen ve asla
+%10'u geçmeyen bir **+%10 Moral Artışı** alır. Dirildikten sonra onu
tekrar öldürürsen yine alırsın.

Onu sunağa ya da sunağın ötesine götür, sunağa çıkar ve orada kalır.
Orada yanındaki her düşmanla dövüşür, ama birinin peşinden asla
inmez. Sunaktaki bir hayalet onu kendi başına ele geçirir: 5 saniye
kıpırdamadan durarak, yapım çubuğu dolarken, kimseyle dövüşmeden. Bir
kesinti ya da yere düşme ele geçirmeyi yarıda keser ve mümkün olunca
yeniden başlar. Sunağı yalnızca kimse tutmuyorken ya da tutanın
hayaleti ölüyken ele geçirebilir. Ele geçirme bitince sunak takımınındır.

Sunağı tutan takım, kendi hayaleti ölüyken bile, başka bir takım onu ele
geçirene kadar, tuttuğu her 30 saniye için bir puan alır. Her puan, bir
kalıntı puanı gibi duyurulur. Ölü bir hayalet, burada ve Kalıntı
Koşusu'nda, 2 dakika sonra üssünde yerinde bekleyerek dirilir. Nokta Ele
Geçirme'de üssün bir sonraki dalgasıyla dirilir. Rahipli bir haritada
bunun yerine rahibin bir sonraki dalgasıyla dirilir, ama yalnızca
takımının rahibi yaşıyorsa. Diğer haritalarda ölü bir hayalet ölü kalır
ve onun +%10'u yalnızca bir kez alınabilir. Oyuncu değildir: ölümü moral
kaybettirmez ve bir takımın silinmesine sayılmaz.

Ölüler bir müttefik onları diriltene kadar yerde kalır ve her ölüm
moral kaybettirir. Hemen kazanmak için diğer takımı sil süpür. 8 dakika
sonra daha çok puanı olan takım kazanır; eşit puan beraberliktir.
Leşler puan getirmez.

Skor tablosu puanları, seninki önce, ve saati gösterir.

Botlar da sunağa gider: takımın onu tutmuyorken, sen almak üzere
değilsen Hayalet Kahramanına en yakın olan onu alır; bir şifacı ya da
ağır yaralı bir bot yalnızca başka kimse gidemiyorsa gider. Hayaleti
sunağa götürür ve orada kalmasını söyler, diğerleri sunağın yanında
bekler. Hayaleti götüren bir bot yolda dövüşmek için durmaz; diğerleri
sunağı yalnızca büyü menziline giren bir düşmanla dövüşmek için bırakır.
Takımın sunağı tutmuyorken, her bot diğer takımın Hayalet Kahramanını,
menzillerinde sunağa çıktığı an ilk olarak öldürür: hayaletinin onu ele
geçirmesini engelleyen tek düşman odur.

Threefold Keep bunu oynatır (4v4 ve 8v8, 5000x4400): yaylalarda bir tepenin üstünde, üç takım için bir kale. Kapının yanındaki merdivenlerden sur yoluna çık ve bir geçit yolundan tepeye geç, sonra kulenin üstündeki sunağa tırman. Her avludaki bir kol üç kapının hepsini, surun altındaki geçitleri açar.

## Nokta Ele Geçirme

**Tapınakları tut.** Haritada beş **tapınak** vardır: her üssün yanında
bir tane ve aralarında üç tane, ortadaki açıkta. Bir tapınağı ele
geçirmek için üstünde dur. Takımından üstündeki her kişi bir **pip**'tir,
Hayalet Kahramanın dört; yoldaşlar, uşaklar ve ruhlar hiç sayılmaz. Dört
pip'le tarafsız bir tapınak 8 saniyede, ikiyle 16'da, tek başına 32'de
senin olur; dörtten fazlası daha hızlı gitmez. Üstündeki düşmanlar
pip'lerini birer birer iptal eder: onların ikisine karşı üçünüz onu bir
pip'le, 32 saniyede alır, ikiye karşı sekiz dört pip'le alır, eşit
pip'ler ise onu olduğu gibi tutar. Üç takımla en güçlü olan, kendi
pip'lerinden diğer ikisinin toplamını çıkararak onu ilerletir; diğer
ikisi onu sayıca geçerse kimse ele geçiremez ve birinin sahip olduğu
bir tapınak yalnızca tarafsıza geri boşaltılır. Başka bir takımın sahip
olduğu bir tapınak önce tarafsıza boşaltılır, sonra senin için
doldurulur, yani onu almak iki kat uzun sürer. Uzaklaşırsan ilerlemesi
olduğu yerde kalır; sahip olduğun bir tapınak bir düşman onu alana kadar
senin kalır. Tapınaklar pusulada sahiplerinin renginde □ olarak görünür;
biri alınırken alanın renginde yanıp söner. Ekran dışındayken kenardaki
bir ok her birini gösterir, sahibinin işaretiyle ve ne kadar alındığıyla
birlikte.

Her 30 saniyede takımının sahip olduğu her tapınak bir puan getirir ve
bir bildirim ile bir ses her tarafın ne kadar puan aldığını duyurur.
Maç saatinin her 60 saniyesinde takımının ölüleri, moralleri en dipte
değilse, orada bir düşman dursa bile, üssünün tapınağında tam Can ve
Enerjiyle dirilir. Her ölüm
moral kaybettirir ve bir hayalet de aynı dalgada, kendi yerinde dirilir.
Hemen kazanmak için diğer her takımın **20 puan önüne** geç. Bir silinme
maçı bitirmez, ama tüm oyuncuları ayrılmış bir takım oyun dışı kalır.
8 dakika sonra daha çok puanı olan takım kazanır; eşit puanda daha çok
tapınak tutan, sonra en son tek başına önde olan takım; hiçbiri hiç
önde olmadıysa beraberliktir. Leşler puan getirmez.

Her tapınak, kristal bir kap taşıyan taş bir kaidedir ve durmanın
nerede sayıldığını gösteren yerdeki bir halkanın içindedir. Kimsenin
olmayan tapınak, soluk bir taş halka içinde ışıksız gridir. Bir
takım onu alırken kap alttan o takımın rengiyle dolar, içinden bir
ışık huzmesi yükselir ve halkanın çevresindeki bir yay ne kadar
ilerlediğini gösterir; boşaltma da onu aynı şekilde boşaltır. Üzerindeki
takımlar birbirini götürdüğünde hiçbir şey kıpırdamaz: kabın
ağzı ve halka bir ✕ altında onların renklerinden şeritlere döner.
Sahibi olan bir tapınak sahibinin renginde, yavaşça nefes alır gibi
parlar, halkasının içinde yumuşak bir ışıltı olur ve el
değiştirdiğinde parlayarak alevlenir. Renk asla tek ipucu değildir:
takımının işareti ●, düşmanınki ▲ ve üçüncü bir takımınki ◆; takımın
sahip olduğu bir tapınağın önünde ve aldığı bir tapınağın üstünde
durur. Skor tablosu puanları, seninki önce, ve saati gösterir.

Botlar takımının henüz sahip olmadığı tapınaklara dağılır ve alınana
kadar üstlerinde durur. Büyü menzilindeki bir düşman onları oradan
çekmez: erişebildikleri bir tapınağa çıkar ve oradan dövüşürler.

Scarred Earth (4v4 ve 8v8, 5400x2800) bunu oynatır: alacakaranlıkta kraterlerle dolu bir savaş alanı. Tapınaklar yıkık kuşatma kulelerinin üstünde durur, ortadaki büyük kulenin güvertesinde, her biri bir kraterin yanında; kulelerdeki kollar alanın altındaki iki siperi açar ve yıkık çit duvarları kırılabilir.

Kahramanların Yükselişi'nde The Warden's Gallery (8v8, 5200x2500) bunu oynatır: tavan pencerelerinin altında güneşli bir heykel galerisi. Ortadaki tapınak büyük kaidenin tepesinde durur ve her takımın giriş holünün yakınında üç tapınağı vardır, biri bir kaidenin üstünde; büyük kaidedeki kollar zeminin altındaki iki mahzeni açar ve devrilmiş heykeller kırılabilir.

## Takım Lobisi

Kurulmuş bir lobi, herkes hazır olunca maçı başlatmaz. Önce Takım
Lobisi'ni açar; orada her taraf birlikte bir Takım Dizilimi seçer, sonra
karakterlerini paylaşır. Kahramanların Yükselişi'nde ve GvG'de bir taraf
modun takımı kadar büyüktür (8); kenar çubuğundaki **Takım boyutu** bunu
kilitli olarak gösterir. Takım Arenası'nda grup lideri, grup sırada
değilken oklarıyla 2v2, 4v4 ya da 8v8 seçer, grubun geri kalanı onu
kilitli görür. Liderin Takım Arenası'nda en son seçtiği boyutla, ilk
seferde 4v4 ile başlar. Bir grup asla oyuncu sayısından küçük bir boyut
seçmez ve boyutu kadar oyuncusu olan bir grup kimseyi daha almaz ("Grup
dolu."). İki grup yalnızca aynı boyutta karşılaşır ve üst çubuktaki
sıra simgesinin penceresi onu adlandırır: "Takım Arenası 2v2". Özel
Oyun'da kurucu, Takım Lobisi'nden önce takım boyutunu oklarıyla 1v1 ile
8v8 arasında ayarlar ve iki taraf da tam o kadar oyuncuyla oynar; Takım
Lobisi takım boyutu göstermez. Bir misafir kurucununkini kilitli görür.
Kurucunun takımların üstündeki harita listesi yalnızca o boyut için yapılmış haritaları
gösterir ve haritaya uymayan bir boyut lobiyi uyan ilk haritaya geçirir.
Asla bir tarafın oyuncu sayısının altına inmez ve takım boyutu kadar
oyuncusu olan bir taraf kimseyi daha almaz. 1v1, tüm karakterlerini,
takım üyelerini takımlarıyla etiketlenmiş, etkin olanını işaretli olarak
listeler: oynamak için birine tıkla. Takımındaki
**Ayrıl** seni lobiden çıkarmadan takımdan çıkarır.
Takım Arenası, Kahramanların Yükselişi ya da GvG'deki bir grup ([Maç kur
ya da katıl](getting-started.md#maç-kur-ya-da-katıl)), kurucusu modu
açtığı anda, grupta kaç kişi olursa olsun, yalnızca kendi tarafının,
modun takımı kadar büyük (Takım Arenası'nda seçilen boyut, diğerlerinde 8) bir Takım Lobisi alır; kimsenin almadığı yerleri botlar oynar ve lobi
bitince grup sıraya girer. Şerit, Takım boyutuyla birlikte yanında kalır:
üzerindeki başka herhangi bir öğe Takım Lobisi'nden çıkar ve o öğeyi açar. Sıradayken diğer modlara göz
atabilirsin: grup sıradan çıkana kadar modunu ve boyutunu korur. Takım
Arenası ve GvG'de 30 sn beklemiş bir grup, bir takım bulunana kadar hâlâ
sıradayken botlara karşı ısınmalar oynar
([ısınmalar](getting-started.md#maç-kur-ya-da-katıl)).
Gruptaki herkes bir ısınmadan ayrıldığında ısınma biter ve yenisi
kendiliğinden başlamaz: kurucu bir tane daha oynamak için
**Isınmayı şimdi başlat**'a basar.
Her aşama, ne kadar sürerse sürsün, Takım Lobisi'ndeki herkes hazır
olunca biter: saat yoktur. Oy vermek ve bir yer almak seni hazır işaretler.

![Takım Arenası: rayın altındaki takım boyutu okları ve katılacağın lobinin takımı](../img/team-arena-1.png)

![Katıldıktan sonra: takımında ev sahibi olarak varsın, henüz hazır değilsin](../img/team-arena-2.png)

**Oy ver.** Bir taraftaki herkes, tam o tarafın boyutunda bir Takım
Dizilimi önerebilir, kişi başına bir öneri. Takım Dizilimlerin sağdaki
**Takım Dizilimlerin** sekmesinden açılır: adlarıyla ara ve önermek için
birine, geri çekmek için de önerdiğine yeniden tıkla. Her birinin
yanındaki **Düzenle**, yerini korurken onu Takım Oluşturucu'da açar:
Kaydet veya Geri seni lobiye döndürür, önerdiğin dizilimi kaydetmek de
onu şimdiki hâliyle yeniden önerir. Esc çekmeceyi kapatır. Yalnızca o boyuttaki ve sorunsuz
Takım Dizilimlerin listelenir; çekmece diğer boyutlardan kaçını dışarıda
bıraktığını söyler. Herkes kendi tarafının önerilerinden birine, kendi
önerisi dahil, ya da kimse önermemiş olsa bile hep sonda olan
**Rastgele** kartına oy verebilir. Ondan sonra gelen **Oy Vermeyenler**
kartı, tarafında henüz oy vermemiş olanları listeler. Her öneri, adını, kimin önerdiğini, her üyeyi silahlarını tutarken,
becerileriyle birlikte ve ona oy verenlerin baş harfleriyle gösteren bir
karttır: oy vermek için bir karta, oyunu değiştirmek için başka birine
tıkla; oy geri alınamaz. Senin için hiçbir şey önerilmez: menü yalnızca
Takım Dizilimleri yapar ve düzenler. Yeni bir öneri eskisinin yerini
alır ve ona verilen oylar sıfırlanır. En çok oy kazanır. Eşitlikte
kaptanın oyu belirler: kurucunun tarafında kurucu, diğer tarafta en
erken katılan. Aksi hâlde eşit olanlardan biri rastgele seçilir.
Rastgele kartı kazanırsa ya da tarafta hiç oyuncu yoksa taraf, Takım Oluşturucu'nun seni başlattığı türden, kendi
boyutunda rastgele hazır bir takım oynar; tek kişilik bir taraf rastgele
bir başlangıç dizilimi oynar. Takım planı kabul edilmeyen (bir yer eksik,
geçersiz bir dizilim) sıradaki bir grup da rastgele hazır bir takım
oynar ve bu, maç açılırken kendisine söylenir. Her taraf kendininkini
çeker, yani ikisi de aynısını oynayabilir. Hiçbir taraf diğerinin
önerilerini, oylarını ya da seçimini görmez.

**Al.** Seçilen dizilimin karakterleri yerlerdir; her biri becerilerinin
üstünde silahlarını tutan karakterdir: almak için boş bir yere, taşınmak
için başka bir boş yere tıkla; ilk gelen alır, kişi başı bir tane. Yerlerden sonra gelen
**Seçmeyenler** kartı, henüz yeri olmayanları listeler. Alma,
her oyuncunun bir yeri olana kadar bekler, geri kalanını botlar karakterlerinin adı
altında oynar. Sonra maç başlar ya da sıradaki bir grup sıraya katılır.

Takım Lobisi sırasında ayrılan herkes karakterini bir bota bırakır,
böylece taraf boyutunu korur ve aşama artık onu beklemez. Bağlantısı
kopan biri 30 saniye beklenir, sonra ayrılmış sayılır. O sırada katılan
biri yalnızca izler.

Sıralı bir takım maçından sonra kazananlar 20 saniye sonra kendiliğinden
yeniden sıraya girer, kaybedenler (beraberlik de) menüye döner; kodla
kurulan bir lobinin maçı herkesi lobiye döndürür. Sonucun altındaki bir
düğme beklemeyi atlar ya da, kazananlar için, sıraya girmeden ayrılır.
Takım Arenası'nın kazananları bir sonraki maç için takım buildlerini ve her oyuncunun yerini takım lobisi olmadan korur; meğer ki grup o zamandan beri değişmiş olsun: biri ayrıldı, uzaklaştı ya da katıldı. O zaman takımlarını yeniden seçerler.
Takımın kazanmadıysa, Durdur bu geri sayımı durdurur, böylece sonucu okuyabilirsin; hazır olduğunda düğme seni devam ettirir.

## Kahramanların Yükselişi

Sıralı bir Kahramanların Yükselişi, GW1 haritalarında sırayla yapılan
bir tırmanıştır: Elite Zaishen Battle, The Underworld, Fetid River,
Burial Mounds, Unholy Temples, Forgotten Shrines, Golden Gates, The
Courtyard, Antechamber, (The Vault,) sonra Kahramanlar Salonu. Yalnızca
şimdiye kadar yapılmış haritalar içindedir, bu yüzden bugün dokuz
turdur: The Hollow Deep (İmha), Blackwater Ford (Rahip İmhası), Barrow
Field (Rahip İmhası), Cinder Sanctum (Kalıntı Koşusu, Unholy Temples'ın
yerinde), Mosslit Cairns (Nokta Ele Geçirme, Forgotten Shrines'ın
yerinde), The Brazen Causeway (Rahip İmhası), Threefold Keep (Tepenin
Kralı), The Warden's Gallery (Nokta Ele Geçirme, Antechamber'ın
yerinde), sonra Kahramanlar Salonu. Bir takım ararken üst çubuktaki sıra simgesi nerede olduğunu söyler: \`Kahramanların Yükselişi · 2. tur\`. Lobi penceresi de o turun haritasını gösterir. Yalnızca aynı
turdaki bir takımla karşılaşırsın ve ne kadar sürerse sürsün beklersin:
botlar boşluğu doldurmaz. Tek istisna: 2. turdan itibaren, kendi
turunda 60 saniye tek kalan bir takım öne atlayabilir. Salon'dan önceki
herhangi bir ileri turda bekleyen bir takımla karşılaşır, ikisi de ileri
takımın haritasını oynar ve kazanan oradan devam eder. Üç takım için
yapılmış bir haritadaki tur üç takım bekler; üçüncüsü için 30 saniye
beklemiş iki takım bunun yerine birbirleriyle oynar, üçüncüsü lobiye hiç
gelmeyen iki takım da öyle. Kazanırsan grubun 20 saniye sonra
kendiliğinden bir sonraki haritaya yükselir; Salon'da kazanırsan onu
savunmak için kalırsın. Kaybedersen ya da bir maçtan bitmeden ayrılırsan
bir sonraki Yükselişin 1. turdan yeniden başlar; sıradan ya da gruptan
ayrılmak da öyle. Kurucusunun ayrılması yüzünden kaybedilen bir maç
turunu korur.

Salon her maç için üç moddan birini çeker: iki ya da üç takım için
Tepenin Kralı, Kalıntı Koşusu ya da Nokta Ele Geçirme. İki takımla
üçüncü üs ve onunla birlikte iki galerisindeki ele geçirme noktaları kapalı kalır. Bir Salon
maçı 11 dakika sürer ve en çok puan kazanır; Nokta Ele Geçirme ayrıca
20'lik bir farkla erken biter. Ölüm moral kaybettirmez. Ölüler maç
saatinin her tam dakikasında üslerinde birlikte geri döner, yani
silinen bir takım yenilmiş olmaz, ama tüm oyuncuları ayrılmış bir takım
oyun dışı kalır. Tepenin Kralı'nda sunağı tutan takım, hayaleti
öldükten sonra da başka bir takım onu ele geçirene kadar puan almaya
devam eder ve ölüleri sunakta geri döner. Eşitlik son puanı alan
takıma, Nokta Ele Geçirme'de ise en son leşi alan takıma gider.

**Mahzen.** Salon UTC saatine göre yalnızca her 12 dakikada bir, :00,
:12, :24, :36 ve :48'de kurulur. O zamana kadar grubun Mahzen'de
bekler: sıra simgesi bir sonraki açılışa kalan süreyi ve Salon'u kimin
tuttuğunu gösterir. Her açılışta tutan en fazla iki meydan okuyanla
karşılaşır, kimse tutmuyorsa en fazla üç meydan okuyan karşılaşır.
Yalnızca açılıştan önce bekleyen gruplar katılır, bu yerlerin ötesindekiler
bir sonrakini bekler. Dövüşecek kimsesi olmayan tutan Salon'u korur ve
bekler, galibiyet sayılmaz; tek başına kalan bir meydan okuyan da bekler.
Bir grup Salon'u kazandığında her açık oyun şimdi kimin tuttuğunu söyler:
liderini ya da grubun yarısından fazlası aynı lonca etiketini
paylaşıyorsa o etiketi.

Her tırmanış sırasız bir **Elite Zaishen Battle** ile başlar: grubun,
botların oynadığı altı Zaishen'e karşı (2 Monk, bir Elementalist ve 3
diğer). Savaş bir tören arenasında geçer (8v8, 5400x2400): kuzeyde ve
güneyde basamaklı tribünler, çukur zeminde kaideler üzerinde heykeller
ve her tribünün altında, parmaklıklı kapısı karşı tribündeki bir kolla
açılan bir mahzen. Saat, biriniz arenanın ortasındaki başlangıç
çizgisini geçtiğinde ya da ilk Zaishen öldüğünde, hangisi önce olursa,
başlar. Altısını 30 saniyenin altında öldürürsen grup tırmanışa +%10
moralle başlar; 60'ın altında +%8; 80'in altında +%6; 100'ün altında
+%4; 120'nin altında +%2; daha yavaşsa hiçbir şey. Kazanırsan grubun ilk
haritası için kendiliğinden sıraya girer. Silinirsen ya da 8 dakikalık
sınıra ulaşıldığında hâlâ yaşayan bir Zaishen varsa tırmanış biter.

Bir tırmanıştaki her galibiyet **Şöhret** kazandırır: ilk on üç için 1,
2, 3, 4, 6, 8, 12, 16, 20, 24, 28, 32, 36, sonra her biri 40, günde en
fazla 300 (gün 15:00 UTC'de döner). Elite Zaishen Battle hiç kazandırmaz.
Toplam şöhretin **Kahraman rütbesi**'ni belirler: 25 şöhrette 1'den
100.000'de 15'e kadar, adının yanında ★ ve bir sayı olarak gösterilir.
Ayarlar > oyuncu ikisini de gösterir. İkisi de cihazında tutulur.

Moralin tırmanış boyunca taşınır: kazanılan bir haritayı bitirdiğin
ölüm cezası ya da artış, bir sonrakine başladığın moraldir, −%60'tan
+%10'a kadar. Biten bir tırmanış ya da tırmanışın ortasında katılan bir
oyuncu 0'dan başlar. Kendi sekmen onu, sen kapatana kadar hatırlar.

Takım bir kez, ilk haritasının Takım Lobisi'nde seçer ve tırmanışın geri
kalanında Takım Dizilimini ve yerlerini korur: bir galibiyetten sonra
oylama ve yer alma olmadan yeniden sıraya girer. Tırmanış ortasında
ayrılan biri yerini boşaltır ama dizilimini değil. Haritalar arasında
gruba yeni katılan biri yalnızca boş yerlerden birini alabilir (**Boş:
Monk dizilimi**) ve o yerin dizilimini oynar; kimsenin almadığı boş bir
yer bir botundur. Bir yenilgi her şeyi baştan başlatır: bir sonraki
tırmanış yeniden oylar. Kurucunu başka bir gruba izlemek de öyle, çünkü
o grubun kurucusu eski tırmanışa kefil olamaz. Tur, grubunun kurucusu
tarafından, yalnızca sekmeyi kapatana kadar hatırlanır. Kodla katılınan
bir Kahramanların Yükselişi lobisi 1. turun haritasını oynar.

8'den az kişilik bir grup Takım Dizilimini kullanarak boş yerlerinde
botlarla sıraya girer, ama bir tarafta her zaman en az bir insan olur ve
hiçbir bot takımı asla rakip olmaz. Bir tarafın son insanı maçtan
ayrılırsa o taraf hükmen kaybeder ve tırmanışı biter.

**Barrow Field** (8v8, 5400x2600) bir Yükseliş arenasıdır ve aynı
zamanda Özel Oyun'da seçilebilir: alacakaranlıkta mezar höyükleriyle
dolu bir bozkırda Rahip İmhası; rahip ölülerini her 2 dakikada bir
diriltir. Yüksek zemin için bir höyüğe tırman ya da uzaktaki höyükteki
bir kol kapısını açınca altındaki höyük yolundan yürü. Bayrağını
ortadaki **Fırtına
İşareti**'ne taşı; diğer takım bayrağını oraya dikene kadar, işaretin
duyma mesafesindeki rastgele bir düşmana her 2,5 saniyede bir 50
yıldırım hasarıyla çarpar. Her çarpma, işaretten vurduğu kişiye uzanan,
iki takımın da gördüğü bir şimşektir.

Üç Yükseliş arenası da Özel Oyun'da seçilebilir: **The Hollow Deep**
(8v8 İmha, 6200x2400, karanlık bir mağarada: bir uçurumun üstündeki halat köprüden geç, ortadaki çıkıntının üstünden tırman ya da bir kaya rafındaki kol kapısını açınca altındaki mahzenden geç),
**Blackwater Ford** (8v8, 5200x2800, karanlık bir nehir sığlığında Rahip İmhası: sığ geçitten yürüyerek,
değirmenin üstünde ayakları üzerinde duran yıkık köprüden ya da değirmendeki bir kol kapısını açınca
köprünün altındaki menfezden geçilir; rahip ölülerini her 2 dakikada bir diriltir) ve
**Mosslit Cairns** (8v8, 5400x3000, alacakaranlıkta yosunla parlayan beş taş yığını tepesinde Nokta Ele Geçirme: bir taş yığınına merdivenlerinden çıkılır, ortadaki büyük taş yığını tutulur ya da kuzeydeki bir taş yığınının üstündeki kol kapılarını açınca güney tepelerin altındaki kök tüneline girilir; kök duvarları kırılabilir). Dördüncüsü **The Brazen Causeway**'dir
(8v8, 5600x2800, alacakaranlıkta bir bataklığın üzerinde yükseltilmiş taş bir set yolunda Rahip İmhası: uzaktaki kapı kulesindeki bir kol tunç kapısını açınca set yolu boyunca yürünür, bataklık geçilerek ortasındaki merdivenlere varılır ya da altındaki menfezden sızılır; rahip ölülerini her 2 dakikada bir diriltir).

Bir haritada **kapılar** olabilir: kapalıyken bedenleri, atışları ve
görüşü durduran duvarlar. Bir kapıyı açmak için basınç plakasının
üstünde dur. Plakada kimse kalmayınca kapanır, kapı aralığındaki herkesi
daha yakın tarafa iter ve hâlâ içinden geçmekte olan atışları durdurur;
yarım saniye boyunca yeniden açılamaz. Bir takımın renginde olan plaka
yalnızca o takıma yanıt verir. Botlar yakında düşman yokken kendi
takımlarının plakasında durur.

## Üç takım

Üç takımlı bir maçta üçüncü takım, senin tarafının mavisi ve diğerinin
kırmızısının yanında limon yeşili çizilir ve ad etiketlerinin, skor
satırlarının ve maç sonu tablosunun önünde bir ◆ taşır; böylece asla
yalnızca renkle ayırt edilmez. Skor tablosu önce senin takımını, sonra
diğerlerini sırayla gösterir; maç sonu tabloları da önce senin takımını,
sonra kazananı koyar.

## Maç kayıtları

Herhangi bir modda, botlar dahil, sonuna kadar oynanan her maç,
kurucusu tarafından oyunun kullandığı Nostr relay'lerinde herkese açık
bir maç kaydı olarak yayımlanır. Herkes onu okuyabilir ve vazgeçme
seçeneği yoktur. Bir kayıt modu, haritayı, maçın ne zaman bittiğini ve
ne kadar sürdüğünü, kimin neden kazandığını ve her oyuncunun oyun içi
adını, lonca etiketini ve dizilimini (GW1 şablon kodu: meslekler,
nitelikler ve beceri çubuğu, ekipman yok) içerir; botlar bot olarak
işaretlenir. Her insanın herkese açık oyuncu anahtarı da içindedir ve
onların mührünü, adlarının yanındaki kalkanı çizer; bir mühür yalnızca
maçın kurucusunun bildirdiği anahtardır. Oyun içi adın ve anahtarın
oynadığın her maçın kaydında yer alır, bu yüzden herkes o maçları
birbirine bağlayabilir. Seni tanımlayabilecek başka hiçbir şey yer
almaz: adres yok, eş kimliği yok, lobi yok. Kurucusu ayrıldığı için ya
da herkes ayrıldığı için biten bir maç yayımlanmaz. Kayıtlar kurucu
tarafından bildirilir, yani bir kurucu birini yanlış bildirebilir;
hiçbir şey onları maça karşı denetlemez.

Onları Takım Oluşturucu'nun altındaki **Maçlar** sayfasında gör: son 7 günün
en yeni 50 tanesi, en yenisi başta, oynandıkça yenileri belirerek. Bir satır
tek bir çizgidir: oynayan insanlar, her biri mührü ve ana mesleğinin
simgesi olarak, ad yok ve bot yok. Önce kazananlar gelir, altı çizili,
sonra bir ayırıcı ve kaybedenler, soluk; beraberlikte her takım sırayla
gösterilir. Sığandan fazlası olan bir taraf geri kalanlar için **+N** ile
biter: telefonda taraf başına bir, satır genişledikçe daha fazla, en çok sekiz. Ardından
harita, süre ve zaman; telefonda süre açılan
satıra bırakılır ve zaman 5dk ya da 2sa olarak kısalır. Her satır **kurucu bildirdi** olarak işaretlidir.
Takımları, her biri bir sekmede, kazananınki önce, görmek için birine
tıkla: takım kartı. **Kopyala**, biten bir maçtan bir takımı, her
oyuncunun dizilimi kendi adı altında olacak şekilde Takım Dizilimlerine
kopyalar ve açar. 1v1'lik bir tarafta Kopyala, oyuncunun dizilimini yeni
bir karakter olarak kaydeder ve onu açar, çünkü bir Takım Dizilimi 2, 4
ya da 8 kişiliktir.

Her satır modunun simgesiyle başlar; simge ve satırın sol kenarı modun
rengindedir: turuncu Rastgele, mavi Takım, altın Yükseliş, mor GvG,
yeşil Özel. Listenin üstünde çipler onu **Tür** (Rastgele, Takım,
Yükseliş, GvG, Özel) ve **Boyut** (1v1, 2v2, 4v4, 8v8) ile filtreler:
istediğin kadarına bas; bir maç, basılı bir türe ve basılı bir boyuta
uyuyorsa görünür; hiçbirine basılmamış bir grup hepsini geçirir. Boyut,
botlar dahil en büyük takımdır, yani 3v2'lik bir Özel Oyun hiçbir boyuta
uymaz. Çipler, sayfa yeniden yüklenene kadar bıraktığın gibi kalır.

Çiplerden sonra gelen **Maçlarım** ise kendi maçlarını listeler: bu
tarayıcının mevcut oyuncu anahtarın için sakladığı son 50 maç, en yenisi
önce, ne kadar eski olursa olsun, yayımlanmış olsun ya da olmasın, bir
Elite Zaishen Battle da. Tür ve Boyut onları yine filtreler, takımın da
**Sen** ile işaretlenir. Birini açınca üç sekme çıkar: **Buildler**,
takımları ve yukarıdaki gibi Kopyala; **İstatistikler**, bitiş panelinin
gösterdiği skor tablosu; ve **Diyagram**, grafikleri. Yalnızca bu
tarayıcıda saklanırlar.

Bu sekmelerin yanındaki **İzle**, maçı karakterinin tarafından yeniden
oynatır. Durdurmak ve sürdürmek için **Duraklat** düğmesine ya da Boşluk
tuşuna bas ve bir hız seç: 0.5x, 1x, 2x ya da 4x. Herhangi bir ana
atlamak için zaman çizelgesine tıkla ya da üzerinde sürükle; üzerindeki
her işaret bir ölümdür, takımınınkiler takımının rengindedir. Uzun bir
maçta geri atlamak biraz sürebilir. Tab sonraki oyuncuyu izler. Sonunda
**Yeniden izle** onu baştan başlatır, **Maçlara dön** ise çıkar; ☰
menüsünden istediğin zaman çıkabilirsin. Bu tarayıcı son 50 maçının
tekrarlarını saklar. Tekrarı olmayan bir maç **İzle** düğmesini
göstermez: bitmeden çıkmışsındır ya da tekrarı artık yoktur. Bir tekrar
yalnızca kaydedildiği oyun sürümünde oynar; bu yüzden bir güncellemeden
sonra maç bunun yerine hangi sürümü gerektirdiğini söyler. Pelerinler ve
kozmetikler kaydedilmez.

Çiplerin üstünde **Kahramanlar Salonu** şeridi son 20 tutuşu, en yenisi
başta, listeler: tutan (bir lonca etiketi ya da liderin adı), kazanan
takımın kişileri, en yeni galibiyetin ne zaman bittiği ve, iki
galibiyetten itibaren, üst üste kaç tane olduğu. Bir tutuş, tek bir
tutanın kesintisiz Salon galibiyetleri dizisidir. Şerit bu sayfadaki
kayıtları okur, çipleri yok sayar ve hiçbiri bir Salon galibiyeti
değilse gizlenir. Her kayıt gibi, her maçın kurucusunun bildirdiğidir ve
hiçbir şey onu denetlemez.

## Dereceli

Kuyruktan gelen ve içinde bot olmayan bir maç derecelidir: bkz. [Derecelendirme](ranking.md).
`;export{e as default};
//# sourceMappingURL=modes-Dh0j-KHl.js.map