var e=`# Başlarken

VibeWars, küçük bir arenada geçen bir takım dövüşüdür. Her oyuncu sekiz
beceriye sahip tek bir karakter getirir. Dövüşü kazanan takım maçı da
kazanır. Hesap açman ya da bir şey kurman gerekmez: oyun bu tarayıcı
sekmesinde çalışır. Klavye ve fareyle ya da telefonda veya tablette
dokunarak oyna: bkz. [Dokunmatik](controls.md#dokunmatik).

Donanım grafik hızlandırması olmadan arena, akıcı kalması için ışıkları ve gölgeleri olmadan çizilir.

## Öğretici

VibeWars'ı ilk açtığında sana kısa bir öğretici önerir: hareket etmeyi ve dövüşmeyi öğreten bir kanyon yürüyüşü. Ardından menüde adım adım devam eder: karakterinin uzmanlığını değiştir, iki kişilik bir takım kur ve o takımı Takım Arenası'nda ilk 2v2 maçı için sıraya koy. Bir adım bir kontrolü gösterirken menünün geri kalanı karartılır. Öğreticiyi istediğin an **Öğreticiyi atla** ile atlayabilirsin. Menüdeyken **Yardım → Öğreticiyi yeniden başlat** ile istediğin an yeniden oynayabilirsin. Kanyon yürüyüşü en fazla iki dakika süren son bir dövüşle biter. O zamana kadar kimse kazanmazsa berabere biter. Kanyonun son durağı kutsal bir salondur: hayaletin kutsaması için kalıntıyı tapınağa taşı, sonra sana gösterdiği gizli kolu çek ve ışınlayıcıdan o son dövüşe geç.

## Mod şeridi

Ana ekranın solundaki şerit, yukarıdan aşağıya [modları](modes.md)
içerir: ![Rastgele Arena](../../../apps/web/public/icons/mode/random-arena.svg) **Rastgele Arena**, ![Takım Arenası](../../../apps/web/public/icons/mode/team-arena.svg) **Takım Arenası**, ![Kahramanların Yükselişi](../../../apps/web/public/icons/mode/heroes-ascent.svg) **Kahramanların Yükselişi**,
![GvG](../../../apps/web/public/icons/mode/gvg.svg) **GvG** ve ![Özel Oyun](../../../apps/web/public/icons/mode/hosted-game.svg) **Özel Oyun**. Modların en altında **Takım boyutu** vardır,
\`‹ 4v4 ›\`: oklar, ekranın oynadığı bir sonraki daha küçük ya da daha
büyük boyuta geçer. Her ekran kendi boyutunu hatırlar ve oynadığı bir
boyutla açılır (GvG 8v8 ile). Onun altında karakterlerini yaptığın
![Karakter Oluşturucu](../../../apps/web/public/icons/mode/characters.svg) **Karakter Oluşturucu** ve [Takım Dizilimlerini](skills-and-builds.md#takım-dizilimleri)
yaptığın ![Takım Oluşturucu](../../../apps/web/public/icons/mode/teams.svg) **Takım Oluşturucu**, ardından da kurucularının bildirdiği
şekliyle [biten maçları](modes.md#maç-kayıtları) ve kendi maçlarını gösteren ![Maçlar](../../../apps/web/public/icons/mode/matches.svg) **Maçlar**
yer alır. Oyun en son kullandığın ekranda açılır.
Dik tutulan bir telefonda şerit, ekranın sol üstündeki, geçerli modun simgesini gösteren düğmenin arkasına gizlenir.

## Karakter oluştur

Karakterlerin, **Karakter Oluşturucu**'daki kartlardır; en yenisi
başta, ilk açılışında rastgele gelen karakter ise her zaman en sonda
durur: adını taşıdığı bir PvX dizilimi.

1. **Yeni karakter**'e bas.
2. Karakterinin esas olarak ne olduğunu belirleyen bir **ana meslek**
   ve sana becerilerini ödünç veren ama ana niteliğini vermeyen bir
   **ikincil meslek** seç.
   Bir karakter nerede gösterilirse gösterilsin, maçta, menülerde ya da arayüzde, meslek simgesi ana mesleğinin simgesidir ve ikincil mesleğinin rengindedir; ikincil mesleği yoksa soluktur.
3. **Beceri çubuğu**'nu beceri kütüphanesinden sekiz beceriyle doldur.
4. **Nitelik puanlarını** harca. Bir nitelik, onu kullanan becerileri
   güçlendirir; harcadıkça bir becerinin açıklamasındaki sayılar değişir.
5. **Kaydet**'e bas.

Bir dizilim oynanamıyorsa editör bunu söyler, örneğin aynı çubukta iki
elit beceri varsa. Değiştirmek için bir karakterin kartına ya da
**Düzenle**'ye tıkla. Henüz hiç becerisi olmayan bir karakter de
oynayabilir, yalnızca otomatik saldırıyla.

Oyunun kuralları değiştiği için bozulan bir karakter kırmızı çizgilerle
ve **Geçersiz** yazısıyla görünür. Onu **Düzenle** ile geçerli bir
dizilime getirip kaydedene kadar onunla oynayamazsın.

Ne alacağından emin değil misin? Rastgele başlangıç karakteri kesikli
bir çerçeve ve **Rastgele** etiketiyle işaretlidir. Üzerindeki
**Yenile**, denemen için sana yeni bir rastgele dizilim verir. Rastgele
dizilimler, [PvX wiki](https://gwpvx.fandom.com/)'deki yüksek puanlı PvP
dizilimleridir; her biri wiki'deki adıyla ve meslekleriyle anılır:
"Gust (E/Me)".

**Takım Oluşturucu** da rastgele bir Takım Diziliminle başlar: her boyut
için, 2v2, 4v4 ve 8v8, bir Takım Lobisi'ne hazır bir takım; aynı şekilde
işaretlidir ve her zaman en sondadır. Takım Oluşturucu, kenar çubuğundaki
**Takım boyutu**'nun Takım Dizilimlerini listeler, yani gösterilen
rastgele takım orada seçilen boyuttadır. **Yenile**, yerine başka bir
hazır takım koyar. Hazır takımlar PvX wiki'nin yüksek puanlı PvP takım
dizilimleridir; PvX'te hiç olmayan bir boyut için PvX tekli dizilimleri
bir araya getirilir. **Kopyala**, gösterilen takımın bir kopyasını kendi
Takım Dizilimin olarak kaydeder ve dilediğin gibi değiştirmen için açar.
Bir Takım Diziliminin boyutu editöründe değişir: daha küçük bir boyut son
üyeleri çıkarır, daha büyüğü boş üyeler ekler.

## Rastgele Arena oyna

Bir dövüşe girmenin en hızlı yolu. **Rastgele Arena**'da oynayacağın
karakterin kartına tıkla, şeridin **Takım boyutu** oklarıyla bir takım
boyutu seç, **1v1**, **2v2** ya da **4v4**, sonra başlık çubuğundaki
**Maç bul**'a bas ve bekle: başka oyuncularla bir takıma konursun,
rastgele bir haritada başka bir takıma karşı. Sıra arka planda bekler:
Rastgele Arena'da kalırsın ve bu arada istediğin yere gidebilirsin,
dizilimlerine, ekipmanına, Ayarlar'a, Yardım'a ya da müzik editörüne;
ama karakter değiştiremez, lobi kuramaz ya da bir lobiye katılamaz,
bir modun takım boyutunu değiştiremezsin. Takım Arenası ve diğer lobi
ekranları sırada olduğunu söyler; takım boyutu
her modda sıraya girdiğin boyutu gösterir. Üst çubukta **Yardım**'ın
solunda dönen bir halka sırada olduğunu gösterir; sırayı, beklenen
süreyi, kaç kişinin aradığını ve **Sıradan çık**'ı görmek için ona
tıkla. Bir maç bulunduğunda nerede olursan ol onun karşılaşma ekranına
götürülürsün. Beklerken sekmeyi kapatmak seni hemen sıradan çıkarır.

Kazandığında sonraki maç kendiliğinden gelir. Kazanan takım birlikte kalır ve tek takım olarak yeniden sıraya girer, **Takımdan ayrıl** demediğin sürece; tam takımı olmayan bir kazanan 10 saniye sonra tek başına yeniden sıraya girer, **Durdur** demediğin sürece. Kayıp ya da beraberlikten sonra **Yeniden sıraya gir** diyebilirsin.

Her maç, sıradan, kurulmuş ya da bir lobide, skorlarıyla biter ve onların
yanında iki grafik maçı zaman içinde anlatır; sıra ekranı sıradan gelen bir
maçtan sonra onları yeniden gösterir. Skorların üstündeki **İzle** maçtan
çıkar ve onu yeniden oynatır; daha sonra **Maçlar** sayfasında da bulursun.
**Sen** verdiğin hasarı, aldığın hasarı, iyileştirmeyi ve Enerjiyi çizer;
**Takımlar** her takımın can havuzunu toplam hasarının üstünde çizer. Zaman
ekseninin altındaki işaretler öldürmeleri, ölümleri, kesintileri, ele
geçirmeleri ve dirilişleri gösterir: ne olduğunu okumak için birinin üzerine
gel ya da Tab ile ona git. Çizgisini gizlemek ya da göstermek için bir
gösterge girdisine bas. Telefonda grafikler skorların altında durur; skorlar
**Tümünü göster** basılana kadar seni ve iki kişiyi daha gösterir.

[Maçlar](modes.md#maç-kayıtları) sayfasındaki **Maçlarım** son 50 maçını en yenisi önce olmak üzere listeler: buildlerini görmek, **İstatistikler** ve **Diyagram** altında da skorlarını ve grafiklerini yeniden görmek için birini aç. Yalnızca bu tarayıcıda, mevcut oyuncu anahtarın için saklanırlar.

## Maç kur ya da katıl

Her zaman bir lobidesin: sayfa açıldığı andan itibaren kendine ait bir
lobi kurar. Lobi senin grubundur: üst çubukta Lider tablosu ile Müzik
arasındaki **Lobi**, davet bağlantısını, Açık/Kapalı ve Ayrıl'ı ve
içindekilerin listesini gösteren bir pencere açar; rozeti onları sayar.

- **Davet et:** Lobi penceresinde **Davet bağlantısını kopyala**'ya bas
  ve bağlantıyı arkadaşlarına gönder. Bağlantı lobinin gizli anahtarını
  içerir, bu yüzden yalnızca içeride olmasını istediğin kişilerle paylaş.
  Tarayıcın kopyalamayı reddederse bağlantı seçili görünür: elle kopyala.
- **Lobini aç**, arkadaşların katılmadan önce: lobin **Kapalı** başlar
  (kilitli bir asma kilit) ve bağlantıyla bile kimse katılamaz. Açmak
  için Lobi penceresinde **Kapalı**'ya bas: vurgulanmış açık bir kapıya,
  **Açık**'a dönüşür ve bağlantıya sahip herkes katılabilir. Kapatmak
  için tekrar bas: içerideki arkadaşlar kalır, yeni kimse giremez. Lobi
  kapalıyken bir misafir Lobi penceresinde asma kilidi ve "Lobi kapalı"
  yazısını görür.
- **Katıl:** sana gönderilen davet bağlantısını yeni bir sekmede aç ya
  da açık bir sekmenin adres çubuğuna yapıştır. Lobi penceresindeki
  **Lobiye katıl** da yapıştırılmış bir bağlantıyı kabul eder. Katılım
  tamamlanana kadar kendi lobin açık kalır. İçeri girdiğinde Lobi
  penceresinde **Lobi** yazar ve **Ayrıl** seni yeni bir davet
  bağlantısıyla kendine ait yeni bir lobiye geri götürür. Bir lobi
  ekranında ya da maçta açılan bağlantı önce menüye dönmeni ister.
  Bağlantın koparsa ya da sayfayı yeniler veya yeniden açarsan
  yerin 30 saniye tutulur ve yerine geri alınırsın.
- **Birini çıkar:** kurucu olarak, maç dışındayken Lobi penceresinde bir
  oyuncunun adının yanındaki **×**'e bas. Kurucunun onu çıkardığı
  kendisine söylenir, kendine ait yeni bir lobi alır ve senin lobin
  sürdükçe ona geri katılamaz.
- **Kurucu ayrılınca:** grup lobideyken, maç aramıyor ve maçta değilken kurucu **Ayrıl**'a basarsa listedeki sıradaki oyuncu kurucu olur ve geri kalanınız aynı mod, harita, takımlar ve Açık/Kapalı ayarıyla birlikte kalırsınız. Botlar kalmaz, eski kurucunun çıkardığı oyuncular da dışarıda kalır. Kalan herkese kimin ayrıldığı ve artık kimin kurucu olduğu söylenir. Lobide yalnız olan kurucu sadece ayrılır.
- **Relay'ini paylaş:** bazı arkadaşlar sana yalnızca bir TURN relay'i
  üzerinden ulaşabilir. Relay işleten bir arkadaşın sana relay
  bağlantısını gönderdiğinde onu aç ve **Kullan**'a bas: senin relay'in
  olur ve yalnızca kurduğun lobilerde değil, bulunduğun her lobide
  sunulur. Kurucuya doğrudan ulaşamayan bir oyuncu birkaç saniye sonra
  onun üzerinden katılır, hiçbir şey ayarlamadan. Her oyuncu 1 saat
  geçerli, kaldığı sürece yenilenen kendi girişini alır; lobi başına en
  fazla 8 oyuncu. **Ayarlar → relay (TURN)** bunu gösterir: bu yolla
  relay kullanan bir oyuncu orada **Relay'i paylaşan** ve paylaşanın
  adını görür; sen paylaşırken **Relay'in … oyuncuyla paylaşılıyor**
  yazar, oyuncu sayısıyla. Durdurmak için **Ayarlar → relay (TURN)**
  içinde **Relay'imi lobilerimle paylaş** işaretini kaldır. Oraya elle
  yazdığın bir relay yalnızca senindir.
- **Grubun da gelir:** lobinde arkadaşların varsa üst çubuk önce sorar
  (gitmek için **Katıl**, kalmak için Esc) ve sen içeri girince onlar da
  seni arkadaşının lobisine izler. Lobi dolu olduğu ya da bu arada
  kapatıldığı için giremeyen herkes kendine ait yeni bir lobi alır ve
  nedeni kendisine söylenir.

**Modu kurucu seçer**, şeritte, ve herkesin ekranı onu izler; bir
misafirin modları kilitlidir. **Karakter Oluşturucu**, **Takım
Oluşturucu** ve **Maçlar** herkese açıktır ve birini açmak lobiden
çıkarmaz. Bir modun ekranında bir takıma katıl; herkes içeri girince
kurucu **Maçı başlat**'a basar; kimsenin almadığı her yeri botlar
oynar. Lobi oyuncuları adlarıyla listeler: oynadığın şey Takım
Lobisi'nde aldığın karakterdir, bu yüzden katılmak için kendine ait bir
karaktere ihtiyacın yoktur. **Rastgele Arena** yalnızca lobinde tek
başınayken sıraya girer: gruptan ayrıl ya da bir Özel Oyun oyna. Orada
seçili karakterle oynar; başka birini seçersen bir sonraki maçtan
itibaren onunla oynarsın.

**Takım Arenası**, **Kahramanların Yükselişi** ve **GvG** yalnızca o
modun haritalarını sunar: **Takım Arenası** İmha, Leş Sayısı ve Rahip
İmhası haritalarını, **Kahramanların Yükselişi** Kalıntı Koşusu, Tepenin
Kralı ve Nokta Ele Geçirme haritalarını, **GvG** ise Lonca Savaşı'nınkileri.
**Özel Oyun** her haritayı sunar ve kurucusu takımların üstünde birini seçer. **Takım Dizilimleri** yalnızca **Takım
Oluşturucu**'dadır ve lobiden önce hiçbirini seçmezsin. **Özel Oyun**'da
kurucu başlatınca lobi [Takım Lobisi](modes.md#takım-lobisi)'ni açar:
orada bir Takım Dizilimi öner, birine oy vermek için her üyenin
silahlarını ve becerilerini gösteren bir karta tıkla ya da
**Rastgele** kartına oy ver, sonra karakterlerinden birini almak
için bir yere tıkla. Her adım, her oyuncu onu yapana kadar bekler. Yerler oyuncuları ve
mesleklerini listeler; maçta karakterin adı görünür.

**Takım Arenası**'nda (taraf başına 2, 4 ya da 8, kurucunun şeritteki **Takım
boyutu**),
**Kahramanların Yükselişi** ve **GvG**'de (taraf başına 8)
lobin bir taraftır, grubundur, ve Başlat, bot sayısı ya da **Maç bul**
yoktur: kurucu modu açtığı anda Takım Lobisi gruptaki her oyuncu için
açılır, yalnızca tam o boyuttaki Takım Dizilimleriyle; kimsenin almadığı
her yer bir bottur. Şerit yanında kalır ve çıkış yoludur: üzerindeki
başka herhangi bir öğe lobiden çıkar ve o öğeyi açar. Dizilim seçilip her oyuncu bir yer aldığında arama
kendiliğinden başlar: grup sıraya girer ve **Yardım**'ın solundaki aynı dönen halka bunu gösterir:
penceresi sıranın adını (**Takım Arenası 2v2**, **Kahramanların
Yükselişi · 3. tur**, **Lonca vs Lonca**) beklenen süreyle birlikte
verir, Takım Arenası'nda da seninki dahil kaç takımın aradığını:
\`2 takım arıyor\`. Orada **Sıradan çık** yalnızca kurucudadır. Kurucunun
sekmesini kapatmak grubu hemen sıradan çıkarır. Aynı modda sıradaki
başka bir takım çıkınca, onlarla modun haritalarından birinde, her taraf
kendi dizilimleriyle oynarsın ve ardından lobine dönersin. Kurucu
halkanın penceresinden istediği an çıkabilir ve grup Takım Lobisi'nin
oylamasına geri döner; çıkan bir misafir bütün
grubu sıradan çıkarır. Başka bir takım gelmediği sürece halkanın penceresi
**Isınmayı şimdi başlat** düğmesinde bir **ısınma** için 30 sn geri sayar: kendi lobinde rastgele hazır
bir bot takımına karşı bir maç. Hiçbir şeye sayılmaz, ne puan ne Maç
geçmişi, ve bu sürenin tamamında sırada kalırsın: maçın ☰ simgesi bunu
söyleyen dönen bir halkaya dönüşür ve kurucu listesinde ilk olarak **Sıradan
çık** seçeneğini bulur. Bir ısınma
bittiğinde sonucunda kalırsın ve sonraki 10 sn sonra başlar; **Lobiye dön** bu arada
seni grubun lobisine götürür ve sırada kalmaya devam edersin. Bir takım bulunana kadar ısınmalar birbirini izler; sonra
ısınma hemen biter ve maçına geçersin. Kurucu beklemek yerine
**Isınmayı şimdi başlat**'a basabilir; misafir düğmeyi gri görür. Senin turundaki bir
takımı bekleyen [Kahramanların Yükselişi](modes.md#kahramanların-yükselişi)
modunda ısınma yoktur.

![Takım Arenası: rayın altındaki takım boyutu okları ve katılacağın lobinin takımı](../img/team-arena-1.png)

## Adın, lonca etiketin ve pelerinin

Üst çubuktaki ⚙ ile **Ayarlar**'ı aç: **oyuncu** bölümü, ne oynarsan
oyna sana ait olanları tutar. Oyun ilk ziyaretinde sana \`AshenWolf\` gibi
bir **Ad** verir; değiştirmek için üzerine yaz. Boş bırakırsan \`Player\`
olarak oynarsın. Yanına 2 ila 4 harf ya da rakamdan oluşan bir **Lonca
etiketi** yaz; herkes onu adından sonra görür, \`Ente [VIBE]\` gibi.
Etiket ayarlıyken altında **Lonca pelerini** tasarımcısı belirir:
istediğin pelerin ve kenar rengini seç, bir amblem çiz; bedenin her maçta
pelerini giyer: dururken omuzlarından sarkar ve rüzgârda hafifçe
sallanır, hareket ederken arkanda dalgalanır, ne kadar hızlı gidersen o kadar uzağa,
döndüğünde gecikerek döner ve durduğunda öne doğru savrulur. Amblemi, figürün kameraya sırtını döndüğünde
pelerinin arkasında görünür. Menüdeki karakterlerin de onu gösterir.
**Pelerin yok** onu çıkarır. Takımının mavisine ya da rakiplerinin kırmızısına fazla yakın bir renk, çizilirken ondan biraz uzaklaştırılır, böylece hiçbir pelerin bir takıma benzemez.

Bir değişiklik, içinde olduğun lobide hemen geçerli olur.

**Amblemini çiz.** 16×16'lık amblem ızgarası her zaman pelerin ve kenar renklerinin altındadır. Bir renk ya da **Boş** seç, sonra **Kalem** ile çiz, **Silgi** ile sil ya da **Doldur** ile bir alanı boya. **Renk ekle** ambleme bir renk daha verir, en fazla 15, yanlarındaki renk seçici de seçili rengi, onunla çizilen her şeyle birlikte değiştirir. **Şununla başla** seçili renkte sekiz şekilden birini ızgaraya koyar. **Ayna** sol ve sağ yarıyı aynı anda boyar. **Temizle** ızgarayı boşaltır, **Geri al** bir adım geri gider. Izgaranın yanındaki küçük görünüm amblemi bir maçtaki boyutunda gösterir. Her çizgi, bitirdiğin anda saklanır. Ok tuşları ve Boşluk klavyeyle de çizer.

Pelerin tasarımcısının altındaki **Lonca bağlantısını kopyala**, etiketini ve pelerinini taşıyan bir bağlantı kopyalar. Bağlantıyı açan kişiye **[VIBE] loncasına katılınsın mı?** diye sorulur: **Katıl** ona etiketini ve pelerinini verir, **Hayır** hiçbir şeyi değiştirmez. Böyle bir bağlantıyı herkes gönderebilir ve hiç kimse bir etiketin sahibi değildir, bu yüzden oyun her zaman önce sorar.

## Dil

Oyun, varsa tarayıcının dilinde, yoksa İngilizce başlar. **Ayarlar →
dil** içinden başka birini seç: sayfa o dilde yeniden yüklenir ve o
andan itibaren onu korur. Beceri, harita ve eşya adları şimdilik
İngilizcedir. Başkalarıyla bir lobideyken, sıradayken ya da maçtayken
seçim kilitlidir, çünkü yeniden yükleme seni dışarı atardı. Oyuncu
adları, oyuncuların yazdığı gibi kalır.

## Maç izlemek

Maçı süren bir lobide, bir takımda olmayan herkes **İzle**'ye basabilir.
Bütün maçı, iki takımı da, her şeyi **10 saniye geriden** görürsün; böylece
izleyen kimse diğer takımın hamlelerini bildiremez. Hareket edemez,
hedef alamaz ya da beceri kullanamazsın. Kamera bir oyuncuyu izler:
**Tab** hayattaki bir sonrakini, **Shift+Tab** bir öncekini izler ve
hedef çerçevesi kimi izlediğini gösterir. **Esc** ya da **Ayrıl** seni
lobiye geri götürür; maç sensiz devam eder.

## Çevrimiçi oynamak

Çevrimiçi oyun eşten eşedir: maçındaki diğer oyuncular IP adresini
görür.

## Maçta

- Oraya yürümek için yere tıkla ya da **W A S D** veya ok tuşlarıyla hareket et.
- Bir düşmanı hedef almak için ona sağ tıkla ya da bir sonraki için
  **Tab**'a bas. Ona saldırmak için **Space**'e bas ya da düşmana çift
  tıkla.
- Sekiz becerin **1** ile **8** arasındaki tuşlardadır, 1. yuva ilk. Bir
  beceriyi kullanmak için çubuktaki beceriye tıklayabilirsin de.
- **Esc** yaptığın şeyi iptal eder. Her tuş **Ayarlar**'da, kontroller altında
  değiştirilebilir; VibeWars hazır ayarı becerileri Q W E R ve A S D F'ye koyar
  ve ok tuşlarıyla hareket ettirir. Hepsi [Kontroller](controls.md)
  sayfasındadır.

Sağ üstteki [?] düğmesi bu Yardım'ı yeniden açar; maçta sağ üstteki **☰** içindedir.
`;export{e as default};
//# sourceMappingURL=getting-started-BUbPde0K.js.map