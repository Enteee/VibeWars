var e=`# Bắt đầu

VibeWars là một trận đấu đồng đội trong một đấu trường nhỏ. Mỗi người chơi
mang theo một nhân vật với tám kỹ năng. Đội thắng cuộc chiến sẽ thắng trận.
Bạn không cần tài khoản và không cần cài gì: game chạy ngay trong tab trình
duyệt này. Hãy chơi bằng bàn phím và chuột, hoặc bằng cảm ứng trên điện
thoại hay máy tính bảng: xem [Cảm ứng](controls.md#cảm-ứng).

Không có tăng tốc đồ họa phần cứng, đấu trường được vẽ không có ánh sáng và bóng đổ, để vẫn mượt mà.

## Hướng dẫn

Lần đầu bạn mở VibeWars, trò chơi sẽ mời bạn một hướng dẫn ngắn: đi qua một hẻm núi để học di chuyển và chiến đấu. Sau đó hướng dẫn tiếp tục trong menu, từng bước một: đổi hướng đi của nhân vật, lập một đội hai người, rồi đưa đội đó vào hàng chờ cho trận 2v2 đầu tiên ở Đấu trường đội. Khi một bước chỉ vào một nút, phần còn lại của menu bị làm tối. Bạn có thể bỏ qua hướng dẫn bất cứ lúc nào bằng **Bỏ qua hướng dẫn**. Bạn có thể chơi lại bất cứ lúc nào từ **Hỗ trợ → Chơi lại hướng dẫn**, ở menu. Chuyến đi qua hẻm núi kết thúc bằng một trận đánh cuối kéo dài tối đa hai phút. Nếu đến lúc đó chưa ai thắng, trận đấu kết thúc hòa. Điểm dừng cuối của hẻm núi là một sảnh thánh: mang thánh tích tới điện thờ để nhận phước lành của hồn ma, rồi kéo cần gạt ẩn mà hồn ma chỉ cho bạn và bước qua cổng dịch chuyển vào trận chiến cuối cùng đó.

## Thanh chế độ

Thanh dọc bên trái màn hình chính chứa các [chế độ](modes.md), từ trên
xuống: ![Đấu trường ngẫu nhiên](../../../apps/web/public/icons/mode/random-arena.svg) **Đấu trường ngẫu nhiên**, ![Đấu trường đội](../../../apps/web/public/icons/mode/team-arena.svg) **Đấu trường đội**, ![Đỉnh Anh Hùng](../../../apps/web/public/icons/mode/heroes-ascent.svg) **Đỉnh Anh Hùng**,
![GvG](../../../apps/web/public/icons/mode/gvg.svg) **GvG** và ![Trận tự tạo](../../../apps/web/public/icons/mode/hosted-game.svg) **Trận tự tạo**. Bên dưới các chế độ là **Cỡ đội**, \`‹ 4v4 ›\`:
các mũi tên chuyển sang cỡ nhỏ hơn hoặc lớn hơn kế tiếp mà màn hình đó chơi.
Mỗi màn hình nhớ cỡ riêng của mình, và mở ở một cỡ mà nó chơi (GvG ở 8v8).
Dưới đó là ![Tạo Nhân Vật](../../../apps/web/public/icons/mode/characters.svg) **Tạo Nhân Vật**, nơi bạn tạo nhân vật, và ![Tạo Đội](../../../apps/web/public/icons/mode/teams.svg) **Tạo Đội**, nơi bạn
tạo [Build đội](skills-and-builds.md#build-đội), rồi đến ![Trận đấu](../../../apps/web/public/icons/mode/matches.svg) **Trận đấu**, các
[trận đã kết thúc](modes.md#bản-ghi-trận-đấu) như chủ phòng của chúng báo
lại, và cả trận của bạn. Game mở ở mục bạn dùng lần cuối.
Trên điện thoại cầm dọc, thanh được thu gọn sau nút ở góc trên bên trái màn hình, nút này hiện biểu tượng của chế độ hiện tại.

## Tạo nhân vật

Nhân vật của bạn là các thẻ trong **Tạo Nhân Vật**, mới nhất trước, và nhân
vật được tạo ngẫu nhiên ở lần khởi động đầu tiên luôn nằm cuối: một build
PvX, mang tên của build đó.

1. Nhấn **Nhân vật mới**.
2. Chọn một **lớp chính**, thứ mà nhân vật của bạn chủ yếu là, và một
   **lớp phụ**, lớp cho bạn mượn kỹ năng nhưng không cho thuộc tính chính
   của nó.
   Ở bất cứ đâu nhân vật được hiển thị, trong trận đấu, trong menu hay trên HUD, biểu tượng lớp của nó là biểu tượng lớp chính bằng màu của lớp phụ, hoặc nhạt nếu không có lớp phụ.
3. Lấp đầy **thanh kỹ năng** bằng tám kỹ năng từ thư viện kỹ năng.
4. Phân bổ **điểm thuộc tính**. Một thuộc tính làm mạnh hơn các kỹ năng dùng
   nó; các con số trong mô tả kỹ năng thay đổi khi bạn phân bổ.
5. Nhấn **Lưu**.

Trình sửa sẽ báo khi một build không chơi được, ví dụ khi có hai kỹ năng
Tinh anh trên cùng một thanh. Nhấn vào thẻ của một nhân vật, hoặc nút
**Sửa** của nó, để thay đổi. Nhân vật chưa có kỹ năng nào vẫn chơi được, chỉ
với đòn tấn công tự động.

Nhân vật bị thay đổi luật chơi của game làm ảnh hưởng sẽ hiện sọc đỏ và chữ
**Lỗi**. Bạn không thể chơi nó cho đến khi **Sửa** nó thành một build hợp lệ
và lưu lại.

Chưa biết chọn gì? Nhân vật khởi đầu ngẫu nhiên được đánh dấu **Random**,
với viền nét đứt. **Đổi khác** trên nhân vật đó cho bạn một build ngẫu nhiên
mới để thử. Các build ngẫu nhiên là những build PvP được đánh giá tốt từ
[wiki PvX](https://gwpvx.fandom.com/), mỗi build mang tên như wiki đặt, kèm
các lớp của nó: "Gust (E/Me)".

**Tạo Đội** cũng bắt đầu với một Build đội ngẫu nhiên, một đội có sẵn cho
Sảnh Đội ở mỗi cỡ, 2v2, 4v4 và 8v8, được đánh dấu giống vậy và luôn nằm
cuối. Tạo Đội liệt kê các Build đội theo **Cỡ đội** ở thanh bên, nên đội
ngẫu nhiên được hiển thị có cỡ đã chọn ở đó. **Đổi khác** đặt một đội có sẵn
khác vào chỗ của nó. Các đội có sẵn là những build đội PvP được đánh giá tốt
của wiki PvX; cỡ nào PvX không có thì được ghép từ các build solo của PvX.
**Chép** lưu một bản sao của đội đang hiển thị thành Build đội của riêng bạn
và mở nó, để bạn tùy ý thay đổi.
Cỡ của Build đội đổi được trong trình sửa của nó: cỡ nhỏ hơn bỏ các thành viên
cuối, cỡ lớn hơn thêm thành viên trống.

## Chơi Đấu trường ngẫu nhiên

Cách nhanh nhất để vào trận. Ở **Đấu trường ngẫu nhiên**, nhấn vào thẻ của
nhân vật bạn sẽ chơi, chọn cỡ đội, **1v1**, **2v2** hoặc **4v4**, bằng các
mũi tên của **Cỡ đội** trên thanh chế độ, rồi nhấn **Tìm trận** trên thanh
tiêu đề và chờ: bạn được xếp vào một đội cùng những người chơi khác, đấu với
một đội khác, trên một bản đồ ngẫu nhiên. Hàng chờ chạy ở chế độ nền: bạn ở
lại Đấu trường ngẫu nhiên và có thể đi bất cứ đâu trong lúc đó, các build,
trang bị, Tùy chọn, Hỗ trợ hay trình sửa nhạc, nhưng không thể đổi nhân vật,
tạo hay vào một sảnh, hoặc đổi cỡ đội của một chế độ. Đấu trường đội và các
màn hình sảnh khác báo rằng bạn đang trong hàng chờ;
cỡ đội hiển thị cỡ mà bạn đã xếp hàng, ở mọi chế độ. Một vòng xoay ở
bên trái **Hỗ trợ** trên thanh trên cùng cho biết bạn đang xếp hàng; nhấn vào
đó để xem hàng chờ, thời gian đã chờ, số người đang tìm và **Rời hàng chờ**.
Khi tìm thấy trận, bạn được đưa tới màn hình đối đầu của trận đó từ bất cứ
đâu. Đóng tab trong lúc chờ sẽ đưa bạn ra khỏi hàng chờ ngay lập tức.

Khi bạn thắng, trận tiếp theo tự đến. Đội thắng ở cùng nhau và xếp hàng lại như một đội, trừ khi bạn nhấn **Rời đội**; người thắng không có đủ đội sẽ tự xếp hàng lại một mình sau 10 giây, trừ khi bạn nhấn **Dừng**. Sau khi thua hoặc hòa, bạn có thể **Xếp lại**.

Mọi trận đấu đều kết thúc ở điểm số, dù từ hàng chờ, tự tạo hay trong sảnh, và
bên cạnh đó hai biểu đồ kể lại trận đấu theo thời gian; màn hình hàng chờ hiển
thị lại chúng sau một trận từ hàng chờ. **Xem**, phía trên điểm số, rời trận
đấu và phát lại nó; sau này bạn cũng tìm thấy nó ở trang **Trận đấu**. **Bạn**
vẽ sát thương bạn gây ra, sát thương bạn nhận, lượng hồi máu và Năng lượng;
**Các đội** vẽ tổng máu của mỗi đội phía trên tổng sát thương của đội đó. Các
dấu dưới trục thời gian cho thấy hạ gục, cái chết, ngắt chiêu, chiếm giữ và hồi
sinh: trỏ vào một dấu, hoặc dùng Tab để đến nó, để đọc chuyện gì đã xảy ra.
Nhấn một mục chú giải để ẩn hoặc hiện đường của nó. Trên điện thoại, biểu đồ
nằm dưới điểm số, nơi hiện bạn và hai người khác cho đến khi bạn nhấn **Hiện
tất cả**.

**Trận của tôi** trên trang [Trận đấu](modes.md#bản-ghi-trận-đấu) liệt kê 50 trận gần nhất của bạn, mới nhất trước: mở một trận để xem build của nó, và dưới **Thống kê** và **Biểu đồ** xem lại điểm số và biểu đồ của nó. Chúng chỉ được lưu trong trình duyệt này, cho khóa người chơi hiện tại của bạn.

## Tạo hoặc vào trận

Bạn luôn ở trong một sảnh: ngay từ lúc trang mở ra, nó đã tạo một sảnh của
riêng bạn. Sảnh là tổ đội của bạn: **Sảnh** trên thanh trên cùng, giữa Bảng xếp
hạng và Nhạc, mở một cửa sổ có link mời, Mở/Đóng và Rời, cùng danh sách
những ai đang ở trong; huy hiệu số của nó đếm số người.

- **Mời:** nhấn **Chép link mời** trong cửa sổ Sảnh và gửi link cho bạn bè.
  Link chứa khóa bí mật của sảnh, nên chỉ chia sẻ với những người bạn muốn
  mời vào. Nếu trình duyệt từ chối sao chép, link sẽ hiện ra ở trạng thái đã
  chọn: hãy tự sao chép.
- **Mở sảnh** trước khi bạn bè vào: sảnh của bạn bắt đầu ở trạng thái
  **Đóng** (một ổ khóa đóng), và không ai vào được, kể cả khi có link. Nhấn
  **Đóng** trong cửa sổ Sảnh để mở: nó chuyển thành một cánh cửa mở được làm
  nổi bật, **Mở**, và khi đó ai có link cũng vào được. Nhấn lần nữa để đóng
  lại: bạn bè đã ở trong vẫn ở lại, và không ai mới vào được. Khách sẽ thấy ổ
  khóa và "Sảnh đã đóng" trong cửa sổ Sảnh khi sảnh đang đóng.
- **Vào:** mở link mời bạn nhận được, trong một tab mới hoặc dán vào thanh
  địa chỉ của một tab đang mở. **Vào sảnh** trong cửa sổ Sảnh cũng nhận một
  link được dán vào. Sảnh của riêng bạn vẫn mở cho đến khi việc vào sảnh hoàn
  tất. Khi đã vào, cửa sổ Sảnh ghi **Sảnh**, và nút **Rời** của nó đưa bạn
  về một sảnh mới của riêng bạn, với link mời mới. Link được mở trên màn hình
  của một sảnh hoặc trong trận sẽ yêu cầu bạn về menu trước. Nếu mất kết nối,
  hoặc bạn tải lại hay mở lại trang, chỗ của bạn được giữ trong 30 giây và
  bạn được đưa trở lại chỗ đó.
- **Mời ai đó ra:** là chủ phòng, nhấn **×** cạnh tên một người chơi trong
  cửa sổ Sảnh, khi không trong trận. Họ được báo rằng chủ phòng đã mời họ ra,
  nhận một sảnh mới của riêng họ, và không thể vào lại sảnh của bạn chừng nào
  nó còn tồn tại.
- **Khi chủ phòng rời đi:** nếu chủ phòng nhấn **Rời** khi nhóm đang ở sảnh, không tìm trận và không trong trận, người chơi kế tiếp trong danh sách trở thành chủ phòng và những người còn lại ở cùng nhau, giữ nguyên chế độ, bản đồ, đội và thiết lập Mở/Đóng. Bot không được giữ lại, và người chủ phòng cũ đã mời ra vẫn ở ngoài. Mọi người ở lại đều được báo ai đã rời và ai giờ là chủ phòng. Chủ phòng ở một mình trong sảnh thì chỉ rời đi.
- **Chia sẻ relay của bạn:** một số bạn bè chỉ kết nối được với bạn qua một
  relay TURN. Khi một người bạn đang chạy relay gửi cho bạn link relay của
  họ, hãy mở nó và nhấn **Dùng**: nó trở thành relay của bạn, và được cung
  cấp trong mọi sảnh bạn ở, không chỉ những sảnh bạn làm chủ. Người chơi
  không kết nối trực tiếp được với chủ phòng khi đó sẽ vào qua relay này sau
  vài giây, không cần thiết lập gì. Mỗi người chơi nhận thông tin đăng nhập
  riêng, có hiệu lực 1 giờ và được gia hạn khi họ còn ở lại, tối đa 8 người
  chơi mỗi sảnh. **Tùy chọn → Relay (TURN)** hiển thị điều đó: người chơi
  được relay theo cách này sẽ thấy ở đó **Relay do … chia sẻ** cùng tên người
  chia sẻ; khi bạn đang chia sẻ, nó ghi **Đang chia sẻ relay với** bao nhiêu
  người chơi. Để dừng, bỏ chọn **Chia sẻ relay với các sảnh của tôi** trong
  **Tùy chọn → Relay (TURN)**. Relay bạn tự nhập ở đó chỉ luôn là của riêng
  bạn.
- **Tổ đội đi cùng bạn:** nếu trong sảnh của bạn có bạn bè, thanh trên cùng
  sẽ hỏi trước (**Vào** để đi, Esc để ở lại), và khi bạn đã vào, họ theo bạn
  vào sảnh của người bạn kia. Ai không vào được, vì sảnh đã đầy hoặc đã bị
  đóng trong lúc đó, sẽ nhận một sảnh mới của riêng họ và được báo lý do.

**Chủ phòng chọn chế độ** trên thanh chế độ, và màn hình của mọi người đi
theo; các chế độ của khách bị khóa. **Tạo Nhân Vật**, **Tạo Đội** và **Trận
đấu** mở cho mọi người, và mở chúng không làm bạn rời sảnh. Trên màn hình
của một chế độ, hãy vào một đội, và khi mọi người đã vào, chủ phòng nhấn
**Bắt đầu**; bot chơi mọi chỗ không ai nhận. Sảnh liệt kê người chơi theo
tên: thứ bạn chơi là nhân vật bạn nhận trong Sảnh Đội, nên bạn không cần nhân
vật của riêng mình để vào. **Đấu trường ngẫu nhiên** chỉ xếp hàng khi bạn ở
một mình trong sảnh: hãy rời tổ đội, hoặc chơi Trận tự tạo. Nó chơi nhân vật
được chọn ở đó; chọn nhân vật khác thì bạn chơi nhân vật đó từ trận kế tiếp.

**Đấu trường đội**, **Đỉnh Anh Hùng** và **GvG** chỉ cung cấp bản đồ của
chế độ đó: **Đấu trường đội** các bản đồ Hủy diệt, Đếm hạ gục và Diệt tư tế,
**Đỉnh Anh Hùng** các bản đồ Vận chuyển thánh tích, Vua đồi và Chiếm điểm,
còn **GvG** các bản đồ Chiến Bang. **Trận tự tạo** cung cấp mọi bản đồ, và chủ phòng chọn một bản đồ phía trên các đội.
**Build đội** của bạn chỉ nằm ở **Tạo Đội**, và bạn không chọn build nào
trước khi vào sảnh. Ở **Trận tự tạo**, khi chủ phòng bắt đầu, sảnh mở
[Sảnh Đội](modes.md#sảnh-đội): đề xuất một Build đội ở đó, nhấn vào một
thẻ, thẻ hiển thị vũ khí và kỹ năng của từng thành viên, để bầu cho nó, hoặc
bầu cho thẻ **Random**, rồi nhấn vào một chỗ để nhận một trong các
nhân vật của build đó. Mỗi bước chờ đến khi mọi người chơi đều làm xong. Các chỗ liệt
kê người chơi và lớp của họ; tên nhân vật hiện trong trận.

Ở **Đấu trường đội** (2, 4 hoặc 8 mỗi bên, theo **Cỡ đội** của chủ phòng
trên thanh dọc),
**Đỉnh Anh Hùng** và **GvG** (8 mỗi bên) sảnh của bạn là một bên, tổ đội
của bạn, và không có nút Bắt đầu, số lượng bot hay **Tìm trận**: Sảnh Đội
mở ngay khi chủ phòng mở chế độ, cho mọi người chơi trong tổ đội, chỉ với
các Build đội đúng cỡ đó; mọi chỗ không ai nhận là bot. Thanh dọc vẫn ở bên cạnh và
là lối ra: bất kỳ mục nào khác trên đó sẽ rời sảnh và mở mục đó. Việc tìm trận tự bắt đầu khi
build đã được chọn và mọi người chơi đã nhận một chỗ: tổ đội được xếp hàng, và cũng vòng xoay ở bên trái
**Hỗ trợ** đó hiển thị điều này: cửa sổ của nó ghi tên hàng chờ (**Đấu
trường đội 2v2**, **Đỉnh Anh Hùng · vòng 3**, **Bang đấu Bang**) cùng thời
gian đã chờ, và ở Đấu trường đội là số đội đang tìm, tính cả đội bạn:
\`2 đội đang tìm\`. Chỉ chủ phòng có **Rời hàng chờ** ở đó. Đóng tab của chủ
phòng sẽ đưa tổ đội ra khỏi hàng chờ ngay lập tức. Khi một đội khác cùng chế
độ đang xếp hàng xuất hiện, các bạn đấu với họ trên một bản đồ của chế độ đó,
mỗi bên với build riêng, rồi quay về sảnh của mình sau đó. Chủ phòng có thể
rời hàng chờ từ cửa sổ của vòng xoay bất cứ lúc nào, và tổ đội trở lại
phần bỏ phiếu trong Sảnh Đội của mình; khách rời đi sẽ kéo cả
tổ đội ra khỏi hàng chờ. Trong lúc chưa có đội nào khác tới, cửa sổ của
vòng xoay đếm ngược 30 giây tới một trận **khởi động** trên nút **Khởi động ngay** của nó: một
trận trong chính sảnh của bạn với một đội bot có sẵn ngẫu nhiên. Trận này
không tính gì cả, không có điểm xếp hạng và không vào Lịch sử trận đấu, và
bạn vẫn ở trong hàng chờ suốt thời gian đó: nút ☰ của trận biến thành một
vòng xoay cho biết điều này, và chủ phòng thấy **Rời hàng chờ** đứng đầu danh
sách của nó. Khi một trận
khởi động kết thúc, bạn ở lại màn hình kết quả của nó, và trận tiếp theo bắt đầu
sau 10 giây; trong lúc đó **Về phòng chờ** đưa bạn về sảnh của tổ đội, vẫn trong
hàng chờ. Các trận khởi động nối tiếp nhau cho đến khi tìm thấy một đội;
khi đó trận khởi động kết thúc ngay và bạn vào trận của mình. Chủ phòng có
thể nhấn **Khởi động ngay** thay vì chờ; khách thấy nút này bị làm mờ. Không
có trận khởi động ở [Đỉnh Anh Hùng](modes.md#đỉnh-anh-hùng), nơi bạn chờ
một đội ở cùng vòng với bạn.

![Đấu trường đội: các mũi tên cỡ đội ở cuối thanh, và đội trong sảnh của bạn để tham gia](../img/team-arena-1.png)

## Tên, tag Bang và áo choàng của bạn

Mở **Tùy chọn** bằng nút ⚙ trên thanh trên cùng: mục **người chơi** của nó
chứa những gì thuộc về bạn dù bạn chơi gì. Game đặt cho bạn một **Tên** ở
lần ghé đầu tiên, như \`AshenWolf\`; gõ đè lên để đổi. Nếu để trống, bạn chơi
với tên \`Người chơi\`. Gõ một **Tag Bang** gồm 2 đến 4 chữ cái hoặc số bên
cạnh, và mọi người sẽ thấy nó sau tên bạn, như \`Ente [VIBE]\`. Khi đã có tag,
công cụ thiết kế **Áo choàng Bang** xuất hiện bên dưới: chọn màu áo choàng
và màu viền tùy ý, vẽ một biểu tượng, và cơ thể bạn sẽ khoác áo choàng trong mọi trận:
nó rủ xuống từ vai bạn khi bạn đứng yên, khẽ đung đưa trong gió,
tung bay phía sau khi bạn di chuyển, càng đi nhanh càng bay xa, xoay theo chậm một nhịp
khi bạn quay người và văng về phía trước khi bạn dừng lại. Biểu tượng của nó hiện ở mặt sau áo choàng mỗi
khi nhân vật của bạn quay lưng lại với camera. Nhân vật của bạn trong menu cũng hiển thị nó.
**Không áo choàng** cởi nó ra. Màu quá gần màu xanh của đội bạn hoặc màu đỏ của đối thủ sẽ bị đẩy lệch đi một chút khi vẽ, để không áo choàng nào trông giống một đội.

Thay đổi được áp dụng ngay cho sảnh bạn đang ở.

**Tự vẽ biểu tượng.** Lưới biểu tượng 16×16 luôn nằm dưới màu áo choàng và màu viền. Chọn một màu hoặc **Trống**, rồi vẽ bằng **Bút chì**, xóa bằng **Tẩy**, hoặc tô cả một vùng bằng **Tô màu**. **Thêm màu** cho biểu tượng thêm một màu, tối đa 15, và bộ chọn màu bên cạnh đổi màu đang chọn, cùng mọi thứ đã vẽ bằng màu đó. **Bắt đầu từ** đặt một trong tám hình lên lưới bằng màu đang chọn. **Đối xứng** tô cùng lúc nửa trái và nửa phải. **Xóa hết** làm trống lưới và **Hoàn tác** lùi lại một bước. Khung nhỏ cạnh lưới cho thấy biểu tượng to đúng như trong trận. Mỗi nét được giữ lại ngay khi bạn vẽ xong. Phím mũi tên và Space cũng vẽ được bằng bàn phím.

**Chép link Bang**, dưới trình thiết kế áo choàng, chép một link mang tag và áo choàng của bạn. Ai mở link sẽ được hỏi **Gia nhập Bang [VIBE]?**: **Gia nhập** cho họ tag và áo choàng của bạn, **Không** không thay đổi gì. Ai cũng có thể gửi link như vậy và không ai sở hữu một tag, nên trò chơi luôn hỏi trước.

## Ngôn ngữ

Game khởi động bằng ngôn ngữ của trình duyệt nếu có, nếu không thì bằng
tiếng Anh. Chọn ngôn ngữ khác trong **Tùy chọn → Ngôn ngữ**: trang sẽ tải
lại bằng ngôn ngữ đó, và giữ nó từ đó về sau. Tên kỹ năng, bản đồ và vật phẩm
hiện vẫn bằng tiếng Anh. Khi bạn đang ở trong sảnh với người khác, trong hàng
chờ hay trong trận, lựa chọn này bị khóa, vì việc tải lại sẽ làm bạn bị
văng ra. Tên người chơi giữ nguyên như người chơi đã viết.

## Xem một trận

Trong một sảnh đang có trận diễn ra, bất kỳ ai không ở trong đội nào đều có
thể nhấn **Xem**. Bạn thấy toàn bộ trận, cả hai đội, mọi thứ **trễ 10
giây**, để không ai đang xem có thể báo trước nước đi của đội kia. Bạn không
thể di chuyển, nhắm mục tiêu hay thi triển. Camera theo một người chơi:
**Tab** theo người kế tiếp còn sống, **Shift+Tab** theo người trước đó, và
khung mục tiêu cho biết bạn đang theo ai. **Esc** hoặc **Rời** đưa bạn về
sảnh; trận vẫn tiếp tục mà không có bạn.

## Chơi trực tuyến

Chơi trực tuyến là ngang hàng (peer to peer): những người chơi khác trong
trận của bạn thấy địa chỉ IP của bạn.

## Trong trận

- Nhấn xuống đất để đi tới đó, hoặc di chuyển bằng **W A S D** hoặc các phím mũi
  tên.
- Nhấn chuột phải vào một địch để nhắm nó, hoặc nhấn **Tab** để chọn địch
  kế tiếp. Nhấn **Space**, hoặc nhấp đúp vào địch đó, để tấn
  công nó.
- Tám kỹ năng của bạn nằm trên **1** đến **8**, ô 1 trước tiên. Bạn cũng có thể
  nhấn vào một kỹ năng trên thanh để dùng nó.
- **Esc** hủy việc bạn đang làm. Mọi phím đều có thể đổi trong **Tùy chọn**, ở
  mục Điều khiển; mẫu VibeWars đặt kỹ năng trên Q W E R và A S D F và di chuyển
  bằng các phím mũi tên. Tất cả đều có trong [Điều khiển](controls.md).

Nút [?], góc trên bên phải, mở lại trang Hỗ trợ này; trong trận, nút này nằm trong **☰**, góc trên bên phải.
`;export{e as default};
//# sourceMappingURL=getting-started-BvdL6Ei8.js.map