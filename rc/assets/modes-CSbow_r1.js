var e=`# Mode

Setiap peta memainkan satu mode.
Mode-mode adalah entri rel di kiri layar utama.
Tak ada yang memilih mode sebuah peta, tapi entri rel tempat kamu menjadi host menentukan
mode yang dimainkan peta-peta lobinya: ![Arena Tim](../../../apps/web/public/icons/mode/team-arena.svg) **Arena Tim** Pemusnahan, Hitung Kill dan
Pemusnahan Pendeta, ![Pendakian Pahlawan](../../../apps/web/public/icons/mode/heroes-ascent.svg) **Pendakian Pahlawan** Lari Relik, Raja Bukit dan
Rebut Titik, dan ![GvG](../../../apps/web/public/icons/mode/gvg.svg) **GvG** Perang Guild. ![Game Host](../../../apps/web/public/icons/mode/hosted-game.svg) **Game Host** menawarkan
semua peta. ![Arena Acak](../../../apps/web/public/icons/mode/random-arena.svg) **Arena Acak** memilihkan peta untukmu, dan sekaligus modenya,
tapi tidak pernah Perang Guild, Lari Relik, Raja Bukit atau Rebut
Titik. Arena Tim mengundi salah satu petanya untuk setiap laga, Pendakian Pahlawan
dimulai di peta pertamanya, dan hanya Game Host yang membiarkan host memilih, di daftar Peta di atas tim.
Layar mode lain tidak menyebutkan peta mana yang berikutnya: laga
menampilkannya saat dimuat.

Dua pemain di balik jaringan ketat tidak bisa dipasangkan satu sama lain dalam antrean, jadi antrean hanya menghitung pemain yang bisa dipasangkan denganmu, dan memberitahukannya. Relay di **Opsi → relay (TURN)** membantu.

Setiap peta dibuat untuk ukuran tim tertentu, dan sebuah mode hanya memainkan peta yang dibuat
untuk ukurannya: 8v8 tidak akan pernah berdesakan di arena yang dibangun untuk 1v1.
**Ukuran tim** di rel hanya berpindah di antara ukuran yang dimainkan mode yang tampil.

| Mode               | Ukuran tim    | Peta                                           |
| ------------------ | ------------- | ---------------------------------------------- |
| Arena Acak         | 1v1, 2v2, 4v4 | diundi untukmu, dibuat untuk ukuran itu        |
| Arena Tim          | 2v2, 4v4, 8v8 | diundi untuk setiap laga, dibuat untuk ukuran  |
| Pendakian Pahlawan | 8v8           | peta-petanya berurutan, sampai ke Aula         |
| GvG                | 8v8           | Guild Hall Isle                                |
| Game Host          | apa saja      | host memilih satu yang dibuat untuk ukuran itu |

Di Perang Guild, Lari Relik, Raja Bukit atau Rebut Titik, sebuah
sasaran yang di luar layar atau tertutup HUD mendapat panah bergaris tepi di
tepi layar: tiang atau kuil dalam warna pemiliknya, abu-abu kalau
belum dimiliki siapa pun, altar dalam warna emas. Panah terisi milik pemain digambar di atasnya.

Di medan, setiap sasaran menunjukkan keadaannya. Bendera adalah panji
dalam warna timnya dengan bentuk timnya di atasnya; relik adalah guci batu yang
permatanya menyala dalam warna pembawanya, dengan bentuk tim itu di guci. Pembawa
punya cincin dalam warna timnya di bawahnya, dan bendera atau relik yang jatuh
tergeletak miring di dalam cincin yang berdenyut. Tiang bendera berupa batu abu-abu
selama kosong; saat dikuasai, soketnya menyala dalam warna penguasanya dan sebuah
busur di sekelilingnya terisi searah jarum jam menuju dorongan 2 menit. Puncak
altar abu-abu selama tak ada yang menguasainya, dan menyala dalam warna penguasa
dengan bentuk penguasa di bagian depannya. Kuil kebangkitan setiap tim menyala
dalam warna dan bentuknya. Sebuah cincin memancar keluar dari tiang saat busurnya
penuh, dari altar saat penguasanya berganti, dan dari kuil saat kuil itu
menghidupkan kembali yang mati. Jika sistemmu menyalakan gerakan yang dikurangi,
tidak ada yang bergoyang, bernapas, atau berkedip.

Pertandingan dibuka dengan setiap tim ditahan bersama di area awalnya: kamu bisa berjalan ke mana saja di dalamnya dan memakai skill apa pun, jadi siapkan berkah, kuda-kuda, roh, atau pelindung sebelum gerbang terbuka; tim lawan ditahan jauh di area awalnya sendiri. Energi dan Darah pulih selama kamu menunggu, dan bot juga bersiap. Dinding berkilau di sekitar area awal timmu menunjukkan seberapa jauh kamu bisa pergi. Satu baris di atas menghitung pemain yang sudah selesai memuat pertandingan. Begitu semua selesai memuat, baris itu menghitung mundur 10 detik dan pertandingan dimulai, beserta jamnya. Pemain yang belum selesai memuat setelah 20 detik tidak ditunggu: hitung mundur dimulai tanpanya, dan ia masih bisa bergabung nanti.

## Pemusnahan

**Kalahkan semua musuh.** Yang mati tetap tergeletak sampai sekutu membangkitkan mereka,
dan setiap kematian mengurangi moral. Habisi tim lawan untuk menang. Setelah 8 menit,
tim dengan sisa moral terbanyak menang.

Canyon, Crossroads dan Long Hall memainkannya, juga dua arena kecil yang kira-kira seukuran Canyon:
**Sandstone Steps** (1v1, 2600x1940), kota gurun berundak dengan pelataran sumur yang cekung,
atap-atap di atas jalanannya, dan lorong bawah yang dibuka dengan tuas di bawahnya; dan **Frozen
Crossing** (2v2, 2600x1940), sungai beku di antara dua tepian yang tinggi, diseberangi lewat batu
pijakan atau jembatan kayu gelondong yang papan tengahnya dinaikkan oleh tuas. Untuk tim yang lebih
besar: **Ashen Courtyard** (4v4, 5120x3840), pelataran bertembok yang hangus, dengan jalan tembok dan
menara di atas serta pelataran sumur yang cekung di bawah, jeruji gerbangnya digerakkan dari atas
tembok; dan **Moss Vale** (8v8, 5000x2600), lembah berundak yang terbelah dua oleh saluran kincir
yang dalam, hanya bisa diseberangi di jembatan angkat, di kincir, dan lewat lorong bawah di bawahnya.
**Canthan Terraces** (1v1, 2400x2100) kecil tetapi curam: sawah yang naik
menyusuri lereng bukit menuju pagoda yang runtuh, dengan gorong-gorong tergenang di bawahnya
yang dibuka oleh tuas pintu air sebagai jalan ketiga ke tengah.
**Sunken Bastion** (2v2, 2700x1900) kecil tetapi tinggi: benteng setengah terendam
yang paritnya membelah halaman, diseberangi lewat jembatan angkat yang digerakkan tuas di
setiap tepi, lewat jalan di atas tembok sepanjang dinding utara, atau melalui ruang bawah tanah
yang terendam di bawahnya.
Dan untuk tim yang lebih besar: **Shiverpeak Pass** (4v4, 5100x3450),
celah gunung bersalju yang terbelah oleh jurang, diseberangi lewat jembatan tali di antara dua
langkan tebing yang ditarik oleh tuas di setiap langkan, lewat gua di bawahnya, atau memutari
ujungnya setelah dinding es di sana dihancurkan; dan **Elonian Plateau** (8v8,
5520x3360), dataran tinggi gurun dengan empat mesa di sekeliling dasar
ngarai yang kering: lift berwaktu naik ke tiga di antaranya, lengkung alami
menghubungkan dua mesa di utara, dan lorong melintas di bawah punggung
tengah dengan gerbang yang dibuka tuas di atasnya.

## Hitung Kill

**Kill terbanyak dalam 3 menit.** Yang mati kembali di titik spawn mereka setelah
8 detik, dan kematian tidak mengurangi moral. Tim pertama yang mencapai 15 kill langsung
menang. Saat waktu habis, kill lebih banyak menang; kill sama berarti
sudden death: tanpa batas waktu, dan kill berikutnya menang.

Ember Pits memainkannya: aliran lava yang diseberangi jembatan batu, terowongan lava,
lift bertuas ke atas tiang basal, dan lubang uap, untuk setiap ukuran tim.

## Pemusnahan Pendeta

**Kalahkan semua musuh dan pendeta mereka.** Setiap tim punya seorang Pendeta di sebuah
kuil di belakang titik spawn-nya. Ia tidak pernah bergerak atau menyerang, tapi menyembuhkan semua orang
di sebelahnya, musuh juga. Setiap 2 menit, tim yang pendetanya masih hidup mendapatkan kembali
anggotanya yang mati di kuil, dengan Darah dan Energi penuh. Bunuh pendetanya dulu
dan tim lawan tetap tergeletak.

Sebuah tim kalah saat semua pemain dan pendetanya mati. Setelah 12
menit moral terbanyak menang.

Jungle Ruins (2v2 sampai 8v8, 5400x2800) memainkannya: reruntuhan kuil yang
ditumbuhi tanaman lebat, terbelah oleh sungai hutan. Arungi sungai di tempat
dangkal, seberangi jembatan batang kayu, daki piramida berundak di tengah,
atau lewati lorong tersembunyi di bawahnya setelah tuas di sebuah halaman
membuka pintunya; dinding sulur bisa ditebang.

## Perang Guild

**Bunuh Penguasa Guild musuh**, 8 lawan 8. Setiap markas berada di balik tembok
dengan dua gerbang; Penguasa Guild berdiri di bagian belakang ruangannya dan
menembak musuh mana pun yang dilihatnya dengan busur. Para penjaga menjaga setiap markas: Knight dan seorang
Bodyguard di dekat penguasa, seorang Archer di belakang ruangan penguasa, seorang Footman
dan seorang Archer di setiap gerbang. Mereka melawan musuh di dekat posnya lalu berjalan kembali
ke sana. Selama Bodyguard hidup, penguasanya menerima damage 20% lebih kecil, jadi bunuh
Bodyguard dulu. Setiap 2 menit, kuil setiap tim menghidupkan kembali anggotanya yang mati.

Setiap tim punya **bendera** di markasnya, dan **tiang bendera** ada di
tengah. Targetkan benderamu lalu tekan **Space** untuk mengangkatnya; bawa ke
tiang, targetkan tiang itu lalu tekan **Space** untuk menancapkannya. Pembawa bendera berjalan
seperempat lebih lambat dan tidak bisa menyerang atau memakai skill serangan. Ia bisa berjalan
menembus timnya sendiri, tapi musuh tetap menghalanginya. Ia menjatuhkan bendera saat mati,
mengganti senjata atau menekan **Jatuhkan bendera** di atas bar Darah-nya, dan bendera tetap di
tempat jatuhnya sampai ada yang mencapainya. Timmu mengangkatnya dari sana. Musuh yang
mencapainya memulangkannya. Menancapkan benderamu di tiang memulangkan
bendera musuh yang ada di sana. Setiap 2 menit benderamu menguasai tiang, timmu mendapat 10%
moral.

Tim yang Penguasa Guild-nya mati langsung kalah, begitu juga tim yang
semua pemainnya mati pada moral terendah. Setelah 28 menit, tim
yang memberikan damage terbanyak ke Penguasa Guild musuh menang; seri di situ berarti
kekalahan untuk keduanya, karena tidak ada hasil seri.

Papan skor menampilkan Darah setiap Penguasa Guild, milikmu lebih dulu, dan
waktu. Di bawahnya, sebaris teks menyebut siapa pun yang membawa bendera. Dorongan muncul sebagai
"Dorongan Moral! +10%", atau "Dorongan Moral musuh". Di kompas, ♛ menandai
setiap Penguasa Guild, ⚑ setiap bendera dan ◎ tiangnya.

Guild Hall Isle (8v8, 6000x2600) memainkannya: sebuah pulau di laut. Setiap Guild Lord berdiri di atas aula, di balik benteng; jalan keluar lewat gerbang, melewati atas benteng, atau menyusuri dermaga. Pintu gerbang dibuka oleh tuas di benteng lawan. Tiang bendera ada di panggung di tengah.

## Lari Relik

**Bawa relikmu ke altar.** Setiap tim punya **relik** di
markasnya, dan **altar** ada di tengah, sama jauhnya dari kedua markas,
lewat rute utara atau selatan; altar tampil di kompas sebagai ◆.
Targetkan relikmu lalu tekan **Space** untuk mengangkatnya. Bawa ke atas
altar dan kamu langsung mencetak satu poin, dan relik kembali ke markasmu.
Setiap poin diumumkan, dengan fanfare yang naik untuk poinmu dan turun
untuk poin mereka. Pembawa relik berjalan seperempat lebih lambat dan tidak bisa menyerang
atau memakai skill serangan. Ia bisa berjalan menembus timnya sendiri, tapi musuh tetap
menghalanginya. Ia menjatuhkan relik saat mati atau menekan **Jatuhkan relik** di atas bar
Darah-nya, dan relik tetap di tempat jatuhnya sampai ada yang mencapainya. Timmu
mengangkatnya dari sana. Musuh yang mencapainya memulangkannya.
Relik musuh di markasnya bukan untuk kamu sentuh.

Yang mati tetap tergeletak sampai sekutu membangkitkan mereka, dan setiap kematian mengurangi
moral. Habisi tim lawan untuk langsung menang. Setelah 8 menit tim
dengan poin lebih banyak menang; poin sama berarti seri. Kill tidak memberi poin.

Papan skor menampilkan poin, milikmu lebih dulu, dan waktu. Di bawahnya,
satu baris untuk setiap relik menyebutkan posisinya: \`✦ Name\` pada pembawanya,
\`✦ dropped\` di tanah atau \`✦ at base\`.

Bot juga menjalankan relik: yang paling dekat dengan relikmu mengambilnya, kecuali
kamu sendiri sudah hampir mengangkatnya. Bot yang sedang tidak bertarung didahulukan;
kalau semuanya sedang bertarung, yang terdekat meninggalkan pertarungan demi relik, jadi kebuntuan
di altar tidak pernah menghentikan perolehan poin. Penyembuh atau bot yang terluka parah hanya
pergi kalau tak ada yang lain bisa, dan tidak pernah dari tengah pertarungan. Bot yang paling dekat dengan
relik musuh yang terjatuh memulangkannya, dan sisanya menunggu di dekat altar. Bot yang
membawa relikmu langsung membawanya ke altar; yang lain meninggalkan
relik hanya untuk melawan musuh yang masuk ke jangkauan mantra.

Broken Tower memainkannya (4v4 dan 8v8, 5400x2800): menara runtuh di atas bukit di dataran tinggi. Naiki tangga teras reruntuhan ke altar di puncak tunggul menara, atau lewati ruang bawah tanah di bawah bukit setelah tuas di teras membuka pintunya; dinding reruntuhan bisa dihancurkan. Di samping setiap dinding reruntuhan ada pintu teralis yang terbuka selama seseorang berdiri di pelat tekannya.

### Cinder Sanctum

Lari Relik di Pendakian Pahlawan dimainkan dengan cara sebaliknya di sini. Setiap markas
menyimpan relik timnya dan Pahlawan Hantu-nya, dan tidak ada altar. **Ambil
relik musuh dari markas mereka lalu bawa ke Pahlawan Hantu milikmu sendiri**
untuk satu poin. Hantu itu harus hidup, dan ia tetap di posnya. Kamu tidak bisa
membawa relikmu sendiri: mengangkatnya di tempat jatuhnya memulangkannya. Tim yang
**unggul 3 poin langsung menang**. Pada menit ke-8 poin terbanyak menang, dan
seri dimenangkan tim yang terakhir mencetak poin. Setiap markas menghidupkan kembali yang mati, dan
hantunya, setiap 2 menit. Bot mengejar relik musuh bersama-sama lalu membawanya
pulang.

Cinder Sanctum (8v8, 5600x2800) memainkannya: sebuah kuil di lereng gunung berapi di antara dua sungai lava. Seberangi lewat jembatan atau jalan tanggul menuju tempat suci di pelatarannya; tuas di pelataran membuka lorong tersembunyi di bawah tempat suci, dan dinding abu bisa dihancurkan. Lava membakar.

## Raja Bukit

**Pimpin Pahlawan Hantu-mu ke altar, lalu kuasai.** Setiap tim punya
**Pahlawan Hantu** di markasnya, hantu yang bertarung dengan kapak dan yang
tidak dimainkan siapa pun. **Altar** ada di tengah, sama jauhnya dari kedua
markas. Di **Threefold Keep**, tiga tim (dua kalau tak ada tim ketiga yang tersedia) memperebutkannya
di atas menara sebuah keep bertembok. Paling banyak 12 poin per tim, dan kalau setiap musuh
berada di moral -60% kamu langsung menang. **Aula
Pahlawan** (8v8, 5000x4400), peta yang mengakhiri Pendakian Pahlawan, adalah aula emas
untuk tiga tim: altar berdiri di atas panggung berpilar dengan enam tangga, di atas alas dengan
sebuah galeri di antara setiap pasang markas, dan sebuah kripta membentang di bawah lantai dari
setiap markas naik ke dalam alas. Pintu-pintu kripta mulai tertutup, dan tuas tim mana pun
membuka ketiganya. Targetkan hantumu dengan
**klik kanan** lalu tekan **Space** untuk menyuruhnya mengikutimu: ia berjalan
bersamamu dan melawan apa yang kamu lawan. Tekan Space padanya lagi dan ia
diam di tempatnya berdiri, melawan musuh mana pun yang mendekat. Kalau kamu mati atau
keluar, ia tetap diam. Dengan hantumu ditargetkan, bingkainya menyebutkan siapa yang ia
ikuti, atau bahwa ia diam. Sebuah notifikasi menyebutkan siapa yang diikuti Pahlawan Hantu-mu
setiap kali itu berubah, dan nama di atas kepalanya menunjukkan pemimpinnya.

Hantumu punya 640 Darah, dan mengayunkan kapaknya dengan **Cyclone Axe**,
**Disrupting Chop** dan **Swift Chop**, entah mengikuti atau diam. Ia
makin kuat makin tinggi kamu di Pendakian: level 24 di Threefold Keep,
28 di Aula Pahlawan. **Bunuh hantu tim lawan** dan setiap
anggota timmu mendapat **dorongan moral +10%**, yang lebih dulu menghapus
penalti kematian dan tidak pernah melebihi +10%. Bunuh lagi setelah ia bangkit
dan kamu mendapatkannya lagi.

Pimpin ia ke atas atau melewati altar dan ia naik ke altar lalu tetap
di sana. Di sana ia melawan musuh mana pun di sampingnya, tapi tidak pernah turun untuk mengejar
musuh. Hantu di altar merebutnya sendiri: 5 detik berdiri
diam, bar rapalnya terisi, tanpa melawan siapa pun. Interupsi atau knockdown memotong perebutan itu, dan
ia memulainya lagi begitu bisa. Ia hanya bisa merebut altar selama tak ada yang
menguasainya, atau selama hantu milik penguasanya mati. Saat perebutan selesai,
altar menjadi milik timmu.

Tim yang menguasai altar mencetak satu poin setiap 30 detik ia
mempertahankannya, bahkan selagi hantunya sendiri mati, sampai tim lain merebutnya.
Setiap poin diumumkan, seperti relik yang mencetak poin. Hantu yang mati bangkit
di markasnya 2 menit kemudian, dalam keadaan diam, di sini dan di Lari Relik. Di Rebut Titik ia bangkit bersama gelombang markas berikutnya. Di
peta yang punya pendeta, ia bangkit bersama gelombang pendeta berikutnya, tapi hanya
selama pendeta timnya hidup. Di peta lain mana pun, hantu yang mati tetap mati,
dan +10%-nya hanya bisa didapat sekali. Ia
bukan pemain: kematiannya tidak mengurangi moral dan tidak dihitung dalam
pemusnahan tim.

Yang mati tetap tergeletak sampai sekutu membangkitkan mereka, dan setiap kematian mengurangi
moral. Habisi tim lawan untuk langsung menang. Setelah 8 menit tim
dengan poin lebih banyak menang; poin sama berarti seri. Kill tidak memberi poin.

Papan skor menampilkan poin, milikmu lebih dulu, dan waktu.

Bot juga mengincar altar: selama timmu tidak menguasainya, yang
paling dekat dengan Pahlawan Hantu-mu mengambilnya, kecuali kamu sendiri sudah hampir
mengambilnya; penyembuh atau bot yang terluka parah hanya pergi kalau tak ada yang lain bisa.
Ia memimpin hantu ke altar dan menyuruhnya diam di sana, dan
sisanya menunggu di dekat altar. Bot yang memimpin hantu tidak berhenti untuk bertarung di
jalan; yang lain meninggalkan altar hanya untuk melawan musuh yang masuk ke
jangkauan mantra. Selama timmu tidak menguasai altar, setiap bot membunuh Pahlawan Hantu
tim lawan lebih dulu begitu hantu itu berdiri di altar dalam jangkauan mereka:
dialah satu-satunya musuh yang mencegah hantumu merebutnya.

Threefold Keep memainkannya (4v4 dan 8v8, 5000x4400): sebuah keep di atas bukit di dataran tinggi, untuk tiga tim. Naiki jalan di atas tembok lewat tangga di samping gerbangmu lalu seberangi jalan lintas ke bukit, kemudian naik ke altar di atas menara. Sebuah tuas di tiap pelataran membuka ketiga gerbang, lorong-lorong di bawah tembok.

## Rebut Titik

**Kuasai kuil-kuilnya.** Peta punya lima **kuil**: satu di dekat setiap markas
dan tiga di antaranya, yang di tengah berada di tempat terbuka. Berdirilah di kuil untuk
merebutnya. Setiap anggota timmu di atasnya adalah satu **pip**, Pahlawan Hantu-mu
empat; pet, minion dan roh tidak dihitung. Dengan empat pip, kuil
netral menjadi milikmu dalam 8 detik, dengan dua dalam 16, sendirian dalam 32; lebih dari empat
tidak lebih cepat. Musuh di atasnya membatalkan pip-mu satu lawan satu: tiga dari kalian
melawan dua dari mereka merebutnya dengan satu pip, dalam 32 detik, delapan lawan
dua dengan empat, dan pip yang sama menahannya tetap. Dengan tiga tim, tim
terkuat menggerakkannya dengan pip-nya dikurangi pip gabungan kedua tim lain; kalau
dua tim lain itu lebih banyak, tak ada yang merebut, dan kuil yang dimiliki siapa pun
hanya dikuras kembali menjadi netral. Kuil yang dimiliki tim lain dikuras dulu menjadi
netral, lalu diisi untukmu, jadi merebutnya butuh waktu dua kali lipat. Kalau kamu
pergi, kemajuannya tetap di tempatnya; kuil yang kamu miliki tetap milikmu
sampai musuh merebutnya. Kuil tampil di kompas sebagai □ dalam warna pemiliknya, berkedip dalam
warna perebutnya selama sedang direbut. Di luar layar, panah di tepi menunjuk ke masing-masing,
dengan tanda pemiliknya dan seberapa jauh ia direbut.

Setiap 30 detik, setiap kuil yang dimiliki timmu mencetak satu poin, dan sebuah notifikasi
dan suara mengumumkan poin yang dicetak setiap pihak. Setiap 60 detik waktu laga, anggota timmu yang mati bangkit di kuil markasmu dengan Darah dan Energi penuh, bahkan kalau ada musuh berdiri di sana, kecuali moral mereka sudah di titik terendah. Setiap kematian mengurangi moral, dan hantu bangkit pada gelombang yang sama, di tempatnya sendiri.
Unggul **20 poin** dari setiap tim lain untuk
langsung menang. Pemusnahan tim tidak mengakhiri laga, tapi tim yang semua pemainnya sudah keluar tersingkir. Setelah 8 menit tim dengan poin lebih banyak menang; kalau poin
sama, tim yang menguasai lebih banyak kuil, lalu tim yang terakhir unggul
sendirian, dan kalau tak pernah ada, hasilnya seri. Kill tidak memberi poin.

Setiap kuil adalah alas batu yang membawa bejana kristal, di dalam lingkaran di tanah yang menunjukkan
di mana berdiri dihitung. Kuil yang belum dimiliki siapa pun berwarna abu-abu tanpa cahaya dalam
lingkaran batu yang samar. Selama sebuah tim merebutnya, bejana terisi dari bawah dengan warna tim itu,
seberkas cahaya naik darinya, dan busur di sekeliling lingkaran menunjukkan seberapa jauh kemajuannya;
pengurasan mengosongkannya dengan cara yang sama. Saat tim-tim di atasnya saling meniadakan, tidak
ada yang bergerak: bibir bejana dan lingkarannya berubah menjadi garis-garis warna mereka di bawah ✕.
Kuil yang dimiliki bersinar dalam warna pemiliknya, berdenyut pelan, dengan cahaya lembut di dalam
lingkarannya, dan menyala terang saat berpindah tangan. Warna tidak pernah menjadi satu-satunya
petunjuk: tanda timmu ●, musuh ▲, dan tim ketiga ◆, di bagian depan kuil yang dimiliki tim itu dan di
atas kuil yang sedang direbutnya. Papan skor menampilkan poin, milikmu lebih dulu, dan waktu.

Bot menyebar ke kuil-kuil yang belum dimiliki timmu dan berdiri
di sana sampai kuil itu direbut. Musuh dalam jangkauan mantra tidak memancing mereka
pergi: mereka naik ke kuil yang terjangkau dan bertarung dari sana.

Scarred Earth (4v4 dan 8v8, 5400x2800) memainkannya: medan perang penuh kawah saat senja. Kuil-kuilnya berdiri di atas menara pengepungan yang hancur, yang di tengah di geladak menara besar, masing-masing di samping kawah; tuas di menara membuka dua parit di bawah medan, dan pagar kayu yang hancur bisa dirobohkan.

Di Pendakian Pahlawan, The Warden's Gallery (8v8, 5200x2500) memainkannya: galeri patung bermandikan cahaya matahari di bawah jendela atap. Kuil tengah berdiri di puncak alas besar, dan tiap tim punya tiga di dekat serambinya, satu di atas alas; tuas di alas besar membuka dua ruang bawah tanah di bawah lantai, dan patung yang roboh bisa dihancurkan.

## Lobi Tim

Lobi yang di-host tidak memulai laga saat semua orang siap. Lobi itu membuka Lobi Tim lebih dulu, tempat setiap sisi memilih satu Build
Tim bersama lalu membagi karakter-karakternya. Di Pendakian Pahlawan dan
GvG satu sisi sebesar tim mode itu (8), yang ditampilkan **Ukuran
tim** di bilah samping, terkunci. Di Arena Tim, pemimpin party memilih 2v2, 4v4 atau
8v8 dengan panah-panahnya selama party belum mengantre, dan anggota
party lainnya melihatnya terkunci. Ukurannya dimulai dari ukuran yang terakhir dipilih pemimpin
di Arena Tim, 4v4 pada awalnya. Party tidak pernah memilih ukuran yang lebih kecil dari jumlah pemainnya,
dan party yang pemainnya sebanyak ukurannya tidak menerima siapa pun lagi ("Party
penuh."). Dua party hanya pernah bertemu pada ukuran yang sama, dan jendela ikon
antrean di bilah atas menyebutkannya: "Arena Tim 2v2". Di Game Host, host mengatur
ukuran tim dengan panah-panahnya, 1v1 sampai 8v8, sebelum Lobi Tim,
dan kedua sisi bermain persis sebanyak itu; Lobi Tim tidak menampilkan Ukuran tim. Tamu melihat ukuran milik host, terkunci. Daftar peta host,
di atas tim, hanya menampilkan peta yang dibuat untuk ukuran itu, dan ukuran yang tidak cocok dengan peta
memindahkan lobi ke peta pertama yang cocok. Ukurannya tidak pernah di bawah jumlah pemain
satu sisi, dan sisi yang pemainnya sebanyak ukuran tim tidak menerima
siapa pun lagi. Laga 1v1 menampilkan semua karaktermu, anggota tim diberi label dengan
timnya, karakter aktifmu ditandai: klik salah satunya untuk memainkannya.
**Keluar** di timmu
mengeluarkanmu dari tim tanpa meninggalkan lobi.
Party di Arena Tim, Pendakian Pahlawan atau GvG ([Menjadi host atau bergabung
ke laga](getting-started.md#menjadi-host-atau-bergabung-ke-laga)) mendapat Lobi Tim
hanya untuk sisinya sendiri, sebesar tim mode itu (ukuran pilihan di Arena Tim, 8
untuk yang lain) berapa pun jumlah orang di party, begitu host-nya membuka mode itu;
bot mengisi kursi yang tidak diklaim siapa pun, dan party masuk antrean begitu lobi itu selesai.
Rel tetap ada di sampingnya, beserta Ukuran tim: entri lain mana pun di rel
meninggalkan Lobi Tim dan membuka entri itu.
Selama mengantre kamu boleh melihat-lihat mode lain: party mempertahankan
mode dan ukurannya sampai keluar dari antrean.
Di Arena Tim dan GvG, party yang sudah menunggu 30 detik memainkan pemanasan
melawan bot, tetap di antrean, sampai tim ditemukan
([pemanasan](getting-started.md#menjadi-host-atau-bergabung-ke-laga)).
Begitu semua orang di party sudah keluar dari pemanasan, pemanasan itu berakhir
dan tidak ada yang baru dimulai sendiri: host menekan
**Mulai pemanasan sekarang** untuk memainkan satu lagi.
Setiap tahap berakhir begitu semua orang di Lobi Tim siap, berapa pun
lamanya: tidak ada batas waktu. Memberi suara dan mengambil kursi menandaimu siap.

![Arena Tim: panah ukuran tim di bagian bawah rel, dan tim lobimu untuk bergabung](../img/team-arena-1.png)

![Setelah bergabung: kamu ada di timmu sebagai host, belum siap](../img/team-arena-2.png)

**Voting.** Siapa pun di sebuah sisi boleh mengusulkan Build Tim yang ukurannya persis sama dengan
ukuran sisinya, satu usulan per orang. Build Tim-mu terbuka dari tab **Build
Timmu** di kanan: cari berdasarkan nama, dan klik salah satunya untuk mengusulkannya, atau klik
lagi usulanmu untuk menariknya. **Ubah**, di samping masing-masing, membukanya di Pembuat Tim
sementara kursimu tetap kamu pegang: Simpan atau Kembali membawamu kembali ke lobi, dan menyimpan
build yang kamu usulkan akan mengusulkannya lagi seperti sekarang. Esc menutup laci itu. Hanya Build Tim-mu dengan ukuran itu dan
tanpa masalah yang ditampilkan; laci itu menyebutkan berapa banyak build ukuran lain yang
tidak ditampilkan. Siapa pun boleh memberi suara untuk salah satu usulan
sisinya, termasuk usulannya sendiri, atau untuk kartu **Acak**,
selalu yang terakhir, bahkan saat tak ada yang mengusulkan. Sesudahnya, kartu **Belum Memberi Suara**
mendaftar siapa di sisimu yang belum memberi suara. Setiap usulan adalah kartu
yang menampilkan namanya, siapa yang mengusulkannya, setiap anggota memegang senjatanya, dengan skill-skillnya, dan
inisial siapa saja yang memilihnya: klik kartu untuk memberi suara, atau kartu lain untuk
mengubah suaramu; suara tidak bisa ditarik kembali. Tak ada yang diusulkan untukmu: menu hanya
membuat dan mengedit Build Tim. Usulan baru menggantikan usulan lamamu, dan
suara untuknya kembali nol. Suara terbanyak menang. Kalau seri, suara
kapten yang menentukan: host di sisi host, yang paling awal
bergabung di sisi lain. Selain itu, satu dari yang seri dipilih secara acak.
Kalau kartu Acak menang, atau sisi itu tak punya pemain, sisi itu memainkan tim preset acak seukurannya, jenis
yang diberikan Pembuat Tim di awal; sisi berisi satu orang memainkan build awal
acak. Party yang mengantre dan rencana timnya tidak diterima (kursi kosong, build
ilegal) juga memainkan tim preset acak, dan diberi tahu soal itu saat
laga dibuka. Setiap sisi mengacak sendiri, jadi keduanya bisa memainkan tim yang sama.
Tak ada sisi yang melihat usulan, suara, atau pilihan sisi lain.

**Klaim.** Karakter-karakter dari build terpilih adalah kursi, masing-masing berupa karakter
yang memegang senjatanya di atas skill-skillnya: klik kursi kosong
untuk mengambilnya, atau kursi kosong lain untuk pindah, siapa cepat dia dapat, satu per orang. Kartu **Belum Memilih** sesudah kursi-kursi mendaftar siapa yang belum punya kursi. Klaim menunggu sampai setiap pemain punya kursi, dan
bot memainkan sisanya, dengan nama karakternya. Lalu laga dimulai, atau party yang mengantre
masuk ke antrean.

Siapa pun yang keluar selama Lobi Tim menyerahkan karakternya kepada bot,
jadi sisi itu tetap pada ukurannya, dan tahap itu tidak lagi menunggunya.
Orang yang kehilangan koneksi ditunggu 30 detik, lalu
dianggap sudah keluar. Orang yang bergabung saat itu hanya menonton.

Setelah laga tim dari antrean, pemenangnya otomatis mengantre lagi setelah
20 detik, dan yang kalah (seri juga) kembali ke menu; laga dari lobi
berkode mengembalikan semua orang ke lobi. Sebuah tombol di bawah hasil
melewati waktu tunggu, atau, bagi pemenang, keluar tanpa mengantre.
Pemenang Arena Tim tetap memakai build tim dan kursi tiap pemain untuk pertandingan berikutnya, tanpa lobi tim, kecuali rombongan berubah sejak itu: ada yang keluar, pergi, atau bergabung. Lalu mereka memilih tim lagi.
Jika timmu tidak menang, Hentikan menghentikan hitung mundur itu agar kamu bisa membaca hasilnya; tombolnya lalu membawamu lanjut saat kamu siap.

## Pendakian Pahlawan

Pendakian Pahlawan dari antrean adalah perjalanan menaiki peta-peta GW1, sesuai urutannya: Elite
Zaishen Battle, The Underworld, Fetid River, Burial Mounds, Unholy
Temples, Forgotten Shrines, Golden Gates, The Courtyard, Antechamber,
(The Vault,) lalu Aula Pahlawan. Hanya peta yang sudah dibangun yang ada di
dalamnya, jadi saat ini ada sembilan ronde: The Hollow Deep (Pemusnahan), Blackwater Ford (Pemusnahan Pendeta), Barrow Field (Pemusnahan Pendeta), Cinder Sanctum (Lari Relik, menggantikan Unholy
Temples), Mosslit Cairns (Rebut Titik, menggantikan Forgotten Shrines),
The Brazen Causeway (Pemusnahan Pendeta), Threefold Keep (Raja Bukit), The Warden's Gallery (Rebut Titik, menggantikan Antechamber), lalu Aula Pahlawan. Selagi kamu mencari tim, ikon antrean di bilah atas menyebutkan posisimu, \`Pendakian Pahlawan · ronde 2\`, dan jendela Lobi menampilkan peta ronde itu.
Kamu hanya bertemu tim di ronde yang sama, dan kamu menunggu tim itu
selama apa pun: tidak ada bot yang mengisi. Satu-satunya pengecualian: mulai ronde 2, tim
yang sendirian di rondenya selama 60 detik boleh melompat ke depan. Tim itu bertemu tim yang menunggu di
ronde mana pun yang lebih tinggi sebelum Aula, keduanya memainkan peta milik tim yang lebih tinggi, dan
pemenangnya melanjutkan dari sana. Ronde di peta yang dibuat untuk tiga
tim menunggu tiga tim; dua tim yang sudah menunggu 30 detik untuk tim ketiga
saling berhadapan saja, begitu juga dua tim yang tim ketiganya tidak pernah muncul di
lobi. Menang, dan party-mu otomatis naik ke peta berikutnya setelah 20
detik; menang di Aula, dan kamu tetap di sana untuk mempertahankannya. Kalah, atau keluar dari laga sebelum berakhir, dan Pendakian berikutnya
dimulai lagi dari ronde 1; begitu juga kalau kamu keluar dari antrean atau party. Laga
yang kalah karena host-nya keluar mempertahankan rondemu.

Aula mengundi satu dari tiga mode untuk setiap laga: Raja Bukit, Lari Relik atau Rebut Titik, untuk dua atau tiga tim. Dengan dua tim, markas ketiga tetap tertutup, begitu juga titik rebut di kedua galerinya. Laga di Aula berlangsung 11 menit dan poin terbanyak menang; Rebut Titik juga berakhir lebih cepat kalau ada keunggulan 20 poin. Kematian tidak mengurangi moral. Yang mati kembali bersama-sama di markasnya setiap menit penuh waktu laga, jadi tim yang habis tidak otomatis kalah, tapi tim yang semua pemainnya sudah keluar tersingkir. Di Raja Bukit, tim yang menguasai altar terus mencetak poin setelah hantunya mati, sampai tim lain merebutnya, dan anggotanya yang mati kembali di altar. Kalau seri, kemenangan jatuh ke tim yang terakhir mencetak poin, atau di Rebut Titik ke tim dengan kill paling akhir.

**Ruang Besi.** Aula hanya terbentuk setiap 12 menit menurut jam UTC, pada :00, :12, :24, :36 dan :48. Sampai saat itu party-mu menunggu di Ruang Besi: ikon antrean menampilkan waktu sampai pembukaan berikutnya dan siapa yang menguasai Aula. Pada setiap pembukaan, penguasa Aula bertemu sampai dua penantang, atau sampai tiga penantang bertemu kalau tak ada yang menguasainya. Hanya party yang sudah menunggu sebelum pembukaan yang ikut, dan sisanya di luar kursi itu menunggu pembukaan berikutnya. Penguasa yang tak punya lawan tetap menguasai Aula dan menunggu, tanpa kemenangan yang dihitung, dan penantang tunggal juga menunggu. Saat sebuah party memenangkan Aula, setiap game yang terbuka menyebutkan siapa yang kini menguasainya: pemimpinnya, atau tag guild-nya kalau lebih dari separuh party memakai tag yang sama.

Setiap perjalanan dimulai dengan **Elite Zaishen Battle**, tanpa antrean: party-mu melawan enam Zaishen yang dimainkan bot (2 Monk, seorang Elementalist dan 3 lainnya). Pertarungan ini berlangsung di arena upacara (8v8, 5400x2400): tribun bertingkat di utara dan selatan, patung di atas alas di lantai yang cekung, dan ruang bawah tanah di bawah setiap tribun, yang jeruji gerbangnya dibuka oleh tuas di tribun seberang. Waktu mulai berjalan saat salah satu dari kalian melewati garis start di tengah arena atau Zaishen pertama mati, mana yang lebih dulu. Bunuh keenamnya dalam waktu kurang dari 30 detik dan party memulai perjalanan dengan moral +10%; kurang dari 60, +8%; kurang dari 80, +6%; kurang dari 100, +4%; kurang dari 120, +2%; lebih lambat, tidak dapat apa-apa. Menang dan party-mu otomatis mengantre untuk peta pertamanya. Kalau timmu habis, atau masih ada Zaishen yang hidup saat batas 8 menit tercapai, perjalanan berakhir.

Setiap kemenangan dalam perjalanan memberi **ketenaran**: 1, 2, 3, 4, 6, 8, 12, 16, 20, 24, 28, 32, 36 untuk tiga belas yang pertama, lalu masing-masing 40, paling banyak 300 sehari (hari berganti pukul 15:00 UTC). Elite Zaishen Battle tidak memberi apa-apa. Total ketenaranmu menentukan **peringkat pahlawan**-mu, dari 1 pada 25 ketenaran sampai 15 pada 100.000, ditampilkan sebagai ★ dan angka di samping namamu. Opsi > pemain menampilkan keduanya. Keduanya disimpan di perangkatmu.

Moralmu terbawa sepanjang perjalanan: penalti kematian atau dorongan yang kamu miliki saat
memenangkan sebuah peta adalah moral awalmu di peta berikutnya, dari −60% sampai +10%.
Perjalanan yang berakhir, atau pemain yang bergabung di tengah perjalanan, dimulai dari 0. Tab-mu
sendiri mengingatnya, sampai kamu menutupnya.

Tim memilih sekali, di Lobi Tim peta pertamanya, dan mempertahankan
Build Tim dan kursinya untuk sisa perjalanan: setelah menang ia mengantre
lagi tanpa voting dan tanpa klaim. Orang yang keluar di tengah perjalanan membebaskan
kursinya tapi tidak build-nya. Pendatang baru di party di antara peta mendapat
klaim atas kursi kosong saja (**Kosong: build Monk**), dan memainkan
build kursi itu; kursi kosong yang tidak diklaim siapa pun menjadi milik bot. Kekalahan dimulai
dari awal: perjalanan berikutnya voting lagi. Begitu juga mengikuti host-mu ke
party lain, yang host-nya tidak bisa menjamin perjalanan lama. Ronde diingat oleh
host party-mu, dan hanya sampai kamu menutup tab. Lobi Pendakian
Pahlawan yang dimasuki lewat kode memainkan peta ronde 1.

Party yang kurang dari 8 orang mengantre dengan bot di kursi-kursi kosongnya, memakai Build Tim-nya, tapi satu sisi selalu punya paling tidak satu manusia, dan tim yang seluruhnya bot tidak pernah menjadi lawan. Kalau manusia terakhir di satu sisi keluar dari laga, sisi itu menyerah dan perjalanannya berakhir.

**Barrow Field** (8v8, 5400x2600) adalah arena Pendakian, dan juga pilihan di Game Host: Pemusnahan Pendeta
di padang gundukan makam saat senja, dengan pendeta menghidupkan kembali yang mati setiap 2 menit.
Panjat sebuah gundukan untuk tempat tinggi, atau lewati jalur makam di bawahnya begitu tuas
di gundukan seberang membuka gerbangnya. Bawa benderamu
ke atas **Suar Badai** di tengah dan suar itu menyambar satu musuh acak dalam
jangkauannya dengan 50 damage lightning setiap 2,5 detik, sampai tim lawan
menancapkan benderanya di sana. Setiap sambaran adalah petir dari suar ke siapa pun yang terkena,
terlihat oleh kedua tim.

Tiga arena Pendakian juga bisa dipilih di Game Host: **The Hollow Deep** (Pemusnahan 8v8, 6200x2400, di gua gelap: seberangi jembatan tali di atas jurang, panjat langkan tengah, atau lewati ruang bawah tanah di bawahnya setelah tuas di sebuah teras batu membuka gerbangnya),
**Blackwater Ford** (Pemusnahan
Pendeta 8v8, 5200x2800, di sebuah arungan sungai yang gelap: arungi arungan yang dangkal, seberangi jembatan rusak di atas
kincir yang bertumpu pada pilar-pilarnya, atau lewati gorong-gorong di bawah jembatan setelah tuas di kincir membuka
gerbangnya; pendeta menghidupkan kembali yang mati setiap 2 menit) dan
**Mosslit Cairns** (Rebut Titik 8v8, 5400x3000, di lima bukit tumpukan batu yang berpendar oleh lumut saat senja: panjat tumpukan batu lewat tangganya, kuasai tumpukan batu besar di tengah, atau ambil terowongan akar di bawah bukit-bukit selatan setelah tuas di tumpukan batu utara membuka gerbangnya; dinding akar bisa dihancurkan). Yang keempat adalah **The Brazen Causeway** (Pemusnahan Pendeta 8v8, 5600x2800, di jalan lintas batu yang ditinggikan di atas rawa saat senja: berbaris menyusuri jalan lintas itu setelah tuas di rumah gerbang di ujung sana membuka gerbang perunggunya, seberangi rawa menuju tangga di tengahnya, atau menyelinap lewat gorong-gorong di bawahnya; pendeta menghidupkan kembali yang mati setiap 2 menit).

Sebuah peta bisa punya **gerbang**: tembok yang menghentikan tubuh, tembakan dan pandangan selagi
tertutup. Berdirilah di pelat penekan sebuah gerbang untuk membukanya. Gerbang menutup saat
tak ada lagi yang berdiri di pelat, mendorong siapa pun yang ada di ambang pintu ke sisi
yang lebih dekat dan menghentikan tembakan yang masih melintas, dan tidak bisa dibuka
lagi selama setengah detik. Pelat dalam warna sebuah tim hanya merespons
tim itu. Bot berdiri di pelat timnya sendiri saat tak ada musuh di dekatnya.

## Tiga tim

Dalam laga tiga tim, tim ketiga digambar dengan warna hijau limau, di samping biru
pihakmu dan merah pihak lain, dan membawa ◆ di depan tag namanya,
baris skornya dan tabel akhir laganya, jadi tim itu tidak pernah dibedakan hanya lewat warna.
Papan skor menampilkan timmu lebih dulu, lalu yang lain secara berurutan, dan tabel akhir laga menaruh
timmu lebih dulu, lalu pemenangnya.

## Catatan laga

Setiap laga yang dimainkan sampai selesai, di mode apa pun dan termasuk bot,
diterbitkan oleh host-nya sebagai catatan laga publik di relay Nostr
yang dipakai game. Siapa pun bisa membacanya, dan tidak ada cara untuk menolak. Sebuah catatan
memuat mode, peta, kapan laga berakhir dan berapa lama berlangsung, siapa yang
menang dan mengapa, serta nama dalam game, tag guild dan build setiap pemain (kode
template GW1-nya: profesi, atribut dan bar skill, tanpa
peralatan), dengan bot ditandai sebagai bot. Kunci pemain publik setiap manusia juga
ada di dalamnya, dan menggambar signet mereka, perisai di samping nama mereka; signet
hanyalah kunci yang dilaporkan host laga. Nama dalam game dan kuncimu
ada di setiap catatan laga yang kamu mainkan, jadi siapa pun bisa menautkan laga-laga itu satu
sama lain. Tak ada hal lain yang bisa mengidentifikasimu: tanpa alamat, tanpa id
peer, tanpa lobi. Laga yang berakhir karena host-nya keluar, atau yang ditinggalkan semua orang,
tidak diterbitkan. Catatan dilaporkan oleh host, jadi host bisa
salah mencatat; tak ada yang mencocokkannya dengan laga.

Lihat di halaman **Laga**, di bawah Pembuat Tim: 50 terbaru dari 7 hari terakhir,
yang terbaru di depan, dengan yang baru muncul seiring dimainkan. Satu baris adalah satu
garis: manusia yang bermain, masing-masing sebagai signet dan ikon profesi utama
mereka, tanpa nama dan tanpa bot. Pemenang di depan, digarisbawahi, lalu pembatas
dan yang kalah, diredupkan; hasil seri menampilkan setiap tim bergiliran. Sisi
yang lebih banyak dari yang muat diakhiri **+N** untuk sisanya: satu per sisi di
ponsel, lebih banyak saat baris melebar, hingga delapan. Lalu peta, durasi dan waktunya; di ponsel
durasi ditinggalkan untuk baris yang dibuka dan waktunya dipersingkat menjadi 5m atau 2j. Setiap baris ditandai **laporan host**. Klik salah satunya untuk
melihat tim-timnya, satu tab per tim, pemenang lebih dulu: kartu tim. **Klon** menyalin tim dari
laga yang sudah selesai ke Build Tim-mu, build setiap pemain dengan
nama mereka, lalu membukanya. Di sisi 1v1, Klon menyimpan build pemain itu sebagai karakter baru lalu membukanya, karena Build Tim berukuran 2, 4 atau 8.

Setiap baris diawali ikon modenya, dan ikon serta tepi kiri baris
berwarna sesuai mode: oranye Acak, biru Tim, emas Pendakian,
ungu GvG, hijau Host. Di atas daftar, chip menyaringnya berdasarkan **Jenis**
(Acak, Tim, Pendakian, GvG, Host) dan **Ukuran** (1v1, 2v2, 4v4, 8v8):
tekan berapa pun, dan sebuah laga tampil kalau cocok dengan satu jenis yang ditekan dan satu
ukuran yang ditekan; kelompok yang tak satu pun ditekan meloloskan semuanya. Ukuran adalah
tim terbesar, termasuk bot, jadi Game Host 3v2 tidak cocok dengan ukuran mana pun.
Chip tetap seperti yang kamu tinggalkan sampai halaman dimuat ulang.

**Pertandinganku**, setelah chip, menampilkan laga milikmu sendiri
sebagai gantinya: 50 terakhir yang disimpan peramban ini untuk kunci
pemainmu saat ini, yang terbaru dulu, berapa pun umurnya, dipublikasikan
atau tidak, termasuk Elite Zaishen Battle. Jenis dan Ukuran tetap
menyaringnya, dan timmu ditandai **Kamu**. Buka salah satu untuk tiga
tab: **Build**, tim-timnya dengan Klon seperti di atas; **Statistik**,
tabel skor yang ditampilkan panel akhirnya; dan **Diagram**, grafiknya.
Semuanya hanya disimpan di peramban ini.

**Tonton**, di samping tab-tab itu, memutar laga itu lagi, dari sisi
karaktermu. Tekan **Jeda** atau Spasi untuk menghentikan dan
melanjutkannya, dan pilih kecepatan: 0.5x, 1x, 2x, atau 4x. Klik atau
seret linimasa untuk melompat ke momen mana pun; setiap tanda di sana
adalah kematian, milik timmu dengan warna timmu. Melompat mundur dalam
laga yang panjang bisa memakan waktu. Tab mengikuti pemain berikutnya.
Di akhir, **Tonton lagi** memulainya dari awal dan **Kembali ke Laga**
keluar; menu ☰ bisa dipakai keluar kapan saja. Peramban ini menyimpan
tayangan ulang 50 laga terakhirmu. Laga tanpa tayangan ulang tidak
menampilkan **Tonton**: kamu keluar sebelum laga berakhir, atau
tayangan ulangnya sudah tidak ada. Tayangan ulang hanya bisa diputar
di versi game tempat ia direkam, jadi setelah pembaruan laga itu
menyebutkan versi yang dibutuhkannya. Jubah dan kosmetik tidak
direkam.

Di atas chip, strip **Aula Pahlawan** menampilkan 20 penguasaan terakhir, yang terbaru di depan: penguasa (tag guild atau nama pemimpinnya), orang-orang tim pemenang, kapan kemenangan terbarunya berakhir dan, mulai dua kemenangan, berapa kali berturut-turut. Satu penguasaan adalah rangkaian kemenangan Aula tanpa putus oleh satu penguasa. Strip ini membaca catatan di halaman ini, mengabaikan chip, dan disembunyikan kalau tak satu pun catatan itu kemenangan Aula. Seperti setiap catatan, isinya adalah apa yang dilaporkan host setiap laga, dan tak ada yang memeriksanya.

## Peringkat

Pertandingan dari antrean tanpa bot adalah pertandingan peringkat: lihat [Peringkat](ranking.md).
`;export{e as default};
//# sourceMappingURL=modes-CSbow_r1.js.map