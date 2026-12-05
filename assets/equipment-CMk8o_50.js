var e=`# Trang bị

Phần **Trang bị** của trình sửa build chứa vũ khí và giáp của bạn. Kéo vũ
khí và món tay phụ từ thư viện bên phải, hoặc nhấn vào một món để trang bị
nó. Giáp được chọn trên hình nhân, bên dưới.

## Bộ vũ khí

Bạn mang tối đa **bốn bộ vũ khí**, mỗi bộ gồm một vũ khí và, nếu vũ khí để
trống một tay, một món tay phụ như ![Shield](../../../apps/web/public/icons/offhand/shield.svg) **Shield** hoặc ![Focus](../../../apps/web/public/icons/offhand/focus.svg) **Focus**. Bộ 1 là bộ bạn dùng
khi bắt đầu; các bộ khác có thể để trống.

Trong trận, đổi bộ bằng **1 đến 4** (**F1 đến F4** với phím Classic). Việc
đổi bộ chờ lần thi triển hoặc cú vung bạn đang làm kết thúc; di chuyển hoặc
Esc sẽ đổi ngay. Không có thời gian chờ. Đòn tấn công của bạn, các kỹ năng
cần một loại vũ khí nhất định, và Năng lượng tối đa của bạn đều theo bộ đang
cầm trên tay.
Staff tự chứa 10 Năng lượng, còn Focus 6, hoặc 12 khi bạn đáp ứng yêu cầu
của nó.

Vũ khí cần cấp 9 ở thuộc tính của nó: dưới mức đó, nó chỉ gây một phần ba
sát thương, và trình sửa báo điều này bằng chữ đỏ. ![Sword](../../../apps/web/public/icons/weapon/sword.svg) **Sword** luôn thuộc
Swordsmanship, nhưng ![Staff](../../../apps/web/public/icons/weapon/staff.svg) **Staff**, ![Wand](../../../apps/web/public/icons/weapon/wand.svg) **Wand**, Shield hay Focus được làm cho một thuộc
tính bạn chọn: nhấn vào tay tương ứng trên hình nhân (**6** cho vũ khí,
**7** cho tay phụ) và chọn một thuộc tính.

## Mod vũ khí

Mỗi vũ khí và món tay phụ có các ô cho mod: một **tiền tố**, một **hậu tố**
và một **khắc chữ**. Nhấn vào tay trên hình nhân, hoặc hàng của nó bên cạnh,
để chọn; mỗi mod đều ghi tác dụng của nó. ![Wand](../../../apps/web/public/icons/weapon/wand.svg) **Wand**, ![Shield](../../../apps/web/public/icons/offhand/shield.svg) **Shield** và ![Focus](../../../apps/web/public/icons/offhand/focus.svg) **Focus** không nhận
tiền tố; tay không thì không nhận mod nào. Mod luôn ở giá trị tốt nhất, và
mỗi bộ vũ khí mang mod riêng, nên đổi bộ cũng đổi mod của chúng: Máu và Năng
lượng tối đa thay đổi theo bộ đang cầm. Đổi vũ khí sẽ giữ những mod vẫn còn
hợp với nó và báo cho bạn mod nào đã bị bỏ.

| Mod                       | Ô        | Hợp với                                                             | Tác dụng                                                                                                                |
| ------------------------- | -------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Defensive                 | Tiền tố  | ![Staff](../../../apps/web/public/icons/weapon/staff.svg) **Staff** | Giáp +5                                                                                                                 |
| Hale                      | Tiền tố  | Staff                                                               | +30 Máu                                                                                                                 |
| Insightful                | Tiền tố  | Staff                                                               | Năng lượng +5                                                                                                           |
| of Defense                | Hậu tố   | mọi vũ khí võ, Staff                                                | Giáp +5                                                                                                                 |
| of Fortitude              | Hậu tố   | mọi vũ khí võ, Staff, Shield, Focus                                 | +30 Máu                                                                                                                 |
| of Shelter                | Hậu tố   | mọi vũ khí võ, Staff                                                | Giáp +7 (chống sát thương vật lý)                                                                                       |
| of Warding                | Hậu tố   | mọi vũ khí võ, Staff                                                | Giáp +7 (chống sát thương nguyên tố)                                                                                    |
| "Cast Out the Unclean"    | Khắc chữ | Shield, Focus                                                       | Giảm 20% thời lượng ![Dịch Bệnh](../../../apps/web/public/icons/status/disease.svg) **Dịch Bệnh** trên bạn              |
| "Fear Cuts Deeper"        | Khắc chữ | Shield, Focus                                                       | Giảm 20% thời lượng ![Chảy Máu](../../../apps/web/public/icons/status/bleeding.svg) **Chảy Máu** trên bạn               |
| "I Can See Clearly Now"   | Khắc chữ | Shield, Focus                                                       | Giảm 20% thời lượng ![Blinded](../../../apps/web/public/icons/status/blind.svg) **Blinded** trên bạn                    |
| "I have the power!"       | Khắc chữ | mọi vũ khí võ                                                       | Năng lượng +5                                                                                                           |
| "Leaf on the Wind"        | Khắc chữ | Shield, Focus                                                       | Giáp +10 (chống sát thương băng)                                                                                        |
| "Like a Rolling Stone"    | Khắc chữ | Shield, Focus                                                       | Giáp +10 (chống sát thương đất)                                                                                         |
| "Live for Today"          | Khắc chữ | Focus                                                               | Năng lượng +15, hồi Năng lượng -1                                                                                       |
| "Not the face!"           | Khắc chữ | Shield, Focus                                                       | Giáp +10 (chống sát thương va đập)                                                                                      |
| "Only the Strong Survive" | Khắc chữ | Shield, Focus                                                       | Giảm 20% thời lượng ![Suy Yếu](../../../apps/web/public/icons/status/weakness.svg) **Suy Yếu** trên bạn                 |
| "Pure of Heart"           | Khắc chữ | Shield, Focus                                                       | Giảm 20% thời lượng ![Trúng Độc](../../../apps/web/public/icons/status/poison.svg) **Trúng Độc** trên bạn               |
| "Riders on the Storm"     | Khắc chữ | Shield, Focus                                                       | Giáp +10 (chống sát thương sét)                                                                                         |
| "Seize the Day"           | Khắc chữ | Staff, Wand                                                         | Năng lượng +15, hồi Năng lượng -1                                                                                       |
| "Sleep Now in the Fire"   | Khắc chữ | Shield, Focus                                                       | Giáp +10 (chống sát thương lửa)                                                                                         |
| "Soundness of Mind"       | Khắc chữ | Shield, Focus                                                       | Giảm 20% thời lượng ![Choáng Váng](../../../apps/web/public/icons/status/dazed.svg) **Choáng Váng** trên bạn            |
| "Strength of Body"        | Khắc chữ | Shield, Focus                                                       | Giảm 20% thời lượng ![Vết Thương Sâu](../../../apps/web/public/icons/status/deep-wound.svg) **Vết Thương Sâu** trên bạn |
| "Swift as the Wind"       | Khắc chữ | Shield, Focus                                                       | Giảm 20% thời lượng ![Què Quặt](../../../apps/web/public/icons/status/crippled.svg) **Què Quặt** trên bạn               |
| "The Riddle of Steel"     | Khắc chữ | Shield, Focus                                                       | Giáp +10 (chống sát thương chém)                                                                                        |
| "Through Thick and Thin"  | Khắc chữ | Shield, Focus                                                       | Giáp +10 (chống sát thương xuyên)                                                                                       |

### Tiền tố vũ khí võ khi đánh trúng

| Tiền tố                      | Hợp với                    | Tác dụng khi đánh trúng                                   |
| ---------------------------- | -------------------------- | --------------------------------------------------------- |
| Vampiric                     | mọi vũ khí võ              | hút 3 Máu (5 với Hammer, Scythe, Bow); hồi Máu -1         |
| Zealous                      | mọi vũ khí võ              | nhận 1 Năng lượng; hồi Năng lượng -1                      |
| Sundering                    | mọi vũ khí võ              | 20% cơ hội +20% xuyên giáp                                |
| Furious                      | vũ khí võ, trừ Bow         | 10% cơ hội nhân đôi adrenaline                            |
| Barbed, Crippling, Poisonous | vũ khí võ, trừ Hammer      | Chảy Máu, Què Quặt, Trúng Độc do bạn gây kéo dài thêm 33% |
| Cruel                        | vũ khí võ, trừ Bow         | Vết Thương Sâu do bạn gây kéo dài thêm 33%                |
| Heavy                        | Axe, Hammer, Scythe, Spear | Suy Yếu do bạn gây kéo dài thêm 33%                       |
| Silencing                    | Daggers, Spear, Bow        | Choáng Váng do bạn gây kéo dài thêm 33%                   |
| Ebon, Fiery, Icy, Shocking   | mọi vũ khí võ              | sát thương của nó thành đất, lửa, băng hoặc sét           |

"Khi đánh trúng" nghĩa là một đòn trúng của đòn tấn công hoặc kỹ năng Tấn
công: đòn bị đỡ hoặc trượt thì không có tác dụng gì. Dị trạng kéo dài hơn là
Dị trạng do kỹ năng Tấn công của bạn gây ra.

### Mod phụ thuộc trạng thái của bạn

Các mod phụ thuộc trạng thái của bạn chỉ có tác dụng khi trạng thái đó còn.
"Trên" hoặc "dưới nửa Máu" là theo nghĩa chặt: ở đúng một nửa, không cái nào
có tác dụng. Khi mức tối đa được nâng lên kết thúc, phần Máu hoặc Năng lượng
vượt quá mức tối đa mới sẽ mất.

| Mod                                                | Ô, hợp với                   | Tác dụng                                                  |
| -------------------------------------------------- | ---------------------------- | --------------------------------------------------------- |
| "Strength and Honor"                               | khắc chữ, vũ khí võ          | +15% sát thương vũ khí khi trên nửa Máu                   |
| "Guided by Fate", "Dance with Death"               | khắc chữ, vũ khí võ          | +15% sát thương vũ khí khi có Phù phép, khi trong tư thế  |
| "Too Much Information"                             | khắc chữ, vũ khí võ          | +15% sát thương vũ khí lên địch bị Nguyền                 |
| "Vengeance is Mine"                                | khắc chữ, vũ khí võ          | +20% sát thương vũ khí khi dưới nửa Máu                   |
| "Don't Fear the Reaper"                            | khắc chữ, vũ khí võ          | +20% sát thương vũ khí khi bị Nguyền                      |
| "To the Pain!"                                     | khắc chữ, vũ khí võ          | +15% sát thương vũ khí; -10 giáp khi tấn công             |
| "Brawn over Brains"                                | khắc chữ, vũ khí võ          | +15% sát thương vũ khí; -5 Năng lượng                     |
| "Hale and Hearty", "Have Faith"                    | khắc chữ, mọi vũ khí         | +5 Năng lượng khi trên nửa Máu, khi có Phù phép           |
| "Don't call it a comeback!", "I am Sorrow."        | khắc chữ, mọi vũ khí         | +7 Năng lượng khi dưới nửa Máu, khi bị Nguyền             |
| of Devotion, of Endurance                          | hậu tố, Staff, Shield, Focus | +45 Máu khi có Phù phép, khi trong tư thế                 |
| of Valor                                           | hậu tố, Staff, Shield, Focus | +60 Máu khi bị Nguyền                                     |
| "Luck of the Draw"                                 | khắc chữ, Shield hoặc Focus  | 20% cơ hội đòn vật lý gây ít hơn 5                        |
| "Sheltered by Faith", "Run For Your Life!"         | khắc chữ, Shield hoặc Focus  | đòn vật lý gây ít hơn 2 khi có Phù phép, khi trong tư thế |
| "Nothing to Fear"                                  | khắc chữ, Shield hoặc Focus  | đòn vật lý gây ít hơn 3 khi bị Nguyền                     |
| "Hail to the King", "Faith is My Shield"           | khắc chữ, Focus              | +5 giáp khi trên nửa Máu, khi có Phù phép                 |
| "Might makes Right", "Knowing is Half the Battle." | khắc chữ, Focus              | +5 giáp khi tấn công, khi thi triển Phép                  |
| "Man for All Seasons", "Survival of the Fittest"   | khắc chữ, Focus              | +5 giáp chống sát thương nguyên tố, vật lý                |
| "Ignorance is Bliss", "Life is Pain"               | khắc chữ, Focus              | +5 giáp; -5 Năng lượng, -20 Máu                           |
| "Down But Not Out", "Be Just and Fear Not"         | khắc chữ, Focus              | +10 giáp khi dưới nửa Máu, khi bị Nguyền                  |

Sát thương vũ khí là con số do chính vũ khí đổ ra: sát thương cộng thêm của
kỹ năng Tấn công không được tăng.

### Mod pháp sư

Mod pháp sư chỉ tác động lên Phép, mỗi mod theo cơ hội riêng khi bạn dùng
một Phép. "Thuộc tính của món đồ" là thuộc tính mà Staff, Wand hoặc Focus
được làm cho. Hai mod giảm một nửa cùng kích hoạt thì vẫn chỉ giảm một nửa
một lần.

| Mod                         | Ô, hợp với                   | Tác dụng                                                               |
| --------------------------- | ---------------------------- | ---------------------------------------------------------------------- |
| Adept                       | tiền tố, Staff               | 20% cơ hội giảm một nửa thời gian thi triển Phép thuộc tính của món đồ |
| Swift                       | tiền tố, Staff               | 10% cơ hội giảm một nửa thời gian thi triển của mọi Phép               |
| of Aptitude                 | hậu tố, Focus                | 20% cơ hội giảm một nửa thời gian thi triển Phép thuộc tính của món đồ |
| of Swiftness                | hậu tố, Focus                | 10% cơ hội giảm một nửa thời gian thi triển của mọi Phép               |
| "Aptitude not Attitude"     | khắc chữ, Staff hoặc Wand    | 20% cơ hội giảm một nửa thời gian thi triển Phép thuộc tính của món đồ |
| "Don't think twice"         | khắc chữ, Staff hoặc Wand    | 10% cơ hội giảm một nửa thời gian thi triển của mọi Phép               |
| of Memory                   | hậu tố, Wand                 | 20% cơ hội giảm một nửa Hồi chiêu Phép thuộc tính của món đồ           |
| of Quickening               | hậu tố, Wand                 | 10% cơ hội giảm một nửa Hồi chiêu của mọi Phép                         |
| "Let the Memory Live Again" | khắc chữ, Staff hoặc Wand    | 10% cơ hội giảm một nửa Hồi chiêu của mọi Phép                         |
| "Forget Me Not"             | khắc chữ, Focus              | 20% cơ hội giảm một nửa Hồi chiêu Phép thuộc tính của món đồ           |
| "Serenity Now"              | khắc chữ, Focus              | 10% cơ hội giảm một nửa Hồi chiêu của mọi Phép                         |
| of Mastery                  | hậu tố, Staff                | 20% cơ hội thuộc tính của món đồ +1 cho một Phép                       |
| "Master of My Domain"       | khắc chữ, Shield hoặc Focus  | 20% cơ hội thuộc tính của món đồ +1 cho một Phép                       |
| of Enchanting               | hậu tố, vũ khí võ hoặc Staff | Phù phép bạn thi triển kéo dài thêm 20%                                |

## Giáp

Giáp gồm năm món: đầu, ngực, tay, chân và bàn chân. Mỗi món có hai ô nâng
cấp:

- một **huy hiệu**, thêm chút lợi ích trên món đó: ví dụ thêm giáp chống sát
  thương vật lý, hoặc khi bạn tấn công;
- một **rune**.

**Mũ** của bạn cộng +1 cho một thuộc tính bạn chọn.

Trong trình sửa, giáp là một hình nhân. Nhấn vào một món có đánh số trên đó,
hoặc hàng của nó bên cạnh, để chọn huy hiệu và rune; mỗi lựa chọn đều ghi tác
dụng của nó trên món đó. **Gắn huy hiệu cho cả 5** đặt huy hiệu bạn đã chọn
lên mọi món. Hình nhân hiển thị huy hiệu và rune của từng món, và cầm vũ khí
của bộ bạn đang xem, cùng các mod của chúng.

## Rune

| Rune                                                                                                                                                                                                                                                                                                           | Cho bạn                                   |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Rune thuộc tính Minor                                                                                                                                                                                                                                                                                          | +1 cho một thuộc tính                     |
| Rune thuộc tính Major                                                                                                                                                                                                                                                                                          | +2 cho một thuộc tính, -35 Máu            |
| Rune thuộc tính Superior                                                                                                                                                                                                                                                                                       | +3 cho một thuộc tính, -75 Máu            |
| ![Vigor](../../../apps/web/public/icons/rune/vigor.svg) **Vigor**                                                                                                                                                                                                                                              | thêm Máu (+30, +41 hoặc +50)              |
| ![Vitae](../../../apps/web/public/icons/rune/vitae.svg) **Vitae**                                                                                                                                                                                                                                              | +10 Máu                                   |
| ![Attunement](../../../apps/web/public/icons/rune/attunement.svg) **Attunement**                                                                                                                                                                                                                               | thêm Năng lượng (+2)                      |
| ![Clarity](../../../apps/web/public/icons/rune/clarity.svg) **Clarity**, ![Purity](../../../apps/web/public/icons/rune/purity.svg) **Purity**, ![Recovery](../../../apps/web/public/icons/rune/recovery.svg) **Recovery**, ![Restoration](../../../apps/web/public/icons/rune/restoration.svg) **Restoration** | mỗi rune làm hai Dị trạng hết sớm hơn 20% |
| ![Absorption](../../../apps/web/public/icons/rune/absorption.svg) **Absorption** (![Chiến Binh](../../../apps/web/public/icons/profession/warrior.svg) **Chiến Binh**)                                                                                                                                         | giảm sát thương vật lý từ mỗi đòn         |

Vitae và Attunement cộng dồn: năm rune Attunement cho +10 Năng lượng. Mọi
rune khác chỉ tính một lần, dù bạn đeo bao nhiêu. Việc rút ngắn Dị trạng từ
các nguồn khác nhau cũng cộng dồn, mỗi nguồn tính trên toàn bộ thời lượng và
làm tròn đến giây: Restoration và "Fear Cuts Deeper" giảm một Chảy Máu 8
giây xuống còn 4.

Trình chỉnh sửa không lưu hai món có cùng một rune, hoặc có rune của cùng một thuộc tính: chỉ phần thưởng mạnh nhất được tính, còn mọi hình phạt máu đều được tính. Trỏ vào máu trong trình chỉnh sửa để xem nó đến từ đâu: cơ bản, rune, phù hiệu và nâng cấp.

Bạn chọn rune của một món ở cùng chỗ với huy hiệu của nó: nhấn vào món đó
trên hình nhân.

Trình sửa cộng tất cả lại cho bạn: Máu, Năng lượng, giáp và sát thương, theo
bộ vũ khí đầu tiên của bạn.
`;export{e as default};
//# sourceMappingURL=equipment-CMk8o_50.js.map