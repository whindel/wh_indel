/* v330/v331 — specs/006 US4: Dụng cụ nghề bản đầy đủ (50 dụng cụ, 9 nhóm công việc).
   Mỗi thẻ: tên Việt/Anh, hình do app tự vẽ (SVG, có aria-label), công dụng, các bước dùng, an toàn,
   lỗi hay gặp, không dùng cho, dụng cụ liên quan, môn học liên quan; dụng cụ đo có khối đo nguội/đo nóng.
   Nguồn nội dung: 02-nen-tang-nhap-mon/02-do-nghe-co-ban…, IEC 60900 (dụng cụ cách điện 1000 V),
   IEC 61010 (cấp đo CAT), IEC 61243-3 (bút thử 2 cực), IEC 60903 (găng cách điện), TCVN 7447 (IEC 60364-6). */
(function () {
  "use strict";
  let ctx = null;
  const esc = (s) => (ctx ? ctx.esc(s) : String(s == null ? "" : s));
  const norm = (s) => (ctx && ctx.norm ? ctx.norm(s) : String(s || "").toLowerCase());

  const GROUPS = [
    ["do", "Đo & kiểm tra"],
    ["cach-ly", "Cách ly & an toàn"],
    ["cam-tay", "Cầm tay cách điện"],
    ["dau-noi", "Bấm cos & đầu nối"],
    ["keo-cap", "Kéo luồn cáp"],
    ["khoan", "Khoan & bắt vít"],
    ["ong-mang", "Ống luồn & máng"],
    ["danh-dau", "Đánh dấu & chiếu sáng"],
    ["bao-ho", "Đồ bảo hộ"],
  ];
  const SUBJ = {
    at: "mh5-dn-02", s5: "md-07", dd: "md5-dn-06", cn: "md5-dn-07", md: "mh5-dn-04", hc: "md6-dn-07",
    tb: "md5-dn-10", mdn: "md5-dn-09", dt: "md5-dn-12", ccd: "mh5-dn-05", nl: "md6-dn-12",
  };
  const LOTO_LINE = "Trước khi chạm vào dây: cắt nguồn — khoá và treo biển (LOTO) — kiểm tra không còn điện bằng bút thử 2 cực/VOM (thử trên nguồn biết trước có điện, trước và sau khi đo).";

  /* id, nhóm, tên Việt, tên Anh, công dụng 1 dòng, bước dùng, an toàn, lỗi hay gặp, không dùng cho, liên quan, môn, [đo nguội, đo nóng] */
  const TOOLS = [
    /* ---------- Đo & kiểm tra ---------- */
    { id: "vom", g: "do", vi: "Đồng hồ vạn năng (VOM)", en: "Digital multimeter (DMM)", spec: "Chọn loại CAT III 600 V trở lên cho tủ điện", use: "Đo điện áp AC/DC, điện trở, thông mạch, diode; đo dòng nhỏ khi mắc nối tiếp.",
      steps: ["Nhìn thang đo trước: xoay núm đúng đại lượng và mức lớn hơn giá trị dự đoán (đo lưới 220/380 V chọn V~ mức 600 V hoặc 750 V).", "Cắm que ĐEN vào COM, que ĐỎ vào VΩ. Chỉ chuyển que đỏ sang 10 A khi thật sự đo dòng nối tiếp.", "Thử đồng hồ trên một nguồn biết trước có điện để chắc đồng hồ còn tốt.", "Chạm que vào hai điểm cần đo, đọc số, rút que ra rồi mới đổi thang."],
      safety: ["Dùng que đo có nắp chụp đầu kim loại và vòng chặn ngón tay; dây que không nứt vỡ.", "Cấp đo phải phù hợp vị trí: ổ cắm CAT II, tủ phân phối CAT III, đầu nguồn/công tơ CAT IV.", "Không bao giờ để thang Ω hoặc thang A khi chọc vào ổ điện — đây là lỗi đốt đồng hồ kinh điển."],
      mistakes: ["Quên trả que đỏ từ lỗ 10 A về VΩ, lần đo điện áp sau làm nổ cầu chì đồng hồ hoặc gây chớp hồ quang.", "Đo điện trở khi mạch còn điện — số đọc sai và có thể hỏng đồng hồ.", "Đọc kết quả khi pin yếu (biểu tượng pin nhấp nháy) — số đo thiếu chính xác."],
      notFor: ["Đo dòng lớn của động cơ, tủ điện (dùng ampe kìm).", "Đo điện trở cách điện (dùng megôm mét)."],
      measure: ["Thang Ω / thông mạch )))): chỉ đo khi đã cắt điện hoàn toàn và đã kiểm tra không còn điện. Dùng để tìm dây đứt, kiểm tra nút nhấn NO/NC, cuộn dây contactor.", "Thang V~ (ACV): đo khi có điện, đứng vững, một tay giữ đồng hồ. Pha – trung tính ≈ 220 V, pha – pha ≈ 380 V. Thang V⎓ cho nguồn 24 V DC của PLC."],
      rel: ["ampe", "but-2-cuc", "megom"], subj: ["at", "md", "dd"], old: "vom" },
    { id: "ampe", g: "do", vi: "Ampe kìm", en: "Clamp meter", spec: "CAT III 600 V; có thang A~ 400 A trở lên", use: "Đo dòng điện đang chạy trong dây mà không cần cắt dây.",
      steps: ["Xoay núm về A~ (mức lớn trước, ví dụ 400 A).", "Bóp cò mở hàm kẹp, kẹp quanh MỘT dây duy nhất (chỉ L, hoặc chỉ L1).", "Khép kín hàm kẹp, giữ dây ở giữa hàm rồi đọc số.", "Muốn đo dòng động cơ 3 pha thì đo lần lượt từng pha L1, L2, L3 và so sánh."],
      safety: ["Chỉ kẹp dây đã có lớp cách điện nguyên vẹn; không kẹp thanh cái trần.", "Giữ tay sau vạch chặn trên thân kìm.", "Khi dùng thang V hoặc Ω, áp dụng như đồng hồ vạn năng (đo nguội/đo nóng)."],
      mistakes: ["Kẹp cả dây đôi L+N bọc chung vỏ: dòng đi và về triệt tiêu nhau, đồng hồ báo 0 A dù tải đang chạy.", "Kẹp cả bó 3 pha: tổng dòng gần bằng 0 khi tải cân bằng.", "Để hàm kẹp hở hoặc kẹt bụi: số đo thấp hơn thực tế."],
      notFor: ["Đo dòng DC nếu kìm chỉ có thang A~ (cần loại có cảm biến Hall ghi A⎓).", "Dùng hàm kẹp để nạy, móc dây."],
      measure: ["Thang Ω, thông mạch (nếu có): như VOM — chỉ khi đã cắt điện.", "Thang A~ là phép đo khi có điện: không chạm phần kim loại, kẹp từng dây riêng lẻ, đọc số khi hàm đã khép kín."],
      rel: ["vom", "thu-tu-pha"], subj: ["at", "cn", "mdn", "tb"], old: "ampe" },
    { id: "megom", g: "do", vi: "Megôm mét (đồng hồ đo cách điện)", en: "Insulation resistance tester (megger)", spec: "Mạch 230/400 V thử ở 500 V DC; đạt khi ≥ 1 MΩ (TCVN 7447-6 / IEC 60364-6)", use: "Đo điện trở cách điện giữa các dây và giữa dây với đất để tìm chỗ cách điện hỏng.",
      steps: ["Cắt điện, khoá treo biển, kiểm tra không còn điện; tháo hoặc cô lập thiết bị điện tử, đèn LED, tụ, SPD khỏi mạch thử.", "Chọn điện áp thử 500 V DC cho mạch 230/400 V.", "Kẹp que vào cặp cần thử: L–PE, N–PE, L–N (động cơ: từng cuộn với vỏ).", "Bấm thử 1 phút, đọc MΩ; sau đó giữ que để máy tự xả điện tích rồi mới tháo."],
      safety: ["Máy phát điện áp cao 500–1000 V: không chạm que và dây đang thử trong lúc bấm.", "Dây và cáp dài tích điện như tụ — phải xả xong mới chạm tay.", "Không bao giờ thử trên mạch còn điện."],
      mistakes: ["Quên tháo đèn LED, bo điện tử: thiết bị bị đánh thủng hoặc kết quả thấp giả.", "Đọc số ngay giây đầu khi cáp dài đang nạp — đợi số ổn định.", "Dùng thang 1000 V cho mạch nhỏ có thiết bị nhạy."],
      notFor: ["Đo điện trở nối đất (dùng máy đo điện trở đất).", "Đo thông mạch thông thường (dùng VOM)."],
      measure: ["Đo nguội tuyệt đối: chỉ thử khi mạch đã cắt điện, cách ly và kiểm tra bằng bút thử 2 cực.", "Không có phép đo nóng: nếu máy báo có điện áp lạ ở đầu que thì dừng lại, kiểm tra nguồn."],
      rel: ["vom", "loto", "but-2-cuc"], subj: ["at", "mdn", "hc", "dd"] },
    { id: "do-dat", g: "do", vi: "Máy đo điện trở đất", en: "Earth resistance tester", spec: "Phương pháp 3 cọc; yêu cầu theo thiết kế (hay gặp ≤ 4 Ω nối đất an toàn hạ áp, ≤ 10 Ω chống sét)", use: "Đo điện trở của hệ cọc tiếp địa để biết dây PE có tản dòng sự cố xuống đất tốt không.",
      steps: ["Tháo dây nối đất khỏi điểm đo (đã cắt nguồn) để đo riêng hệ cọc.", "Cắm hai cọc phụ thẳng hàng theo hướng dẫn của máy (thường cách 5–10 m mỗi cọc).", "Nối dây E vào cọc cần đo, P và C vào hai cọc phụ; kiểm tra điện áp đất trước khi đo.", "Bấm đo, ghi kết quả; đo lại khi dời cọc P để chắc số không thay đổi nhiều."],
      safety: ["Không tháo dây tiếp địa khi hệ thống đang vận hành có tải.", "Không đo khi trời mưa giông.", "Lắp lại và siết chặt dây tiếp địa ngay sau khi đo."],
      mistakes: ["Cắm cọc phụ quá gần cọc cần đo — kết quả thấp giả.", "Đo khi vẫn nối dây tiếp địa vào lưới, kết quả là điện trở song song chứ không phải của cọc."],
      notFor: ["Đo cách điện dây dẫn (dùng megôm mét)."],
      measure: ["Đo nguội: cô lập điểm nối đất trước khi đo.", "Máy có chức năng đo điện áp đất: nếu báo điện áp cao thì dừng, tìm nguyên nhân rò điện."],
      rel: ["megom", "vom"], subj: ["at", "dd", "hc", "ccd"] },
    { id: "thu-o-cam", g: "do", vi: "Ổ cắm thử (đèn báo đấu dây)", en: "Socket tester", spec: "Loại có nút thử dòng rò 30 mA để thử RCD", use: "Cắm vào ổ để biết ổ đấu đúng L, N, PE chưa và thử nhanh RCD có cắt không.",
      steps: ["Cắm ổ thử vào ổ cắm cần kiểm tra.", "So các đèn sáng với bảng ký hiệu in trên thân (đúng, thiếu PE, đảo L–N…).", "Nếu có nút RCD: bấm và xác nhận RCD nhảy, sau đó đóng RCD lại."],
      safety: ["Chỉ là dụng cụ kiểm tra nhanh, không thay cho đo nghiệm thu bằng máy chuyên dụng.", "Báo trước cho người dùng điện vì bấm thử RCD sẽ cắt điện cả nhánh."],
      mistakes: ["Tin rằng đèn báo đúng là an toàn: ổ thử không phát hiện được đảo N với PE.", "Dùng cho ổ cắm 2 chấu không có PE rồi kết luận sai."],
      notFor: ["Xác nhận mạch đã mất điện trước khi sửa (dùng bút thử 2 cực).", "Đo trị số dòng cắt và thời gian cắt của RCD."],
      measure: ["Không đo nguội: chỉ dùng khi ổ có điện.", "Đo nóng: cầm phần thân nhựa, không chạm chân cắm."],
      rel: ["but-2-cuc", "vom"], subj: ["dd", "at"] },
    { id: "thu-tu-pha", g: "do", vi: "Đồng hồ thứ tự pha", en: "Phase rotation tester", spec: "CAT III 600 V; ba kẹp L1–L2–L3", use: "Xác định thứ tự pha của lưới 3 pha trước khi đấu động cơ để động cơ quay đúng chiều.",
      steps: ["Kẹp ba đầu L1, L2, L3 vào ba pha theo đúng màu dây ghi trên đầu kẹp.", "Đóng điện (hoặc đo tại điểm đang có điện) và đọc chiều quay: đèn/kim chỉ chiều thuận (R) hay ngược (L).", "Nếu ngược: cắt điện, đảo hai trong ba pha cấp cho động cơ rồi đo lại."],
      safety: ["Đây là phép đo khi có điện: kẹp vào điểm đấu có che chắn, đeo găng và kính.", "Đảo pha chỉ thực hiện khi đã cắt điện, khoá treo biển."],
      mistakes: ["Đảo cả ba pha (thứ tự không đổi) thay vì đảo hai pha.", "Kẹp lẫn dây trung tính vào một đầu."],
      notFor: ["Đo điện áp chính xác (dùng VOM)."],
      measure: ["Không có phép đo nguội.", "Đo nóng tại cầu đấu có điện áp 380 V: giữ khoảng cách, kẹp từng đầu một."],
      rel: ["vom", "ampe"], subj: ["cn", "tb", "mdn"] },
    { id: "nhiet-ke", g: "do", vi: "Súng đo nhiệt hồng ngoại", en: "Infrared thermometer", spec: "Có tia laser ngắm; chỉnh hệ số phát xạ", use: "Đo nhiệt độ bề mặt từ xa để tìm mối nối lỏng, aptomat, contactor bị nóng bất thường.",
      steps: ["Ngắm tia laser vào điểm cần đo, đứng ở khoảng cách mà vùng đo nhỏ hơn vật cần đo.", "So nhiệt độ giữa các pha hoặc các thiết bị giống nhau; chênh lệch lớn là dấu hiệu bất thường.", "Ghi lại vị trí nóng, cắt điện rồi mới siết lại hoặc thay thế."],
      safety: ["Không chiếu tia laser vào mắt người.", "Không mở nắp che tủ đang có điện nếu không được phép; đo qua cửa sổ quan sát hoặc khi tủ đã mở có che chắn và đủ bảo hộ."],
      mistakes: ["Đo bề mặt đồng/nhôm sáng bóng: số đo thấp hơn thực tế (phát xạ thấp).", "Đứng quá xa nên đo trúng cả vùng xung quanh."],
      notFor: ["Đo nhiệt độ bên trong cuộn dây hoặc chất lỏng."],
      rel: ["ampe", "vom"], subj: ["cn", "mdn", "tb"] },

    /* ---------- Cách ly & an toàn ---------- */
    { id: "but-thu", g: "cach-ly", vi: "Bút thử điện (đèn neon)", en: "Neon test screwdriver", spec: "Dùng ở lưới 100–500 V AC", use: "Thử nhanh đầu dây, ổ cắm có điện áp pha so với đất hay không.",
      steps: ["Kiểm tra bút còn tốt trên một ổ cắm biết chắc có điện.", "Chạm đầu bút vào điểm cần thử, ngón tay chạm nắp kim loại ở đuôi bút.", "Đèn sáng: điểm đó có điện áp pha. Đèn không sáng: chưa đủ để kết luận đã mất điện."],
      safety: ["Chỉ để báo hiệu, không dùng để xác nhận đã mất điện — xác nhận bằng bút thử 2 cực/VOM.", "Giày cách điện hoặc sàn khô làm đèn sáng mờ hoặc không sáng dù dây có điện."],
      mistakes: ["Dùng bút thử làm tua vít vặn ốc chặt: gãy thân, nứt vỏ cách điện.", "Thử dưới nắng gắt không nhìn thấy đèn neon."],
      notFor: ["Kiểm tra mạch 380 V giữa hai pha, mạch DC.", "Vặn vít siết lực."],
      rel: ["but-khong-tiep-xuc", "but-2-cuc", "tua-vit"], subj: ["at", "dd", "s5"], old: "but-thu" },
    { id: "but-khong-tiep-xuc", g: "cach-ly", vi: "Bút thử điện không tiếp xúc (NCV)", en: "Non-contact voltage tester", spec: "Thường báo 12–1000 V AC; cần pin", use: "Dò nhanh dây, ổ cắm có điện từ bên ngoài lớp vỏ cách điện, không cần chạm kim loại.",
      steps: ["Bật bút, thử trên nguồn biết chắc có điện để biết bút và pin còn tốt.", "Đưa đầu bút sát dây hoặc khe ổ cắm; bút kêu và nháy đèn khi có điện áp.", "Dò dọc dây để tìm điểm đứt (tín hiệu mất ở chỗ đứt)."],
      safety: ["Chỉ để báo hiệu, không dùng để xác nhận đã mất điện — xác nhận bằng bút thử 2 cực/VOM.", "Bút có thể không báo khi dây bọc giáp, đi trong ống kim loại hoặc khi pin yếu."],
      mistakes: ["Không thử bút trên nguồn có điện trước khi dùng.", "Thấy bút im lặng là đặt tay vào dây."],
      notFor: ["Xác nhận mạch an toàn trước khi chạm vào.", "Kiểm tra mạch DC."],
      rel: ["but-2-cuc", "but-thu", "loto"], subj: ["at", "dd"] },
    { id: "but-2-cuc", g: "cach-ly", vi: "Bút thử điện 2 cực", en: "Two-pole voltage tester", spec: "Theo IEC 61243-3; CAT III/IV, có đèn và màn hiển thị", use: "Dụng cụ chuẩn để xác nhận mạch đã mất điện trước khi chạm vào dây.",
      steps: ["Thử trên nguồn biết chắc có điện (hoặc bộ thử nguồn) — bút phải báo.", "Đo tại điểm làm việc giữa mọi cặp dây: L–N, L–PE, N–PE (3 pha: thêm từng cặp pha – pha).", "Thử lại trên nguồn có điện lần nữa để chắc bút không hỏng giữa chừng (thử – đo – thử).", "Chỉ khi mọi cặp đều không có điện mới được chạm tay."],
      safety: ["Đây là bước bắt buộc trong quy trình LOTO.", "Giữ tay sau vạch chặn; đầu que có nắp che chỉ hở 4 mm kim loại."],
      mistakes: ["Chỉ đo L–N mà quên L–PE.", "Bỏ bước thử lại sau khi đo."],
      notFor: ["Đo chính xác trị số điện áp để chẩn đoán (dùng VOM)."],
      measure: ["Không dùng để đo nguội điện trở.", "Là phép đo khi có thể còn điện: luôn coi mạch đang có điện cho tới khi bút xác nhận ngược lại."],
      rel: ["loto", "vom", "but-khong-tiep-xuc"], subj: ["at", "dd", "cn"] },
    { id: "loto", g: "cach-ly", vi: "Bộ khoá và thẻ LOTO", en: "Lockout–tagout kit", spec: "Khoá cá nhân một chìa, móc khoá nhiều lỗ, khoá aptomat, thẻ cảnh báo", use: "Khoá thiết bị đóng cắt ở vị trí cắt và treo thẻ để không ai đóng điện khi đang sửa chữa.",
      steps: ["Báo cho người liên quan, dừng máy theo quy trình.", "Cắt aptomat/dao cách ly cấp nguồn cho phần sẽ làm việc.", "Gắn khoá aptomat, móc khoá và khoá cá nhân; treo thẻ ghi tên, ngày, lý do.", "Xả năng lượng tích trữ (tụ, lò xo, khí nén) nếu có.", "Kiểm tra không còn điện bằng bút thử 2 cực (thử – đo – thử) rồi mới làm việc."],
      safety: ["Mỗi người một khoá, một chìa, tự giữ chìa của mình.", "Chỉ người đã khoá mới được tháo khoá của chính họ."],
      mistakes: ["Chỉ treo biển mà không khoá.", "Cắt nhầm aptomat vì sơ đồ tủ không ghi nhãn — luôn kiểm tra điện tại điểm làm việc."],
      notFor: ["Thay cho bước kiểm tra không còn điện."],
      rel: ["but-2-cuc", "gang-cach-dien"], subj: ["at", "s5", "cn", "hc"] },
    { id: "thang-cach-dien", g: "cach-ly", vi: "Thang cách điện (sợi thuỷ tinh)", en: "Fibreglass ladder", spec: "Thân sợi thuỷ tinh, chân cao su chống trượt", use: "Leo lên trần, đèn, máng cáp an toàn hơn thang nhôm vì thân thang không dẫn điện.",
      steps: ["Kiểm tra thang không nứt, chốt khoá chắc, chân cao su còn tốt.", "Đặt thang trên nền phẳng; thang dựa đặt nghiêng tỉ lệ 1:4 (chân cách tường 1 m cho mỗi 4 m chiều cao).", "Luôn giữ 3 điểm tiếp xúc (2 tay 1 chân hoặc 2 chân 1 tay), không đứng trên 2 bậc trên cùng."],
      safety: ["Không dùng thang nhôm gần dây điện có điện.", "Có người giữ chân thang khi làm việc ở cao."],
      mistakes: ["Với người ra xa thay vì dời thang.", "Treo dụng cụ nặng trên bậc thang."],
      notFor: ["Làm giá đỡ, cầu bắc ngang."],
      rel: ["den-doi-dau", "mu"], subj: ["at", "dd", "s5"] },

    /* ---------- Dụng cụ cầm tay cách điện ---------- */
    { id: "tua-vit", g: "cam-tay", vi: "Tua vít cách điện 1000 V", en: "VDE insulated screwdriver", spec: "Theo IEC 60900, ký hiệu tam giác kép và 1000 V", use: "Siết, nới vít cầu đấu, aptomat, ổ cắm; lớp cách điện bọc tới sát đầu mũi.",
      steps: ["Chọn đúng loại và cỡ mũi (dẹt, bake/PH, PZ) vừa khít đầu vít.", "Ấn thẳng trục, xoay đều tay; siết vừa đủ lực, không lắc mũi.", "Với cầu đấu có lực siết quy định thì dùng tua vít lực (đơn vị N·m)."],
      safety: ["Kiểm tra lớp cách điện không nứt, không trầy lộ kim loại trước khi dùng.", "Dụng cụ cách điện là lớp bảo vệ bổ sung, không thay cho việc cắt điện và LOTO."],
      mistakes: ["Dùng tua vít làm đục, nạy nắp — hỏng lớp cách điện.", "Mũi không vừa làm toét đầu vít."],
      notFor: ["Đục, nạy, gõ búa."],
      rel: ["kim-dien", "but-2-cuc"], subj: ["dd", "cn", "tb"], old: "tua-vit" },
    { id: "kim-dien", g: "cam-tay", vi: "Kìm điện (kìm vạn năng) cách điện", en: "Insulated combination pliers", spec: "IEC 60900, 1000 V", use: "Kẹp, uốn, xoắn dây; cắt dây nhỏ bằng lưỡi cắt gần chốt.",
      steps: ["Kẹp dây bằng phần mỏ khía, uốn vòng khuyên bằng phần mỏ tròn.", "Cắt dây ở sát chốt kìm để đỡ tốn sức.", "Giữ tay trong vùng tay cầm có gờ chặn."],
      safety: ["Kiểm tra vỏ cách điện trước khi dùng.", "Không cắt dây đang có điện."],
      mistakes: ["Dùng kìm vặn đai ốc (làm toét cạnh đai ốc).", "Cắt dây thép cứng làm mẻ lưỡi."],
      notFor: ["Vặn bu lông, đai ốc (dùng cờ lê).", "Cắt cáp lớn trên 6 mm²."],
      rel: ["kim-cat", "kim-mo-nhon", "kim-tuot"], subj: ["dd", "cn"] },
    { id: "kim-cat", g: "cam-tay", vi: "Kìm cắt chéo", en: "Diagonal cutters", spec: "IEC 60900, 1000 V", use: "Cắt dây đồng, dây rút nhựa gọn sát gốc.",
      steps: ["Đặt dây vào sâu trong lưỡi cắt, gần chốt.", "Bóp dứt khoát một lần; hướng đầu dây cắt ra xa mặt.", "Cắt dây rút sát nút để không để lại đầu sắc."],
      safety: ["Đeo kính khi cắt dây cứng vì mẩu dây có thể văng.", "Không cắt dây đang có điện."],
      mistakes: ["Cắt dây thép, đinh làm mẻ lưỡi.", "Cắt nghiêng để lại đầu dây nhọn."],
      notFor: ["Cắt cáp tiết diện lớn (dùng kìm cắt cáp chuyên dụng)."],
      rel: ["kim-dien", "kim-tuot"], subj: ["dd", "cn", "dt"] },
    { id: "kim-mo-nhon", g: "cam-tay", vi: "Kìm mỏ nhọn", en: "Long-nose pliers", spec: "IEC 60900, 1000 V", use: "Gắp, uốn đầu dây nhỏ ở chỗ hẹp trong hộp nối, tủ điện.",
      steps: ["Dùng đầu mỏ để uốn khuyên dây bắt vào vít (uốn cùng chiều siết vít).", "Dùng gốc mỏ để kẹp chắc, đầu mỏ để định hình."],
      safety: ["Không dùng đầu mỏ chọc vào khe có điện.", "Kiểm tra vỏ cách điện."],
      mistakes: ["Bẻ cong đầu mỏ khi kẹp quá mạnh.", "Uốn khuyên ngược chiều siết vít — dây bị đẩy ra khi siết."],
      notFor: ["Vặn vật nặng, kẹp lực lớn."],
      rel: ["kim-dien", "tua-vit"], subj: ["dd", "dt"] },
    { id: "kim-tuot", g: "cam-tay", vi: "Kìm tuốt dây", en: "Wire stripper", spec: "Có lỗ theo tiết diện 1,5 – 2,5 – 4 – 6 mm² hoặc loại tự chỉnh", use: "Tuốt lớp vỏ cách điện mà không làm xước lõi đồng.",
      steps: ["Chọn đúng lỗ theo tiết diện dây (ví dụ 2,5 mm² cho dây ổ cắm).", "Đặt dây vào lỗ, chiều dài tuốt theo cầu đấu (thường 8–12 mm).", "Bóp và kéo đều; kiểm tra lõi đồng không bị cứa, không đứt sợi."],
      safety: ["Chỉ tuốt dây đã cắt điện.", "Sợi đồng tưa phải được bấm đầu cos hoặc vuốt gọn, không để thò ra ngoài."],
      mistakes: ["Chọn lỗ nhỏ hơn dây: cứa vào lõi làm giảm tiết diện, dây gãy ở cổ ốc siết.", "Tuốt quá dài để lộ đồng ngoài cầu đấu."],
      notFor: ["Tuốt vỏ ngoài cáp nhiều lõi (dùng dao tuốt cáp)."],
      rel: ["dao-tuot-cap", "kim-bam-cos-pin"], subj: ["dd", "cn", "hc"] },
    { id: "dao-tuot-cap", g: "cam-tay", vi: "Dao tuốt vỏ cáp", en: "Cable stripping knife", spec: "Lưỡi móc, cán cách điện", use: "Rạch vỏ ngoài cáp nhiều lõi (cáp CVV, Cu/PVC/PVC) mà không phạm vào lớp cách điện bên trong.",
      steps: ["Rạch một vòng quanh vỏ ngoài tại điểm cần tuốt, không ấn sâu.", "Rạch dọc từ vòng cắt ra đầu cáp, đưa lưỡi ra xa người.", "Bóc vỏ, kiểm tra cách điện các lõi bên trong không bị rạch."],
      safety: ["Luôn rạch theo hướng ra xa thân người và tay giữ cáp.", "Gập lưỡi/đậy nắp khi không dùng."],
      mistakes: ["Rạch sâu làm xước cách điện lõi — nguy cơ chạm chập sau này.", "Dùng dao rọc giấy thay dao tuốt cáp."],
      notFor: ["Tuốt lõi dây từng sợi (dùng kìm tuốt)."],
      rel: ["kim-tuot", "kim-cat"], subj: ["cn", "dd", "hc"] },

    /* ---------- Bấm cos & đầu nối ---------- */
    { id: "kim-bam-cos-pin", g: "dau-noi", vi: "Kìm bấm đầu cos pin rỗng", en: "Ferrule crimping tool", spec: "Bấm 0,25 – 6 mm² (hoặc 10 mm²), loại có khoá bánh cóc", use: "Bấm đầu cos pin rỗng vào dây mềm nhiều sợi để bắt vào cầu đấu vít, aptomat, contactor.",
      steps: ["Tuốt dây đúng chiều dài ống kim loại của đầu cos.", "Chọn đầu cos đúng tiết diện (in trên vỉ/hộp), luồn hết sợi đồng vào ống.", "Đặt vào khuôn kìm, bóp tới khi khoá bánh cóc tự nhả.", "Kéo thử bằng tay: đầu cos không tuột, không còn sợi tưa."],
      safety: ["Đấu dây mềm không bấm cos vào cầu đấu vít dễ lỏng, phát nhiệt.", "Chỉ làm khi dây đã cắt điện."],
      mistakes: ["Chọn đầu cos lớn hơn dây: bấm không chặt, dây tuột.", "Để sợi đồng thò ra ngoài ống cos."],
      notFor: ["Bấm đầu cos tròn/đầu cốt cáp lớn (dùng kìm bấm cos tròn/thuỷ lực)."],
      rel: ["kim-tuot", "kim-bam-cos-thuy-luc"], subj: ["cn", "tb", "hc"] },
    { id: "kim-bam-cos-thuy-luc", g: "dau-noi", vi: "Kìm bấm cos thuỷ lực", en: "Hydraulic lug crimper", spec: "Khuôn lục giác 16 – 240 mm² (tuỳ máy)", use: "Bấm đầu cốt (cos tròn) vào cáp tiết diện lớn để bắt vào thanh cái, aptomat tổng.",
      steps: ["Chọn khuôn đúng cỡ đầu cốt và tiết diện cáp.", "Tuốt cáp đúng chiều sâu lỗ đầu cốt, luồn hết lõi.", "Bơm tay tới khi khuôn khép kín; với đầu cốt dài bấm 2 lần cách nhau.", "Kiểm tra vết bấm đều, đầu cốt không nứt, cáp không rút ra được."],
      safety: ["Giữ ngón tay xa khuôn khi bơm.", "Chỉ bấm trên cáp đã cắt điện."],
      mistakes: ["Dùng khuôn lớn hơn: mối bấm lỏng, phát nhiệt, cháy đầu cốt.", "Bấm đầu cốt đồng cho cáp nhôm (cần đầu cốt đồng–nhôm)."],
      notFor: ["Bấm đầu cos pin nhỏ cho dây điều khiển."],
      rel: ["kim-bam-cos-pin", "dao-tuot-cap"], subj: ["cn", "hc", "ccd"] },
    { id: "may-kho", g: "dau-noi", vi: "Máy khò nhiệt", en: "Heat gun", spec: "Có chỉnh nhiệt độ", use: "Làm co ống gen co nhiệt bọc mối nối, đầu cốt, đánh dấu pha.",
      steps: ["Cắt ống co nhiệt dài hơn mối nối 10–20 mm, luồn vào trước khi nối dây.", "Khò đều từ giữa ra hai đầu, xoay vòng quanh ống.", "Dừng khi ống ôm sát, không phồng rộp."],
      safety: ["Đầu khò rất nóng sau khi tắt — đặt trên giá, không đặt lên dây hoặc vật dễ cháy.", "Không khò gần vật dễ cháy, bình gas."],
      mistakes: ["Khò quá gần làm cháy lớp cách điện dây.", "Quên luồn ống trước khi bấm đầu cốt."],
      notFor: ["Hàn thiếc, sấy tóc."],
      rel: ["mo-han", "kim-bam-cos-thuy-luc"], subj: ["cn", "dt"] },
    { id: "mo-han", g: "dau-noi", vi: "Mỏ hàn thiếc", en: "Soldering iron", spec: "30–60 W, có giá đỡ", use: "Hàn linh kiện, dây tín hiệu trên mạch điện tử.",
      steps: ["Làm sạch đầu mỏ bằng bọt biển ẩm, láng một lớp thiếc.", "Nung nóng chân linh kiện và đường mạch cùng lúc, đưa thiếc vào mối hàn.", "Mối hàn đạt: bóng, hình nón, ôm đều chân linh kiện."],
      safety: ["Luôn đặt mỏ trên giá; làm nơi thông gió vì khói nhựa thông.", "Rửa tay sau khi dùng thiếc có chì."],
      mistakes: ["Hàn thiếc đầu dây rồi bắt vào cầu đấu vít — thiếc bị chảy dẻo dưới lực siết làm mối nối lỏng dần.", "Thổi thiếc lên mối hàn nguội (mối hàn xám, rỗ)."],
      notFor: ["Nối dây điện lực trong cầu đấu vít (dùng đầu cos)."],
      rel: ["may-kho", "vom"], subj: ["dt", "md"] },

    /* ---------- Kéo luồn cáp ---------- */
    { id: "day-moi", g: "keo-cap", vi: "Dây mồi (lươn kéo dây)", en: "Fish tape", spec: "Thép lò xo hoặc sợi thuỷ tinh, cuộn trong hộp", use: "Luồn qua ống luồn âm tường để kéo dây điện đi theo.",
      steps: ["Đẩy đầu dây mồi vào ống từ hộp này sang hộp kia.", "Buộc các dây điện so le vào đầu móc, quấn băng keo thành đầu thuôn.", "Một người kéo dây mồi, một người nạp dây ở đầu kia, kéo đều tay."],
      safety: ["Không luồn dây mồi kim loại vào ống, hộp đang có điện — dùng loại sợi thuỷ tinh khi gần mạch có điện.", "Đeo găng khi kéo để tránh đứt tay."],
      mistakes: ["Kéo quá nhiều dây trong một ống làm xước vỏ (ống chỉ nên đầy khoảng 40 %).", "Buộc tất cả đầu dây cùng một chỗ làm đầu kéo to, kẹt ở chỗ cong."],
      notFor: ["Thông tắc ống nước."],
      rel: ["que-moi", "lo-xo-uon"], subj: ["dd", "hc"] },
    { id: "que-moi", g: "keo-cap", vi: "Bộ que mồi sợi thuỷ tinh", en: "Fibreglass cable rods", spec: "Nhiều đoạn nối ren, đầu móc/đầu tròn", use: "Đưa dây qua trần thạch cao, khe kỹ thuật, máng cáp xa tầm tay.",
      steps: ["Nối các đoạn que đủ dài, vặn chặt ren.", "Gắn đầu móc, móc dây vào và đẩy/kéo qua khoảng trống.", "Tháo từng đoạn khi rút ra."],
      safety: ["Que không dẫn điện nhưng vẫn tránh đẩy vào thiết bị có điện.", "Đeo kính khi làm việc trên trần vì bụi rơi."],
      mistakes: ["Bẻ que quá cong làm nứt sợi thuỷ tinh (sợi sắc đâm vào tay)."],
      notFor: ["Luồn trong ống nhiều chỗ cong (dùng dây mồi)."],
      rel: ["day-moi", "den-doi-dau"], subj: ["dd", "hc"] },
    { id: "gia-ra-day", g: "keo-cap", vi: "Giá ra dây cuộn", en: "Cable drum / reel stand", spec: "Trục xoay, chịu tải theo cỡ cuộn", use: "Đặt cuộn dây/cáp để rút ra thẳng, không xoắn rối.",
      steps: ["Luồn trục qua lỗ cuộn, đặt lên giá vững.", "Rút dây từ phía trên cuộn, quay cuộn theo chiều rút.", "Hãm cuộn khi dừng để dây không bung."],
      safety: ["Cuộn cáp lớn rất nặng — nâng bằng hai người hoặc thiết bị nâng."],
      mistakes: ["Rút dây từ bên hông cuộn đứng yên làm dây xoắn, gập gãy lõi.", "Để dây gập gấp khúc rồi vẫn kéo căng."],
      notFor: ["Làm ghế ngồi, bàn kê."],
      rel: ["day-moi"], subj: ["dd", "cn"] },

    /* ---------- Khoan & đục ---------- */
    { id: "may-khoan-bua", g: "khoan", vi: "Máy khoan búa (khoan bê tông)", en: "Rotary hammer drill (SDS)", spec: "Chế độ khoan/khoan búa/đục", use: "Khoan lỗ bắt tắc kê, lỗ xuyên tường bê tông để đi ống, đi dây.",
      steps: ["Dò dây điện, ống nước âm tường bằng máy dò trước khi khoan.", "Lắp mũi SDS đúng cỡ tắc kê, chọn chế độ khoan búa.", "Giữ máy bằng hai tay, khoan vuông góc, rút mũi ra vài lần để thoát bụi."],
      safety: ["Đeo kính, khẩu trang bụi, nút tai; không đeo găng vải khi khoan (dễ cuốn vào mũi).", "Rút điện máy khi thay mũi."],
      mistakes: ["Khoan trúng dây điện âm tường vì không dò trước.", "Dùng chế độ búa khi khoan gạch men làm vỡ gạch."],
      notFor: ["Khoan kim loại tấm mỏng bằng chế độ búa."],
      rel: ["may-do-day", "mui-khoet-lo", "kinh"], subj: ["dd", "hc"] },
    { id: "mui-khoet-lo", g: "khoan", vi: "Mũi khoét lỗ", en: "Hole saw", spec: "Đường kính theo hộp âm tường (ví dụ 68 mm) hoặc vỏ tủ", use: "Khoét lỗ tròn cho đế âm, hộp nối, lỗ đi cáp trên vỏ tủ điện.",
      steps: ["Đánh dấu tâm, khoan mũi định tâm trước.", "Khoan tốc độ chậm, ấn đều; với tôn vỏ tủ dùng mũi khoét kim loại.", "Lắp gioăng cao su hoặc ống nối vào lỗ trên vỏ tủ để không cứa cáp."],
      safety: ["Kẹp chặt phôi; đeo kính.", "Mũi nóng sau khi khoan."],
      mistakes: ["Khoan tốc độ cao làm cháy răng mũi.", "Bỏ qua gioăng ở lỗ vỏ tủ — cạnh sắc cứa vỏ cáp."],
      notFor: ["Khoét lỗ không tròn (dùng máy cắt)."],
      rel: ["may-khoan-bua"], subj: ["dd", "cn"] },
    { id: "may-cat-ranh", g: "khoan", vi: "Máy cắt rãnh tường", en: "Wall chaser", spec: "Hai lưỡi kim cương, nối máy hút bụi", use: "Cắt rãnh trên tường gạch để đi ống luồn dây âm tường.",
      steps: ["Kẻ đường rãnh thẳng đứng hoặc nằm ngang từ hộp ổ cắm/công tắc (không đi chéo).", "Dò dây điện, ống nước cũ trên đường rãnh.", "Cắt hai đường song song rồi đục bỏ phần giữa, độ sâu đủ cho ống và lớp vữa phủ."],
      safety: ["Đeo kính, khẩu trang chống bụi mịn, nút tai; nối máy hút bụi.", "Giữ máy hai tay, đợi lưỡi dừng hẳn mới nhấc ra."],
      mistakes: ["Cắt rãnh chéo tường — người sau khoan treo đồ dễ khoan trúng dây.", "Cắt rãnh quá sâu trên tường chịu lực."],
      notFor: ["Cắt bê tông cốt thép kết cấu."],
      rel: ["duc-bua", "may-do-day", "kinh"], subj: ["dd", "hc"] },
    { id: "duc-bua", g: "khoan", vi: "Đục và búa", en: "Chisel & club hammer", spec: "Đục bê tông, búa 1–1,5 kg", use: "Đục hoàn thiện rãnh, lỗ hộp âm tường.",
      steps: ["Giữ đục nghiêng, đánh búa dứt khoát vào đầu đục.", "Đục từ ngoài vào trong rãnh đã cắt."],
      safety: ["Đeo kính và găng; đầu đục bị toè (nấm) phải mài lại để không văng mảnh."],
      mistakes: ["Dùng tua vít làm đục.", "Đục mạnh làm bể mảng tường lớn."],
      notFor: ["Đục gần dây đang có điện."],
      rel: ["may-cat-ranh"], subj: ["dd"] },

    /* ---------- Ống luồn & máng ---------- */
    { id: "lo-xo-uon", g: "ong-mang", vi: "Lò xo uốn ống", en: "Conduit bending spring", spec: "Đúng cỡ ống PVC Ø16, Ø20, Ø25", use: "Uốn ống luồn dây PVC thành góc cong mà ống không bị bẹp.",
      steps: ["Luồn lò xo vào ống tới vị trí cần uốn (buộc dây để kéo ra).", "Uốn từ từ quanh đầu gối, bán kính cong lớn, quá góc một chút rồi trả lại.", "Xoay nhẹ và rút lò xo ra."],
      safety: ["Không hơ ống bằng lửa trần để uốn."],
      mistakes: ["Uốn gấp làm ống bẹp — kéo dây khó, xước vỏ dây.", "Dùng lò xo sai cỡ ống."],
      notFor: ["Uốn ống thép (dùng máy uốn ống)."],
      rel: ["cat-ong", "day-moi"], subj: ["dd", "hc"] },
    { id: "cat-ong", g: "ong-mang", vi: "Kéo cắt ống PVC", en: "PVC conduit cutter", spec: "Cắt ống tới Ø42", use: "Cắt ống luồn dây PVC vuông, gọn.",
      steps: ["Đánh dấu chiều dài, đặt ống vào lưỡi.", "Bóp từng nhịp, xoay ống nhẹ để vết cắt vuông.", "Gọt bavia mép trong ống để không cứa dây."],
      safety: ["Lưỡi sắc — khoá lưỡi khi không dùng."],
      mistakes: ["Không gọt bavia — vỏ dây bị cứa khi kéo."],
      notFor: ["Cắt ống thép, máng kim loại (dùng cưa sắt)."],
      rel: ["lo-xo-uon", "cua-sat"], subj: ["dd", "hc"] },
    { id: "cua-sat", g: "ong-mang", vi: "Cưa sắt và giũa", en: "Hacksaw & file", spec: "Lưỡi 24 răng/inch cho thép mỏng", use: "Cắt thanh ray DIN, máng điện, máng cáp kim loại; giũa sạch cạnh sắc.",
      steps: ["Kẹp phôi trên ê tô hoặc bàn chắc chắn.", "Lắp lưỡi răng hướng về phía trước, cưa cả chiều dài lưỡi, đẩy ra mới ấn lực.", "Giũa bavia cạnh cắt."],
      safety: ["Đeo găng khi cầm phôi có cạnh sắc."],
      mistakes: ["Để cạnh ray DIN, máng điện sắc — cứa dây khi đi dây trong tủ."],
      notFor: ["Cắt cáp điện có điện."],
      rel: ["cat-ong"], subj: ["cn", "tb"] },

    /* ---------- Đánh dấu & chiếu sáng ---------- */
    { id: "may-do-day", g: "danh-dau", vi: "Máy dò dây điện âm tường", en: "Wall scanner / cable detector", spec: "Dò kim loại và dây có điện AC", use: "Tìm dây điện, ống kim loại trong tường trước khi khoan, đục.",
      steps: ["Hiệu chỉnh máy trên vùng tường trống.", "Rà chậm theo chiều ngang và dọc, đánh dấu chỗ máy báo.", "Tránh khoan trong vùng thẳng đứng/nằm ngang từ ổ cắm, công tắc."],
      safety: ["Máy có thể không phát hiện dây không mang điện hoặc ống nhựa — cẩn thận như khi có dây.", "Cắt điện nhánh liên quan nếu buộc phải khoan gần dây."],
      mistakes: ["Rà quá nhanh, không hiệu chỉnh."],
      notFor: ["Xác nhận mạch mất điện (dùng bút thử 2 cực)."],
      rel: ["may-khoan-bua", "may-cat-ranh"], subj: ["dd", "hc"] },
    { id: "can-muc-laser", g: "danh-dau", vi: "Máy cân mực laser", en: "Cross-line laser level", spec: "Tia ngang và dọc, tự cân bằng", use: "Đánh dấu cao độ đều cho ổ cắm, công tắc, máng đèn, tủ điện.",
      steps: ["Đặt máy trên chân hoặc nền phẳng, mở khoá con lắc để tự cân bằng.", "Lấy dấu cao độ theo bản vẽ mặt bằng, đánh dấu bằng bút.", "Khoá con lắc khi di chuyển máy."],
      safety: ["Không nhìn thẳng vào tia laser, không chiếu vào mắt người khác."],
      mistakes: ["Quên mở khoá con lắc nên tia bị nghiêng."],
      notFor: ["Đo khoảng cách dài chính xác (dùng thước)."],
      rel: ["thuoc-day", "but-danh-dau"], subj: ["dd", "hc"] },
    { id: "thuoc-day", g: "danh-dau", vi: "Thước dây", en: "Tape measure", spec: "5 m hoặc 7,5 m", use: "Đo chiều dài tuyến dây, vị trí hộp, kích thước tủ để dự trù vật tư.",
      steps: ["Móc đầu thước vào mép, kéo thẳng không võng.", "Đọc số tại vạch, ghi vào bản vẽ.", "Thu thước từ từ, không để đầu móc đập vào tay."],
      safety: ["Thước kim loại dẫn điện — không kéo thước gần thanh cái, thiết bị có điện."],
      mistakes: ["Đo theo đường chim bay rồi thiếu dây khi đi theo tường."],
      notFor: ["Dùng gần phần mang điện hở."],
      rel: ["can-muc-laser"], subj: ["dd", "md5-dn-03"] },
    { id: "but-danh-dau", g: "danh-dau", vi: "Bút, ống và nhãn đánh số dây", en: "Wire markers & labels", spec: "Ống lồng in số, nhãn dán, máy in nhãn", use: "Đánh số hai đầu mỗi sợi dây và ghi nhãn aptomat theo bản vẽ.",
      steps: ["Lấy số dây và tên mạch theo sơ đồ nguyên lý/sơ đồ nối dây.", "Lồng ống số ở cả hai đầu dây, đọc cùng chiều.", "Dán nhãn tên mạch cho từng aptomat, ghi sơ đồ tủ dán trong cánh tủ."],
      safety: ["Nhãn đúng giúp cắt đúng aptomat khi LOTO."],
      mistakes: ["Chỉ đánh số một đầu dây.", "Ghi nhãn tay mờ, dễ phai."],
      notFor: ["Thay cho màu dây theo IEC 60445 (vẫn phải dùng đúng màu)."],
      rel: ["loto", "can-muc-laser"], subj: ["cn", "tb", "hc"] },
    { id: "den-doi-dau", g: "danh-dau", vi: "Đèn pin đội đầu", en: "Head torch", spec: "Có dây đeo, chống nước", use: "Chiếu sáng rảnh hai tay khi làm việc trong tủ, trên trần, khi đã cắt điện khu vực.",
      steps: ["Đeo chắc trên mũ hoặc đầu, chỉnh góc chiếu.", "Mang pin dự phòng khi làm việc lâu."],
      safety: ["Làm việc trong tủ đã cắt điện thường thiếu sáng — đừng bật lại điện chỉ để lấy ánh sáng."],
      mistakes: ["Dùng đèn điện thoại cầm tay, làm việc một tay."],
      notFor: ["Soi vào mắt người khác."],
      rel: ["thang-cach-dien", "mu"], subj: ["dd", "cn"] },

    /* ---------- Đồ bảo hộ ---------- */
    { id: "gang-cach-dien", g: "bao-ho", vi: "Găng tay cách điện", en: "Insulating gloves", spec: "IEC 60903: Class 00 (500 V AC), Class 0 (1000 V AC)", use: "Bảo vệ tay khi thao tác gần phần có thể mang điện trong tủ hạ áp.",
      steps: ["Chọn cấp găng không thấp hơn điện áp làm việc.", "Trước mỗi lần dùng: cuộn cổ găng để thổi phồng, kiểm tra lỗ thủng, vết nứt.", "Đeo găng da bảo vệ bên ngoài găng cao su khi làm việc có cạnh sắc.", "Cất găng trong túi riêng, tránh nắng, dầu mỡ."],
      safety: ["Găng phải còn hạn thử nghiệm định kỳ.", "Găng là lớp bảo vệ bổ sung — vẫn phải cắt điện và LOTO khi có thể."],
      mistakes: ["Dùng găng vải, găng y tế thay găng cách điện.", "Không thử thổi phồng trước khi dùng."],
      notFor: ["Mạch trung thế (cần cấp găng cao hơn và quy trình riêng)."],
      rel: ["kinh", "giay", "loto"], subj: ["at", "s5", "cn"] },
    { id: "kinh", g: "bao-ho", vi: "Kính bảo hộ", en: "Safety glasses", spec: "Mắt kính polycarbonate chống va đập, có che hai bên", use: "Bảo vệ mắt khi khoan, cắt, đục và khi có nguy cơ hồ quang.",
      steps: ["Đeo trước khi bắt đầu khoan, cắt, đục, bấm cốt.", "Lau sạch, thay khi kính trầy mờ."],
      safety: ["Hồ quang điện có thể gây bỏng mắt — làm việc gần thanh cái hở cần tấm che mặt chống hồ quang."],
      mistakes: ["Đẩy kính lên trán khi đang làm việc."],
      notFor: ["Thay kính hàn khi hàn hồ quang."],
      rel: ["gang-cach-dien", "mu"], subj: ["at", "s5"] },
    { id: "giay", g: "bao-ho", vi: "Giày bảo hộ cách điện", en: "Electrical hazard safety boots", spec: "Đế cách điện, mũi thép/composite", use: "Bảo vệ chân khỏi vật rơi, vật sắc và giảm nguy cơ dòng điện đi qua chân xuống đất.",
      steps: ["Chọn giày có ký hiệu chịu điện trên tem, cỡ vừa chân.", "Kiểm tra đế không mòn thủng, không dính kim loại.", "Giữ giày khô."],
      safety: ["Giày ướt hoặc đế bị đinh xuyên mất tác dụng cách điện."],
      mistakes: ["Đi dép lê, giày thể thao vào xưởng điện."],
      notFor: ["Thay cho cắt điện và thảm cách điện."],
      rel: ["gang-cach-dien", "mu"], subj: ["at", "s5"] },
    { id: "mu", g: "bao-ho", vi: "Mũ bảo hộ", en: "Safety helmet", spec: "Không có lỗ thông gió, không có chi tiết kim loại khi làm việc điện", use: "Bảo vệ đầu khỏi vật rơi, va đập khi làm việc trên thang, trong công trình.",
      steps: ["Chỉnh quai đeo vừa đầu, cài dây quai cằm khi làm việc trên cao.", "Kiểm tra vỏ không nứt, thay khi bị va đập mạnh."],
      safety: ["Mũ có lỗ thông gió không dùng cho công việc điện."],
      mistakes: ["Đội mũ không cài quai — rơi khi cúi người."],
      notFor: ["Ngồi lên, đựng đồ."],
      rel: ["kinh", "den-doi-dau"], subj: ["at", "s5"] },
    { id: "ao-chong-ho-quang", g: "bao-ho", vi: "Quần áo chống hồ quang", en: "Arc-rated clothing", spec: "Có ghi chỉ số chống hồ quang (cal/cm²)", use: "Giảm bỏng khi xảy ra chớp hồ quang trong tủ điện công nghiệp.",
      steps: ["Chọn bộ có chỉ số phù hợp mức năng lượng ghi trên nhãn cảnh báo tủ (nếu có).", "Mặc kín, cài cúc tay áo; quần áo lót bằng cotton."],
      safety: ["Không mặc đồ sợi tổng hợp (nilon, polyester) khi làm việc điện — vải chảy dính vào da khi gặp hồ quang."],
      mistakes: ["Xắn tay áo khi làm việc trong tủ."],
      notFor: ["Thay cho cắt điện."],
      rel: ["gang-cach-dien", "kinh"], subj: ["at", "cn"] },
    /* ---------- bổ sung v331 ---------- */
    { id: "do-toc-do", g: "do", vi: "Máy đo tốc độ vòng quay", en: "Tachometer", spec: "Loại quang (dán băng phản quang) hoặc tiếp xúc, đo vòng/phút", use: "Đo tốc độ quay trục động cơ để kiểm tra động cơ, biến tần, độ trượt.",
      steps: ["Dừng máy, khoá LOTO, dán một mẩu băng phản quang lên trục hoặc khớp nối.", "Tháo khoá, chạy máy; đứng ngoài vùng quay, chiếu tia vào mẩu băng.", "Đọc số vòng/phút khi số ổn định; so với số trên nhãn động cơ (ví dụ 1450 vòng/phút cho động cơ 4 cực)."],
      safety: ["Không đưa tay, tóc, quần áo rộng gần trục đang quay.", "Loại đo tiếp xúc chỉ dùng khi trục có che chắn và được hướng dẫn."],
      mistakes: ["Dán nhiều mẩu băng phản quang làm số đo gấp đôi.", "Đứng chắn trước khớp nối không có nắp che."],
      notFor: ["Đo tốc độ khi máy chưa được che chắn an toàn."],
      rel: ["ampe", "nhiet-ke"], subj: ["mdn", "tb"] },
    { id: "tham-cach-dien", g: "cach-ly", vi: "Thảm cách điện", en: "Insulating rubber mat", spec: "Thảm cao su theo cấp điện áp (IEC 61111), dày 3–5 mm cho hạ áp", use: "Trải trước tủ điện để cách ly người thao tác với nền đất.",
      steps: ["Trải thảm phủ kín vùng đứng trước tủ, mép thảm không cong vênh.", "Giữ thảm khô, sạch; không để dụng cụ kim loại trên thảm.", "Đứng hoàn toàn trên thảm khi thao tác đóng cắt."],
      safety: ["Thảm ướt, rách hoặc dính mạt kim loại mất tác dụng cách điện.", "Thảm là lớp bảo vệ bổ sung, không thay cho cắt điện và LOTO."],
      mistakes: ["Dùng thảm cao su lót sàn thông thường thay thảm cách điện có cấp.", "Đứng một chân trên thảm, một chân ngoài nền."],
      notFor: ["Lót kê vật nặng, sắc làm thủng thảm."],
      rel: ["gang-cach-dien", "giay", "loto"], subj: ["at", "cn"] },
    { id: "tua-vit-luc", g: "cam-tay", vi: "Tua vít lực (đặt lực siết)", en: "Torque screwdriver", spec: "Dải 0,5–6 N·m, cán cách điện 1000 V", use: "Siết vít cầu đấu aptomat, contactor đúng lực hãng quy định.",
      steps: ["Đọc lực siết trên thân thiết bị hoặc catalog (ví dụ cầu đấu MCB thường 2–3,5 N·m).", "Chỉnh vạch lực trên cán tua vít đúng trị số.", "Siết đến khi cán trượt và kêu tách thì dừng."],
      safety: ["Chỉ làm khi đã cắt điện, LOTO.", "Cán cách điện là bảo vệ bổ sung."],
      mistakes: ["Siết tay quá lực làm toét vít, vỡ cầu đấu.", "Siết quá nhẹ làm mối nối lỏng, nóng, cháy theo thời gian."],
      notFor: ["Nới vít bị kẹt (dùng tua vít thường)."],
      rel: ["tua-vit", "kim-bam-cos-pin"], subj: ["cn", "hc", "tb"] },
    { id: "co-le", g: "cam-tay", vi: "Cờ lê và mỏ lết cách điện", en: "Insulated spanners & adjustable wrench", spec: "Cờ lê vòng miệng 8–19 mm, mỏ lết 200 mm, IEC 60900", use: "Siết bu lông thanh cái, đầu cốt cáp lớn, chân đế động cơ, giá đỡ máng cáp.",
      steps: ["Chọn cờ lê đúng cỡ đầu bu lông; ưu tiên đầu vòng ôm 6 cạnh.", "Đặt cờ lê ngập hết đầu bu lông, kéo về phía người (không đẩy).", "Với bu lông thanh cái, siết theo lực ghi trên tủ bằng cờ lê lực."],
      safety: ["Chỉ dùng loại cách điện khi làm gần phần có thể mang điện.", "Kéo đều tay, đứng vững để không trượt tay va vào thanh cái."],
      mistakes: ["Dùng mỏ lết chỉnh lỏng làm toét cạnh bu lông.", "Nối dài cán cờ lê bằng ống thép để siết mạnh."],
      notFor: ["Dùng thay búa để gõ."],
      rel: ["luc-giac", "tua-vit-luc", "kim-bam-cos-thuy-luc"], subj: ["cn", "mdn", "ccd"] },
    { id: "luc-giac", g: "cam-tay", vi: "Bộ lục giác", en: "Hex key set", spec: "Lục giác 1,5–10 mm, có loại cách điện", use: "Siết vít lục giác chìm ở MCCB, cầu đấu lớn, khớp nối động cơ, vỏ tủ.",
      steps: ["Chọn cỡ khít với lỗ vít, cắm ngập hết.", "Dùng đầu ngắn để siết lực, đầu dài để quay nhanh.", "Đầu bi chỉ để quay nhanh, không để siết chặt cuối."],
      safety: ["Cắt điện trước khi siết cầu đấu MCCB."],
      mistakes: ["Dùng lục giác hệ inch cho vít hệ mét làm hỏng lỗ vít."],
      notFor: ["Nạy, đục."],
      rel: ["co-le", "tua-vit"], subj: ["cn", "mdn"] },
    { id: "kim-cat-cap", g: "cam-tay", vi: "Kìm cắt cáp", en: "Cable cutter", spec: "Cắt cáp đồng/nhôm tới 50–240 mm² tuỳ loại; loại bánh cóc cho cáp lớn", use: "Cắt cáp điện lực tiết diện lớn cho vết cắt tròn, không bẹp lõi.",
      steps: ["Kiểm tra cáp đã cắt điện và đúng cáp cần cắt (đối chiếu nhãn hai đầu).", "Đặt cáp vào sâu trong lưỡi cong, bóp hoặc nhấp bánh cóc từng nhịp.", "Kiểm tra vết cắt tròn đều trước khi tuốt vỏ."],
      safety: ["Không bao giờ cắt cáp chưa xác nhận mất điện bằng bút thử 2 cực.", "Giữ tay xa lưỡi khi cắt bằng bánh cóc."],
      mistakes: ["Dùng kìm cắt chéo cắt cáp lớn làm mẻ lưỡi, bẹp lõi.", "Cắt nhầm cáp trong bó vì không đánh dấu."],
      notFor: ["Cắt cáp thép, cáp có giáp thép (cần loại riêng)."],
      rel: ["dao-tuot-cap", "kim-bam-cos-thuy-luc"], subj: ["cn", "ccd", "hc"] },
    { id: "kim-bam-cos-tron", g: "dau-noi", vi: "Kìm bấm cos tròn (đầu cốt nhỏ)", en: "Ring terminal crimper", spec: "Bấm đầu cos tròn, chữ Y, ống nối 0,5–6 mm² có cổ nhựa màu đỏ – xanh – vàng", use: "Bấm đầu cos tròn hoặc chữ Y để bắt dây vào bu lông, cọc đấu.",
      steps: ["Chọn đầu cos theo màu: đỏ 0,5–1,5 mm², xanh 1,5–2,5 mm², vàng 4–6 mm²; lỗ vừa bu lông.", "Tuốt dây bằng chiều dài ống đồng, luồn hết lõi.", "Đặt vào ngàm cùng màu trên kìm, bóp đến khi bánh cóc nhả.", "Kéo thử dây không tuột."],
      safety: ["Chỉ bấm dây đã cắt điện."],
      mistakes: ["Bấm ngàm sai màu làm mối bấm lỏng.", "Bấm ngược mặt (vết lõm nằm ở mối hàn ống đồng)."],
      notFor: ["Bấm đầu cốt cáp từ 16 mm² (dùng kìm thuỷ lực)."],
      rel: ["kim-bam-cos-pin", "kim-tuot"], subj: ["cn", "tb", "dd"] },
    { id: "may-bat-vit", g: "khoan", vi: "Máy khoan bắt vít dùng pin", en: "Cordless drill driver", spec: "Pin 12–18 V, có ly hợp chỉnh lực, đảo chiều", use: "Bắt vít đế âm, hộp nối, máng điện, thanh ray; khoan lỗ gỗ và tôn mỏng.",
      steps: ["Lắp mũi vít đúng cỡ hoặc mũi khoan phù hợp vật liệu.", "Chỉnh ly hợp về số nhỏ khi bắt vít vào nhựa để không vỡ đế.", "Giữ máy thẳng trục vít, bóp cò từ từ."],
      safety: ["Không dùng máy bắt vít để siết cầu đấu điện (dùng tua vít lực).", "Tháo pin khi thay mũi."],
      mistakes: ["Để ly hợp lực cao khi bắt vít vào đế nhựa, làm toét lỗ vít.", "Khoan tường bê tông bằng máy bắt vít (dùng máy khoan búa)."],
      notFor: ["Khoan bê tông, siết cầu đấu thiết bị điện."],
      rel: ["may-khoan-bua", "tua-vit-luc"], subj: ["dd", "hc"] },
  ];
  const byId = (id) => TOOLS.find((t) => t.id === id);

  /* ---------- Hình minh hoạ (app tự vẽ, cùng một phong cách nét đậm + mảng màu phẳng) ---------- */
  const K = "#20242a", W = 'stroke="#20242a" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
  const RED = "#d92d20", YEL = "#f7b731", GRY = "#9aa4ae", DGR = "#4b5563", ORG = "#f97316", GRN = "#159947", BLU = "#2563eb";

  const arm = (x1, y1, x2, y2) => {
    const mx = x1 + (x2 - x1) * 0.55, my = y1 + (y2 - y1) * 0.55;
    return `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${K}" stroke-width="23" stroke-linecap="round"/><path d="M${x1} ${y1} L${x2} ${y2}" stroke="${RED}" stroke-width="18" stroke-linecap="round"/><path d="M${mx} ${my} L${x2} ${y2}" stroke="${YEL}" stroke-width="18" stroke-linecap="round"/>`;
  };
  const pliers = (jaw) => `${arm(146, 104, 116, 174)}${arm(154, 104, 184, 174)}${jaw}<circle cx="150" cy="100" r="9" fill="${GRY}" ${W}/>`;
  const DRAW = {
    "megom": `<rect x="80" y="30" width="140" height="130" rx="14" fill="${ORG}" ${W}/><rect x="98" y="46" width="104" height="44" rx="6" fill="#dff3ef" ${W}/><text x="150" y="76" font-size="22" font-weight="800" text-anchor="middle" fill="${K}">500 V</text><circle cx="124" cy="122" r="16" fill="${DGR}" ${W}/><rect x="158" y="110" width="44" height="24" rx="6" fill="${RED}" ${W}/><path d="M220 120 C252 120 256 150 280 150 M80 120 C48 120 44 150 20 150" fill="none" stroke="${RED}" stroke-width="4"/>`,
    "do-dat": `<rect x="96" y="22" width="108" height="86" rx="12" fill="${YEL}" ${W}/><rect x="110" y="34" width="80" height="34" rx="5" fill="#dff3ef" ${W}/><text x="150" y="58" font-size="18" font-weight="800" text-anchor="middle" fill="${K}">3,2 Ω</text><path d="M30 150 H270" stroke="#8b6b3e" stroke-width="5"/><path d="M60 128 V172 M150 128 V172 M240 128 V172" stroke="${DGR}" stroke-width="6" stroke-linecap="round"/><path d="M118 108 C90 120 66 112 60 128 M150 108 V128 M182 108 C210 120 234 112 240 128" fill="none" stroke="${GRN}" stroke-width="3"/><text x="60" y="186" font-size="13" text-anchor="middle" fill="${K}">E</text><text x="150" y="186" font-size="13" text-anchor="middle" fill="${K}">P</text><text x="240" y="186" font-size="13" text-anchor="middle" fill="${K}">C</text>`,
    "thu-o-cam": `<rect x="86" y="44" width="128" height="96" rx="18" fill="#f3f4f6" ${W}/><circle cx="122" cy="82" r="10" fill="#f59e0b" ${W}/><circle cx="150" cy="82" r="10" fill="#f59e0b" ${W}/><circle cx="178" cy="82" r="10" fill="${RED}" ${W}/><rect x="128" y="104" width="44" height="18" rx="6" fill="${BLU}" ${W}/><text x="150" y="118" font-size="11" font-weight="800" text-anchor="middle" fill="#fff">RCD</text><path d="M128 140 V164 M172 140 V164" stroke="${GRY}" stroke-width="8" stroke-linecap="round"/>`,
    "thu-tu-pha": `<rect x="100" y="30" width="100" height="100" rx="14" fill="${YEL}" ${W}/><circle cx="150" cy="74" r="26" fill="#fff" ${W}/><path d="M150 54 A20 20 0 1 1 131 80" fill="none" stroke="${K}" stroke-width="3"/><path d="M128 72 l3 9 l8-5" fill="none" stroke="${K}" stroke-width="3"/><path d="M118 130 C90 160 60 150 50 168 M150 130 V170 M182 130 C210 160 240 150 250 168" fill="none" stroke="${K}" stroke-width="3"/><circle cx="50" cy="170" r="8" fill="#8b5a2b" ${W}/><circle cx="150" cy="172" r="8" fill="#1f2937" ${W}/><circle cx="250" cy="170" r="8" fill="${GRY}" ${W}/>`,
    "nhiet-ke": `<path d="M92 70 H200 L214 96 H120 L108 150 H82 L92 96 Z" fill="${DGR}" ${W}/><rect x="120" y="76" width="56" height="16" rx="3" fill="#dff3ef" ${W}/><circle cx="208" cy="83" r="6" fill="${RED}" ${W}/><path d="M214 83 L280 60" stroke="${RED}" stroke-width="2" stroke-dasharray="6 4"/><circle cx="282" cy="59" r="4" fill="${RED}"/>`,
    "but-khong-tiep-xuc": `<g transform="rotate(-30 150 95)"><rect x="80" y="82" width="150" height="26" rx="13" fill="${YEL}" ${W}/><path d="M230 82 Q262 95 230 108 Z" fill="${RED}" ${W}/><circle cx="214" cy="95" r="5" fill="#fff" ${W}/><rect x="100" y="88" width="30" height="14" rx="7" fill="${DGR}" ${W}/></g><path d="M240 40 q8 8 0 16 M250 34 q14 14 0 28" fill="none" stroke="${RED}" stroke-width="3"/>`,
    "but-2-cuc": `<rect x="60" y="40" width="56" height="110" rx="16" fill="${YEL}" ${W}/><rect x="70" y="54" width="36" height="40" rx="4" fill="#dff3ef" ${W}/><text x="88" y="80" font-size="13" font-weight="800" text-anchor="middle" fill="${K}">230</text><rect x="196" y="56" width="44" height="80" rx="14" fill="${YEL}" ${W}/><path d="M88 150 C110 182 190 182 218 136" fill="none" stroke="${K}" stroke-width="4"/><path d="M88 40 V18 M218 56 V30" stroke="${DGR}" stroke-width="5" stroke-linecap="round"/>`,
    "loto": `<rect x="70" y="74" width="62" height="58" rx="8" fill="${RED}" ${W}/><path d="M80 74 V56 A21 21 0 0 1 122 56 V74" fill="none" stroke="${GRY}" stroke-width="8"/><circle cx="101" cy="100" r="6" fill="${K}"/><path d="M101 104 V116" stroke="${K}" stroke-width="4"/><path d="M160 40 H230 V150 H160 Z" fill="#fff" ${W}/><circle cx="195" cy="52" r="5" fill="none" ${W}/><rect x="166" y="66" width="58" height="22" fill="${RED}" ${W}/><text x="195" y="82" font-size="11" font-weight="800" text-anchor="middle" fill="#fff">CẤM ĐÓNG</text><path d="M170 102 H220 M170 116 H214 M170 130 H206" stroke="${K}" stroke-width="2"/>`,
    "thang-cach-dien": `<path d="M110 20 L80 176 M190 20 L220 176" stroke="${ORG}" stroke-width="10" stroke-linecap="round"/><path d="M107 40 H193 M101 72 H199 M95 104 H205 M89 136 H211 M84 164 H216" stroke="${GRY}" stroke-width="6" stroke-linecap="round"/>`,
    "kim-dien": pliers(`<path d="M141 96 L132 30 Q150 22 168 30 L159 96 Z" fill="${GRY}" ${W}/><path d="M150 34 V70" stroke="${K}" stroke-width="2"/>`),
    "kim-cat": pliers(`<path d="M141 96 L138 52 Q150 36 162 52 L159 96 Z" fill="${GRY}" ${W}/><path d="M150 44 V92" stroke="${K}" stroke-width="2"/>`),
    "kim-mo-nhon": pliers(`<path d="M143 96 L147 16 L153 16 L157 96 Z" fill="${GRY}" ${W}/><path d="M150 18 V90" stroke="${K}" stroke-width="2"/>`),
    "kim-tuot": pliers(`<path d="M139 96 L134 40 Q150 30 166 40 L161 96 Z" fill="${GRY}" ${W}/><circle cx="150" cy="54" r="3" fill="#fff" ${W}/><circle cx="150" cy="68" r="4" fill="#fff" ${W}/><circle cx="150" cy="83" r="5" fill="#fff" ${W}/>`),
    "dao-tuot-cap": `<path d="M168 86 L252 66 Q272 76 256 94 Q244 88 236 98 L168 112 Z" fill="${GRY}" ${W}/><rect x="40" y="82" width="134" height="34" rx="14" fill="${RED}" ${W}/><rect x="40" y="82" width="54" height="34" rx="14" fill="${YEL}" ${W}/><circle cx="160" cy="99" r="5" fill="${GRY}" ${W}/>`,
    "kim-bam-cos-pin": `${arm(138, 96, 116, 174)}${arm(162, 96, 184, 174)}<rect x="120" y="40" width="60" height="62" rx="10" fill="${DGR}" ${W}/><rect x="132" y="52" width="36" height="20" rx="4" fill="${GRY}" ${W}/><path d="M138 62 H162" stroke="${K}" stroke-width="2"/><rect x="186" y="30" width="40" height="12" rx="3" fill="${BLU}" ${W}/><rect x="226" y="33" width="22" height="6" fill="#c2833a" ${W}/>`,
    "kim-bam-cos-thuy-luc": `<rect x="120" y="24" width="60" height="52" rx="10" fill="${RED}" ${W}/><path d="M138 50 l6-10 h12 l6 10 l-6 10 h-12 z" fill="${GRY}" ${W}/>${arm(140, 100, 118, 174)}${arm(160, 100, 182, 174)}<rect x="132" y="74" width="36" height="36" rx="4" fill="${DGR}" ${W}/>`,
    "may-kho": `<path d="M60 70 H196 Q214 70 214 88 V96 Q214 112 196 112 H60 Z" fill="${ORG}" ${W}/><rect x="214" y="80" width="52" height="24" rx="4" fill="${GRY}" ${W}/><path d="M120 112 L104 172 H140 L150 112 Z" fill="${DGR}" ${W}/><path d="M270 86 q10 6 0 12 M280 80 q14 12 0 24" fill="none" stroke="${ORG}" stroke-width="3"/>`,
    "mo-han": `<rect x="40" y="82" width="104" height="26" rx="13" fill="${BLU}" ${W}/><rect x="144" y="88" width="80" height="14" fill="${GRY}" ${W}/><path d="M224 89 L270 95 L224 101 Z" fill="${DGR}" ${W}/><path d="M40 95 C20 95 20 130 40 150" fill="none" stroke="${K}" stroke-width="3"/><path d="M250 120 q-6 -12 0 -22" fill="none" stroke="${GRY}" stroke-width="2"/>`,
    "day-moi": `<circle cx="110" cy="96" r="62" fill="${YEL}" ${W}/><circle cx="110" cy="96" r="22" fill="#fff" ${W}/><path d="M160 130 C200 150 230 110 270 120" fill="none" stroke="${DGR}" stroke-width="5"/><circle cx="272" cy="120" r="6" fill="none" stroke="${K}" stroke-width="3"/>`,
    "que-moi": `<path d="M30 150 L270 40" stroke="${YEL}" stroke-width="10" stroke-linecap="round"/><path d="M30 150 L270 40" stroke="${K}" stroke-width="1.2" stroke-dasharray="2 46"/><path d="M110 113 l8 -4 M190 76 l8 -4" stroke="${DGR}" stroke-width="12"/><circle cx="274" cy="38" r="7" fill="none" stroke="${K}" stroke-width="3"/>`,
    "gia-ra-day": `<path d="M60 176 L110 96 L160 176 M240 176 L190 96 L140 176" fill="none" stroke="${DGR}" stroke-width="8" stroke-linecap="round"/><circle cx="150" cy="92" r="58" fill="#c2833a" ${W}/><circle cx="150" cy="92" r="40" fill="${BLU}" ${W}/><circle cx="150" cy="92" r="10" fill="${GRY}" ${W}/><path d="M60 92 H240" stroke="${K}" stroke-width="5"/><path d="M192 54 C240 40 260 70 284 64" fill="none" stroke="${BLU}" stroke-width="6"/>`,
    "may-khoan-bua": `<path d="M60 64 H206 V110 H60 Z" fill="${BLU}" ${W}/><path d="M110 110 L94 172 H136 L150 110 Z" fill="${DGR}" ${W}/><rect x="206" y="78" width="26" height="18" fill="${K}"/><path d="M232 87 H286" stroke="${GRY}" stroke-width="6"/><path d="M246 81 l6 12 l6-12 l6 12 l6-12 l6 12" fill="none" stroke="${K}" stroke-width="2"/>`,
    "mui-khoet-lo": `<rect x="110" y="40" width="80" height="96" rx="6" fill="${GRY}" ${W}/><path d="M110 136 l8 12 l8-12 l8 12 l8-12 l8 12 l8-12 l8 12 l8-12 l8 12" fill="none" stroke="${K}" stroke-width="2.4"/><path d="M150 40 V10 M150 136 V176" stroke="${K}" stroke-width="5"/><rect x="132" y="70" width="36" height="20" rx="3" fill="#fff" ${W}/>`,
    "may-cat-ranh": `<rect x="60" y="56" width="150" height="70" rx="14" fill="${GRN}" ${W}/><circle cx="200" cy="126" r="40" fill="${GRY}" ${W}/><circle cx="200" cy="126" r="8" fill="${K}"/><rect x="30" y="74" width="30" height="34" rx="6" fill="${DGR}" ${W}/><path d="M222 60 C250 40 272 46 286 30" fill="none" stroke="${DGR}" stroke-width="8"/>`,
    "duc-bua": `<path d="M70 150 L170 50" stroke="${GRY}" stroke-width="14" stroke-linecap="round"/><path d="M168 52 L182 38" stroke="${K}" stroke-width="16" stroke-linecap="round"/><rect x="170" y="96" width="70" height="32" rx="4" fill="${DGR}" ${W} transform="rotate(-20 205 112)"/><path d="M216 122 L260 176" stroke="#c2833a" stroke-width="12" stroke-linecap="round"/>`,
    "lo-xo-uon": `<path d="M40 150 C120 150 160 120 180 40" fill="none" stroke="#f3f4f6" stroke-width="26"/><path d="M40 150 C120 150 160 120 180 40" fill="none" stroke="${K}" stroke-width="2.4" stroke-dasharray="0" opacity=".25"/><path d="M40 150 C120 150 160 120 180 40" fill="none" stroke="${DGR}" stroke-width="10" stroke-dasharray="3 4"/><path d="M180 40 L196 18" stroke="${K}" stroke-width="3"/><circle cx="198" cy="16" r="6" fill="none" stroke="${K}" stroke-width="3"/>`,
    "cat-ong": `${arm(144, 108, 116, 176)}${arm(156, 108, 184, 176)}<path d="M112 104 Q108 60 150 56 Q192 60 188 104 Z" fill="${GRY}" ${W}/><rect x="40" y="62" width="220" height="26" rx="13" fill="#f3f4f6" ${W}/><path d="M132 24 H168 L156 74 H144 Z" fill="${DGR}" ${W}/><circle cx="150" cy="104" r="8" fill="${GRY}" ${W}/>`,
    "cua-sat": `<path d="M50 118 V62 H226 V118" fill="none" stroke="${BLU}" stroke-width="10" stroke-linejoin="round"/><path d="M50 118 H226" stroke="${GRY}" stroke-width="6"/><path d="M56 122 l6-6 l6 6 l6-6 l6 6 l6-6 l6 6 l6-6 l6 6 l6-6 l6 6 l6-6 l6 6 l6-6 l6 6 l6-6 l6 6 l6-6 l6 6 l6-6 l6 6 l6-6 l6 6 l6-6 l6 6 l6-6 l6 6 l6-6 l6 6" fill="none" stroke="${K}" stroke-width="1.6"/><path d="M226 104 L256 96 Q276 120 262 160 L236 160 Q246 134 226 128 Z" fill="${RED}" ${W}/><rect x="226" y="140" width="56" height="14" rx="4" fill="${DGR}" ${W} transform="rotate(-6 254 147)"/>`,
    "may-do-day": `<rect x="104" y="30" width="92" height="132" rx="22" fill="${YEL}" ${W}/><rect x="118" y="46" width="64" height="44" rx="6" fill="#dff3ef" ${W}/><path d="M124 80 l10-18 l10 10 l12-22 l12 30" fill="none" stroke="${RED}" stroke-width="3"/><circle cx="150" cy="122" r="12" fill="${DGR}" ${W}/><text x="150" y="152" font-size="12" font-weight="800" text-anchor="middle" fill="${K}">AC</text>`,
    "can-muc-laser": `<rect x="112" y="60" width="76" height="76" rx="12" fill="${GRN}" ${W}/><rect x="132" y="80" width="36" height="28" rx="4" fill="${K}"/><path d="M168 94 H290 M150 80 V10" stroke="${RED}" stroke-width="2.4"/><path d="M130 136 L120 176 M170 136 L180 176 M150 136 V176" stroke="${DGR}" stroke-width="5"/>`,
    "thuoc-day": `<rect x="70" y="56" width="96" height="96" rx="20" fill="${YEL}" ${W}/><circle cx="118" cy="104" r="20" fill="${DGR}" ${W}/><rect x="166" y="120" width="112" height="20" fill="#fde68a" ${W}/><path d="M180 120 v8 M194 120 v12 M208 120 v8 M222 120 v12 M236 120 v8 M250 120 v12 M264 120 v8" stroke="${K}" stroke-width="1.6"/><path d="M278 116 V144" stroke="${K}" stroke-width="5"/>`,
    "but-danh-dau": `<path d="M40 100 H260" stroke="${BLU}" stroke-width="14" stroke-linecap="round"/><rect x="80" y="86" width="40" height="28" rx="4" fill="#fff" ${W}/><text x="100" y="106" font-size="14" font-weight="800" text-anchor="middle" fill="${K}">K1</text><rect x="180" y="86" width="40" height="28" rx="4" fill="#fff" ${W}/><text x="200" y="106" font-size="14" font-weight="800" text-anchor="middle" fill="${K}">13</text><rect x="110" y="140" width="80" height="26" rx="4" fill="${YEL}" ${W}/><text x="150" y="158" font-size="12" font-weight="800" text-anchor="middle" fill="${K}">Q1 · Ổ CẮM</text>`,
    "den-doi-dau": `<path d="M70 110 C70 40 230 40 230 110" fill="none" stroke="${DGR}" stroke-width="12"/><rect x="118" y="44" width="64" height="40" rx="10" fill="${YEL}" ${W}/><circle cx="150" cy="64" r="12" fill="#fff" ${W}/><path d="M150 84 L110 176 H190 Z" fill="#fde68a" opacity=".6"/>`,
    "gang-cach-dien": `<path d="M100 176 V110 L84 70 Q80 58 92 56 L106 92 V40 Q106 30 116 30 Q126 30 126 40 V88 V30 Q126 20 136 20 Q146 20 146 30 V88 V34 Q146 24 156 24 Q166 24 166 34 V90 V48 Q166 38 176 38 Q186 38 186 48 V120 Q186 150 170 176 Z" fill="${RED}" ${W}/><rect x="96" y="150" width="80" height="26" fill="${YEL}" ${W}/><text x="136" y="168" font-size="12" font-weight="800" text-anchor="middle" fill="${K}">CLASS 0</text>`,
    "kinh": `<path d="M60 80 H240" stroke="${K}" stroke-width="4"/><path d="M66 78 Q66 128 110 128 Q146 128 146 84 Z" fill="#bfe6f5" ${W}/><path d="M154 84 Q154 128 190 128 Q234 128 234 78 Z" fill="#bfe6f5" ${W}/><path d="M60 80 L30 92 M240 80 L270 92" stroke="${K}" stroke-width="5" stroke-linecap="round"/>`,
    "giay": `<path d="M70 50 H140 V110 Q190 110 226 124 Q252 134 252 150 V160 H70 Z" fill="#7c4a24" ${W}/><rect x="66" y="156" width="190" height="18" rx="6" fill="${K}"/><path d="M96 66 H128 M96 82 H128" stroke="${YEL}" stroke-width="4"/><path d="M200 120 Q226 126 236 140" fill="none" stroke="${GRY}" stroke-width="6"/>`,
    "mu": `<path d="M60 130 Q60 44 150 44 Q240 44 240 130 Z" fill="${YEL}" ${W}/><path d="M40 130 H260 Q262 144 248 146 H52 Q38 144 40 130 Z" fill="${YEL}" ${W}/><path d="M150 44 V130" stroke="${K}" stroke-width="2" opacity=".5"/><path d="M90 150 Q150 186 210 150" fill="none" stroke="${DGR}" stroke-width="4"/>`,
    "tham-cach-dien": `<path d="M40 120 L110 60 H270 L200 120 Z" fill="${DGR}" ${W}/><path d="M40 120 V136 L200 136 V120 M200 136 L270 76 V60" fill="#374151" ${W}/><path d="M70 110 L130 66 M100 110 L160 66 M130 110 L190 66 M160 110 L220 66 M190 110 L250 66" stroke="#6b7280" stroke-width="3"/><path d="M150 18 l-12 26 h10 l-8 22 l22 -30 h-11 l9 -18 z" fill="${YEL}" ${W}/>`,
    "ao-chong-ho-quang": `<path d="M110 30 L80 44 L40 80 L62 108 L86 92 V170 H214 V92 L238 108 L260 80 L220 44 L190 30 Q150 50 110 30 Z" fill="#1e3a8a" ${W}/><path d="M86 120 H214" stroke="#d4d4d8" stroke-width="8"/><path d="M150 46 V170" stroke="${K}" stroke-width="2"/><rect x="164" y="70" width="34" height="18" rx="3" fill="${ORG}" ${W}/><text x="181" y="83" font-size="10" font-weight="800" text-anchor="middle" fill="#fff">ARC</text>`,
  };
  function toolFig(t) {
    const im = (window.DC_IMG || {})[t.id];
    if (im) return `<img src="${im.src}" alt="${esc(t.vi)}" loading="lazy" decoding="async" />`;
    if (t.old && ctx.oldSvg) return ctx.oldSvg(t.old);
    const body = DRAW[t.id] || "";
    return `<svg viewBox="0 0 300 190" role="img" aria-label="${esc(t.vi)}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  }
  function credit(t) {
    const im = (window.DC_IMG || {})[t.id];
    if (!im) return "";
    if (im.ai) return `<figcaption>Ảnh minh hoạ tạo bằng AI, người học đã duyệt</figcaption>`;
    return `<figcaption>Ảnh: ${esc(im.by || "Wikimedia Commons")} · <a href="${esc(im.page)}" target="_blank" rel="noopener">${esc(im.lic)}</a>, qua Wikimedia Commons</figcaption>`;
  }

  /* ---------- trang ---------- */
  let grp = "";
  const subjName = (k) => {
    const sid = SUBJ[k] || k;
    return { sid, name: ctx.subjectName(sid) };
  };
  function hero(title, sub) {
    return `<section class="hero compact fade"><div class="hero-body"><div class="hero-main"><p class="eyebrow">Nghề điện</p><h1>${title}</h1><p class="sub">${sub}</p></div></div></section>`;
  }
  function renderList(view) {
    document.title = "Dụng cụ nghề · wh indel";
    view.innerHTML = `${hero("Dụng cụ nghề", `${TOOLS.length} dụng cụ thợ điện, chia ${GROUPS.length} nhóm công việc`)}
      <div class="dc-wrap fade">
        <p class="dc-rule"><b>Nhớ:</b> cắt nguồn → khoá, treo biển (LOTO) → thử bằng bút thử 2 cực/VOM rồi mới chạm vào dây.</p>
        <div class="search-box"><span class="search-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg></span>
          <input id="dq" type="search" inputmode="search" autocomplete="off" placeholder="Tìm dụng cụ, ví dụ: ampe kìm, megger" aria-label="Tìm dụng cụ" /></div>
        <div class="dc-groups" role="group" aria-label="Lọc theo nhóm">${GROUPS.map(([k, t]) => `<button type="button" class="dc-g" data-dcg="${k}"><span>${esc(t)}</span><small>${TOOLS.filter((x) => x.g === k).length}</small></button>`).join("")}</div>
        <p class="dc-status" id="dcStatus" aria-live="polite"></p>
      </div>
      <div id="dcList"></div>`;
    const input = view.querySelector("#dq"), list = view.querySelector("#dcList"), st = view.querySelector("#dcStatus");
    const draw = () => {
      const q = norm(input.value.trim());
      view.querySelectorAll("[data-dcg]").forEach((b) => { const on = !q && b.dataset.dcg === grp; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", String(on)); });
      const hit = (t) => (q ? [t.vi, t.en, t.use, t.spec].some((x) => norm(x).includes(q)) : !grp || t.g === grp);
      const groups = GROUPS.map(([k, name]) => [name, TOOLS.filter((t) => t.g === k && hit(t))]).filter((g) => g[1].length);
      const n = groups.reduce((a, g) => a + g[1].length, 0);
      st.innerHTML = q ? `${n} kết quả cho “${esc(input.value.trim())}”` : grp ? `Đang xem nhóm ${esc((GROUPS.find((g) => g[0] === grp) || [])[1])} · <button type="button" class="dc-clear">Xem tất cả ${TOOLS.length}</button>` : `Tất cả ${TOOLS.length} dụng cụ · chạm một nhóm để lọc`;
      list.innerHTML = groups.length
        ? groups.map(([name, rows]) => `<section class="dc-sec"><h2>${esc(name)}</h2><div class="dc-grid">${rows.map((t) => `<a class="dc-card" href="#/dung-cu/${t.id}"><span class="dc-fig">${toolFig(t)}</span><span class="dc-body"><b>${esc(t.vi)}</b><small lang="en">${esc(t.en)}</small><span>${esc(t.use)}</span></span></a>`).join("")}</div></section>`).join("")
        : `<p class="ui-note" style="text-align:center">Không thấy dụng cụ khớp “${esc(input.value)}”.</p>`;
    };
    view.querySelector(".dc-wrap").addEventListener("click", (e) => {
      const b = e.target.closest("[data-dcg]");
      if (b) { grp = grp === b.dataset.dcg ? "" : b.dataset.dcg; input.value = ""; draw(); return; }
      if (e.target.closest(".dc-clear")) { grp = ""; draw(); }
    });
    input.addEventListener("input", draw);
    draw();
  }
  const li = (arr) => `<ul>${arr.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
  const part = (title, body, cls) => `<section class="dc-part${cls ? " " + cls : ""}"><h2>${title}</h2>${body}</section>`;
  function renderDetail(view, t) {
    document.title = t.vi + " · Dụng cụ nghề · wh indel";
    const gName = (GROUPS.find((g) => g[0] === t.g) || [])[1] || "";
    view.innerHTML = `<article class="dc-article fade">
      <p class="dc-crumb"><a href="#/dung-cu">Dụng cụ nghề</a> › ${esc(gName)}</p>
      <h1>${esc(t.vi)}</h1>
      <p class="dc-en" lang="en">${esc(t.en)}</p>
      <figure class="dc-photo">${toolFig(t)}${credit(t)}</figure>
      <p class="dc-lead">${esc(t.intro || t.use)}</p>
      <dl class="dc-facts"><div><dt>Công dụng</dt><dd>${esc(t.use)}</dd></div>${t.spec ? `<div><dt>Thông số nên chọn</dt><dd>${esc(t.spec)}</dd></div>` : ""}</dl>
      ${t.parts ? part("Cấu tạo chính", li(t.parts)) : ""}
      ${t.measure ? part("Đo nguội và đo nóng", `<div class="dc-two"><div class="dc-cold"><b>Đo nguội — đã cắt điện</b><p>${esc(t.measure[0])}</p></div><div class="dc-hot"><b>Đo nóng — có điện</b><p>${esc(t.measure[1])}</p></div></div>`) : ""}
      ${part("Cách dùng từng bước", `<ol class="dc-steps">${t.steps.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>`)}
      ${part("An toàn", `<div class="warn-box">${li(t.safety)}</div>`)}
      ${part("Lỗi hay gặp", li(t.mistakes))}
      ${part("Không dùng cho", li(t.notFor))}
      ${t.care ? part("Chọn mua và bảo quản", li(t.care)) : ""}
      ${part("Dụng cụ liên quan", `<div class="tr-row">${t.rel.map(byId).filter(Boolean).map((r) => `<a class="tr-chip" href="#/dung-cu/${r.id}">${esc(r.vi)}</a>`).join("")}</div>`)}
      ${part("Môn học liên quan", `<div class="tr-row">${t.subj.map(subjName).map((s) => `<a class="tr-chip" href="#/subject/${encodeURIComponent(s.sid)}">${esc(s.name)}</a>`).join("")}</div>`)}
      <p class="dc-back"><a class="ui-home-link" href="#/dung-cu">← Tất cả dụng cụ</a></p>
    </article>`;
  }
  function render(view, id, c) {
    ctx = c;
    const t = id && byId(id);
    if (id && !t) return renderList(view);
    return t ? renderDetail(view, t) : renderList(view);
  }
  window.DC = { render, tools: TOOLS, groups: GROUPS };
})();
