/* v338: Thời khóa biểu lớp, lấy từ trang công khai của trường.
   Tác vụ GitHub (tools/tkb/) đọc trang trường mỗi giờ, ghi JSON vào nhánh tkb-data; app tải tệp của lớp đang chọn.
   Mất mạng thì dùng bản đã lưu trên máy. Mỗi lần có bản mới, app so với bản cũ và báo buổi nào đổi. */
(function () {
  "use strict";
  const NGUON = "https://raw.githubusercontent.com/whindel/wh_indel/tkb-data/";
  const TRANG = "https://dncet.phanmemdaotao.edu.vn/thoi-khoa-bieu-tuan.html";
  const MAU = window.TKB_MAU || { index: null, lop: {} };
  const K = "whindel_tkb_", MACDINH = "DN126CD1";
  const THU = ["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ nhật"];
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const doc = (k, d) => { try { const v = JSON.parse(localStorage.getItem(K + k) || "null"); return v == null ? d : v; } catch (_) { return d; } };
  const ghi = (k, v) => { try { localStorage.setItem(K + k, JSON.stringify(v)); } catch (_) {} };
  const pad = (n) => String(n).padStart(2, "0");
  const nay = () => { const d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
  const ms = (s) => Date.parse(s + "T00:00:00Z");
  const cong = (s, n) => new Date(ms(s) + n * 864e5).toISOString().slice(0, 10);
  const cach = (a, b) => Math.round((ms(b) - ms(a)) / 864e5);
  const dm = (s) => s.slice(8) + "/" + s.slice(5, 7);
  const thu = (s) => (new Date(ms(s)).getUTCDay() + 6) % 7;
  const buoi = (t) => (t <= 6 ? "Sáng" : t <= 12 ? "Chiều" : "Tối");
  const luc = (x) => (x.gio ? x.gio.replace("-", " – ") : "Tiết " + x.t + (x.n > 1 ? "–" + (x.t + x.n - 1) : ""));
  const conLai = (d) => { const n = cach(nay(), d); return n === 0 ? "hôm nay" : n === 1 ? "ngày mai" : n > 1 ? "còn " + n + " ngày" : "đã qua"; };

  const st = { tuan: null, dang: false, loi: "", view: null, mo: new Set() };
  const lop = () => doc("lop", MACDINH);
  const muc = () => { const a = doc("index", null), b = MAU.index; return a && (!b || a.luc >= b.luc) ? a : b; };
  const mon = (l) => { const m = muc(); return m && m.lop.find((x) => x[0] === l); };
  const lay = (l) => { l = l || lop(); const a = doc("du_" + l, null), b = MAU.lop[l] || null; return a && (!b || (a.doi || "") >= (b.doi || "")) ? a : b; };
  /* Buổi có học thật trong ngày (bỏ buổi giáo viên báo nghỉ) */
  const hoc = (b) => b.tt !== "nghi";
  const ngay = (d, l) => { const x = lay(l); return x ? x.buoi.filter((b) => b.d === d && hoc(b)) : []; };

  /* ---------- So bản cũ và bản mới: chỉ xét từ hôm nay trở đi ---------- */
  function soSanh(cu, moi, tu) {
    if (!cu || !moi || cu.nien !== moi.nien || cu.hk !== moi.hk) return [];
    const ra = [], TT = { nghi: "báo nghỉ", bu: "dạy bù" };
    /* Hai buổi cùng giờ cùng môn (hai phòng) thì đánh số để không đè nhau */
    const bang = (ds) => { const M = new Map(); ds.filter((b) => b.d >= tu).forEach((b) => { const k = [b.d, b.t, b.m, b.thi || 0, b.nh || 0].join("|"); let i = 0; while (M.has(k + "#" + i)) i++; M.set(k + "#" + i, b); }); return M; };
    const A = bang(cu.buoi), B = bang(moi.buoi);
    B.forEach((b, key) => {
      const a = A.get(key);
      if (!a) return ra.push({ l: "them", b });
      const s = [];
      if ((a.tt || "") !== (b.tt || "")) s.push(["tình trạng", TT[a.tt] || "học bình thường", TT[b.tt] || "học bình thường"]);
      if ((a.p || "") !== (b.p || "")) s.push(["phòng", a.p || "chưa có", b.p || "chưa có"]);
      if (luc(a) !== luc(b)) s.push(["giờ", luc(a), luc(b)]);
      if ((a.gv || "") !== (b.gv || "")) s.push(["giáo viên", a.gv || "chưa có", b.gv || "chưa có"]);
      if ((a.ghi || "") !== (b.ghi || "")) s.push(["ghi chú", a.ghi || "không có", b.ghi || "không có"]);
      if (s.length) ra.push({ l: "sua", b, s });
    });
    A.forEach((b, key) => { if (!B.has(key)) ra.push({ l: "bo", b }); });
    return ra.sort((x, y) => (x.b.d + pad(x.b.t) < y.b.d + pad(y.b.t) ? -1 : 1));
  }

  /* ---------- Tải ---------- */
  async function json(ten) {
    const c = new AbortController(), h = setTimeout(() => c.abort(), 12000);
    try {
      const r = await fetch(NGUON + ten + "?t=" + Date.now(), { cache: "no-store", signal: c.signal });
      if (!r.ok) throw new Error("HTTP " + r.status);
      return await r.json();
    } finally { clearTimeout(h); }
  }
  async function tai(ep) {
    if (st.dang || (!ep && Date.now() - doc("thu", 0) < 15 * 6e4)) return;
    st.dang = true; st.loi = ""; veLai();
    const l = lop();
    try {
      const m = await json("index.json");
      if (!m || !Array.isArray(m.lop) || !m.luc) throw new Error("mục lục sai dạng");
      const e = m.lop.find((x) => x[0] === l);
      if (e) {
        const moi = await json(encodeURIComponent(e[4]) + ".json");
        if (!moi || moi.lop !== l || !Array.isArray(moi.buoi)) throw new Error("dữ liệu lớp sai dạng");
        const cu = lay(l);
        /* Bản trên mạng cũ hơn bản đang có (vd bản gắn sẵn mới hơn) thì giữ bản đang có, không báo "Bỏ" nhầm */
        if (!(cu && (cu.doi || "") > (moi.doi || "")) && JSON.stringify(cu) !== JSON.stringify(moi)) {
          const d = soSanh(cu, moi, nay());
          if (d.length) ghi("doi_" + l, d.concat(doc("doi_" + l, []).filter((x) => x.b.d >= nay() && !d.some((y) => y.b.d === x.b.d && y.b.t === x.b.t))).slice(0, 40));
          ghi("du_" + l, moi);
        }
      }
      ghi("index", m); ghi("thu", Date.now());
    } catch (e) {
      st.loi = navigator.onLine === false ? "Máy đang không có mạng." : "Chưa tải được bản mới.";
    }
    st.dang = false; veLai();
  }

  /* ---------- Vẽ ---------- */
  function lucDoc(s) {
    const d = new Date(s), g = pad(d.getHours()) + ":" + pad(d.getMinutes()), n = cach(d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()), nay());
    return g + (n === 0 ? " hôm nay" : n === 1 ? " hôm qua" : " ngày " + pad(d.getDate()) + "/" + pad(d.getMonth() + 1));
  }
  /* Mỗi môn một màu cố định theo thứ tự xuất hiện trong học kì (biến --tk-1…12 ở styles.css) */
  const mau = (x, m) => { const ds = [...new Set(x.buoi.map((b) => b.m))]; return `--m:var(--tk-${(Math.max(0, ds.indexOf(m)) % 12) + 1})`; };
  /* Mã phòng như N05-206A không bị ngắt giữa chừng */
  const phong = (b) => (b.p ? "Phòng " + esc(b.p.replace(/^P\.\s*/, "")).replace(/\S+-\S+/g, '<span class="tk-ma">$&</span>') : "");
  /* Thời lượng: trường ghi tiết thì đếm tiết, ghi giờ thì đổi ra tiếng */
  function baoLau(b) {
    const g = /^(\d+):(\d+)\D+(\d+):(\d+)/.exec(b.gio || ""); if (!g) return b.n + " tiết";
    const p = g[3] * 60 + +g[4] - g[1] * 60 - g[2], h = Math.floor(p / 60), d = p % 60; return [h ? h + " tiếng" : "", d ? d + " phút" : ""].filter(Boolean).join(" ") || b.n + " tiết";
  }
  /* Mỗi môn một dòng: tên và thời lượng. Buổi, phòng, giáo viên nằm trong phần mở ra khi bấm. */
  const the = (b, x) => { const k = [b.d, b.t, b.m, b.nh || 0].join("|"); return `<details class="tk-buoi${b.thi ? " is-thi" : ""}${hoc(b) ? "" : " is-nghi"}" style="${mau(x, b.m)}" data-k="${esc(k)}"${st.mo.has(k) ? " open" : ""}><summary><i aria-hidden="true"></i><span class="tk-ten"><b>${esc(b.m)}</b>${b.thi ? ' <span class="tk-nhan is-thi">Thi</span>' : ""}${hoc(b) ? "" : ' <span class="tk-nhan is-bo">Báo nghỉ</span>'}${b.tt === "bu" ? ' <span class="tk-nhan is-them">Dạy bù</span>' : ""}</span><span class="tk-lau">${baoLau(b)}</span></summary>
      <div class="tk-them"><p>${buoi(b.t)}, <span class="tk-ma">${esc(luc(b).toLowerCase())}</span></p>${b.p ? `<p>${phong(b)}</p>` : ""}${b.gv || b.nh ? `<p>${b.nh ? "Nhóm " + b.nh + (b.gv ? ", " : "") : ""}${esc(b.gv || "")}</p>` : ""}${b.ghi ? `<p>${esc(b.ghi)}</p>` : ""}</div></details>`; };
  function doiHtml(l) {
    const ds = doc("doi_" + l, []).filter((x) => x.b.d >= nay());
    if (!ds.length) return "";
    const dau = (b) => `${THU[thu(b.d)]} ${dm(b.d)}, ${buoi(b.t).toLowerCase()}: <b>${esc(b.m)}</b>`;
    return `<section class="tk-the tk-doi" aria-label="Lịch vừa thay đổi"><h2>Lịch vừa thay đổi</h2><ul>${ds.map((x) => `<li><span class="tk-nhan is-${x.l}">${{ them: "Thêm", bo: "Bỏ", sua: "Đổi" }[x.l]}</span><span>${dau(x.b)}${x.l === "them" ? `, ${esc(luc(x.b).toLowerCase())}${x.b.p ? ", phòng " + esc(x.b.p) : ""}` : ""}${x.s ? x.s.map((s) => `<br>${esc(s[0])}: ${esc(s[1])} → ${esc(s[2])}`).join("") : ""}</span></li>`).join("")}</ul><button type="button" class="hn-btn" data-tk="xem">Đã xem</button></section>`;
  }
  const NGAN = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
  const hinh = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  function thanhHtml(x, l) {
    const m = muc(), nhom = new Map(); if (m) m.lop.forEach((q) => nhom.set(q[2], (nhom.get(q[2]) || []).concat([q])));
    const i = x ? x.tuan.findIndex((q) => q[0] === st.tuan) : -1, t = nay(), ho = x && x.tuan.find((q) => q[1] <= t && t <= cong(q[1], 6));
    return `<div class="tk-thanh">
        <div class="tk-chonlop"><label class="tk-lop"><span class="sr-only">Lớp, khoa Điện – Điện lạnh</span><select data-tk="lop">${mon(l) ? "" : `<option value="${esc(l)}" selected>${esc(l)}</option>`}${[...nhom].map(([k, q]) => `<optgroup label="Khóa ${esc(k)}">${q.map((e) => `<option value="${esc(e[0])}"${e[0] === l ? " selected" : ""}>Lớp ${esc(e[1])}</option>`).join("")}</optgroup>`).join("")}</select></label>
          ${ho && ho[0] !== st.tuan ? '<button type="button" class="hn-btn" data-tk="nay">Tuần này</button>' : ""}
          <button type="button" class="lc-nav" data-tk="tai" aria-label="${st.dang ? "Đang tải lịch mới" : "Tải lại lịch từ mạng"}" title="Tải lại"${st.dang ? " disabled" : ""}>${hinh("M20 11a8 8 0 1 0-2.3 6.2M20 5v6h-6")}</button></div>
        ${i < 0 ? "" : `<div class="tk-chontuan"><button type="button" class="lc-nav" data-tk="lui" aria-label="Tuần trước"${i === 0 ? " disabled" : ""}>${hinh("m15 5-7 7 7 7")}</button>
          <label><span class="sr-only">Chọn tuần</span><select data-tk="tuan">${x.tuan.map((q) => `<option value="${q[0]}"${q[0] === st.tuan ? " selected" : ""}>Tuần ${q[0]}: ${dm(q[1])} – ${dm(cong(q[1], 6))}</option>`).join("")}</select></label>
          <button type="button" class="lc-nav" data-tk="toi" aria-label="Tuần sau"${i === x.tuan.length - 1 ? " disabled" : ""}>${hinh("m9 5 7 7-7 7")}</button></div>`}</div>`;
  }
  function tuanHtml(x) {
    const w = x.tuan.find((q) => q[0] === st.tuan), t = nay(), D = THU.map((_, j) => cong(w[1], j)), cua = D.map((d) => x.buoi.filter((b) => b.d === d));
    /* Chỉ dựng hàng cho buổi mà lớp này có học trong học kì */
    const ca = ["Sáng", "Chiều", "Tối"].filter((c) => x.buoi.some((b) => buoi(b.t) === c));
    const dai = `<div class="tk-dai" role="group" aria-label="Các ngày trong tuần">${D.map((d, j) => { const bs = cua[j], ruot = `<small>${NGAN[j]}</small><b>${+d.slice(8)}</b><span class="tk-cham">${bs.map((b) => `<i style="${mau(x, b.m)}"></i>`).join("")}</span>`; return bs.length ? `<button type="button" data-tk="ngay" data-d="${d}" class="${d === t ? "is-nay" : ""}" aria-label="${THU[j]} ${dm(d)}, ${bs.length} buổi">${ruot}</button>` : `<span class="tk-ngaytrong${d === t ? " is-nay" : ""}">${ruot}</span>`; }).join("")}</div>`;
    const cot = D.map((d, j) => {
      const bs = cua[j];
      return `<section class="tk-ngay${d === t ? " is-nay" : ""}${bs.length ? "" : " is-nghi"}" id="tk-${d}" tabindex="-1" aria-label="${THU[j]} ${dm(d)}"><h3 style="--c:${j + 2}"><span class="tk-thu">${NGAN[j]}</span><b>${dm(d)}</b>${d === t ? "<small>hôm nay</small>" : ""}</h3><div class="tk-cacbuoi">
        ${ca.map((c, r) => { const q = bs.filter((b) => buoi(b.t) === c); return `<div class="tk-ca${q.length ? "" : " is-trong"}" style="--c:${j + 2};--r:${r + 2}">${q.map((b) => the(b, x)).join("")}</div>`; }).join("")}</div></section>`;
    }).join("");
    return `${dai}<div class="tk-tuan" style="--cot:${cua.map((q) => (q.length ? "minmax(0, 2.1fr)" : "minmax(0, 1fr)")).join(" ")}">${ca.map((c, r) => `<span class="tk-hang" style="--r:${r + 2}" aria-hidden="true">${c}</span>`).join("")}${cot}</div>${cua.some((q) => q.length) ? "" : '<p class="tk-nho">Tuần này lớp không có lịch.</p>'}`;
  }
  function thiHtml(x) {
    const ds = x.buoi.filter((b) => b.thi && hoc(b) && b.d >= nay());
    return ds.length ? `<section class="tk-the"><h2>Lịch thi</h2><ul class="tk-thi">${ds.map((b) => { const n = cach(nay(), b.d); return `<li style="${mau(x, b.m)}"><p class="tk-dem">${n ? `<b>${n}</b> ngày nữa` : "<b>Thi</b> hôm nay"}</p><div><b>${esc(b.m)}</b><p>${THU[thu(b.d)]}, ${dm(b.d)}/${b.d.slice(0, 4)}</p><p>${buoi(b.t)}, ${esc(luc(b).toLowerCase())}${b.p ? ", " + phong(b).replace("Phòng", "phòng") : ""}</p></div></li>`; }).join("")}</ul></section>` : "";
  }
  function monHtml(x) {
    const M = new Map(), t = nay();
    x.buoi.filter(hoc).forEach((b) => { const o = M.get(b.m) || { xong: 0, con: 0, cuoi: "", thi: "" }; if (b.thi) o.thi = b.d; else { if (b.d < t) o.xong++; else o.con++; o.cuoi = b.d; } M.set(b.m, o); });
    return `<section class="tk-the"><h2>Số buổi từng môn</h2><div class="tk-cuon"><table class="tk-mon"><thead><tr><th scope="col">Môn</th><th scope="col">Đã qua</th><th scope="col">Còn lại</th><th scope="col">Buổi cuối</th><th scope="col">Thi</th></tr></thead><tbody>${[...M].map(([m, o]) => `<tr><th scope="row"><i style="${mau(x, m)}"></i>${esc(m)}</th><td>${o.xong}</td><td>${o.con}</td><td>${o.cuoi ? dm(o.cuoi) : ""}</td><td>${o.thi ? dm(o.thi) : "chưa có"}</td></tr>`).join("")}</tbody></table></div>
      ${Object.entries(x.chuaHk || { [x.hk]: x.chua || [] }).filter(([, q]) => q.length).map(([k, q]) => `<p class="tk-nho">Học kì ${esc(k)}, trường chưa xếp lịch: ${esc(q.join(", "))}.</p>`).join("")}</section>`;
  }
  function ve() {
    const v = st.view; if (!v) return;
    const l = lop(), x = lay(l), m = muc(), cu = m && Date.now() - Date.parse(m.luc) > 26 * 36e5;
    document.title = "Thời khóa biểu " + l;
    if (x && x.tuan.length && !x.tuan.some((w) => w[0] === st.tuan)) { const t = nay(); st.tuan = (x.tuan.find((w) => t <= cong(w[1], 6)) || x.tuan[x.tuan.length - 1])[0]; }
    const phu = x ? `Lớp ${x.ten || l}, học kì ${x.hk}, niên học ${x.nien}` : "Chọn lớp để xem lịch học", co = x && x.tuan.length;
    /* Banner chỉ dựng một lần: app.js gắn ảnh và cỡ gọn cho nó sau khi trang mở */
    if (!v.querySelector(".tk")) v.innerHTML = '<section class="hero compact fade"><div class="hero-body"><div class="hero-main"><p class="eyebrow">Hôm nay</p><h1>Thời khóa biểu</h1><p class="sub"></p></div></div></section><div class="tk"></div>';
    v.querySelector(".hero .sub").textContent = phu;
    v.querySelector(".tk").innerHTML = `${doiHtml(l)}
        <section class="tk-the tk-chinh" aria-label="Lịch tuần">${thanhHtml(co ? x : null, l)}
          ${co ? tuanHtml(x) : `<p class="tk-nho">${st.dang ? "Đang tải lịch của lớp " + esc(l) + "…" : "Chưa có dữ liệu của lớp " + esc(l) + " trên máy này. Bấm nút tải lại khi có mạng, hoặc mở trang trường."}</p>`}
          <p class="tk-luc${cu ? " is-cu" : ""}" role="status">${st.loi ? esc(st.loi) + " " : ""}${m ? `Đọc từ trang trường lúc ${lucDoc(m.luc)}.` : ""}${cu ? " Đã lâu chưa cập nhật, hãy đối chiếu với trang trường." : ""} <a href="${TRANG}" target="_blank" rel="noopener">Mở trang trường</a></p></section>
        ${co ? `<div class="tk-doc">${thiHtml(x)}${monHtml(x)}</div>` : ""}`;
  }
  /* Bản mới về lúc đang mở trang: vẽ lại mà không làm mất ô đang chọn */
  function veLai() {
    if (st.view && st.view.isConnected && st.view.querySelector(".tk")) {
      const a = document.activeElement, k = a && a.dataset ? a.dataset.tk : "";
      ve();
      const n = k && st.view.querySelector(`[data-tk="${k}"]`); if (n) n.focus({ preventScroll: true });
    }
    const h = document.getElementById("tkbHome"), cu = theNha; if (h && homeCard() !== cu) h.outerHTML = theNha;
  }
  function doiTuan(n) { const x = lay(), i = x.tuan.findIndex((w) => w[0] === st.tuan) + n; if (x.tuan[i]) { st.tuan = x.tuan[i][0]; veLai(); } }
  function bam(e) {
    const b = e.target.closest("button[data-tk]"); if (!b || !st.view.querySelector(".tk")) return;
    const k = b.dataset.tk;
    if (k === "lui") doiTuan(-1); else if (k === "toi") doiTuan(1); else if (k === "nay") { st.tuan = null; veLai(); }
    else if (k === "ngay") { const o = document.getElementById("tk-" + b.dataset.d); if (o) { o.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); o.focus({ preventScroll: true }); } }
    else if (k === "tai") tai(true); else if (k === "xem") { ghi("doi_" + lop(), []); veLai(); }
  }
  function doiO(e) {
    const s = e.target; if (!s.dataset || !st.view.querySelector(".tk")) return;
    if (s.dataset.tk === "tuan") { st.tuan = +s.value; veLai(); }
    if (s.dataset.tk === "lop") { ghi("lop", s.value); st.tuan = null; veLai(); tai(true); }
  }
  function render(v) {
    st.view = v; st.tuan = null; v.innerHTML = "";
    if (!v.dataset.tkb) { v.dataset.tkb = "1"; v.addEventListener("click", bam); v.addEventListener("change", doiO); }
    ve(); tai(false);
  }

  /* Thẻ ở trang chủ: buổi hôm nay, không có thì buổi gần nhất */
  let theNha = "";
  const homeCard = () => (theNha = veNha());
  function veNha() {
    const x = lay(), l = lop(), t = nay();
    const boc = (a, b, c) => `<a class="today-cal tk-home" id="tkbHome" href="#/thoi-khoa-bieu"><span class="tc-date" aria-hidden="true"><small>Tuần</small><b>${a}</b></span><span class="tc-body"><b>${b}</b>${c}</span><span class="hub-chev" aria-hidden="true">›</span></a>`;
    if (!x || !x.tuan.length) return boc("–", "Thời khóa biểu", "<small>Chọn lớp để xem lịch học, lịch thi</small>");
    const w = x.tuan.find((q) => q[1] <= t && t <= cong(q[1], 6)), sau = x.buoi.find((b) => b.d >= t && hoc(b)), d = sau && sau.d, bs = d ? ngay(d) : [];
    const doi = doc("doi_" + l, []).filter((q) => q.b.d >= t).length, thi = x.buoi.find((b) => b.thi && hoc(b) && b.d >= t);
    return boc(w ? w[0] : "–", d === t ? "Lịch học hôm nay" : d ? `Buổi học tới: ${THU[thu(d)]} ${dm(d)}` : "Thời khóa biểu",
      `<small>Lớp ${esc(l)}${thi ? `, thi ${esc([...new Set(x.buoi.filter((b) => b.thi && hoc(b) && b.d === thi.d).map((b) => b.m))].join(" và "))} ${conLai(thi.d)}` : ""}</small>${bs.map((b) => `<span class="tc-line"><b>${buoi(b.t)}:</b> ${b.thi ? "Thi " : ""}${esc(b.m)}${b.nh ? " (nhóm " + b.nh + ")" : ""}${b.p ? ", phòng " + esc(b.p) : ""}</span>`).join("")}${doi ? `<span class="tc-line tk-codoi">Có ${doi} thay đổi, bấm để xem</span>` : ""}`);
  }
  /* Cho trang Lịch: khối lịch học của một ngày */
  function dayHtml(d) {
    const bs = ngay(d); if (!bs.length) return "";
    return `<h3 class="ld-h3">Lịch học lớp ${esc(lop())} (${bs.length})</h3><div class="tk-trongngay">${bs.map((b) => the(b, lay())).join("")}</div>`;
  }

  window.TKB = { render, homeCard, dayHtml, ngay, _so: soSanh };
  /* Nhớ dòng đang mở để lúc lịch mới về vẽ lại không tự đóng */
  document.addEventListener("toggle", (e) => { const k = e.target.dataset && e.target.classList.contains("tk-buoi") && e.target.dataset.k; if (k) st.mo[e.target.open ? "add" : "delete"](k); }, true);
  setTimeout(() => tai(false), 1500);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) tai(false); });
})();
