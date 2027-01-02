/* v331 — specs/006 US4 bổ sung: phần giới thiệu, cấu tạo chính, chọn mua & bảo quản cho 50 dụng cụ.
   Ghép vào window.DC.tools theo id (dung-cu.js nạp trước). */
(function () {
  "use strict";
  const X = {
    "do-toc-do": {
      intro: "Máy đo tốc độ vòng quay cho biết trục động cơ quay bao nhiêu vòng mỗi phút. So số đo với tốc độ ghi trên nhãn giúp phát hiện động cơ quá tải, mất pha, biến tần cài sai tần số, hoặc tính độ trượt của động cơ không đồng bộ trong môn Máy điện.",
      parts: ["Đầu phát và thu tia (loại quang) hoặc đầu côn cao su (loại tiếp xúc).", "Màn hình vòng/phút.", "Băng phản quang đi kèm."],
      care: ["Mang theo băng phản quang dự phòng.", "Không chiếu tia vào mắt."] },
    "tham-cach-dien": {
      intro: "Thảm cách điện là tấm cao su đặc biệt trải trên sàn trước tủ điện, buồng phân phối. Khi người thao tác lỡ chạm phần mang điện, thảm cản dòng điện đi qua chân xuống nền, giảm mức nguy hiểm.",
      parts: ["Tấm cao su có gân chống trượt mặt trên.", "Nhãn ghi cấp điện áp, độ dày, tiêu chuẩn."],
      care: ["Lau bằng nước sạch, không dùng dung môi.", "Kiểm tra vết nứt, thủng định kỳ."] },
    "tua-vit-luc": {
      intro: "Mỗi cầu đấu aptomat, contactor có lực siết riêng do hãng quy định (đơn vị N·m). Siết quá nhẹ thì mối nối lỏng, nóng dần và cháy; siết quá mạnh thì vỡ cầu đấu, đứt lõi dây. Tua vít lực có cơ cấu trượt khi đạt đúng lực đã đặt, giúp mọi mối nối trong tủ chắc đều nhau.",
      parts: ["Cán có vạch chỉnh lực và cơ cấu trượt.", "Đầu gắn mũi thay được.", "Bộ mũi dẹt, bake, pozi cách điện."],
      care: ["Trả vạch lực về mức thấp nhất khi cất để lò xo bền.", "Hiệu chuẩn lại theo khuyến cáo của hãng."] },
    "co-le": {
      intro: "Cờ lê vòng miệng và mỏ lết dùng siết bu lông đầu cốt cáp lớn, thanh cái đồng, chân đế động cơ, giá đỡ máng. Bản cách điện theo IEC 60900 có lớp nhựa bọc tới sát miệng, dùng khi làm gần phần có thể mang điện.",
      parts: ["Đầu vòng (6 hoặc 12 cạnh) và đầu miệng hở.", "Mỏ lết: hàm cố định, hàm di động, vít me chỉnh.", "Lớp nhựa cách điện (ở loại cách điện)."],
      care: ["Mua bộ cờ lê 8–19 mm hay dùng ở tủ điện.", "Giữ vít me mỏ lết sạch, có dầu."] },
    "luc-giac": {
      intro: "Bộ lục giác (chìa khoá lục giác, chìa Allen) gồm các thanh thép uốn chữ L với đầu sáu cạnh. Nhiều aptomat khối MCCB, cầu đấu lớn và khớp nối động cơ dùng vít lục giác chìm, nên đây là bộ dụng cụ không thể thiếu khi lắp tủ công nghiệp.",
      parts: ["Các thanh chữ L cỡ 1,5–10 mm.", "Đầu bi ở cạnh dài (ở loại có bi).", "Giá giữ bộ."],
      care: ["Cất đủ bộ trong giá để không thất lạc cỡ.", "Thay thanh bị mòn tròn cạnh."] },
    "kim-cat-cap": {
      intro: "Kìm cắt cáp có lưỡi cong ôm tròn quanh sợi cáp, cắt gọn cáp đồng, cáp nhôm tiết diện lớn mà không làm bẹp lõi. Loại tay dài cắt cáp tới khoảng 50–70 mm²; loại bánh cóc cắt được cáp lớn hơn với ít lực.",
      parts: ["Lưỡi cong cắt cáp.", "Tay dài hoặc cơ cấu bánh cóc.", "Tay cầm (bản cách điện có lớp nhựa)."],
      care: ["Chỉ cắt cáp đồng, nhôm; không cắt thép.", "Tra dầu chốt và bánh cóc."] },
    "kim-bam-cos-tron": {
      intro: "Đầu cos tròn và chữ Y có cổ nhựa màu dùng để bắt dây vào bu lông, cọc đấu của động cơ, biến áp, thanh nối đất. Kìm bấm có các ngàm cùng màu với cổ cos (đỏ, xanh, vàng) để bấm đúng cỡ, cơ cấu bánh cóc bảo đảm bấm đủ lực.",
      parts: ["Ngàm bấm ba màu đỏ – xanh – vàng.", "Cơ cấu bánh cóc và nút nhả khẩn.", "Lưỡi cắt dây (ở một số loại)."],
      care: ["Dùng đầu cos có cổ nhựa cùng hãng, cùng cỡ.", "Giữ ngàm sạch."] },
    "may-bat-vit": {
      intro: "Máy khoan bắt vít dùng pin là máy cầm tay hay dùng nhất khi lắp đặt điện dân dụng: bắt vít đế âm, máng nhựa, thanh ray, khoan lỗ trên gỗ và tôn. Ly hợp chỉnh lực giúp dừng đúng lúc khi bắt vít vào vật liệu mềm.",
      parts: ["Đầu kẹp mũi tự khoá.", "Vòng chỉnh lực (ly hợp) và chọn chế độ khoan.", "Công tắc cò, nút đảo chiều.", "Pin sạc và đèn LED."],
      care: ["Sạc pin đầy trước ca làm việc, không để pin cạn kiệt lâu ngày.", "Chọn bộ có 2 pin để thay luân phiên."] },
    "vom": {
      intro: "Đồng hồ vạn năng là dụng cụ đo được nhiều đại lượng nhất trong túi đồ nghề: điện áp xoay chiều và một chiều, điện trở, thông mạch, diode, dòng nhỏ; nhiều máy còn đo tụ, tần số, nhiệt độ. Thợ điện dùng nó hằng ngày để kiểm tra nguồn, tìm dây đứt, thử nút nhấn, cuộn dây contactor và nguồn 24 V của PLC. Bản số (DMM) hiện số trực tiếp nên dễ đọc hơn đồng hồ kim, phù hợp người mới.",
      parts: ["Màn hình LCD hiện số và đơn vị.", "Núm xoay chọn đại lượng và thang đo.", "Ba lỗ cắm que: COM (que đen), VΩmA (que đỏ khi đo áp, trở), 10 A (chỉ khi đo dòng lớn nối tiếp).", "Cặp que đo có nắp chụp và vòng chặn ngón tay.", "Nút HOLD giữ số, nút chọn AC/DC hoặc chức năng phụ."],
      care: ["Chọn máy có ghi CAT III 600 V trở lên, có True RMS nếu đo biến tần, đèn LED.", "Tháo pin khi cất lâu; thay pin ngay khi có biểu tượng pin yếu.", "Thay que đo khi vỏ dây nứt; chỉ thay cầu chì đúng loại, đúng dòng của hãng."] },
    "ampe": {
      intro: "Ampe kìm đo dòng điện bằng cách kẹp hàm quanh dây dẫn, không phải cắt mạch như khi đo dòng bằng đồng hồ vạn năng. Dòng điện chạy trong dây tạo ra từ trường, hàm kẹp cảm nhận từ trường đó và quy đổi ra ampe. Đây là dụng cụ chính để kiểm tra tải động cơ, phát hiện mất pha, quá tải hoặc lệch pha trong tủ điện xưởng. Hầu hết ampe kìm cũng đo được điện áp, điện trở và thông mạch qua que đo đi kèm.",
      parts: ["Hàm kẹp từ (mở bằng cò bóp).", "Vạch chặn tay bảo vệ dưới hàm kẹp.", "Núm xoay chọn A~, A⎓ (nếu có), V, Ω.", "Màn hình, nút HOLD, nút chỉnh không (ZERO) cho thang DC.", "Lỗ cắm que COM và VΩ."],
      care: ["Chọn thang dòng lớn hơn dòng tải lớn nhất (thường 400–600 A); cần đo DC (pin mặt trời, ắc quy) thì chọn loại có A⎓.", "Giữ mặt tiếp xúc hai má hàm sạch, không va đập.", "Không để kìm gần nam châm mạnh."] },
    "megom": {
      intro: "Megôm mét phát ra một điện áp một chiều cao (250, 500 hoặc 1000 V) rồi đo dòng rò rất nhỏ qua lớp cách điện, từ đó tính ra điện trở cách điện tính bằng megôm (MΩ). Cách điện tốt cho trị số rất lớn; cách điện ẩm, lão hoá hoặc dây bị chuột cắn cho trị số thấp. Đây là phép đo bắt buộc khi nghiệm thu hệ thống điện mới và khi kiểm tra động cơ lâu ngày không chạy.",
      parts: ["Bộ phát điện áp thử (pin hoặc tay quay ở loại cũ).", "Núm chọn điện áp thử 250 / 500 / 1000 V.", "Nút bấm TEST (thường có khoá để thử liên tục).", "Màn hình hoặc kim chỉ MΩ, đèn cảnh báo có điện áp ngoài.", "Que đo đầu kẹp cá sấu."],
      care: ["Chọn máy có chức năng tự xả và cảnh báo khi mạch còn điện.", "Ghi kết quả từng cặp đo vào biên bản nghiệm thu.", "Kiểm tra máy bằng cách chập hai que (phải về 0) và hở que (phải rất lớn) trước khi đo."] },
    "do-dat": {
      intro: "Máy đo điện trở đất cho biết cọc tiếp địa tản dòng xuống đất tốt đến đâu. Khi có sự cố chạm vỏ, dòng điện phải đi theo dây PE xuống đất đủ lớn để aptomat hoặc RCD cắt nhanh; cọc tiếp địa có điện trở cao làm vỏ máy mang điện áp nguy hiểm. Phương pháp 3 cọc là cách đo phổ biến ở công trình dân dụng và xưởng.",
      parts: ["Thân máy có màn hình và nút đo.", "Ba đầu nối E (cọc cần đo), P (cọc thế), C (cọc dòng).", "Hai cọc phụ bằng thép và ba cuộn dây đo dài.", "Ở một số máy: đầu kẹp đo không cần cọc phụ."],
      care: ["Đo vào mùa khô cho kết quả bất lợi nhất; ghi ngày đo và thời tiết.", "Lau sạch cọc phụ, cuộn dây gọn sau khi đo.", "Trị số yêu cầu lấy theo thiết kế được duyệt; không tự đặt mức."] },
    "thu-o-cam": {
      intro: "Ổ cắm thử là một phích cắm có gắn các đèn báo. Cắm vào ổ, đèn sáng theo tổ hợp cho biết ổ có đúng dây pha, trung tính, tiếp địa hay đang thiếu PE, đảo pha. Loại có nút RCD tạo một dòng rò nhỏ để kiểm tra nhanh thiết bị chống dòng rò có nhảy không.",
      parts: ["Chân cắm (chọn đúng kiểu ổ đang dùng).", "Ba đèn báo và bảng tra tổ hợp đèn in trên thân.", "Nút thử RCD (ở một số loại)."],
      care: ["Chọn đúng kiểu chân cắm theo ổ trong nhà (ổ 3 chấu có PE).", "Coi đây là phép kiểm tra sơ bộ; nghiệm thu dùng máy đo chuyên dụng."] },
    "thu-tu-pha": {
      intro: "Lưới điện 3 pha có thứ tự L1 → L2 → L3. Động cơ 3 pha quay theo thứ tự này nên đấu sai thứ tự thì động cơ quay ngược, bơm không lên nước, quạt hút thành thổi. Đồng hồ thứ tự pha cho biết chiều quay của lưới ngay tại cầu đấu trước khi chạy thử máy.",
      parts: ["Ba dây đo có kẹp, đánh màu hoặc ký hiệu L1, L2, L3.", "Đèn báo từng pha có điện.", "Đèn hoặc kim báo chiều thuận/ngược."],
      care: ["Chọn loại có cấp CAT III 600 V.", "Kiểm tra máy trên một lưới đã biết thứ tự trước khi dùng thực tế."] },
    "nhiet-ke": {
      intro: "Súng đo nhiệt hồng ngoại đo nhiệt độ bề mặt bằng bức xạ nhiệt mà vật phát ra, không cần chạm vào vật. Mối nối lỏng, đầu cốt oxi hoá hay aptomat quá tải đều nóng hơn bình thường, nên súng đo nhiệt giúp phát hiện sớm nguy cơ cháy trong tủ điện.",
      parts: ["Thấu kính thu hồng ngoại ở đầu súng.", "Tia laser ngắm (chỉ để ngắm, không phải điểm đo chính xác).", "Cò bấm đo và màn hình nhiệt độ.", "Nút chỉnh hệ số phát xạ (ε)."],
      care: ["Xem tỉ lệ khoảng cách / vùng đo (D:S) để đứng đúng khoảng cách.", "Giữ thấu kính sạch, không lau bằng vải nhám."] },
    "but-thu": {
      intro: "Bút thử điện thường là một tua vít nhỏ có bóng đèn neon và điện trở lớn bên trong thân. Khi đầu bút chạm vào dây pha và tay chạm nắp kim loại ở đuôi, một dòng rất nhỏ đi qua người xuống đất làm đèn sáng. Đây là dụng cụ rẻ, quen thuộc để thử nhanh ổ cắm, đầu dây.",
      parts: ["Đầu kim loại dẹt.", "Thân nhựa trong suốt chứa đèn neon và điện trở hạn dòng.", "Nắp kim loại ở đuôi để ngón tay chạm vào."],
      care: ["Thay bút khi thân nứt, đèn mờ.", "Không dùng làm tua vít siết ốc."] },
    "but-khong-tiep-xuc": {
      intro: "Bút thử không tiếp xúc (NCV) cảm nhận điện trường xoay chiều quanh dây có điện, rồi kêu bíp và nháy đèn. Không cần tuốt dây, không cần chạm kim loại nên rất tiện để dò nhanh dây nào có điện, tìm điểm đứt trong dây kéo dài. Nhưng vì chỉ cảm nhận gián tiếp, bút có thể không báo trong nhiều trường hợp.",
      parts: ["Đầu cảm biến bằng nhựa.", "Đèn báo và còi.", "Nút nguồn, công tắc chỉnh độ nhạy (ở một số loại).", "Khoang pin."],
      care: ["Mang pin dự phòng; bút hết pin sẽ im lặng như khi không có điện.", "Chọn loại có đèn báo bút đang bật."] },
    "but-2-cuc": {
      intro: "Bút thử điện 2 cực có hai que đo nối với nhau bằng dây, đo trực tiếp điện áp giữa hai điểm. Bút đáp ứng IEC 61243-3, tự hoạt động không cần pin cho phần báo điện áp nguy hiểm, nên được dùng làm dụng cụ chính thức để xác nhận mạch đã mất điện trong quy trình LOTO.",
      parts: ["Que chính có màn hình hoặc dãy đèn báo mức điện áp.", "Que phụ nối bằng dây mềm.", "Đầu que có nắp chụp chỉ hở khoảng 4 mm kim loại.", "Đèn và rung báo điện áp nguy hiểm."],
      care: ["Chọn bút có ghi IEC 61243-3 và CAT III/IV.", "Kiểm tra trên nguồn biết trước có điện trước mỗi lần dùng.", "Cất trong túi riêng tránh va đập làm hỏng đầu que."] },
    "loto": {
      intro: "LOTO (khoá và treo thẻ) là quy trình bảo đảm thiết bị đã cắt điện không thể bị ai đó đóng lại trong khi người khác đang sửa. Bộ LOTO gồm khoá cá nhân, móc khoá nhiều lỗ (cho nhiều người cùng khoá), khoá kẹp aptomat và thẻ ghi tên người đang làm việc. Thực hiện đúng LOTO là cách phòng tai nạn điện giật hiệu quả nhất khi sửa chữa.",
      parts: ["Khoá cá nhân thân nhựa cách điện, mỗi khoá một chìa riêng.", "Móc khoá nhiều lỗ (hasp) cho nhiều người.", "Khoá kẹp aptomat MCB/MCCB các cỡ.", "Thẻ cảnh báo ghi tên, ngày, lý do."],
      care: ["Mỗi thợ một khoá có tên, không cho mượn chìa.", "Treo bộ LOTO ở vị trí cố định cạnh tủ điện xưởng."] },
    "thang-cach-dien": {
      intro: "Thang cách điện có hai thanh dọc bằng sợi thuỷ tinh, không dẫn điện như thang nhôm. Khi làm việc trên trần, máng đèn, máng cáp gần dây điện, thang cách điện giảm nguy cơ dòng điện đi qua người xuống đất. Thang chữ A dùng trong nhà, thang dựa dùng khi leo lên cao hơn.",
      parts: ["Hai thanh dọc sợi thuỷ tinh.", "Bậc thang nhôm hoặc sợi thuỷ tinh có gờ chống trượt.", "Chốt khoá giữ hai vế (thang chữ A).", "Chân đế cao su chống trượt."],
      care: ["Chọn thang có tải trọng ghi rõ, cao đủ để không phải đứng ở bậc trên cùng.", "Cất nơi khô ráo, tránh nắng lâu làm sợi thuỷ tinh lão hoá."] },
    "tua-vit": {
      intro: "Tua vít cách điện có lớp nhựa bọc kín thân thép đến sát đầu mũi, được thử ở 10.000 V và cho phép làm việc gần phần mang điện tới 1000 V AC theo IEC 60900. Thợ điện dùng bộ tua vít dẹt và bake để siết cầu đấu aptomat, contactor, ổ cắm, công tắc.",
      parts: ["Cán nhựa hai lớp màu (lớp trong khác màu báo hỏng).", "Thân thép bọc cách điện.", "Mũi dẹt (SL), bake (PH) hoặc pozi (PZ).", "Ký hiệu tam giác kép và 1000 V in trên cán."],
      care: ["Mua cả bộ các cỡ dẹt 2,5–3,5–5,5 mm và bake PH1, PH2.", "Thấy lớp màu bên trong lộ ra là phải thay."] },
    "kim-dien": {
      intro: "Kìm điện là chiếc kìm đa năng nhất: phần mỏ khía để kẹp và xoắn dây, phần lưỡi gần chốt để cắt dây, phần ngàm tròn để bóp. Bản cách điện 1000 V có tay cầm bọc nhựa hai lớp và gờ chặn tay. Chiều dài phổ biến 180–200 mm.",
      parts: ["Mỏ khía phẳng để kẹp.", "Ngàm tròn có khía.", "Lưỡi cắt gần chốt.", "Tay cầm cách điện có gờ chặn."],
      care: ["Nhỏ một giọt dầu vào chốt khi kìm bị rít.", "Không dùng làm búa đóng."] },
    "kim-cat": {
      intro: "Kìm cắt chéo có hai lưỡi vát nghiêng, cắt dây sát mặt phẳng nên đầu cắt gọn. Dùng để cắt dây đồng, cắt dây rút nhựa sát nút khi bó dây trong tủ. Kìm cắt nhỏ, nhẹ nên làm việc nhanh trong tủ điện chật và trên mạch điện tử.",
      parts: ["Hai lưỡi cắt vát.", "Chốt xoay.", "Tay cầm cách điện."],
      care: ["Chỉ cắt đồng và nhựa; dây thép dùng kìm cộng lực.", "Tra dầu chốt, giữ lưỡi khô."] },
    "kim-mo-nhon": {
      intro: "Kìm mỏ nhọn có mỏ dài, thon để gắp và uốn dây ở chỗ hẹp như hộp nối, đế âm, trong tủ điện chật. Dùng nhiều nhất khi uốn khuyên đầu dây để bắt vào vít. Mỏ thon cũng giúp gắp đai ốc, vòng đệm rơi vào khe hẹp.",
      parts: ["Mỏ dài thon có khía.", "Lưỡi cắt nhỏ gần chốt.", "Tay cầm cách điện."],
      care: ["Không kẹp vật to làm doãng mỏ.", "Chọn loại 160 mm cho tủ điện, 130 mm cho mạch nhỏ."] },
    "kim-tuot": {
      intro: "Kìm tuốt dây gỡ lớp vỏ cách điện khỏi lõi đồng mà không làm xước lõi. Loại lỗ cố định có lỗ theo tiết diện; loại tự động tự kẹp và tuốt chỉ trong một lần bóp, rất nhanh khi đi dây tủ.",
      parts: ["Lưỡi tuốt có lỗ theo tiết diện (mm²).", "Chặn chiều dài tuốt (ở loại tự động).", "Lưỡi cắt dây.", "Tay cầm."],
      care: ["Chọn loại có vạch theo tiết diện mm² đúng cỡ dây dùng ở Việt Nam (1,5 – 2,5 – 4 – 6 mm²).", "Lưỡi mòn phải thay để không cứa lõi."] },
    "dao-tuot-cap": {
      intro: "Dao tuốt vỏ cáp dùng để rạch lớp vỏ ngoài của cáp nhiều lõi như cáp CVV, cáp Cu/PVC/PVC. Lưỡi cong có móc hoặc có chặn độ sâu giúp rạch vỏ mà không chạm vào lớp cách điện của từng lõi bên trong.",
      parts: ["Lưỡi cong hoặc lưỡi móc.", "Chặn độ sâu (ở loại cao cấp).", "Cán cách điện."],
      care: ["Giữ lưỡi sắc; lưỡi cùn phải ấn mạnh dễ trượt tay.", "Có bao hoặc lưỡi gập khi cất."] },
    "kim-bam-cos-pin": {
      intro: "Dây mềm nhiều sợi (dây VCm) khi bắt thẳng vào cầu đấu vít thì các sợi tưa ra, dễ lỏng và chập. Đầu cos pin rỗng là một ống đồng mạ thiếc có cổ nhựa màu, bấm lên đầu dây để tạo thành một chốt chắc. Kìm bấm cos pin có khuôn vuông hoặc lục giác và cơ cấu bánh cóc chỉ nhả khi đã bấm đủ lực.",
      parts: ["Khuôn bấm tự chỉnh hoặc nhiều nấc theo mm².", "Cơ cấu bánh cóc (khoá lực).", "Tay cầm có lò xo mở."],
      care: ["Dùng đúng đầu cos theo màu và tiết diện của hãng.", "Giữ khuôn sạch, không bấm vật cứng ngoài đầu cos."] },
    "kim-bam-cos-thuy-luc": {
      intro: "Cáp từ 16 mm² trở lên phải bắt bằng đầu cốt (cos tròn), và bấm bằng tay không đủ lực. Kìm bấm cos thuỷ lực dùng bơm dầu để ép khuôn lục giác vào thân đầu cốt với lực vài tấn, tạo mối nối chắc và dẫn điện tốt cho cáp tổng, cáp động cơ lớn.",
      parts: ["Đầu ép có khuôn lục giác thay được theo mm².", "Xi lanh và bơm dầu.", "Tay bơm và van xả.", "Hộp đựng bộ khuôn."],
      care: ["Kiểm tra dầu không rỉ; cất kìm ở trạng thái đã xả áp.", "Dùng đầu cốt đúng vật liệu dây: đồng cho cáp đồng, đồng–nhôm cho cáp nhôm."] },
    "may-kho": {
      intro: "Máy khò nhiệt thổi luồng khí nóng từ khoảng 100 đến 600 °C. Thợ điện dùng nó chủ yếu để làm co ống gen co nhiệt bọc mối nối, bọc chân đầu cốt và đánh dấu màu pha cho cáp.",
      parts: ["Thân máy có quạt và dây đốt.", "Vòi thổi kim loại và các đầu vòi phụ.", "Công tắc chế độ và núm chỉnh nhiệt."],
      care: ["Để máy chạy chế độ nguội vài giây trước khi tắt.", "Đặt máy đứng trên đế khi nghỉ."] },
    "mo-han": {
      intro: "Mỏ hàn thiếc làm nóng chảy thiếc để nối chân linh kiện vào mạch in hoặc nối dây tín hiệu. Trong ngành điện, mỏ hàn dùng nhiều ở mạch điện tử, cảm biến; không dùng thay cho đầu cos ở mạch điện lực.",
      parts: ["Mũi hàn mạ.", "Thân gia nhiệt.", "Tay cầm cách nhiệt.", "Giá đỡ có bọt biển lau mũi."],
      care: ["Chọn trạm hàn có chỉnh nhiệt cho việc lâu dài.", "Luôn láng thiếc lên mũi trước khi tắt để mũi không bị oxi hoá."] },
    "day-moi": {
      intro: "Dây mồi (lươn) là một băng thép lò xo hoặc sợi thuỷ tinh dài 15–30 m cuộn trong hộp. Đẩy dây mồi qua ống luồn âm tường từ hộp này sang hộp kia, buộc dây điện vào rồi kéo ngược lại. Không có dây mồi thì gần như không thể kéo dây qua đường ống dài nhiều chỗ cong.",
      parts: ["Hộp cuộn có tay quay.", "Băng thép hoặc sợi thuỷ tinh.", "Đầu móc hoặc đầu lò xo dẫn hướng."],
      care: ["Lau khô sau khi dùng, tránh gỉ.", "Cuộn lại gọn, không gập gấp băng thép."] },
    "que-moi": {
      intro: "Bộ que mồi gồm nhiều đoạn que sợi thuỷ tinh nối ren với nhau, có các đầu móc, đầu tròn, đầu đèn. Dùng để đưa dây qua khoảng trống trên trần, dưới sàn kỹ thuật, trong máng cáp ở chỗ tay không với tới.",
      parts: ["Các đoạn que 1 m nối ren.", "Đầu móc, đầu tròn, đầu nam châm.", "Túi đựng."],
      care: ["Không uốn quá cong; que nứt thì loại bỏ.", "Vặn chặt ren để que không tuột lại trong trần."] },
    "gia-ra-day": {
      intro: "Giá ra dây giữ cuộn dây hoặc lô cáp trên một trục xoay để rút dây ra thẳng. Dây rút từ cuộn đứng yên sẽ bị xoắn, gập, rất khó kéo vào ống và dễ gãy lõi. Ở công trình, giá ra dây giúp một người vẫn kéo dây gọn gàng.",
      parts: ["Chân giá.", "Trục xuyên lỗ cuộn.", "Phanh hãm (ở loại lớn)."],
      care: ["Chọn giá chịu được khối lượng cuộn cáp.", "Kê giá trên nền phẳng, chắc."] },
    "may-khoan-bua": {
      intro: "Máy khoan búa vừa quay vừa đập mũi khoan vào vật liệu nên khoan bê tông, gạch nhanh hơn nhiều so với máy khoan thường. Máy dùng mũi đuôi SDS gắn nhanh, có chế độ chỉ đục để đục rãnh, đục lỗ hộp âm.",
      parts: ["Đầu kẹp SDS.", "Núm chọn chế độ: khoan, khoan búa, đục.", "Tay cầm phụ có thước chặn độ sâu.", "Công tắc cò và nút đảo chiều."],
      care: ["Bôi mỡ đuôi mũi SDS.", "Không ép máy quá mạnh; để máy tự đập."] },
    "mui-khoet-lo": {
      intro: "Mũi khoét lỗ là một cốc kim loại có răng cưa quanh miệng, gắn trên trục có mũi định tâm. Dùng để khoét lỗ tròn lắp đế âm (thường Ø68 mm), lỗ đèn âm trần trên thạch cao, lỗ đi cáp trên vỏ tủ.",
      parts: ["Cốc có răng (lưỡng kim, hợp kim hoặc kim cương).", "Trục gá.", "Mũi khoan định tâm."],
      care: ["Chọn loại theo vật liệu: thạch cao, gỗ, tôn, gạch.", "Làm mát mũi khi khoét kim loại."] },
    "may-cat-ranh": {
      intro: "Máy cắt rãnh tường có hai lưỡi kim cương song song, cắt hai đường cùng lúc để làm rãnh đi ống âm tường gọn và đều. Máy có cổng nối máy hút bụi vì cắt tường tạo rất nhiều bụi mịn.",
      parts: ["Hai lưỡi kim cương và miếng đệm chỉnh bề rộng.", "Chỉnh độ sâu cắt.", "Cổng hút bụi.", "Tay cầm hai bên."],
      care: ["Thay lưỡi đúng chiều quay ghi trên lưỡi.", "Làm sạch bụi trong vỏ máy sau mỗi ngày."] },
    "duc-bua": {
      intro: "Đục và búa dùng để hoàn thiện rãnh tường sau khi cắt, đục lỗ hộp âm hoặc sửa chỗ nhỏ không cần máy. Búa tạ tay 1–1,5 kg đi cùng đục bê tông đầu nhọn hoặc đầu dẹt. Làm thủ công chậm hơn máy nhưng kiểm soát tốt ở chỗ cần đục nhẹ.",
      parts: ["Búa tạ tay cán gỗ hoặc sợi thuỷ tinh.", "Đục nhọn, đục dẹt.", "Ở loại tốt: chụp tay bảo vệ trên đục."],
      care: ["Mài đầu đục bị toè.", "Thay cán búa khi lỏng, nứt."] },
    "lo-xo-uon": {
      intro: "Lò xo uốn ống là một lò xo thép dài luồn vào trong ống luồn dây PVC. Khi uốn, lò xo đỡ thành ống để ống cong đều mà không bị bẹp, giữ nguyên tiết diện cho dây đi qua.",
      parts: ["Lò xo thép đúng đường kính trong của ống.", "Khuyên ở đầu để buộc dây kéo."],
      care: ["Mỗi cỡ ống một lò xo riêng (Ø16, Ø20, Ø25).", "Lau sạch, tránh gỉ."] },
    "cat-ong": {
      intro: "Kéo cắt ống PVC có một lưỡi sắc và một đế đỡ cong, cắt ống luồn dây gọn trong một nhịp bóp. Vết cắt vuông giúp ống lắp khít vào khớp nối, hộp nối. Cắt bằng kéo nhanh và ít bụi nhựa hơn dùng cưa.",
      parts: ["Lưỡi cắt thép.", "Đế đỡ ống hình chữ V.", "Bánh cóc đẩy lưỡi.", "Khoá lưỡi."],
      care: ["Thay lưỡi khi cắt bị bẹp ống.", "Khoá lưỡi khi cất."] },
    "cua-sat": {
      intro: "Cưa sắt dùng để cắt thanh ray DIN, máng điện, ống thép, thanh đồng nhỏ khi lắp tủ. Đi cùng là chiếc giũa để làm sạch cạnh sắc, tránh cứa vỏ dây. Đây là bộ đôi không thể thiếu khi lắp ráp tủ điện ở xưởng.",
      parts: ["Khung cưa có tăng đơ chỉnh căng.", "Lưỡi cưa (răng mịn cho thép mỏng).", "Giũa dẹt hoặc giũa tròn."],
      care: ["Thay lưỡi khi mòn hoặc gãy răng.", "Lắp lưỡi đủ căng để cưa thẳng."] },
    "may-do-day": {
      intro: "Máy dò dây âm tường phát hiện dây điện có điện, kim loại và đôi khi cả thanh gỗ phía sau lớp tường. Dùng trước khi khoan, đục để tránh khoan trúng dây đang có điện hoặc ống nước.",
      parts: ["Cảm biến ở mặt đáy.", "Màn hình hoặc đèn mức tín hiệu.", "Nút chọn chế độ (kim loại, dây AC, gỗ).", "Rãnh đánh dấu tâm."],
      care: ["Hiệu chỉnh trên tường trống trước khi rà.", "Thay pin thường xuyên."] },
    "can-muc-laser": {
      intro: "Máy cân mực laser chiếu đường thẳng ngang và dọc lên tường để lấy cao độ đều cho ổ cắm, công tắc, đèn, tủ điện. Nhanh và chính xác hơn bật dây mực truyền thống.",
      parts: ["Bộ phát tia (xanh lá dễ thấy hơn đỏ).", "Con lắc tự cân bằng và khoá con lắc.", "Đế xoay và ren gắn chân."],
      care: ["Khoá con lắc khi di chuyển.", "Kiểm tra lại độ chuẩn khi máy bị rơi."] },
    "thuoc-day": {
      intro: "Thước dây cuộn thép đo chiều dài tuyến dây, khoảng cách lắp đặt, kích thước tủ. Đo đúng giúp dự trù vật tư sát thực tế và lắp thiết bị đúng cao độ bản vẽ.",
      parts: ["Lá thước thép chia vạch mm.", "Móc đầu di động (bù độ dày móc).", "Nút khoá thước.", "Vỏ có kẹp thắt lưng."],
      care: ["Thu thước từ từ để không gãy móc.", "Lau khô lá thước khi dính nước."] },
    "but-danh-dau": {
      intro: "Ống lồng in số, nhãn dán và máy in nhãn dùng để đánh số đầu dây và ghi tên mạch cho aptomat theo bản vẽ. Tủ điện có nhãn đầy đủ giúp sửa chữa nhanh và cắt đúng nguồn khi khoá LOTO.",
      parts: ["Ống lồng in số hoặc vòng kẹp số.", "Nhãn dán chịu nhiệt.", "Máy in nhãn hoặc bút lông dầu."],
      care: ["Dùng cùng một quy tắc đánh số trong toàn tủ, khớp bản vẽ.", "Chọn nhãn in nhiệt bền màu thay vì viết tay."] },
    "den-doi-dau": {
      intro: "Đèn pin đội đầu chiếu sáng nơi đang nhìn và để hai tay rảnh làm việc. Khi đã cắt điện một khu vực để sửa, đèn đội đầu là nguồn sáng chính trong tủ, trên trần.",
      parts: ["Đèn LED có chỉnh góc.", "Dây đeo đàn hồi hoặc kẹp mũ.", "Hộp pin và nút chọn chế độ sáng."],
      care: ["Sạc đầy sau mỗi ca làm việc.", "Chọn loại có chế độ sáng đỏ để không chói khi làm cùng người khác."] },
    "gang-cach-dien": {
      intro: "Găng tay cách điện làm bằng cao su chuyên dụng, chia cấp theo điện áp làm việc theo IEC 60903. Class 00 dùng tới 500 V AC, Class 0 tới 1000 V AC — đủ cho lưới hạ áp 220/380 V. Găng thường đeo kèm găng da bên ngoài để không bị thủng.",
      parts: ["Găng cao su có nhãn cấp, kích cỡ, ngày thử.", "Găng da bảo vệ đeo ngoài.", "Túi đựng riêng."],
      care: ["Thổi phồng kiểm tra lỗ thủng trước mỗi lần dùng.", "Rắc bột talc bên trong, cất tránh nắng, ozon và dầu mỡ.", "Thử nghiệm định kỳ theo quy định của đơn vị."] },
    "kinh": {
      intro: "Kính bảo hộ chống va đập bảo vệ mắt khỏi bụi, mảnh vụn khi khoan, cắt, đục và tia lửa khi bấm, cắt cáp. Mắt kính polycarbonate nhẹ, khó vỡ; loại có che hai bên bảo vệ cả góc mắt.",
      parts: ["Mắt kính polycarbonate.", "Che bên.", "Gọng hoặc dây đeo."],
      care: ["Rửa bằng nước, lau vải mềm.", "Chọn loại chống đọng hơi nước khi làm việc nóng ẩm."] },
    "giay": {
      intro: "Giày bảo hộ cho thợ điện có đế cách điện, mũi chống va đập và đế chống đinh. Giày bảo vệ chân khỏi vật rơi, vật sắc trên công trường và giảm nguy cơ dòng điện đi qua chân.",
      parts: ["Mũi thép hoặc composite.", "Đế cao su cách điện.", "Lớp lót chống đâm xuyên (ở một số loại)."],
      care: ["Giữ giày khô, không để dính đinh, mạt kim loại.", "Thay giày khi đế mòn, nứt."] },
    "mu": {
      intro: "Mũ bảo hộ bảo vệ đầu khỏi vật rơi và va đập khi làm việc trên thang, trong công trình. Làm việc điện chọn mũ không có lỗ thông gió và không có chi tiết kim loại.",
      parts: ["Vỏ nhựa cứng.", "Bộ quai đệm chỉnh cỡ.", "Dây quai cằm."],
      care: ["Không sơn, khoan lỗ trên vỏ mũ.", "Thay mũ sau va đập mạnh hoặc theo hạn của hãng."] },
    "ao-chong-ho-quang": {
      intro: "Hồ quang điện khi ngắn mạch trong tủ có thể tạo nhiệt độ hàng nghìn độ trong tích tắc. Quần áo chống hồ quang làm từ vải chống cháy, không chảy, được ghi chỉ số chịu năng lượng hồ quang (cal/cm²) để giảm bỏng cho người làm việc gần thanh cái.",
      parts: ["Áo, quần hoặc bộ liền thân vải chống cháy.", "Nhãn ghi chỉ số cal/cm².", "Phụ kiện đi kèm: tấm che mặt, mũ trùm (cho mức cao)."],
      care: ["Giặt theo hướng dẫn hãng, không dùng nước xả vải.", "Thay khi vải rách, dính dầu."] },
  };
  if (window.DC && window.DC.tools) window.DC.tools.forEach((t) => Object.assign(t, X[t.id] || {}));
})();
