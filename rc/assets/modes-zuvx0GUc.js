var e=`# Chế độ

Mỗi bản đồ chơi một chế độ. Các chế
độ là các mục trên thanh bên trái màn hình chính. Không ai chọn chế độ của
một bản đồ, nhưng mục trên thanh mà bạn làm chủ phòng từ đó sẽ chọn các chế
độ mà bản đồ của sảnh chơi: ![Đấu trường đội](../../../apps/web/public/icons/mode/team-arena.svg) **Đấu trường đội** Hủy diệt, Đếm hạ gục và Diệt
tư tế, ![Đỉnh Anh Hùng](../../../apps/web/public/icons/mode/heroes-ascent.svg) **Đỉnh Anh Hùng** Vận chuyển thánh tích, Vua đồi và Chiếm điểm, và
![GvG](../../../apps/web/public/icons/mode/gvg.svg) **GvG** Chiến Bang. ![Trận tự tạo](../../../apps/web/public/icons/mode/hosted-game.svg) **Trận tự tạo** cung cấp mọi bản đồ. ![Đấu trường ngẫu nhiên](../../../apps/web/public/icons/mode/random-arena.svg) **Đấu trường ngẫu
nhiên** chọn bản đồ cho bạn, và kèm theo đó là chế độ, nhưng không bao giờ là
Chiến Bang, Vận chuyển thánh tích, Vua đồi hay Chiếm điểm. Đấu trường đội
bốc một bản đồ của nó cho mỗi trận, Đỉnh Anh Hùng bắt đầu ở bản đồ đầu tiên
của nó, và chỉ Trận tự tạo cho chủ phòng chọn, trong danh sách Bản đồ phía trên các đội. Màn hình của các chế độ khác
không ghi bản đồ nào đến tiếp theo: trận hiện bản đồ đó khi đang tải.

Hai người chơi sau mạng nghiêm ngặt không thể được ghép với nhau trong hàng chờ, nên hàng chờ chỉ đếm những người chơi có thể ghép với bạn, và cho bạn biết. Một relay trong **Tùy chọn → Relay (TURN)** sẽ giúp ích.

Mỗi bản đồ được làm cho một số cỡ đội, và một chế độ chỉ chơi bản đồ được
làm cho cỡ của nó: một trận 8v8 không bao giờ chen chúc trong đấu trường xây
cho 1v1. **Cỡ đội** trên thanh chỉ chuyển qua các cỡ mà chế độ đang hiển thị
chơi.

| Chế độ                | Cỡ đội        | Bản đồ                                      |
| --------------------- | ------------- | ------------------------------------------- |
| Đấu trường ngẫu nhiên | 1v1, 2v2, 4v4 | bốc cho bạn, một bản đồ làm cho cỡ đó       |
| Đấu trường đội        | 2v2, 4v4, 8v8 | bốc cho mỗi trận, làm cho cỡ đó             |
| Đỉnh Anh Hùng         | 8v8           | các bản đồ của nó theo thứ tự, tới Đại sảnh |
| GvG                   | 8v8           | Guild Hall Isle                             |
| Trận tự tạo           | mọi cỡ        | chủ phòng chọn một bản đồ làm cho cỡ đó     |

Trong Chiến Bang, Vận chuyển thánh tích, Vua đồi hoặc Chiếm điểm, mục tiêu
nằm ngoài màn hình hoặc dưới HUD có một mũi tên viền ở mép màn hình: bệ cờ
hoặc đền mang màu của chủ sở hữu, xám nếu chưa thuộc về ai, tế đàn màu vàng.
Mũi tên đặc của người chơi được vẽ đè lên nó.

Trên chiến trường, mỗi mục tiêu cho thấy trạng thái của nó. Lá cờ là một
ngọn cờ mang màu của đội nó với hình dạng của đội nó trên đó; thánh tích là
một chiếc bình đá có viên ngọc sáng lên theo màu của người mang, với hình
dạng của đội đó trên bình. Người mang có một vòng màu của đội mình bên dưới,
và lá cờ hoặc thánh tích bị đánh rơi nằm nghiêng trong một vòng nhấp nháy
theo nhịp. Bệ cờ là đá xám khi còn trống; khi bị giữ, các hốc của nó phát
sáng theo màu của đội giữ và một cung quanh nó đầy dần theo chiều kim đồng
hồ tới lần tăng sĩ khí sau mỗi 2 phút. Mặt trên tế đàn có màu xám khi không
ai giữ, và phát sáng theo màu của đội giữ với hình dạng của đội giữ ở mặt
trước. Đền hồi sinh của mỗi đội phát sáng theo màu và hình dạng của đội đó.
Một vòng lóe ra từ bệ khi cung của nó đầy, từ tế đàn khi đội giữ thay đổi,
và từ đền khi nó đưa người chết của mình trở lại. Nếu hệ thống của bạn bật
giảm chuyển động, không có gì đung đưa, phập phồng hay lóe sáng.

Trận đấu mở đầu với mỗi đội bị giữ cùng nhau trong khu vực xuất phát của mình: bạn có thể đi bất cứ đâu bên trong khu vực đó và dùng bất kỳ kỹ năng nào, nên hãy chuẩn bị phù phép, tư thế, linh hồn hoặc kết giới trước khi cổng mở; đội kia bị giữ ở xa trong khu vực xuất phát của riêng họ. Năng lượng và Máu hồi lại trong lúc chờ, và bot cũng chuẩn bị. Một bức tường lấp lánh quanh khu vực xuất phát của đội bạn cho bạn thấy mình đi được bao xa. Một dòng ở trên cùng đếm số người chơi đã tải xong trận. Khi mọi người đã tải xong, nó đếm ngược 10 giây rồi trận đấu bắt đầu, cùng với đồng hồ của trận. Người chơi chưa tải xong sau 20 giây sẽ không được chờ: đếm ngược bắt đầu mà không có họ, và họ vẫn có thể vào sau.

## Hủy diệt

**Hạ gục mọi địch.** Người chết nằm yên cho đến khi một đồng minh hồi sinh
họ, và mỗi lần chết tốn sĩ khí. Quét sạch đội kia để thắng. Sau 8 phút, đội
còn nhiều sĩ khí nhất sẽ thắng.

Canyon, Crossroads và Long Hall chơi chế độ này, cùng hai đấu trường nhỏ cỡ
Canyon: **Sandstone Steps** (1v1, 2600x1940), một thị trấn sa mạc bậc thang có
sân giếng trũng, mái nhà phía trên các con phố và một lối ngầm đóng mở bằng cần
gạt bên dưới; và **Frozen Crossing** (2v2, 2600x1940), một con sông đóng băng
giữa hai bờ cao, băng qua bằng những tảng đá kê chân hoặc một cây cầu gỗ súc có
tấm ván giữa được nâng lên bằng cần gạt. Cho các đội lớn hơn: **Ashen Courtyard**
(4v4, 5120x3840), một sân trong cháy sém có tường bao quanh, với lối đi trên
tường và tháp canh ở trên, một sân giếng trũng ở dưới, còn khung lưới sắt của
cổng thành được điều khiển từ trên tường; và **Moss Vale** (8v8, 5000x2600), một
thung lũng bậc thang bị một mương cối xay sâu cắt làm đôi, chỉ băng qua được ở
cầu kéo, cối xay và lối ngầm bên dưới nó. **Canthan
Terraces** (1v1, 2400x2100) nhỏ nhưng dốc: ruộng lúa bậc thang leo lên sườn
đồi tới một ngôi chùa tháp đổ nát, bên dưới có một cống ngập nước mà cần gạt
cửa cống mở ra thành lối thứ ba vào trung tâm. **Sunken Bastion** (2v2, 2700x1900) nhỏ nhưng cao:
một pháo đài
ngập nửa chừng có hào nước chia đôi sân trong; có thể vượt hào qua cầu
treo do cần gạt ở mỗi bờ điều khiển, qua lối đi trên tường dọc tường thành
phía bắc, hoặc xuyên qua hầm ngập nước bên dưới. Và cho các đội lớn hơn:
**Shiverpeak Pass** (4v4,
5100x3450), một đèo núi phủ tuyết bị một vực sâu chia đôi, có thể vượt qua
bằng cầu dây giữa hai gờ vách đá do cần gạt ở mỗi gờ kéo lên, qua hang động
bên dưới vực, hoặc vòng quanh mũi vực sau khi phá vỡ bức tường băng ở đó; và
**Elonian Plateau** (8v8, 5520x3360), cao nguyên
sa mạc với bốn khối núi đỉnh bằng quanh lòng hẻm núi khô: thang nâng chạy
theo giờ đưa lên ba khối, một vòm đá tự nhiên nối hai khối phía bắc, và một
lối đi chạy dưới sống đá ở giữa, cổng của nó mở bằng cần gạt trên đỉnh.

## Đếm hạ gục

**Nhiều lượt hạ nhất trong 3 phút.** Người chết trở lại ở điểm xuất phát sau
8 giây, và chết không tốn sĩ khí. Đội đầu tiên đạt 15 lượt hạ thắng ngay lập
tức. Khi hết giờ, nhiều lượt hạ hơn sẽ thắng; bằng nhau thì vào
sudden death: không tính giờ, và lượt hạ tiếp theo sẽ thắng.

Ember Pits chơi chế độ này: những dòng dung nham có cầu đá bắc qua, một đường hầm
dung nham, một thang nâng bằng cần gạt lên cột đá bazan và các lỗ phun hơi, cho mọi cỡ đội.

## Diệt tư tế

**Hạ gục mọi địch và tư tế của chúng.** Mỗi đội có một Tư tế trên một ngôi
đền phía sau điểm xuất phát. Tư tế không bao giờ di chuyển hay tấn công,
nhưng hồi máu cho mọi người đứng cạnh, kể cả địch. Mỗi 2 phút, đội có tư tế
còn sống được đưa người chết trở lại trên đền, đầy Máu và Năng lượng. Hạ tư
tế trước thì đội kia sẽ nằm yên.

Một đội thua khi mọi người chơi và tư tế của đội đều đã chết. Sau 12 phút,
nhiều sĩ khí nhất sẽ thắng.

Jungle Ruins (2v2 đến 8v8, 5400x2800) chơi chế độ này: tàn tích đền đài phủ
đầy cây cỏ, bị một con sông rừng chia cắt. Lội qua chỗ nước cạn, đi qua cầu
bằng thân cây, leo lên kim tự tháp bậc thang ở giữa, hoặc đi lối bí mật bên
dưới nó khi một cần gạt trong sân mở cửa lối ấy; tường dây leo có thể chặt
đổ.

## Chiến Bang

**Hạ Lãnh chúa Bang của địch**, 8 đấu 8. Mỗi căn cứ nằm sau một bức tường
có hai cổng; Lãnh chúa Bang đứng ở cuối phòng lãnh chúa và bắn cung vào bất
kỳ địch nào nó thấy. Lính gác giữ mỗi căn cứ: các Knight và một Bodyguard bên
cạnh lãnh chúa, một Archer ở cuối phòng lãnh chúa, một Footman và một Archer
ở mỗi cổng. Chúng đánh địch ở gần vị trí của mình và đi về lại vị trí. Khi
Bodyguard còn sống, lãnh chúa của nó nhận ít hơn 20% sát thương, nên hãy hạ
nó trước. Mỗi 2 phút, đền của mỗi đội đưa người chết của đội trở lại.

Mỗi đội có một **lá cờ** trong căn cứ, và **bệ cờ** ở trung tâm. Nhắm lá cờ
của bạn và nhấn **Space** để nhặt lên; mang nó tới bệ, nhắm bệ và nhấn
**Space** để cắm. Người mang cờ đi chậm hơn một phần tư và không thể tấn công
hay dùng kỹ năng Tấn công. Họ đi xuyên qua đồng đội, nhưng địch vẫn chặn
được. Họ đánh rơi cờ khi chết, đổi vũ khí hoặc nhấn **Thả cờ** phía trên
thanh Máu, và lá cờ nằm yên chỗ rơi cho đến khi có ai tới. Đội bạn nhặt nó
lên từ đó. Địch tới được nó sẽ đưa nó về nhà. Cắm cờ của
bạn lên bệ sẽ đưa cờ của địch đang ở đó về nhà. Cứ mỗi 2 phút cờ của bạn giữ
bệ, đội bạn nhận thêm 10% sĩ khí.

Đội có Lãnh chúa Bang chết sẽ thua ngay lập tức, và đội có mọi người chơi đều
chết khi sĩ khí ở mức thấp nhất cũng vậy. Sau 28 phút, đội gây nhiều sát
thương nhất lên Lãnh chúa Bang của địch sẽ thắng; hòa ở đó là thua cho cả
hai, vì không có hòa.

Bảng điểm hiển thị máu của mỗi Lãnh chúa Bang, của bạn trước, và đồng hồ.
Bên dưới, một dòng ghi tên ai đang mang cờ. Lần tăng sĩ khí hiện lên thành
"Tăng sĩ khí! +10%", hoặc "Địch tăng sĩ khí". Trên la bàn, ♛ đánh dấu mỗi
Lãnh chúa Bang, ⚑ mỗi lá cờ và ◎ bệ cờ.

Guild Hall Isle (8v8, 6000x2600) chơi chế độ này: một hòn đảo giữa biển. Mỗi Guild Lord đứng trên đỉnh một sảnh, sau một bức tường thành; lối ra là qua cổng thành, vượt lên tường thành hoặc dọc theo một cầu tàu. Cửa cổng thành mở bằng một cần gạt trên tường thành của đối phương. Giá cắm cờ nằm trên một bục ở giữa.

## Vận chuyển thánh tích

**Mang thánh tích của bạn tới tế đàn.** Mỗi đội có một **thánh tích** trong
căn cứ, và **tế đàn** ở trung tâm, quãng đường từ hai căn cứ như nhau, theo
lối phía bắc hoặc phía nam; tế đàn hiện trên la bàn là ◆. Nhắm thánh tích
của bạn và nhấn **Space** để nhặt lên. Mang nó lên tế đàn và bạn ghi một
điểm ngay lập tức, và thánh tích trở về căn cứ của bạn. Mỗi điểm đều được
thông báo, với tiếng kèn dâng lên cho đội bạn và trầm xuống cho đội kia.
Người mang thánh tích đi chậm hơn một phần tư và không thể tấn công hay dùng
kỹ năng Tấn công. Họ đi xuyên qua đồng đội, nhưng địch vẫn chặn được. Họ đánh
rơi thánh tích khi chết hoặc nhấn **Thả thánh tích** phía trên thanh Máu, và
thánh tích nằm yên chỗ rơi cho đến khi có ai tới. Đội bạn nhặt nó lên từ đó.
Địch tới được nó sẽ đưa nó về nhà. Thánh tích của địch
trong căn cứ của chúng thì bạn không được chạm vào.

Người chết nằm yên cho đến khi một đồng minh hồi sinh họ, và mỗi lần chết tốn
sĩ khí. Quét sạch đội kia để thắng ngay lập tức. Sau 8 phút, đội nhiều điểm
hơn thắng; bằng điểm là hòa. Hạ gục không ghi điểm nào.

Bảng điểm hiển thị điểm số, của bạn trước, và đồng hồ. Bên dưới, một dòng cho
mỗi thánh tích cho biết nó ở đâu: \`✦ Tên\` trên người mang, \`✦ đã rơi\` trên
mặt đất hoặc \`✦ ở căn cứ\`.

Bot cũng chở thánh tích: bot gần thánh tích của bạn nhất sẽ đi lấy, trừ khi
bạn sắp tự nhặt nó. Bot ngoài giao tranh đi trước; khi tất cả đều đang giao
tranh, bot gần nhất rời giao tranh để đi lấy thánh tích, nên một cuộc giằng
co ở tế đàn không bao giờ chặn việc ghi điểm. Bot hồi máu hoặc bot bị thương
nặng chỉ đi khi không ai khác đi được, và không bao giờ rời một trận giao
tranh. Bot gần thánh tích địch bị rơi nhất sẽ đưa nó về nhà, còn lại chờ cạnh
tế đàn. Bot mang thánh tích của bạn đi thẳng tới tế đàn; các bot khác chỉ rời
thánh tích để đánh địch tiến vào tầm Phép.

Broken Tower chơi chế độ này (4v4 và 8v8, 5400x2800): một tòa tháp đổ trên ngọn đồi ở vùng cao. Leo cầu thang của các bậc thềm đổ nát lên tế đàn trên gốc tháp, hoặc đi qua hầm dưới đồi khi một cần gạt trên bậc thềm mở cửa hầm; tường đổ nát có thể bị phá vỡ. Bên cạnh mỗi bức tường đổ nát có một cửa song sắt mở ra khi có người đứng trên tấm áp lực của nó.

### Cinder Sanctum

Vận chuyển thánh tích của Đỉnh Anh Hùng ở đây được chơi theo chiều ngược lại.
Mỗi căn cứ giữ thánh tích của đội và Anh hùng Ma của đội, và không có tế đàn.
**Lấy thánh tích của địch từ căn cứ của chúng và mang về cho Anh hùng Ma của
đội bạn** để được một điểm. Con ma phải còn sống, và nó ở yên vị trí. Bạn
không thể mang thánh tích của chính đội mình: nhặt nó lên chỗ nó rơi sẽ đưa
nó về nhà. Đội **dẫn trước 3 điểm thắng ngay lập tức**. Ở phút thứ 8, nhiều
điểm nhất sẽ thắng, và hòa thì thuộc về đội ghi điểm sau cùng. Mỗi căn cứ hồi
sinh người chết của đội, và con ma của đội, mỗi 2 phút. Bot cùng đi lấy thánh
tích của địch và mang nó về.

Cinder Sanctum (8v8, 5600x2800) chơi chế độ này: một ngôi đền trên sườn núi lửa giữa hai dòng sông dung nham. Băng qua bằng một cây cầu hoặc con đê đến thánh điện trên sân trước của nó; một cần gạt trên sân trước mở lối đi bí mật dưới thánh điện, và tường tro có thể đập vỡ. Dung nham gây bỏng.

## Vua đồi

**Dẫn Anh hùng Ma của bạn lên tế đàn, và giữ nó.** Mỗi đội có một **Anh hùng
Ma** trong căn cứ, một con ma chiến đấu bằng rìu mà không ai điều khiển.
**Tế đàn** ở trung tâm, quãng đường từ hai căn cứ như nhau. Trên **Threefold
Keep**, ba đội (hai đội khi không có đội thứ ba rảnh) tranh giành nó trên
tháp của một pháo đài có tường bao. Tối đa 12 điểm mỗi đội, và nếu
mọi địch đều ở mức -60% sĩ khí thì bạn thắng ngay lập tức. **Đại sảnh Anh
hùng** (8v8, 5000x4400), bản đồ kết thúc Đỉnh Anh Hùng, là một đại sảnh vàng
cho ba đội: tế đàn đứng trên một bục có hàng cột với sáu cầu thang, trên một bệ
có một hành lang vươn ra giữa mỗi cặp căn cứ, và một hầm mộ chạy dưới sàn từ
mỗi căn cứ lên vào trong bệ. Cửa hầm mộ ban đầu đóng, và cần gạt của bất kỳ
đội nào cũng mở cả ba. Nhắm con ma của bạn bằng **chuột phải** và nhấn **Space** để bảo
nó theo bạn: nó đi cùng bạn và đánh những gì bạn đánh. Nhấn Space lên nó lần
nữa thì nó đứng yên tại chỗ, đánh bất kỳ địch nào tới gần. Nếu bạn chết hoặc
rời đi, nó đứng yên. Khi đang nhắm con ma, khung của nó cho biết nó theo ai,
hoặc nó đang đứng yên. Một thông báo cho biết Anh hùng Ma của bạn theo ai mỗi
khi điều đó thay đổi, và tên trên đầu nó hiển thị người dẫn dắt.

Con ma của bạn có 640 Máu, và vung rìu với **Cyclone Axe**, **Disrupting
Chop** và **Swift Chop**, dù đang theo hay đứng yên. Nó mạnh hơn khi bạn lên
càng cao trên Đỉnh: cấp 24 ở Threefold Keep, 28 ở Đại sảnh Anh hùng. **Hạ con
ma của đội kia** và mọi thành viên đội bạn nhận **+10% tăng sĩ khí**, thứ
trước hết xóa đi hình phạt cái chết và không bao giờ vượt quá +10%. Hạ nó lần
nữa sau khi nó sống lại thì bạn lại được thêm lần nữa.

Dẫn nó lên hoặc qua tế đàn thì nó bước lên tế đàn và ở lại đó. Ở đó nó đánh
bất kỳ địch nào bên cạnh, nhưng không bao giờ bước xuống đuổi theo. Con ma
trên tế đàn tự chiếm nó: 5 giây đứng yên, thanh thi triển đầy dần, không đánh
ai. Bị ngắt hoặc quật ngã sẽ làm gián đoạn việc chiếm, và nó bắt đầu lại ngay
khi có thể. Nó chỉ chiếm được tế đàn khi không ai giữ, hoặc khi con ma của đội
đang giữ đã chết. Khi chiếm xong, tế đàn thuộc về đội bạn.

Đội giữ tế đàn ghi một điểm cho mỗi 30 giây giữ được, kể cả khi con ma của đội
đã chết, cho đến khi đội khác chiếm nó. Mỗi điểm đều được thông báo, như khi
ghi điểm thánh tích. Con ma chết sẽ sống lại ở căn cứ 2 phút sau, ở trạng thái
đứng yên, ở đây và trong Vận chuyển thánh tích. Trong Chiếm điểm, nó sống lại
cùng đợt kế tiếp của căn cứ. Trên bản đồ có tư tế, nó sống lại cùng đợt kế
tiếp của tư tế, nhưng chỉ khi tư tế của đội còn sống. Trên mọi bản đồ khác,
con ma đã chết thì chết hẳn, và +10% của nó chỉ có được một lần. Nó không phải
người chơi: cái chết của nó không tốn sĩ khí và không tính vào việc bị quét
sạch.

Người chết nằm yên cho đến khi một đồng minh hồi sinh họ, và mỗi lần chết tốn
sĩ khí. Quét sạch đội kia để thắng ngay lập tức. Sau 8 phút, đội nhiều điểm
hơn thắng; bằng điểm là hòa. Hạ gục không ghi điểm nào.

Bảng điểm hiển thị điểm số, của bạn trước, và đồng hồ.

Bot cũng nhắm tới tế đàn: khi đội bạn không giữ nó, bot gần Anh hùng Ma của
bạn nhất sẽ dẫn nó đi, trừ khi bạn sắp tự làm việc đó; bot hồi máu hoặc bot
bị thương nặng chỉ đi khi không ai khác đi được. Nó dẫn con ma lên tế đàn và
bảo nó ở yên đó, còn lại chờ cạnh tế đàn. Bot đang dẫn con ma không dừng lại
đánh trên đường đi; các bot khác chỉ rời tế đàn để đánh địch tiến vào tầm
Phép. Khi đội bạn không giữ tế đàn, mọi bot hạ Anh hùng Ma của đội kia trước
tiên một khi nó đứng trên tế đàn trong tầm của chúng: đó là kẻ địch duy nhất
ngăn con ma của bạn chiếm tế đàn.

Threefold Keep chơi chế độ này (4v4 và 8v8, 5000x4400): một pháo đài trên ngọn đồi ở vùng cao, cho ba đội. Leo lên lối đi trên tường thành bằng cầu thang cạnh cổng của bạn và băng qua một con đê tới ngọn đồi, rồi leo lên tế đàn trên tháp. Một cần gạt ở mỗi sân mở cả ba cổng, những lối qua dưới tường thành.

## Chiếm điểm

**Giữ các đền.** Bản đồ có năm **đền**: một cái cạnh mỗi căn cứ và ba cái ở
giữa, cái ở trung tâm nằm giữa chỗ trống trải. Đứng trên một đền để chiếm
nó. Mỗi thành viên đội bạn đứng trên đó là một **vạch**, Anh hùng Ma của bạn
bốn vạch; Thú cưng, Thuộc hạ và Linh thể không tính vạch nào. Với bốn vạch,
một đền trung lập thuộc về bạn trong 8 giây, với hai vạch trong 16 giây, một
mình trong 32 giây; hơn bốn vạch không nhanh hơn. Địch trên đền triệt tiêu
vạch của bạn một đổi một: ba người bạn đấu với hai người của chúng chiếm ở
mức một vạch, trong 32 giây, tám người đấu hai ở mức bốn vạch, và vạch bằng
nhau thì đền đứng yên. Với ba đội, đội mạnh nhất kéo đền theo số vạch của mình
trừ tổng số vạch của cả hai đội kia; nếu hai đội kia đông hơn, không ai chiếm
được, và đền đã có chủ chỉ bị rút về trung lập. Đền thuộc đội khác trước hết
bị rút về trung lập, rồi được lấp đầy cho bạn, nên chiếm nó mất gấp đôi thời
gian. Bước ra thì tiến độ của nó giữ nguyên chỗ cũ; đền bạn sở hữu vẫn là của
bạn cho đến khi địch chiếm nó. Các đền hiện trên la bàn là □ theo màu của chủ
sở hữu, nhấp nháy theo màu của đội đang chiếm khi một đền đang bị chiếm. Ngoài
màn hình, một mũi tên ở mép chỉ tới từng đền, kèm dấu của chủ sở hữu và mức đã
chiếm được.

Mỗi 30 giây, mỗi đền đội bạn sở hữu ghi một điểm, và một thông báo cùng âm
thanh cho biết mỗi bên ghi được bao nhiêu. Mỗi 60 giây theo đồng hồ trận,
người chết của đội bạn sống lại ở đền căn cứ của bạn với đầy Máu và Năng
lượng, kể cả khi có địch đứng đó, trừ khi sĩ khí của họ ở mức đáy.
Mỗi lần chết tốn sĩ khí, và con ma sống lại cùng
đợt đó, ở chỗ riêng của nó. **Dẫn trước mọi đội khác 20 điểm** để thắng ngay
lập tức. Bị quét sạch không kết thúc trận, nhưng đội có mọi người chơi đều đã
rời đi sẽ bị loại. Sau 8 phút, đội nhiều điểm hơn thắng; nếu bằng điểm, đội
giữ nhiều đền hơn thắng, rồi đến đội dẫn trước một mình sau cùng, và nếu
chưa từng có đội nào như vậy, đó là hòa. Hạ gục không ghi điểm nào.

Mỗi đền là một bệ đá đỡ một chiếc bình pha lê, nằm trong một vòng tròn trên
mặt đất cho biết đứng ở đâu thì được tính. Đền chưa thuộc về ai có màu xám
không sáng trong một vòng đá mờ. Khi một đội đang chiếm, bình đầy dần từ
dưới lên theo màu của đội đó, một luồng sáng bốc lên từ bình, và một cung
quanh vòng tròn cho biết đã tiến được bao xa; khi bị rút cạn, bình cũng vơi
đi theo cách đó. Khi các đội trên đền triệt tiêu lẫn nhau, không có gì thay đổi:
miệng bình và vòng tròn chuyển thành các sọc màu của các đội đó dưới một dấu
✕. Đền có chủ sở hữu phát sáng theo màu của chủ, nhịp nhàng chậm rãi như
thở, với ánh sáng dịu bên trong vòng tròn, và bừng sáng khi đổi chủ. Màu sắc
không bao giờ là dấu hiệu duy nhất: dấu của đội bạn là ●, của địch là ▲ và
của đội thứ ba là ◆, ở mặt trước của đền mà đội đó sở hữu và phía trên đền
mà đội đó đang chiếm. Bảng điểm hiển thị điểm số, của bạn trước, và đồng hồ.

Bot tản ra các đền mà đội bạn chưa sở hữu và đứng trên đó cho đến khi chiếm
được. Địch trong tầm Phép không kéo được chúng đi: chúng bước lên một đền
trong tầm và đánh từ đó.

Scarred Earth (4v4 và 8v8, 5400x2800) chơi chế độ này: một chiến trường đầy hố bom lúc chạng vạng. Các đền nằm trên những tháp công thành đổ nát, đền giữa trên sàn của tháp lớn, mỗi đền cạnh một hố; cần gạt trên các tháp mở hai chiến hào dưới chiến trường, và hàng rào cọc đổ nát có thể phá được.

Trong Đỉnh Anh Hùng, The Warden's Gallery (8v8, 5200x2500) chơi chế độ này: một phòng trưng bày tượng ngập nắng dưới các giếng trời. Đền giữa nằm trên đỉnh bệ lớn, và mỗi đội có ba đền gần tiền sảnh của mình, một đền trên bệ; cần gạt trên bệ lớn mở hai hầm ngầm dưới sàn, và những bức tượng đổ có thể phá được.

## Sảnh Đội

Một sảnh tự tạo không bắt đầu trận khi mọi người đã sẵn sàng. Nó mở Sảnh Đội
trước, nơi mỗi bên cùng chọn một Build đội rồi chia các nhân vật của build
đó. Ở Đỉnh Anh Hùng và GvG, một bên có cỡ bằng đội của chế độ (8), như **Cỡ
đội** ở thanh bên hiển thị, bị khóa. Ở Đấu trường đội, trưởng tổ đội chọn
2v2, 4v4 hoặc 8v8 bằng các mũi tên khi tổ đội chưa xếp hàng, và những người
còn lại trong tổ đội thấy nó bị khóa. Nó bắt đầu ở cỡ mà trưởng tổ đội chọn
lần cuối ở Đấu trường đội, ban đầu là 4v4. Tổ đội không bao giờ chọn cỡ nhỏ
hơn số người chơi của mình, và tổ đội có số người chơi bằng cỡ thì không nhận
thêm ai ("Tổ đội đã đầy."). Hai tổ đội chỉ gặp nhau ở cùng cỡ, và cửa sổ của
biểu tượng hàng chờ trên thanh trên cùng ghi tên nó: "Đấu trường đội 2v2".
Trong Trận tự tạo, chủ phòng đặt cỡ đội bằng các mũi tên, 1v1 tới 8v8, trước
Sảnh Đội, và cả hai bên chơi đúng số người đó; Sảnh Đội không hiển thị Cỡ
đội. Khách thấy cỡ của chủ phòng, bị khóa. Danh sách bản đồ của chủ phòng, phía trên các đội, chỉ
hiển thị bản đồ làm cho cỡ đó, và cỡ nào không hợp với bản đồ sẽ chuyển sảnh
sang bản đồ đầu tiên hợp. Nó không bao giờ xuống dưới số người chơi của một
bên, và bên có số người chơi bằng cỡ đội thì không nhận thêm ai. Trận 1v1
liệt kê mọi nhân vật của bạn, các thành viên đội được gắn nhãn tên đội của
họ, nhân vật đang dùng của bạn được đánh dấu: nhấn vào một nhân vật để chơi. **Rời** trên đội của bạn đưa bạn ra khỏi đội mà không rời sảnh. Tổ đội
ở Đấu trường đội, Đỉnh Anh Hùng hoặc GvG ([Tạo hoặc vào
trận](getting-started.md#tạo-hoặc-vào-trận)) nhận một Sảnh Đội chỉ của riêng bên mình, có cỡ
bằng đội của chế độ (cỡ đã chọn của Đấu trường đội, 8 với các chế độ khác)
bất kể tổ đội có bao nhiêu người, ngay khi chủ phòng mở chế độ; bot chơi các
chỗ không ai nhận, và tổ đội được xếp hàng khi sảnh kết thúc. Thanh dọc vẫn ở bên
cạnh, cùng với Cỡ đội: bất kỳ mục nào khác trên đó sẽ rời Sảnh Đội và mở
mục đó. Trong lúc
xếp hàng, bạn có thể xem các chế độ khác: tổ đội giữ chế độ và cỡ của mình
cho đến khi rời hàng chờ. Ở Đấu trường đội và GvG, một tổ đội đã chờ 30
giây sẽ chơi các trận khởi động với bot, vẫn trong hàng chờ, cho đến khi
tìm thấy một đội ([khởi động](getting-started.md#tạo-hoặc-vào-trận)).
Khi mọi người trong tổ đội đã rời một trận khởi động, trận đó kết thúc và không
trận mới nào tự bắt đầu: chủ phòng nhấn **Khởi động ngay** để chơi trận khác.
Mỗi giai đoạn kết thúc khi mọi người trong Sảnh Đội đã sẵn sàng, dù mất
bao lâu: không có đồng hồ. Bỏ phiếu và nhận chỗ sẽ đánh dấu bạn
sẵn sàng.

![Đấu trường đội: các mũi tên cỡ đội ở cuối thanh, và đội trong sảnh của bạn để tham gia](../img/team-arena-1.png)

![Sau khi tham gia: bạn ở trong đội mình với vai trò chủ phòng, chưa sẵn sàng](../img/team-arena-2.png)

**Bỏ phiếu.** Bất kỳ ai ở một bên đều có thể đề xuất một Build đội đúng cỡ
của bên đó, mỗi người một đề xuất. Build đội của bạn mở từ thẻ **Build đội
của bạn** bên phải: tìm theo tên, và nhấn vào một build để đề xuất nó, hoặc
nhấn lại build bạn đã đề xuất để rút nó. **Sửa**, bên cạnh mỗi build, mở nó
trong Tạo Đội trong khi bạn vẫn giữ chỗ của mình: Lưu hoặc Quay lại đưa bạn
về sảnh, và lưu build bạn đã đề xuất sẽ đề xuất lại nó như hiện tại. Esc đóng
ngăn kéo. Chỉ Build đội của bạn có cỡ đó và không có vấn đề mới được liệt kê; ngăn
kéo cho biết nó bỏ qua bao nhiêu build cỡ khác. Ai cũng có thể bầu cho một
trong các đề xuất của bên mình, kể cả đề xuất của chính mình, hoặc cho thẻ **Random**, luôn nằm
cuối cùng, kể cả khi không ai đề xuất. Sau nó, thẻ **Chưa bình chọn** liệt kê
những ai bên bạn chưa bầu. Mỗi đề xuất là
một thẻ hiển thị tên của nó, người đề xuất, từng thành viên cầm vũ khí của mình, cùng kỹ năng, và chữ
cái đầu tên của những người đã bầu cho nó: nhấn vào một thẻ để bầu, hoặc thẻ
khác để đổi phiếu; phiếu không thể rút lại. Không có gì được đề xuất thay
bạn: menu chỉ tạo và sửa Build đội. Đề xuất mới thay thế đề xuất cũ của bạn,
và số phiếu của nó trở về không. Nhiều phiếu nhất sẽ thắng. Nếu hòa, phiếu
của đội trưởng quyết định: chủ phòng ở bên của chủ phòng, người vào sớm nhất
ở bên kia. Nếu không, một trong các đề xuất hòa được chọn ngẫu nhiên.
Nếu thẻ Random thắng, hoặc bên đó không có người chơi, bên đó chơi một đội có sẵn ngẫu nhiên đúng cỡ, loại đội mà
Tạo Đội cho bạn lúc đầu; bên chỉ có một người chơi một build khởi đầu ngẫu
nhiên. Tổ đội xếp hàng có kế hoạch đội không được chấp nhận (thiếu một chỗ,
một build không hợp lệ) cũng chơi một đội có sẵn ngẫu nhiên, và được báo khi
trận mở ra. Mỗi bên tự bốc đội của mình, nên cả hai có thể chơi cùng một đội.
Không bên nào thấy đề xuất, phiếu bầu hay lựa chọn của bên kia.

**Nhận chỗ.** Các nhân vật của build được chọn là các chỗ, mỗi chỗ là nhân
vật cầm vũ khí phía trên các kỹ năng của mình: nhấn vào một chỗ trống để
nhận, hoặc một chỗ trống khác để chuyển, ai đến trước được trước, mỗi người
một chỗ. Thẻ **Chưa chọn** sau các chỗ liệt kê những ai chưa có chỗ. Việc nhận chỗ chờ đến khi mọi người chơi đều có chỗ, và bot chơi phần còn
lại, dưới tên nhân vật của chúng. Sau đó trận bắt đầu, hoặc tổ đội xếp hàng
vào hàng chờ.

Ai rời đi trong lúc Sảnh Đội diễn ra sẽ để lại nhân vật của mình cho bot, nên
bên đó giữ nguyên cỡ, và giai đoạn không còn chờ họ nữa. Ai mất kết nối sẽ
được chờ 30 giây, sau đó bị tính là đã rời đi. Người vào lúc đó chỉ được xem.

Sau một trận đội có xếp hàng, đội thắng tự xếp hàng lại sau 20 giây, còn đội
thua (cả khi hòa) trở về menu; trận của sảnh vào bằng mã đưa mọi người về
sảnh. Một nút dưới kết quả cho phép bỏ qua thời gian chờ, hoặc, với đội
thắng, rời đi mà không xếp hàng.
Người thắng ở Đấu trường đội giữ nguyên build đội và chỗ của từng người chơi cho trận tiếp theo, không qua sảnh đội, trừ khi nhóm đã thay đổi từ đó: có người rời đi, vắng mặt hoặc tham gia. Khi đó họ chọn lại đội.
Nếu đội bạn không thắng, nút Dừng sẽ dừng đếm ngược để bạn đọc kết quả; khi sẵn sàng, nút còn lại đưa bạn đi tiếp.

## Đỉnh Anh Hùng

Đỉnh Anh Hùng có xếp hàng là một hành trình lên các bản đồ của GW1, theo thứ
tự của chúng: Elite Zaishen Battle, The Underworld, Fetid River, Burial
Mounds, Unholy Temples, Forgotten Shrines, Golden Gates, The Courtyard,
Antechamber, (The Vault,) rồi Đại sảnh Anh hùng. Chỉ những bản đồ đã được
xây dựng mới có trong đó, nên hiện nay có chín vòng: The Hollow Deep (Hủy
diệt), Blackwater Ford (Diệt tư tế), Barrow Field (Diệt tư tế), Cinder
Sanctum (Vận chuyển thánh tích, thay chỗ Unholy Temples), Mosslit Cairns
(Chiếm điểm, thay chỗ Forgotten Shrines), The Brazen Causeway (Diệt tư tế),
Threefold Keep (Vua đồi), The Warden's Gallery (Chiếm điểm, thay chỗ
Antechamber), rồi Đại sảnh Anh hùng. Trong lúc tìm đội, biểu tượng hàng chờ trên thanh trên cùng cho biết bạn đang ở đâu, \`Đỉnh Anh Hùng · vòng 2\`, và cửa sổ Sảnh hiển thị bản đồ của vòng đó. Bạn chỉ gặp đội ở cùng
vòng, và bạn chờ bao lâu cũng được: không có bot lấp vào. Ngoại lệ duy nhất:
từ vòng 2 trở đi, đội ở một mình tại vòng của mình trong 60 giây có thể nhảy
vượt lên. Đội đó gặp một đội đang chờ ở bất kỳ vòng sau nào trước Đại sảnh,
cả hai chơi bản đồ của đội ở vòng sau, và đội thắng đi tiếp từ đó. Vòng trên
bản đồ làm cho ba đội sẽ chờ đủ ba đội; hai đội đã chờ 30 giây cho đội thứ ba
sẽ đấu với nhau, và hai đội có đội thứ ba không bao giờ xuất hiện trong sảnh
cũng vậy. Thắng, và tổ đội của bạn tự tiến lên bản đồ kế tiếp sau 20 giây;
thắng ở Đại sảnh, và bạn ở lại để bảo vệ nó. Thua, hoặc rời trận trước khi
kết thúc, và lần leo Đỉnh kế tiếp của bạn bắt đầu lại từ vòng 1; rời hàng chờ
hoặc rời tổ đội cũng vậy. Trận thua vì chủ phòng rời đi thì giữ nguyên vòng
của bạn.

Đại sảnh bốc một trong ba chế độ cho mỗi trận: Vua đồi, Vận chuyển thánh tích hoặc Chiếm điểm, cho hai hoặc ba đội. Với hai đội, căn cứ thứ ba vẫn đóng, và các điểm chiếm trên hai hành lang của nó cũng vậy. Một trận ở Đại sảnh kéo dài 11 phút và nhiều điểm nhất sẽ thắng; Chiếm điểm cũng kết thúc sớm khi dẫn trước 20 điểm. Chết không tốn sĩ khí. Người chết cùng trở lại căn cứ của mình mỗi phút tròn theo đồng hồ trận, nên đội bị quét sạch chưa thua, nhưng đội có mọi người chơi đều đã rời đi sẽ bị loại. Trong Vua đồi, đội giữ tế đàn tiếp tục ghi điểm sau khi con ma của đội chết, cho đến khi đội khác chiếm nó, và người chết của đội trở lại trên tế đàn. Hòa thì thuộc về đội ghi điểm sau cùng, hoặc trong Chiếm điểm là đội có lượt hạ gần nhất.

**Hầm chờ.** Đại sảnh chỉ hình thành mỗi 12 phút theo giờ UTC, vào :00, :12, :24, :36 và :48. Cho đến lúc đó tổ đội của bạn chờ trong Hầm chờ: biểu tượng hàng chờ hiển thị thời gian tới lần mở kế tiếp và ai đang giữ Đại sảnh. Ở mỗi lần mở, đội giữ gặp tối đa hai đội thách đấu, hoặc tối đa ba đội thách đấu gặp nhau nếu không ai giữ. Chỉ các tổ đội chờ trước lần mở mới tham gia, và những tổ đội vượt quá số chỗ đó chờ lần kế tiếp. Đội giữ không có ai để đấu thì giữ Đại sảnh và chờ, không được tính trận thắng, và một đội thách đấu đơn độc cũng chờ. Khi một tổ đội thắng Đại sảnh, mọi game đang mở đều cho biết ai đang giữ nó: trưởng tổ đội, hoặc tag Bang khi hơn một nửa tổ đội dùng chung một tag.

Mỗi hành trình bắt đầu bằng **Elite Zaishen Battle**, không có hàng chờ: tổ đội của bạn đấu với sáu Zaishen do bot điều khiển (2 Tu Sĩ, một Nguyên Tố Sư và 3 lớp khác). Trận đấu diễn ra trong một đấu trường nghi lễ (8v8, 5400x2400): khán đài bậc thang ở phía bắc và phía nam, tượng trên bệ ở nền trũng, và một hầm ngầm dưới mỗi khán đài, có cửa song sắt được mở bằng một cần gạt trên khán đài phía đối diện. Đồng hồ bắt đầu khi một người trong các bạn vượt qua vạch xuất phát ở giữa đấu trường hoặc Zaishen đầu tiên chết, tùy cái nào đến trước. Hạ cả sáu trong dưới 30 giây và tổ đội bắt đầu hành trình với +10% sĩ khí; dưới 60, +8%; dưới 80, +6%; dưới 100, +4%; dưới 120, +2%; chậm hơn, không có gì. Thắng thì tổ đội của bạn tự xếp hàng cho bản đồ đầu tiên. Bị quét sạch, hoặc vẫn còn một Zaishen sống khi đạt giới hạn 8 phút, và hành trình kết thúc.

Mỗi trận thắng trong hành trình mang lại **danh vọng**: 1, 2, 3, 4, 6, 8, 12, 16, 20, 24, 28, 32, 36 cho mười ba trận đầu, sau đó mỗi trận 40, tối đa 300 mỗi ngày (ngày mới bắt đầu lúc 15:00 UTC). Elite Zaishen Battle không mang lại gì. Tổng danh vọng quyết định **cấp anh hùng** của bạn, từ 1 ở 25 danh vọng tới 15 ở 100.000, hiển thị là ★ và một con số cạnh tên bạn. Tùy chọn > Người chơi hiển thị cả hai. Cả hai được lưu trên thiết bị của bạn.

Sĩ khí của bạn được mang theo suốt hành trình: hình phạt cái chết hoặc mức
tăng mà bạn có khi kết thúc một bản đồ thắng sẽ là mức bạn bắt đầu bản đồ kế
tiếp, từ −60% tới +10%. Hành trình kết thúc, hoặc người chơi vào giữa chừng,
bắt đầu ở 0. Chính tab của bạn ghi nhớ nó, cho đến khi bạn đóng tab.

Đội chọn một lần, trong Sảnh Đội của bản đồ đầu tiên, và giữ Build đội cùng
các chỗ cho phần còn lại của hành trình: sau một trận thắng, đội xếp hàng lại
mà không bỏ phiếu và không nhận chỗ. Ai rời đi giữa hành trình sẽ để trống
chỗ của mình nhưng không để trống build. Người mới vào tổ đội giữa các bản
đồ chỉ được nhận các chỗ trống (**Trống: build Tu Sĩ**), và chơi build của chỗ
đó; chỗ trống không ai nhận là của bot. Thua thì bắt đầu lại: hành trình kế
tiếp lại bỏ phiếu. Đi theo chủ phòng của bạn sang tổ đội khác cũng vậy, vì
chủ phòng ở đó không thể xác nhận hành trình cũ. Vòng được ghi nhớ bởi chủ
phòng của tổ đội bạn, và chỉ cho đến khi bạn đóng tab. Sảnh Đỉnh Anh Hùng vào
bằng mã sẽ chơi bản đồ của vòng 1.

Tổ đội ít hơn 8 người sẽ xếp hàng với bot ở các chỗ trống, dùng Build đội của mình, nhưng một bên luôn có ít nhất một người thật, và đối thủ không bao giờ là một đội toàn bot. Nếu người thật cuối cùng của một bên rời trận, bên đó bị xử thua và hành trình của họ kết thúc.

**Barrow Field** (8v8, 5400x2600) là một đấu trường của Đỉnh, và cũng là lựa
chọn của Trận tự tạo: Diệt tư tế trên một vùng đồng hoang đầy mộ gò lúc hoàng
hôn, tư tế hồi sinh người chết của đội mỗi 2 phút. Leo lên một gò mộ để chiếm
chỗ cao, hoặc đi theo lối mộ bên dưới nó khi một cần gạt trên gò mộ phía xa mở
cổng của nó. Mang cờ của bạn lên **Đèn Hiệu Bão Tố** ở giữa và nó sẽ đánh
một địch ngẫu nhiên trong tầm nghe của nó, gây 50 sát thương sét mỗi 2,5
giây, cho đến khi đội kia cắm cờ của mình lên đó. Mỗi cú đánh là một tia sét
từ đèn hiệu tới người bị trúng, cả hai đội đều thấy.

Ba đấu trường của Đỉnh cũng là lựa chọn của Trận tự tạo: **The Hollow Deep**
(Hủy diệt 8v8, 6200x2400, trong một hang tối: đi qua cầu dây trên vực sâu, trèo qua gờ đá giữa, hoặc đi đường hầm bên dưới nó khi cần gạt trên một gờ đá mở cổng),
**Blackwater Ford** (Diệt tư tế 8v8, 5200x2800, tại một khúc sông cạn tối tăm: lội qua chỗ nước nông, băng qua cây cầu gãy
đứng trên các trụ phía trên cối xay, hoặc đi qua cống dưới cầu khi cần gạt trên cối xay mở cổng của nó;
tư tế hồi sinh người chết của đội mỗi 2 phút) và
**Mosslit Cairns** (Chiếm điểm 8v8, 5400x3000, trên năm đồi ụ đá phát sáng nhờ rêu lúc hoàng hôn: leo lên một ụ đá bằng bậc thang của nó, giữ ụ đá lớn ở giữa, hoặc đi đường hầm rễ cây dưới các đồi phía nam khi cần gạt trên một ụ đá phía bắc mở cổng của nó; tường rễ cây có thể bị phá vỡ). Đấu trường thứ tư là **The Brazen Causeway** (Diệt tư tế 8v8, 5600x2800, trên một con đường đắp bằng đá nhô cao giữa đầm lầy lúc hoàng hôn: hành quân dọc con đường khi cần gạt trong tháp cổng phía xa mở cổng đồng thau của nó, băng qua đầm lầy tới bậc thang ở giữa đường, hoặc lẻn qua cống bên dưới; tư tế hồi sinh người chết của đội mỗi 2 phút).

Bản đồ có thể có **cổng**: những bức tường chặn cơ thể, đạn và tầm nhìn khi
đóng. Đứng trên tấm nén của cổng để mở nó. Cổng đóng lại khi không còn ai trên
tấm nén, đẩy bất kỳ ai ở lối cửa sang phía gần hơn và chặn các phát bắn vẫn
đang bay qua, và không thể mở lại trong nửa giây. Tấm nén mang màu của một đội
chỉ phản ứng với đội đó. Bot đứng trên tấm nén của đội mình khi không có địch
ở gần.

## Ba đội

Trong trận ba đội, đội thứ ba được vẽ màu xanh chanh, bên cạnh màu xanh dương
của bên bạn và màu đỏ của bên kia, và mang ký hiệu ◆ trước nhãn tên, các hàng
điểm và bảng cuối trận, nên nó không bao giờ chỉ được phân biệt bằng màu sắc.
Bảng điểm ghi đội bạn trước, rồi các đội khác theo thứ tự, và các bảng cuối
trận đặt đội bạn trước, rồi đến đội thắng.

## Bản ghi trận đấu

Mọi trận được chơi tới cùng, ở bất kỳ chế độ nào và kể cả có bot, đều được
chủ phòng công bố thành bản ghi trận công khai trên các relay Nostr mà game
sử dụng. Ai cũng đọc được, và không có cách nào từ chối. Một bản ghi chứa chế
độ, bản đồ, thời điểm trận kết thúc và trận kéo dài bao lâu, ai thắng và vì
sao, và tên trong game, tag Bang và build của mỗi người chơi (mã template
GW1 của build: lớp, thuộc tính và thanh kỹ năng, không có trang bị), với bot
được đánh dấu là bot. Khóa người chơi công khai của mọi người thật cũng có
trong đó, và vẽ nên ấn ký của họ, chiếc khiên cạnh tên họ; ấn ký chỉ là khóa
mà chủ phòng của trận báo lại. Tên trong game và khóa của bạn có trong mọi
bản ghi của trận bạn chơi, nên ai cũng có thể nối các trận đó với nhau. Không
có gì khác có thể nhận diện bạn: không địa chỉ, không id peer, không sảnh.
Trận kết thúc vì chủ phòng rời đi, hoặc mọi người đều đã rời, sẽ không được
công bố. Bản ghi do chủ phòng báo lại, nên chủ phòng có thể báo sai; không có
gì đối chiếu chúng với trận đấu.

Xem chúng ở trang **Trận đấu**, bên dưới Tạo Đội: 50 trận gần nhất trong 7 ngày qua, mới nhất
trước, với các trận mới xuất hiện khi chúng được chơi. Mỗi hàng là một dòng:
những người thật đã chơi, mỗi người là ấn ký và biểu tượng lớp chính của họ,
không tên và không bot. Bên thắng đứng trước, được gạch chân, rồi một vạch ngăn
và bên thua, làm mờ; khi hòa, từng đội hiện lần lượt. Bên nào đông hơn chỗ chứa
sẽ kết thúc bằng **+N** cho phần còn lại: một mỗi bên trên điện thoại, nhiều hơn khi hàng
rộng ra, tối đa tám. Sau đó là bản đồ, thời lượng và thời điểm; trên điện thoại
thời lượng để dành cho hàng được mở và thời điểm rút gọn thành 5ph hoặc 2g. Mỗi hàng đều được đánh dấu **chủ phòng báo**. Nhấn vào một hàng để
xem các đội, mỗi đội một thẻ, đội thắng trước: thẻ đội. **Chép** sao chép một
đội từ trận đã kết thúc vào Build đội của bạn, build của mỗi người chơi dưới
tên của họ, và mở nó. Với một bên 1v1, Chép lưu build của người chơi thành
một nhân vật mới và mở nhân vật đó, vì Build đội có cỡ 2, 4 hoặc 8.

Mỗi hàng bắt đầu bằng biểu tượng của chế độ, và biểu tượng cùng mép trái của
hàng mang màu của chế độ: cam Random, xanh dương Đội, vàng Đỉnh, tím GvG, xanh
lá Tự tạo. Phía trên danh sách, các nút chọn lọc theo **Loại** (Random, Đội,
Đỉnh, GvG, Tự tạo) và **Cỡ** (1v1, 2v2, 4v4, 8v8): bấm bao nhiêu tùy ý, và
một trận hiện ra nếu nó khớp với một loại được bấm và một cỡ được bấm; nhóm
không có nút nào được bấm thì cho tất cả đi qua. Cỡ là đội lớn nhất, tính cả
bot, nên Trận tự tạo 3v2 không khớp cỡ nào. Các nút chọn giữ nguyên như bạn để
cho đến khi trang được tải lại.

**Trận của tôi**, sau các nút chọn, thay vào đó liệt kê các trận của chính
bạn: 50 trận gần nhất mà trình duyệt này giữ cho khóa người chơi hiện tại của
bạn, mới nhất trước, cũ bao lâu cũng được, đã công bố hay chưa, kể cả Elite
Zaishen Battle. Loại và Cỡ vẫn lọc chúng, và đội của bạn được đánh dấu
**Bạn**. Mở một trận để thấy ba thẻ: **Build**, các đội của nó với Chép như
trên; **Thống kê**, bảng điểm mà bảng kết thúc của nó đã hiện; và **Biểu đồ**,
các biểu đồ của nó. Chúng chỉ được lưu trong trình duyệt này.

**Xem**, bên cạnh các thẻ đó, phát lại trận đấu từ phía nhân vật của bạn. Nhấn
**Tạm dừng** hoặc phím cách để dừng và tiếp tục, rồi chọn tốc độ: 0.5x, 1x, 2x
hoặc 4x. Nhấp hoặc kéo dòng thời gian để nhảy đến bất kỳ lúc nào; mỗi vạch
trên đó là một cái chết, của đội bạn thì mang màu của đội. Tua lùi trong một
trận dài có thể mất một lúc. Tab theo dõi người chơi tiếp theo. Khi kết thúc,
**Xem lần nữa** phát lại từ đầu và **Về Trận đấu** thoát ra; menu ☰ thoát ra
bất cứ lúc nào. Trình duyệt này giữ bản xem lại của 50 trận gần nhất của bạn.
Trận không có bản xem lại sẽ không hiện **Xem**: bạn đã rời trước khi trận kết
thúc, hoặc bản xem lại không còn nữa. Bản xem lại chỉ phát được trên phiên bản
game đã ghi nó, nên sau khi cập nhật, trận đấu sẽ cho biết nó cần phiên bản
nào. Áo choàng và đồ trang trí không được ghi lại.

Phía trên các nút chọn, dải **Đại sảnh Anh hùng** liệt kê 20 lần giữ gần nhất, mới nhất trước: đội giữ (một tag Bang hoặc tên trưởng tổ đội), những người trong đội thắng, thời điểm trận thắng mới nhất kết thúc và, từ hai trận thắng trở lên, bao nhiêu trận liên tiếp. Một lần giữ là chuỗi thắng Đại sảnh không gián đoạn của một đội giữ. Dải này đọc các bản ghi trên trang này, bỏ qua các nút chọn, và bị ẩn khi không có bản ghi nào là trận thắng Đại sảnh. Như mọi bản ghi, nó là những gì chủ phòng của mỗi trận báo lại, và không có gì kiểm tra nó.

## Xếp hạng

Một trận từ hàng chờ không có bot là trận xếp hạng: xem [Xếp hạng](ranking.md).
`;export{e as default};
//# sourceMappingURL=modes-zuvx0GUc.js.map