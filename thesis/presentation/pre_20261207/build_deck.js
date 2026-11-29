// プレ報告会（2026-12-07）のスライドを PowerPoint で作る。
//
//   NODE_PATH=<pptxgenjs のある node_modules> PPTX_SKILL_DIR=<pptx スキルの場所> node presentation/pre_20261207/build_deck.js
//   （thesis/ で実行）
//
// 入力: presentation/pre_20261207/deck_data.json（export_deck_data.py が書き出す）
// 出力: presentation/pre_20261207/pre_report_20261207.pptx
//
// 体裁の決まり（2026-11-23）
//   背景は白、書体は Meiryo UI。文字は原則黒。色は黒・青・橙の3色だけで、灰色は黒の濃淡として注などに使う。
//   青＝主色（スポット回収と各スライドの要点）、灰色＝比較の相手（燃料費入札）、橙＝差し色（逆向き・負担増などの注意だけ）。
//   色を付ける文字は太字にし、白黒で印刷しても分かるようにする。
//   図形は角の丸くない四角と細い線だけにし、番号は普通の番号付きの箇条書きにする。
//   文字の大きさ：タイトル28pt、本文18〜20pt、補足の説明16pt、図の中14〜16pt、注12pt。
const fs = require("fs");
const path = require("path");
const pptxgen = require("pptxgenjs");

const HERE = __dirname;
const SKILL = process.env.PPTX_SKILL_DIR;
const D = JSON.parse(fs.readFileSync(path.join(HERE, "deck_data.json"), "utf8"));
const OUT = path.join(HERE, "pre_report_20261207.pptx");

// ---------------------------------------------------------------- 色と書体
const FONT = "Meiryo UI";
const THEME = {
  name: "プレ報告会",
  headFontFace: FONT,
  bodyFontFace: FONT,
  colors: {
    dk1: "1A1A1A", lt1: "FFFFFF", dk2: "595959", lt2: "F2F2F2",
    accent1: "1F6FD1", accent2: "E8641E", accent3: "8C8C8C", accent4: "BFBFBF",
    accent5: "D9D9D9", accent6: "404040", hlink: "1F6FD1", folHlink: "595959",
  },
};
const HEX = { ink: "1A1A1A", muted: "595959", blue: "1F6FD1", orange: "E8641E", fuel: "8C8C8C", ref: "BFBFBF", line: "A6A6A6", grid: "D9D9D9", band: "EDEDED", head: "F2F2F2" };
// 文字の大きさ（pt）
const FS = { title: 28, kicker: 14, lead: 20, body: 18, sub: 16, chart: 14, label: 16, note: 12 };

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in
pres.theme = { headFontFace: FONT, bodyFontFace: FONT };
pres.title = "北海道における系統用蓄電池の普及均衡点（修士論文プレ報告会）";
pres.author = "松葉 大希";
const C = pres.SchemeColor;

// ---------------------------------------------------------------- 枠
const W = 13.333, ML = 0.6, CW = W - 2 * ML; // 本文の幅 12.133
const TOP = 1.4; // 本文の上端
const BOT = 6.8; // 本文の下端

pres.defineSlideMaster({
  title: "表紙",
  background: { color: "FFFFFF" },
  objects: [
    { placeholder: { options: { name: "date", type: "body", x: 0.9, y: 0.75, w: 11.5, h: 0.4, fontSize: 16, color: C.text2, margin: 0, valign: "top", align: "left" }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: 0.9, y: 1.25, w: 11.5, h: 0.8, fontSize: 36, bold: true, color: C.text1, margin: 0, valign: "top", align: "left" }, text: "" } },
    { placeholder: { options: { name: "subtitle", type: "body", x: 0.9, y: 2.15, w: 11.5, h: 0.5, fontSize: 22, color: C.text1, margin: 0, valign: "top", align: "left" }, text: "" } },
    { placeholder: { options: { name: "meta", type: "body", x: 6.4, y: 5.45, w: 6.33, h: 1.05, fontSize: 16, color: C.text2, margin: 0, valign: "top", align: "right" }, text: "" } },
  ],
});
for (const name of ["本文", "補足"]) {
  pres.defineSlideMaster({
    title: name,
    background: { color: "FFFFFF" },
    margin: [0.35, 0.6, 0.6, 0.6],
    objects: [
      { placeholder: { options: { name: "kicker", type: "body", x: ML, y: 0.3, w: 9, h: 0.3, fontSize: FS.kicker, color: C.text2, margin: 0, valign: "top", align: "left" }, text: "" } },
      { placeholder: { options: { name: "title", type: "title", x: ML, y: 0.6, w: CW, h: 0.55, fontSize: FS.title, bold: true, color: C.text1, margin: 0, valign: "top", align: "left" }, text: "" } },
      { placeholder: { options: { name: "source", type: "body", x: ML, y: 7.02, w: 11.0, h: 0.28, fontSize: FS.note, color: C.text2, margin: 0, valign: "top", align: "left" }, text: "" } },
    ],
    slideNumber: { x: 12.13, y: 7.02, w: 0.6, h: 0.28, fontSize: FS.note, color: HEX.muted, align: "right", fontFace: FONT },
  });
}

// ---------------------------------------------------------------- 文字の部品
const JA = "ja-JP";
// 1つの文字列か、[文字, 書式] の並び。書式の b は青の太字、o は橙の太字、k は黒の太字、g は灰色
function runs(parts, base = {}) {
  if (typeof parts === "string") parts = [parts];
  return parts.map((p) => {
    if (typeof p === "string") return { text: p, options: { lang: JA, ...base } };
    const [t, s, extra] = p;
    const o = { lang: JA, ...base };
    if (s === "b") Object.assign(o, { bold: true, color: C.accent1 });
    if (s === "o") Object.assign(o, { bold: true, color: C.accent2 });
    if (s === "k") Object.assign(o, { bold: true, color: C.text1 });
    if (s === "g") Object.assign(o, { color: C.text2 });
    if (s === "br") o.breakLine = true;
    return { text: t, options: { ...o, ...(extra || {}) } };
  });
}
function text(slide, parts, o) {
  slide.addText(runs(parts), { isTextBox: true, margin: 0, fontSize: FS.body, color: C.text1, valign: "top", lang: JA, ...o });
}
// 段落の並び（各段落は parts）。段落の間を paraSpaceAfter で空ける
function paras(slide, list, o, space = 8) {
  const all = [];
  list.forEach((parts, i) => {
    const rs = runs(parts);
    rs[0].options.paraSpaceAfter = space;
    rs[rs.length - 1].options.breakLine = i < list.length - 1;
    all.push(...rs);
  });
  slide.addText(all, { isTextBox: true, margin: 0, fontSize: FS.body, color: C.text1, valign: "top", lang: JA, ...o });
}
// 箇条書き。項目は parts、{ sub: parts }（1段下げ）、{ num: parts }（番号付き）
function bullets(slide, list, o, space = 6) {
  const all = [];
  list.forEach((item, i) => {
    let parts = item, kind = "dot";
    if (item && !Array.isArray(item) && typeof item === "object") {
      if (item.sub) { parts = item.sub; kind = "sub"; }
      if (item.num) { parts = item.num; kind = "num"; }
    }
    const rs = runs(parts, kind === "sub" ? { fontSize: o.subSize || FS.sub } : {});
    if (kind === "num") rs[0].options.bullet = { type: "number", indent: 24 };
    else if (kind === "sub") { rs[0].options.bullet = { indent: 16 }; rs[0].options.indentLevel = 1; }
    else rs[0].options.bullet = { indent: 16 };
    rs[0].options.paraSpaceAfter = space;
    rs[rs.length - 1].options.breakLine = i < list.length - 1;
    all.push(...rs);
  });
  const opts = { isTextBox: true, margin: 0, fontSize: FS.body, color: C.text1, valign: "top", lang: JA, ...o };
  delete opts.subSize;
  slide.addText(all, opts);
}
// 角の丸くない四角（細い線、塗りなし）
function box(slide, x, y, w, h, name, fill) {
  slide.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: fill || "FFFFFF" }, line: { color: HEX.line, width: 1 }, objectName: name });
}
function arrow(slide, x, y, w, h, name) {
  slide.addShape(pres.shapes.RIGHT_ARROW, { x, y, w, h, fill: { color: HEX.ref }, line: { color: HEX.ref, width: 0.5 }, objectName: name });
}
function swatch(slide, x, y, color, label, w = 2.0) {
  slide.addShape(pres.shapes.RECTANGLE, { x, y: y + 0.1, w: 0.34, h: 0.09, fill: { color }, line: { color, width: 0.5 } });
  slide.addText(runs(label), { isTextBox: true, x: x + 0.44, y, w, h: 0.3, margin: 0, fontSize: FS.label, color: C.text1, valign: "middle", lang: JA });
}
function head(slide, kicker, title, source) {
  slide.addText(runs(kicker), { placeholder: "kicker" });
  slide.addText(runs(title), { placeholder: "title" });
  if (source) slide.addText(runs(source), { placeholder: "source" });
}
function newSlide(master, section) {
  return pres.addSlide({ masterName: master, sectionTitle: section });
}

// ---------------------------------------------------------------- 図と表の共通の書式
const AXIS = {
  catAxisLabelColor: HEX.muted, valAxisLabelColor: HEX.muted,
  catAxisLabelFontSize: FS.chart, valAxisLabelFontSize: FS.chart,
  catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt",
  catAxisLineShow: true, catAxisLineColor: "BFBFBF", valAxisLineShow: false,
  catAxisMajorTickMark: "none", valAxisMajorTickMark: "none",
  valGridLine: { color: HEX.grid, size: 1 }, catGridLine: { style: "none" },
  showLegend: false, showTitle: false, lang: JA,
};
const TBL = { fontSize: FS.sub, color: C.text1, border: { type: "solid", pt: 0.75, color: HEX.grid }, valign: "middle", margin: [3, 6, 3, 6], lang: JA };
const R = { align: "right" };
// 表のセル。文字列か parts（色や太字を混ぜるとき）
function cellRuns(t) { return typeof t === "string" ? t : runs(t); }
const th = (t, o = {}) => ({ text: cellRuns(t), options: { bold: true, fill: { color: HEX.head }, lang: JA, ...o } });
const td = (t, o = {}) => ({ text: cellRuns(t), options: { lang: JA, ...o } });
// 図の中の点の位置（インチ）。frame は図の枠、layout は描画域の比率
function plotBox(fr, lay) {
  return { L: fr.x + lay.x * fr.w, T: fr.y + lay.y * fr.h, W: lay.w * fr.w, H: lay.h * fr.h };
}
function label(slide, s, x, y, w, o = {}) {
  slide.addText(runs(s), { isTextBox: true, x, y, w, h: 0.3, margin: 0, fontSize: FS.label, color: C.text1, valign: "middle", lang: JA, ...o });
}

// =================================================================== 本編
pres.addSection({ title: "本編" });

// ---------------------------------------------------------------- 表紙（目次つき）
const TOC = ["本日の発表の概要", "電力の仕組みと研究の背景", "先行研究と本研究の目的", "分析モデルとデータ", "分析結果（導入量・電源構成・負担）", "頑健性と限界", "まとめ"];
{
  const s = newSlide("表紙", "本編");
  s.addText(runs("修士論文プレ報告会　2026年12月7日"), { placeholder: "date" });
  s.addText(runs("北海道における系統用蓄電池の普及均衡点"), { placeholder: "title" });
  s.addText(runs(["火力発電の収入不足の", ["回収方法", "b"], "は、蓄電池の導入量をどう変えるか"]), { placeholder: "subtitle" });
  text(s, [["目次", "k"]], { x: 0.9, y: 3.25, w: 5, h: 0.32, fontSize: FS.sub });
  bullets(s, TOC.map((t) => ({ num: [t] })), { x: 0.9, y: 3.65, w: 6.2, h: 2.6, fontSize: FS.sub }, 2);
  s.addText(runs(["一橋大学大学院 経営管理研究科", ["", "br"], "金融戦略・経営財務プログラム", ["", "br"], "松葉 大希　　指導教員：大橋 和彦 教授"]), { placeholder: "meta" });
  s.addNotes("（約15秒）松葉です。北海道の系統用蓄電池が、補助金なしでどこまで普及するかを分析しました。目次のとおり、概要を先にお示ししたうえで、仕組み、方法、結果の順に説明します。");
}

// 左に見出しの四角、右に箇条書きを並べる（概要とまとめで使う）
function rowsSlide(s, rows, y0, gap = 0.1) {
  let y = y0;
  rows.forEach(([lab, items, h]) => {
    s.addShape(pres.shapes.RECTANGLE, { x: ML, y, w: 2.2, h, fill: { color: HEX.head }, line: { color: HEX.head, width: 0.5 }, objectName: lab });
    text(s, [[lab, "k"]], { x: ML + 0.1, y, w: 2.0, h, fontSize: FS.sub, valign: "middle", align: "center" });
    bullets(s, items, { x: ML + 2.45, y, w: CW - 2.45, h, fontSize: FS.sub, valign: "middle" }, 4);
    y += h + gap;
  });
  return y;
}

// ---------------------------------------------------------------- 1 本日の発表の概要
{
  const s = newSlide("本文", "本編");
  head(s, "1　本日の発表の概要", "火力の収入不足の回収方法で、蓄電池の普及均衡点は約1.5倍変わる");
  rowsSlide(s, [
    ["研究の背景・目的", [
      ["再エネの拡大で、火力発電の収入不足（固定費の不足＋運転損失）が膨らむ。現行の制度では、市場の外の契約などで補っている"],
      [["リサーチクエスチョン：", "k"], "火力の収入不足の回収方法によって、北海道の系統用蓄電池の普及均衡点はどれだけ、なぜ変わるか"],
    ], 1.15],
    ["分析モデル・データ", [
      ["火力の燃料費の順と本州との連系線から1時間ごとの価格を求め、蓄電池の量ごとに解き直して普及均衡点を求める（北海道、2026〜40年度）"],
      ["比べる回収方法：", ["スポット回収", "b"], "（収入不足をスポット価格への上乗せで回収）と、燃料費入札（現行の規則と同じ）"],
    ], 1.15],
    ["結果・考察", [
      ["2040年度の普及均衡点は、スポット回収で", ["202万kW", "b"], "、燃料費入札で133万kW（約1.5倍）。差の源は火力の運転損失"],
      ["風力と原子力が増えると、スポット回収では導入量が増え、燃料費入札では", ["減る", "o"]],
      ["スポット回収は需要家の負担も増やす。火力と蓄電池に別々に支払う方が、同じ導入量を小さい負担で実現できる"],
    ], 1.5],
    ["本研究の成果", [
      ["火力の収入不足の回収方法を蓄電池の参入の均衡に組み込み、再エネや原子力の影響の向きまで変わりうることを示した"],
      ["火力の費用をどこで支払うかという制度の設計が、蓄電池の投資を導く価格のシグナルを左右する"],
    ], 1.1],
  ], TOP + 0.05);
  s.addNotes(`（約50秒）
本日の発表の概要です。再エネが増えると、火力発電は固定費を賄えなくなり、止められない号機は運転損失も出します。本研究は、この火力の収入不足をどこで回収するかによって、北海道の系統用蓄電池の普及均衡点がどれだけ、なぜ変わるかを分析しました。
結論を先に申し上げると、2040年度の普及均衡点はスポット回収で202万kW、燃料費入札で133万kWと約1.5倍違い、風力と原子力の影響は向きまで逆になります。また、スポット回収は需要家の負担も増やします。`);
}

// ---------------------------------------------------------------- 1 電力の仕組み（需給と価格）
{
  const s = newSlide("本文", "本編");
  const Dy = D.day;
  head(s, "2　電力の仕組みと研究の背景", "発電は需要と常に一致し、価格は最後に動かす電源で決まる",
    "注）2025年5月13日（火）の北海道エリアの実績。水力などは地熱・バイオマスを含む。出所）北海道電力ネットワーク、JEPX");
  const labels = Dy.hours.map((h) => (h % 6 === 0 ? `${h}` : ""));
  const COL = { hydro: "BFBFBF", wind: "8C8C8C", solar: "F4A46A", thermal: "404040", link: "E3E3E3" };
  // 凡例
  const lg = [["水力など", COL.hydro], ["風力", COL.wind], ["太陽光", COL.solar], ["火力", COL.thermal], ["揚水・本州との連系", COL.link]];
  let lx = ML;
  lg.forEach(([t, c]) => {
    s.addShape(pres.shapes.RECTANGLE, { x: lx, y: TOP + 0.06, w: 0.22, h: 0.2, fill: { color: c }, line: { color: c, width: 0.5 } });
    text(s, t, { x: lx + 0.28, y: TOP, w: 2.2, h: 0.3, fontSize: FS.chart, valign: "middle" });
    lx += 0.28 + 0.2 + t.length * 0.2;
  });
  s.addShape(pres.shapes.LINE, { x: lx, y: TOP + 0.16, w: 0.35, h: 0, line: { color: HEX.ink, width: 2.5 } });
  text(s, [["需要", "k"]], { x: lx + 0.42, y: TOP, w: 0.8, h: 0.3, fontSize: FS.chart, valign: "middle" });
  // 上：発電の積み上げ（棒）と需要（線）
  const fr1 = { x: ML, y: TOP + 0.35, w: 7.6, h: 3.25 };
  const lay = { x: 0.085, y: 0.12, w: 0.86, h: 0.76 };
  s.addChart([
    { type: pres.charts.BAR, data: [
      { name: "水力など", labels, values: Dy.hydro_etc }, { name: "風力", labels, values: Dy.wind },
      { name: "太陽光", labels, values: Dy.solar }, { name: "火力", labels, values: Dy.thermal },
      { name: "揚水・本州との連系", labels, values: Dy.pump_link }],
      options: { barDir: "col", barGrouping: "stacked", barGapWidthPct: 15, chartColors: [COL.hydro, COL.wind, COL.solar, COL.thermal, COL.link] } },
    { type: pres.charts.LINE, data: [{ name: "需要", labels, values: Dy.demand }],
      options: { chartColors: [HEX.ink], lineSize: 3, lineDataSymbol: "none" } },
  ], { ...fr1, ...AXIS, layout: lay, valAxisMinVal: -100, valAxisMaxVal: 400, valAxisMajorUnit: 100, catAxisLabelFrequency: 1,
    altText: "2025年5月13日の北海道の1時間ごとの発電。昼は太陽光が増えて火力が下がり、夕方は火力が増える。発電の合計は需要と一致する" });
  label(s, "（万kW）", fr1.x, fr1.y - 0.02, 1.5, { fontSize: FS.chart, color: C.text2 });
  label(s, "（時）", fr1.x + (lay.x + lay.w) * fr1.w + 0.02, fr1.y + (lay.y + lay.h) * fr1.h + 0.02, 0.6, { fontSize: FS.chart, color: C.text2 });
  // 下：価格
  const fr2 = { x: ML, y: TOP + 3.65, w: 7.6, h: 1.75 };
  s.addChart(pres.charts.LINE, [{ name: "北海道の価格", labels, values: Dy.price }], {
    ...fr2, ...AXIS, layout: { x: lay.x, y: 0.2, w: lay.w, h: 0.58 }, chartColors: [HEX.ink], lineSize: 2.5, lineDataSymbol: "circle", lineDataSymbolSize: 5,
    valAxisMinVal: 0, valAxisMaxVal: 20, valAxisMajorUnit: 10, catAxisLabelFrequency: 1,
    altText: "同じ日のスポット価格。8〜14時は下限の0.01円、17時は約16円" });
  label(s, "スポット価格（円/kWh）", fr2.x, fr2.y - 0.04, 3, { fontSize: FS.chart, color: C.text2 });
  label(s, "（時）", fr2.x + (lay.x + lay.w) * fr2.w + 0.02, fr2.y + 0.78 * fr2.h + 0.02, 0.6, { fontSize: FS.chart, color: C.text2 });
  // 右の説明
  const tx = fr1.x + fr1.w + 0.3, tw = W - ML - tx;
  bullets(s, [
    [["同時同量　", "k"], "各時間の発電の合計は需要と一致する。余る電気は揚水でくみ上げたり、本州へ送ったりする（0より下）"],
    [["発電の順番　", "k"], "燃料費のかからない再エネと水力を先に使い、足りない分を燃料費の安い火力から順に動かす"],
    [["火力　", "k"], "昼は太陽光に押されて約50万kWまで下がるが、止められない号機は運転を続ける。夕方は約200万kWまで増える"],
    [["価格　", "k"], "需要を満たすのに最後に必要な電源の燃料費の近くで決まる。電気が余る8〜14時は下限の0.01円、火力が増える夕方は約16円"],
    ["この1日の価格差が、蓄電池の収益（", ["値差収益", "b"], "）の源になる"],
  ], { x: tx, y: TOP + 0.05, w: tw, h: 5.35, fontSize: FS.sub }, 10);
  s.addNotes(`（約70秒）
まず、電気の流れと価格の決まり方です。上の図は、2025年5月13日の北海道の1時間ごとの発電で、黒い線が需要です。各時間の発電の合計は需要と常に一致します。これを同時同量と呼びます。
燃料費のかからない再エネと水力を先に使い、足りない分を火力で埋めます。昼は太陽光が増え、火力は約50万kWまで下がりますが、止められない号機は運転を続けます。それでも余る電気は、揚水でくみ上げたり本州へ送ったりします。
下の図は価格です。価格は、需要を満たすのに最後に必要な電源の燃料費の近くで決まります。電気が余る8時から14時は下限の0.01円、太陽光が減って火力が増える夕方は約16円です。この1日の価格差が、蓄電池の収益の源になります。`);
}

// ---------------------------------------------------------------- 2 電力の仕組み（3つの価値）
{
  const s = newSlide("本文", "本編");
  head(s, "2　電力の仕組みと研究の背景", "電気の価値は3つに分かれ、別々の市場で取引される",
    "注）北海道の容量価格は2029年度分。出所）OCCTO、JEPX、資源エネルギー庁の資料をもとに筆者作成");
  const B = (t) => [[t, "b"]];
  const c3 = (CW - 1.9) / 3;
  s.addTable([
    [th(""), th("kWh（電力量）"), th("kW（供給力）"), th("ΔkW（調整力）")],
    [th("何の価値か"), td("発電した電気の量"), td("需要が最も多い時間にも発電できる能力"), td("需給のずれ（予測の外れなど）を短い時間で埋める能力")],
    [th("取引の場"), td("スポット市場（JEPX）。前日に30分ごとの価格が決まる"), td("容量市場（OCCTO）。4年後の1年分を入札で確保"), td("需給調整市場。送配電事業者が調達し、同時同量を保つ")],
    [th("価格の決まり方"), td("最も燃料費の高い電源の燃料費の近く。再エネが余ると0.01円/kWh"), td("1kWあたり年間の定額。北海道は14,972円/kW"), td("待機の対価と、調整した電力量の対価")],
    [th("収入の得方"), td("火力は価格と燃料費の差（粗利）。蓄電池は充電と放電の価格差"), td("容量価格 × 供給力。蓄電池は調整係数0.861を掛ける"), td("調整力の対価")],
    [th("本研究での扱い"), td(B("値差収益：1時間ごとに計算")), td(B("容量収入：容量価格を外から与える")), td([["含めない", "k"], "（裁定で値差収益に近づくため）"])],
  ], { x: ML, y: TOP + 0.05, w: CW, colW: [1.9, c3, c3, c3], ...TBL, fontSize: FS.sub, rowH: 0.62 });
  s.addNotes(`（約40秒）
電気の価値は3つに分かれ、別々の市場で取引されます。kWh、つまり電気の量はスポット市場で、前日に30分ごとの価格が決まります。kW、つまり需要が最も多い時間にも発電できる能力は容量市場で、1kWあたり年間の定額が支払われます。ΔkW、つまりずれを埋める能力は需給調整市場で取引されます。
本研究の蓄電池の収入は、スポット市場の値差収益と、容量市場の容量収入の2つです。需給調整市場の収入は含めていません。`);
}

// ---------------------------------------------------------------- 2 背景
{
  const s = newSlide("本文", "本編");
  head(s, "2　電力の仕組みと研究の背景", "再エネが増えると、火力発電は収入不足になる",
    "出所）北海道電力ネットワーク、OCCTO、第7次エネルギー基本計画。時間数は筆者の計算（基準シナリオ）");
  s.addTable([
    [th("北海道の変化"), th("足元", R), th("2040年度", R)],
    [td("需要"), td("30.4TWh（2026年度）", R), td("41.0TWh", R)],
    [td("太陽光・風力の設備"), td("380万kW（2025年度末）", R), td("1,313万kW", R)],
    [td("価格が下限（0.01円/kWh）になる時間"), td("335時間/年（2026年度）", R), td("2,897時間/年", R)],
  ], { x: ML, y: TOP + 0.05, w: CW, colW: [5.6, 3.9, CW - 9.5], ...TBL, fontSize: FS.body, rowH: 0.42 });
  bullets(s, [
    [["再エネが増えると、", ""], ["価格の安い時間", "k"], "が増える。再エネは燃料費がかからず、余る時間には価格が下限まで下がる"],
    [["火力発電　", "k"], "稼働と粗利が減り、容量収入を加えても固定費を賄えなくなる（固定費の不足）"],
    { sub: ["系統の安定のために止められない号機（マストラン）は、価格が燃料費を下回る時間も運転を続け、", ["運転損失", "b"], "を出す"] },
    { sub: ["本研究では、固定費の不足と運転損失をあわせて「火力の収入不足」と呼ぶ"] },
    [["蓄電池　", "k"], "安い時間に充電し、高い時間に放電して、価格差（値差収益）で稼ぐ"],
    { sub: ["契約申込は238万kW（2026年9月末）。導入がほぼ確定しているのは、既設とLTDAの落札分の98.8万kW"] },
  ], { x: ML, y: TOP + 2.2, w: CW, h: 3.3, fontSize: FS.body }, 8);
  s.addNotes(`（約60秒）
北海道では、太陽光と風力が2040年度までに現在の約3.5倍に増える見通しです。再エネは燃料費がかからないので、増えるほど卸売価格の安い時間が増えます。価格が下限の0.01円になる時間は、年335時間から約2,900時間に増えます。
火力発電は稼働と粗利が減り、容量収入を加えても固定費を賄えなくなります。さらに、系統の安定のために止められない号機は、価格が燃料費を下回る時間にも運転を続けるので、運転損失が出ます。この2つをあわせて、火力の収入不足と呼びます。
一方、蓄電池は安い時間に充電し、高い時間に放電して稼ぎます。契約申込は238万kWに上りますが、導入がほぼ確定しているのは98.8万kWです。`);
}

// ---------------------------------------------------------------- 3 先行研究と本研究の目的
{
  const s = newSlide("本文", "本編");
  head(s, "3　先行研究と本研究の目的", "先行研究は、火力の収入不足とその回収方法を扱っていない");
  s.addTable([
    [th("分類"), th("著者・年"), th("分析の内容"), th("本研究との関係")],
    [td("価格のモデル"), td("Kanamura and Ohashi (2007)"), td("需要とホッケースティック形の供給曲線で価格の急騰を表し、揚水の運用に応用"), td("供給曲線を、号機別の燃料費の順と火力の退出で表す")],
    [td("蓄電池の参入"), td("Butters et al. (2025)、Karaduman (2023)"), td("カリフォルニアと南豪州で、蓄電池の自由参入の均衡と採算を分析"), td("設備を固定した短期のモデルで、火力の固定費の回収と退出を含めない")],
    [td("火力の費用の回収"), td("Levin and Botterud (2015)"), td("逼迫時に価格を高める仕組みと、固定の容量支払いを比較"), td("蓄電池と価格への上乗せを扱わない")],
    [td(""), td("Mays et al. (2021)"), td("非凸の費用を価格の中と外のどちらで払うかで、電源の参入と退出が変わる"), td("運転損失をスポットの中と外で回収する場合を比べる")],
    [td("日本の研究"), td("Fuke and Ohashi (2025)、福家・大橋 (2026)"), td("九州で、太陽光が価格と変動性に与える影響、蓄電池で出力抑制分を移す収入"), td("蓄電池の増加による値差の縮小を含む参入の均衡に広げる")],
  ], { x: ML, y: TOP + 0.05, w: CW, colW: [1.75, 2.75, 4.2, CW - 8.7], ...TBL, fontSize: FS.chart, rowH: 0.46 });
  const y2 = TOP + 3.85;
  box(s, ML, y2, CW, 1.5, "本研究の目的");
  text(s, [["本研究の目的（リサーチクエスチョン）", "k"]], { x: ML + 0.2, y: y2 + 0.1, w: CW - 0.4, h: 0.3, fontSize: FS.sub });
  bullets(s, [
    [["火力の収入不足の回収方法によって、北海道の系統用蓄電池の普及均衡点はどれだけ、なぜ変わるか", "k"]],
    ["普及均衡点：長期契約や補助金なしで、蓄電池の採算が合う最大の導入量"],
    ["蓄電池の参入と火力の費用の回収という2つの流れを、1つのモデルでつなぐ（細かな問いは補足2）"],
  ], { x: ML + 0.2, y: y2 + 0.45, w: CW - 0.4, h: 1.0, fontSize: FS.sub }, 2);
  s.addNotes(`（約55秒）
先行研究との関係です。蓄電池の参入を扱う研究には、カリフォルニアの Butters ほか、南豪州の Karaduman がありますが、いずれも発電設備を固定した短期のモデルで、火力の固定費の回収や退出を扱っていません。一方、火力の費用の回収を扱う Levin and Botterud や Mays ほかは、蓄電池の参入を扱っていません。日本では、九州を対象にした Fuke and Ohashi や福家・大橋が、太陽光と蓄電池の価値を分析しています。
本研究は、この2つの流れを1つのモデルでつなぎ、回収方法によって普及均衡点がどれだけ、なぜ変わるかを問います。`);
}

// ---------------------------------------------------------------- 4 分析モデル
{
  const s = newSlide("本文", "本編");
  head(s, "4　分析モデルとデータ", "価格と上乗せを1時間ごとに解き、採算が合う最大の量を求める",
    "注）論文の式4.4・4.8・4.10。金額は円/kW-年");
  const bw = 3.65, aw = (CW - 3 * bw) / 2, y = TOP + 0.05, h = 1.25;
  const steps = [
    ["① 価格を求める", "火力12基の燃料費の順と本州との連系線から、1時間ごとの価格を求める"],
    ["② 上乗せを決める", "火力の収入不足をちょうど賄う額を、燃料費に一律に加える（スポット回収）"],
    ["③ 参入を解く", "蓄電池の量ごとに①②を解き直し、採算が合う最大の量を年度ごとに求める"],
  ];
  steps.forEach(([lab, body], i) => {
    const x = ML + i * (bw + aw);
    box(s, x, y, bw, h, `手順${i + 1}`);
    text(s, [[lab, "k"]], { x: x + 0.2, y: y + 0.1, w: bw - 0.4, h: 0.3, fontSize: FS.sub });
    text(s, body, { x: x + 0.2, y: y + 0.45, w: bw - 0.4, h: 0.75, fontSize: FS.chart });
    if (i < 2) arrow(s, x + bw + 0.1, y + h / 2 - 0.15, aw - 0.2, 0.3, `矢印${i + 1}`);
  });
  // 式
  const I = (t) => [t, "", { italic: true }];
  const SB = (t) => [t, "", { subscript: true }];
  const SP = (t) => [t, "", { superscript: true }];
  const y2 = y + h + 0.2;
  box(s, ML, y2, CW, 2.35, "式");
  const eqs = [
    ["上乗せ", [I("μ"), SB("y"), " ＝ max { ( ", I("R"), SB("y"), " − ", I("Π"), SP("0"), SB("y"), " ) ／ ", I("Q"), SB("y"), " , 0 }"],
      "R：必要粗利（足元の総収入 − 容量収入）、Π⁰：上乗せ前の粗利（運転損失を含む）、Q：上乗せが加わる時間の発電量"],
    ["価格", [I("p"), SB("h"), " ＝ ", I("p"), SP("0"), SB("h"), " ＋ ", I("μ"), SB("y")],
      "火力が価格を決める時間にだけ加わる。下限価格の時間や、蓄電池が価格を決める時間には加わらない"],
    ["参入", [I("π"), SB("y"), "(", I("K"), ") ＋ 0.861 ", I("P"), SB("y"), " − 7,035 ≧ ", I("Γ"), SB("y"), "　→　", I("K"), SB("y"), "* ＝ 左の式を満たす最大の ", I("K")],
      "π：値差収益、P：容量価格、7,035：運転維持費と託送等、Γ：年あたりの建設費、K：蓄電池の量"],
  ];
  eqs.forEach(([lab, eq, note], i) => {
    const yy = y2 + 0.12 + i * 0.74;
    text(s, [[lab, "k"]], { x: ML + 0.2, y: yy, w: 0.9, h: 0.32, fontSize: FS.sub });
    text(s, eq, { x: ML + 1.15, y: yy - 0.03, w: CW - 1.35, h: 0.36, fontSize: FS.lead });
    text(s, note, { x: ML + 1.15, y: yy + 0.4, w: CW - 1.35, h: 0.28, fontSize: FS.chart, color: C.text2 });
  });
  const y3 = y2 + 2.35 + 0.18;
  s.addTable([
    [th("比べる回収方法"), th("上乗せ μ"), th("火力の収入不足の扱い")],
    [td([["スポット回収", "b"]]), td("上の式の μ"), td("スポット価格への上乗せで回収する（仮想的なルール、主な分析対象）")],
    [td([["燃料費入札", "k"]]), td("0"), td("スポット市場の外（契約など）で補う（現行の規則と同じ）")],
  ], { x: ML, y: y3, w: CW, colW: [2.4, 2.0, CW - 4.4], ...TBL, fontSize: FS.sub, rowH: 0.36 });
  s.addNotes(`（約70秒）
分析モデルです。①火力12基を燃料費の安い順に積み、本州との連系線も入れて、1時間ごとの価格を求めます。②スポット回収では、火力の収入不足をちょうど賄う上乗せを燃料費に加えます。上乗せは、必要な粗利と上乗せ前の粗利の差を、上乗せが加わる時間の発電量で割った額です。上乗せは火力が価格を決める時間にだけ加わり、下限価格の時間には加わりません。③蓄電池1kWあたりの値差収益と容量収入が、年あたりの費用を上回る最大の量を、普及均衡点として求めます。
比べる燃料費入札は、上乗せを0とした場合で、現行の規則と同じです。`);
}

// ---------------------------------------------------------------- 4 データ
{
  const s = newSlide("本文", "本編");
  head(s, "4　分析モデルとデータ", "北海道の実績と公的な計画を使い、足元の値幅を再現する",
    `注）統計量は FY2023〜25 の1時間ごとの実績（${D.stats.n.toLocaleString("en-US")}時間）。出所）北海道電力ネットワーク、JEPX、OCCTO、貿易統計など`);
  s.addTable([
    [th("データ"), th("出所"), th("期間・使い方")],
    [td("需要、再エネの出力"), td("北海道電力ネットワーク"), td("FY2023〜25（1時間ごと）")],
    [td("スポット価格"), td("JEPX（北海道・東北）"), td("FY2023〜25（1時間ごと）")],
    [td("火力の号機別の発電"), td("OCCTO、HJKS"), td("FY2024〜25。最低出力の較正")],
    [td("燃料費"), td("貿易統計（輸入価格）"), td("FY2024〜25 の月平均で一定")],
    [td("将来の需要と設備"), td("OCCTO、エネルギー基本計画"), td("2026〜40年度の基準シナリオ")],
    [td("蓄電池の費用"), td("三菱総合研究所、IEA"), td("4.8万円/kWh（FY2025）から低下")],
  ], { x: ML, y: TOP + 0.05, w: 6.6, colW: [1.85, 2.55, 2.2], ...TBL, fontSize: FS.chart, rowH: 0.5 });
  const fmt = (r, k) => (r.name.includes("価格") && k === "min" && r[k] < 0.05 ? "0.01" : r[k].toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
  const st = [[th("基本統計量"), th("平均", R), th("標準偏差", R), th("最小", R), th("最大", R)]]
    .concat(D.stats.rows.map((r) => [td(r.name), td(fmt(r, "mean"), R), td(fmt(r, "sd"), R), td(fmt(r, "min"), R), td(fmt(r, "max"), R)]));
  s.addTable(st, { x: ML + 6.85, y: TOP + 0.05, w: CW - 6.85, colW: [1.95, 0.8, 0.95, 0.79, 0.79], ...TBL, fontSize: FS.chart, rowH: 0.5 });
  text(s, [["モデルの検証　", "k"], "足元の1日の値幅（高い4時間と安い4時間の価格差）は FY2024 が9.18円、FY2025 が10.49円。モデル（上乗せ前）は、これを誤差1割以内で再現する（補足4）"],
    { x: ML + 6.85, y: TOP + 4.0, w: CW - 6.85, h: 1.3, fontSize: FS.sub });
  s.addNotes(`（約40秒）
データです。需要と再エネの1時間ごとの形は、北海道電力ネットワークのエリア需給実績から FY2023〜25 の3年分を取り、価格は JEPX、火力の号機別の発電は OCCTO の実績を使いました。将来の需要と設備は、OCCTO の想定とエネルギー基本計画にもとづきます。右は基本統計量です。モデルは、足元の1日の値幅を誤差1割以内で再現します。`);
}

// ---------------------------------------------------------------- 7 結果1
{
  const s = newSlide("本文", "本編");
  head(s, "5　分析結果①：導入量", "2040年度の普及均衡点は、回収方法で約1.5倍違う",
    "注）基準シナリオ。薄い灰色の線は既設とLTDA（長期脱炭素電源オークション）の落札分の導入の経路。筆者の計算");
  const P0 = D.path;
  const fr = { x: ML, y: TOP + 0.05, w: 7.2, h: 5.1 };
  const lay = { x: 0.1, y: 0.08, w: 0.66, h: 0.8 };
  const YMAX = 250;
  const labels = P0.years.map((y) => ([2026, 2030, 2035, 2040].includes(y) ? String(y) : ""));
  s.addChart(pres.charts.LINE, [
    { name: "スポット回収", labels, values: P0.spot },
    { name: "燃料費入札", labels, values: P0.fuel },
    { name: "既設＋LTDA", labels, values: P0.stock },
  ], { ...fr, ...AXIS, layout: lay, chartColors: [HEX.blue, HEX.fuel, HEX.ref], lineSize: 3, lineDataSymbol: "circle", lineDataSymbolSize: 6,
    valAxisMinVal: 0, valAxisMaxVal: YMAX, valAxisMajorUnit: 50, catAxisLabelFrequency: 1,
    altText: "普及均衡点の経路。2040年度はスポット回収202万kW、燃料費入札133万kW。どちらも2036年度から増える" });
  const P = plotBox(fr, lay);
  const last = P0.years.length - 1;
  const yv = (v) => P.T + (1 - v / YMAX) * P.H;
  label(s, "（万kW）", fr.x, P.T - 0.36, 2, { fontSize: FS.chart, color: C.text2 });
  label(s, "（年度）", P.L + P.W + 0.1, P.T + P.H + 0.03, 1.0, { fontSize: FS.chart, color: C.text2 });
  label(s, [["スポット回収", "k"]], P.L + P.W + 0.1, yv(P0.spot[last]) - 0.15, 1.5);
  label(s, [["燃料費入札", "k"]], P.L + P.W + 0.1, yv(P0.fuel[last]) - 0.15, 1.5);
  label(s, [["既設＋LTDA", "g"]], P.L + P.W + 0.1, yv(P0.stock[last]) - 0.1, 1.5);
  // 注記：2036年度からの増加
  const xc = (i) => P.L + ((i + 0.5) / P0.years.length) * P.W;
  const i36 = P0.years.indexOf(2036);
  const lx = xc(2), ly = yv(185);
  text(s, "2036年度から、再エネの導入が加速", { x: lx, y: ly, w: 2.9, h: 0.3, fontSize: FS.chart, color: C.text2 });
  s.addShape(pres.shapes.LINE, { x: lx + 2.0, y: ly + 0.3, w: xc(i36) - (lx + 2.0), h: yv(P0.spot[i36]) - (ly + 0.3) - 0.1, line: { color: HEX.line, width: 1 } });
  // 右の説明
  const tx = fr.x + fr.w + 0.3, tw = W - ML - tx;
  bullets(s, [
    ["2040年度の普及均衡点は、スポット回収で", ["202万kW", "b"], "、燃料費入札で133万kW。差は約69万kW（約1.5倍）"],
    ["2030〜35年度は、98.8万kWでの値差収益が参入のしきい値を約3,000〜4,800円/kW-年下回り、追加の参入は起きない"],
    ["2036年度から増える。再エネの導入が加速して値幅が広がり、建設費も下がるため"],
    ["既設＋LTDA（98.8万kW）を超えるのは、スポット回収で2038年度、燃料費入札で2039年度"],
    ["LTDAは98.8万kWに達する時期を約7年早めるが、2040年度の量は変えない"],
  ], { x: tx, y: TOP + 0.15, w: tw, h: 5.0, fontSize: FS.sub }, 10);
  s.addNotes(`（約60秒）
主な結果です。この図は、普及均衡点の2040年度までの経路です。横軸は年度、縦軸は導入量で、単位は万kWです。青がスポット回収、濃い灰色が燃料費入札、薄い灰色の線は既設と長期脱炭素電源オークションで落札された蓄電池の合計です。
2040年度の普及均衡点は、スポット回収で202万kW、燃料費入札で133万kWで、差は約69万kWです。
2030年代の前半は、市場の収入だけでは追加の参入は起きません。2036年度から増えるのは、再エネの導入が加速して値幅が広がり、建設費も下がるからです。既設と落札分の98.8万kWを超えるのは、スポット回収で2038年度、燃料費入札で2039年度です。`);
}

// ---------------------------------------------------------------- 6 差が生じる仕組み
{
  const s = newSlide("本文", "本編");
  head(s, "5　分析結果①：差が生じる仕組み", "上乗せは夕方から夜の価格を上げ、1日の値幅が広がる",
    "注）2040年度、蓄電池100万kWのときの時刻別の平均価格（3つの気象年の平均）。灰色の帯は蓄電池が充電・放電する時間。筆者の計算");
  const H = D.hourly;
  const fr = { x: ML, y: TOP + 0.05, w: 7.2, h: 5.1 };
  const lay = { x: 0.1, y: 0.09, w: 0.7, h: 0.8 };
  const YMAX = 13;
  const labels = H.hours.map((h) => (h % 6 === 0 ? `${h}時` : ""));
  const band = (hs) => H.hours.map((h) => (hs.includes(h) ? YMAX : 0));
  s.addChart([
    { type: pres.charts.BAR, data: [{ name: "充電の時間", labels, values: band(H.charge_hours) }, { name: "放電の時間", labels, values: band(H.discharge_hours) }],
      options: { barDir: "col", barGrouping: "clustered", barGapWidthPct: 0, barOverlapPct: 100, chartColors: [HEX.band, HEX.band] } },
    { type: pres.charts.LINE, data: [{ name: "スポット回収", labels, values: H.spot }, { name: "燃料費入札", labels, values: H.fuel }],
      options: { chartColors: [HEX.blue, HEX.fuel], lineSize: 3, lineDataSymbol: "circle", lineDataSymbolSize: 6 } },
  ], { ...fr, ...AXIS, layout: lay, valAxisMinVal: 0, valAxisMaxVal: YMAX, valAxisMajorUnit: 4, catAxisLabelFrequency: 1,
    altText: "2040年度の時刻別の平均価格。スポット回収は燃料費入札より、昼は約1円、夕方から夜は約3円高い" });
  const P = plotBox(fr, lay);
  const xc = (i) => P.L + ((i + 0.5) / 24) * P.W;
  const yv = (v) => P.T + (1 - v / YMAX) * P.H;
  label(s, "（円/kWh）", fr.x, P.T - 0.36, 2, { fontSize: FS.chart, color: C.text2 });
  const bandLab = (hs, t) => { const x0 = xc(hs[0]) - P.W / 48, x1 = xc(hs[hs.length - 1]) + P.W / 48; label(s, t, x0, P.T + 0.05, x1 - x0, { align: "center", fontSize: FS.label, color: C.text2 }); };
  bandLab(H.charge_hours, "充電");
  bandLab(H.discharge_hours, "放電");
  const last = H.hours.length - 1;
  label(s, [["スポット回収", "k"]], P.L + P.W + 0.1, yv(H.spot[last]) - 0.15, 1.5);
  label(s, [["燃料費入札", "k"]], P.L + P.W + 0.1, yv(H.fuel[last]) - 0.15, 1.5);
  const i19 = H.hours.indexOf(19), i12 = H.hours.indexOf(12);
  label(s, "差 約3円", xc(i19) - 0.5, (yv(H.spot[i19]) + yv(H.fuel[i19])) / 2 - 0.15, 1.2, { align: "center" });
  label(s, "差 約1円", xc(i12) - 0.6, yv(H.fuel[i12]) + 0.08, 1.2, { align: "center" });
  // 右の説明
  const tx = fr.x + fr.w + 0.3, tw = W - ML - tx;
  bullets(s, [
    { num: ["再エネが余る時間（2040年度は年2,897時間）に、止められない火力が損失を出す（年約214億円）"] },
    { num: ["スポット回収は、この損失を上乗せ（4.43円/kWh）で回収する。上乗せの大半は運転損失の回収にあてられる"] },
    { num: ["上乗せは火力が価格を決める時間にだけ加わる。昼（充電）の差は約1円、夕方から夜（放電）の差は約3円"] },
    { num: ["1日の値幅は6.89 → ", ["9.18円/kWh", "b"], "、値差収益は6,520 → 8,879円/kW-年（蓄電池100万kW）"] },
  ], { x: tx, y: TOP + 0.15, w: tw, h: 5.0, fontSize: FS.body }, 12);
  s.addNotes(`（約90秒）
回収方法で結果が変わる仕組みです。この図で言いたいのは、上乗せが主に夕方から夜の価格を上げることです。
横軸は時刻、縦軸は2040年度の平均価格で、単位は円/kWhです。青がスポット回収、灰色の線が燃料費入札です。灰色の帯は、蓄電池が充電する昼と、放電する夕方から夜です。
再エネが余る時間に、止められない火力は損失を出し、その額は年約214億円になります。スポット回収はこれを上乗せで回収しますが、上乗せは火力が価格を決める時間にしか加わりません。そのため、昼の差は約1円、夕方から夜の差は約3円になり、1日の値幅は6.89円から9.18円に広がります。
損失が出るのは昼、回収するのは夕方から夜という時間のずれが、蓄電池の収益になります。`);
}

// ---------------------------------------------------------------- 8 結果2
{
  const s = newSlide("本文", "本編");
  head(s, "5　分析結果②：電源構成", "風力と原子力の影響は、回収方法で向きが逆になる",
    "注）基準（太陽光698万kW・風力615万kW・泊1基）から1つだけ動かした。縦軸は2040年度の普及均衡点（万kW）");
  swatch(s, ML, TOP - 0.02, HEX.blue, "スポット回収", 1.6);
  swatch(s, ML + 2.3, TOP - 0.02, HEX.fuel, "燃料費入札", 1.6);
  const panels = [
    ["太陽光の設備（万kW）", D.mix.solar, 200, 850, 200, ["どちらの回収方法でも", ["増える", "k"], "。太陽光は主に昼の安い時間の価格を下げ、高い時間をあまり動かさない"]],
    ["風力の設備（万kW）", D.mix.wind, 0, 1300, 400, ["2倍にすると、スポット回収は202 → 約252（", ["増える", "b"], "）、燃料費入札は133 → 約72（", ["減る", "o"], "）"]],
    ["原子力（泊発電所の基数）", D.mix.nuclear, 0, 3, 1, ["0 → 3基で、燃料費入札は約150 → 約71に", ["減る", "o"], "。スポット回収は約178 → 約206"]],
  ];
  const pw = 3.9, pg = (CW - 3 * pw) / 2, py = TOP + 0.42, ph = 2.45;
  panels.forEach(([title, P0, x0, x1, xu, note], i) => {
    const x = ML + i * (pw + pg);
    text(s, [[title, "k"]], { x, y: py, w: pw, h: 0.3, fontSize: FS.body });
    s.addChart(pres.charts.SCATTER, [
      { name: "x", values: P0.spot.x },
      { name: "スポット回収", values: P0.spot.y },
      { name: "燃料費入札", values: P0.fuel.y },
    ], { x, y: py + 0.35, w: pw, h: ph, ...AXIS, catGridLine: { style: "none" }, valGridLine: { color: HEX.grid, size: 1 },
      chartColors: [HEX.blue, HEX.fuel], lineSize: 3, lineDataSymbol: "circle", lineDataSymbolSize: 6,
      catAxisMinVal: x0, catAxisMaxVal: x1, catAxisMajorUnit: xu, valAxisMinVal: 0, valAxisMaxVal: 300, valAxisMajorUnit: 100,
      valAxisLabelFormatCode: "#,##0", altText: `${title}を変えたときの2040年度の普及均衡点` });
    text(s, note, { x, y: py + ph + 0.45, w: pw, h: 0.95, fontSize: FS.sub });
  });
  text(s, [["向きが逆になる理由　", "k"], "風力と原子力は夕方や夜にも発電し、高い時間の価格を下げる。燃料費入札ではこれがそのまま値幅を縮める。スポット回収では運転損失が増えて上乗せが上がり、高い時間の価格が保たれる"],
    { x: ML, y: py + ph + 1.6, w: CW, h: 0.7, fontSize: FS.body });
  s.addNotes(`（約70秒）
2つ目の結果です。この図で言いたいのは、風力と原子力の影響の向きが、回収方法で逆になることです。
3つの図は、太陽光、風力、原子力を1つずつ動かしたときの、2040年度の普及均衡点です。青がスポット回収、灰色が燃料費入札です。
太陽光が増えると、どちらの回収方法でも導入量は増えます。ところが風力と原子力では、スポット回収は増え、燃料費入札は減ります。たとえば風力を2倍にすると、スポット回収では約252万kWに増え、燃料費入札では約72万kWに減ります。
風力と原子力は夕方や夜にも発電するので、高い時間の価格を下げます。燃料費入札ではこれがそのまま値幅を縮めますが、スポット回収では運転損失が増えて上乗せが上がるので、高い時間の価格が保たれます。`);
}

// ---------------------------------------------------------------- 9 結果3
{
  const s = newSlide("本文", "本編");
  head(s, "5　分析結果③：需要家の負担", "スポット回収は、需要家の負担も増やす",
    "注）北海道エリアの正味の負担（減少はAとの差）。比べたのは誰が支払うかで、資源配分の効率ではない。筆者の計算");
  const opts3 = [
    ["A", HEX.blue, "スポット回収", "火力の収入不足を上乗せで回収する"],
    ["B", "BFBFBF", "火力にkWあたりの定額を支払う", "上乗せがちょうど0になる額を支払う"],
    ["C", "7F7F7F", "B ＋ 蓄電池にも支払う", "蓄電池に年約1,700円/kW（年約34億円）"],
  ];
  opts3.forEach(([k, col, lab, sub], i) => {
    const y = TOP + 0.15 + i * 0.95;
    s.addShape(pres.shapes.RECTANGLE, { x: ML, y: y + 0.03, w: 0.36, h: 0.36, fill: { color: col }, line: { color: col, width: 0.5 }, objectName: `方法${k}` });
    s.addText(k, { isTextBox: true, x: ML, y: y + 0.03, w: 0.36, h: 0.36, margin: 0, fontSize: FS.body, bold: true, color: k === "B" ? C.text1 : C.background1, align: "center", valign: "middle", lang: JA });
    text(s, [[lab, "k"]], { x: ML + 0.5, y, w: 4.7, h: 0.36, fontSize: FS.body });
    text(s, sub, { x: ML + 0.5, y: y + 0.4, w: 4.7, h: 0.4, fontSize: FS.sub, color: C.text2 });
  });
  const charts = [
    ["2040年度の蓄電池（万kW）", [202.1, 132.7, 202.1], 260],
    ["負担の減少（億円/年）", [0, 529, 495], 680],
  ];
  charts.forEach(([title, vals, vmax], i) => {
    const x = 5.65 + i * 3.6, y = TOP + 0.05;
    text(s, [[title, "k"]], { x, y, w: 3.5, h: 0.3, fontSize: FS.sub });
    s.addChart(pres.charts.BAR, [{ name: title, labels: ["A", "B", "C"], values: vals }], {
      x, y: y + 0.35, w: 3.45, h: 2.75, ...AXIS, barDir: "col", barGapWidthPct: 60,
      chartColors: [HEX.blue, "BFBFBF", "7F7F7F"], valAxisHidden: true, valGridLine: { style: "none" },
      valAxisMinVal: 0, valAxisMaxVal: vmax, catAxisLabelFontSize: FS.label, catAxisLabelColor: HEX.ink,
      showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: FS.label, dataLabelFontBold: true, dataLabelColor: HEX.ink,
      dataLabelFontFace: "+mn-lt", dataLabelFormatCode: "#,##0", altText: title });
  });
  bullets(s, [
    [["負担が減る理由　", "k"], "上乗せは火力以外の電源（水力、原子力、本州からの受電など）の収入も増やす。火力に1円支払って上乗せをなくすと、スポット市場での支払いは", ["約2.8円", "b"], "減る"],
    ["2030〜40年度の平均でも、Bの負担はAより年214億円小さい（集計の置き方を変えた6通りで106〜420億円）"],
    ["容量価格を上げる方法は火力以外にも支払うため、負担の下げ幅が小さい（同じ年5,028円/kWの追加で、容量価格は66億円、火力だけへの支払いは135億円）"],
  ], { x: ML, y: TOP + 3.35, w: CW, h: 2.1, fontSize: FS.body }, 8);
  s.addNotes(`（約70秒）
3つ目の結果は負担です。2040年度で3つの方法を比べます。
Aはスポット回収です。Bは、上乗せの代わりに火力にkWあたりの定額を支払う方法で、需要家の負担はAより年529億円小さくなりますが、蓄電池は133万kWに減ります。Cは、Bに加えて蓄電池にも年約1,700円/kWを支払う方法で、蓄電池はAと同じ202万kWになり、負担はAより年約495億円小さくなります。
負担が減るのは、上乗せが火力以外の電源の収入も増やすからです。火力に1円支払って上乗せをなくすと、スポット市場での支払いは約2.8円減ります。
ただし、比べたのは誰が支払うかであり、資源の使い方の効率ではありません。`);
}

// ---------------------------------------------------------------- 10 頑健性
{
  const s = newSlide("本文", "本編");
  head(s, "6　頑健性と限界", "大小関係は保たれるが、水準は前提に左右される",
    "注）2040年度の量（万kW）。98.8は既設＋LTDAを超える参入がないこと。全体は補足7・8");
  const pick = ["基準シナリオ", "割引率8%", "調整係数を量に応じて下げる", "燃料費 −20%", "建設費の低下が速い", "東北の価格が北海道の再エネに連動"];
  const short = { "調整係数を量に応じて下げる": "調整係数を量で下げる", "東北の価格が北海道の再エネに連動": "東北価格の再エネ連動" };
  const rows = pick.map((p) => D.robust.find((r) => r.label === p));
  const labels = rows.map((r) => short[r.label] || r.label);
  swatch(s, ML, TOP - 0.02, HEX.blue, "スポット回収", 1.6);
  swatch(s, ML + 2.3, TOP - 0.02, HEX.fuel, "燃料費入札", 1.6);
  s.addChart(pres.charts.BAR, [
    { name: "スポット回収", labels, values: rows.map((r) => r.spot) },
    { name: "燃料費入札", labels, values: rows.map((r) => r.fuel) },
  ], { x: ML, y: TOP + 0.35, w: 6.2, h: 4.85, ...AXIS, barDir: "bar", barGrouping: "clustered", barGapWidthPct: 50,
    catAxisOrientation: "maxMin", chartColors: [HEX.blue, HEX.fuel], valAxisHidden: true, valGridLine: { style: "none" },
    valAxisMinVal: 0, valAxisMaxVal: 430, catAxisLabelColor: HEX.ink, catAxisLabelFontSize: FS.chart,
    showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: FS.chart, dataLabelColor: HEX.ink, dataLabelFontFace: "+mn-lt", dataLabelFormatCode: "0.0",
    altText: "前提を変えたときの2040年度の量。どの前提でもスポット回収は燃料費入札以上" });
  const tx = 7.1, tw = W - ML - tx;
  bullets(s, [
    [["変わらないこと　", "k"], "確かめたすべての前提で、スポット回収の量は燃料費入札を下回らない"],
    [["変わること　", "k"], "スポット回収の量は25通りの前提で", ["134〜262万kW", "b"], "。値差収益で賄う額は費用の約3割にすぎず、前提の小さな変化で量が大きく動く"],
    [["差が縮む条件　", "k"], "本州との連系が大きく増えると、運転損失と上乗せが減る（再エネ高位＋海底直流200万kWで、差は約125 → 約14万kW）"],
    [["主な限界　", "k"]],
    { sub: ["待つ価値を含めると、量は約120〜138万kWに下がる"] },
    { sub: ["容量価格と調整係数は据え置き（調整係数を量で下げると約125万kW）"] },
  ], { x: tx, y: TOP + 0.1, w: tw, h: 5.2, fontSize: FS.sub }, 8);
  s.addNotes(`（約50秒）
結果が前提にどれだけ依存するかです。図は、前提を1つずつ変えたときの2040年度の量です。
確かめたすべての前提で、スポット回収の量は燃料費入札を下回りません。一方、水準は大きく動き、スポット回収の量は25通りの前提で134万kWから262万kWの範囲にあります。
主な限界は3つです。待つ価値を含めると量は約120〜138万kWに下がります。容量価格と調整係数は据え置いています。本州との連系が大きく増えると、回収方法による差は縮みます。`);
}

// ---------------------------------------------------------------- 7 まとめ
{
  const s = newSlide("本文", "本編");
  head(s, "7　まとめ", "回収方法は、蓄電池の普及均衡点を大きく変える");
  rowsSlide(s, [
    ["結果・考察", [
      ["2040年度の普及均衡点は", ["202万kW", "b"], "と133万kWに分かれる。差の源は、上乗せが夕方から夜の価格だけを上げること"],
      ["風力と原子力の影響は、回収方法で", ["向きが逆", "o"], "になる。スポット回収は需要家の負担も増やす"],
    ], 1.05],
    ["実務・政策への示唆", [
      ["蓄電池の事業者：収益は火力の費用の回収方法という制度に左右される。契約申込の238万kWは参入の権利（実物オプション）で、すべてが建設されるとは限らない"],
      ["政策：火力の維持には kW の支払い、蓄電池の普及には直接の支払いと、目的ごとに手段を分ける方が負担を抑えられる"],
    ], 1.35],
    ["今後の課題", [
      ["参入の時期を実物オプションのモデルで求める。容量価格と調整係数を蓄電池の量に応じて決める。本州の需給と海底直流送電を入れる"],
    ], 0.85],
    ["ご意見を\nいただきたい点", [
      ["主目的（回収方法が均衡を変えること）の打ち出し方と、題目"],
      ["制度の説明を補う範囲（本文と付録の分担）と、追加する図表の過不足"],
    ], 1.0],
  ], TOP + 0.05);
  s.addNotes(`（約50秒）
まとめます。2040年度の普及均衡点は202万kWと133万kWに分かれ、差の源は火力の運転損失です。風力と原子力の影響は、回収方法で向きが逆になり、スポット回収は需要家の負担も増やします。
示唆として、蓄電池の事業者にとって、収益は火力の費用の回収方法という制度に左右されます。政策としては、火力の維持と蓄電池の普及は、目的ごとに支払いを分ける方が負担を抑えられます。
最終稿に向けて、主目的の打ち出し方と題目、制度の説明を補う範囲について、ご意見をいただければ幸いです。ありがとうございました。`);
}

// =================================================================== 補足
pres.addSection({ title: "補足" });

// ---------------------------------------------------------------- 補足1 用語
{
  const s = newSlide("補足", "補足");
  head(s, "補足1", "本報告で使う電力市場の用語");
  s.addTable([
    [th("用語"), th("意味")],
    [td("スポット市場"), td("翌日に受け渡す電力の卸売市場（JEPX）。30分ごとに価格が決まる")],
    [td("下限価格の時間"), td("再エネが余り、価格が取引の下限（0.01円/kWh）になる時間")],
    [td("容量市場・容量価格"), td("4年後の供給力（kW）に、1kWあたり年間の定額を払う制度（北海道は14,972円/kW）")],
    [td("LTDA"), td("長期脱炭素電源オークション。脱炭素の電源に原則20年間、固定費に見合う収入を保証する。ほかの市場の収益の約9割は還付する")],
    [td("マストラン"), td("系統の安定のため、再エネが余る時間も止められない火力（北海道で3台）")],
    [td("運転損失"), td("マストランが、価格が燃料費を下回る時間に運転を続けて出す損失")],
    [td("値差収益"), td("蓄電池が安い時間に充電し、高い時間に放電して、価格差から得る収益")],
    [td("調整係数"), td("蓄電池1kWのうち、供給力として数える割合（4時間の蓄電池で0.861）")],
    [td("北本連系線"), td("北海道と本州を結ぶ直流の送電線。上限まで使われると、両エリアの価格が一致しなくなる")],
  ], { x: ML, y: TOP, w: CW, colW: [2.8, CW - 2.8], ...TBL, rowH: 0.42 });
  s.addNotes("（質疑用）用語を聞かれたときに使う。");
}

// ---------------------------------------------------------------- 補足2 研究の問い
{
  const s = newSlide("補足", "補足");
  head(s, "補足2", "研究の問い（RQ1〜RQ5）と答え", "注）答えは基準シナリオの2040年度の値（RQ5 の平均は2030〜40年度）。論文の表1.1と第8章");
  s.addTable([
    [th("問い"), th("内容"), th("答え")],
    [td("RQ1"), td("回収方法によって、価格の形と蓄電池の値差収益はどう変わるか"), td("スポット回収は1日の値幅を6.89 → 9.18円に広げ、値差収益を6,520 → 8,879円/kW-年に高める（蓄電池100万kW）")],
    [td("RQ2"), td("蓄電池が増えると、値差の縮小で値差収益はどれだけ減るか"), td("スポット回収で、0、100、200万kWのとき13,154、8,879、5,701円/kW-年")],
    [td("RQ3"), td("現行の容量価格で、蓄電池はいつ、どれだけ参入するか。一定の量に必要な容量価格はいくらか"), td("2040年度に202万kW。98.8万kWを超えるのは2038年度。200万kWに必要な容量価格は約14,900円/kW")],
    [td("RQ4"), td("太陽光・風力・原子力の量で普及均衡点はどう変わり、その向きは回収方法でどう違うか"), td("太陽光は増やす。風力（275万kW超）と原子力は、スポット回収では増やし、燃料費入札では減らす")],
    [td("RQ5"), td("火力の収入不足を kW あたりの定額で補うと、負担と蓄電池の量はどう変わるか"), td("負担は年約214億円減るが、蓄電池は約133万kWに減る。蓄電池にも年約1,700円/kWを払えば202万kWを保てる")],
  ], { x: ML, y: TOP, w: CW, colW: [0.9, 5.0, CW - 5.9], ...TBL, rowH: 0.62 });
  s.addNotes("（質疑用）論文の5つの問いと答え。");
}

// ---------------------------------------------------------------- 補足2 火力の収入不足と上乗せ
{
  const s = newSlide("補足", "補足");
  head(s, "補足3", "上乗せの大半は、運転損失の回収にあてられる",
    "注）2040年度、基準シナリオ。金額はモデルの尺度（実際の円はおよそ1/0.797倍）。筆者の計算");
  s.addTable([
    [th("項目（2040年度）"), th("値", R), th("説明")],
    [td("火力の必要粗利"), td("84億円/年", R), td("火力がスポット市場から得る必要のある粗利（足元の総収入 − 容量収入）")],
    [td("マストランの損失"), td("214億円/年", R), td("上乗せ前の価格で測った損失。必要粗利の約2.5倍")],
    [td("上乗せで回収する額"), td("190億円/年", R), td("必要粗利 − 上乗せ前の粗利")],
    [td("上乗せ"), td("4.43円/kWh", R), td("2030〜35年度は1.2〜1.3円/kWh")],
  ], { x: ML, y: TOP + 0.05, w: CW, colW: [3.2, 2.1, CW - 5.3], ...TBL, rowH: 0.42 });
  bullets(s, [
    ["下限価格の時間は335（2026年度）→ 2,897時間/年（2040年度）。マストランの損失で上乗せ前の粗利が負になるため、回収する額は必要粗利を大きく上回る"],
    ["上乗せは、回収する額を上乗せが加わる時間の発電量で割って決める。下限価格の時間が増えるほど上がる"],
    ["値差収益（蓄電池100万kW）：燃料費入札 6,520 → スポット回収 8,879円/kW-年"],
  ], { x: ML, y: TOP + 2.75, w: CW, h: 2.6, fontSize: FS.body }, 8);
  s.addNotes("（質疑用）上乗せが大きい理由を聞かれたときに使う。必要粗利は足元の総収入から容量収入を引いた額で、2032年度以降は83.8億円。");
}

// ---------------------------------------------------------------- 補足3 モデルの検証
{
  const s = newSlide("補足", "補足");
  head(s, "補足4", "モデルは、足元の1日の値幅を誤差1割以内で再現する",
    "出所）実績は JEPX、OCCTO、北海道電力ネットワーク。モデルは上乗せ前の値。筆者の計算");
  const r = (t) => td(t, R);
  s.addTable([
    [th("指標"), th("FY2024 実績", R), th("FY2024 モデル", R), th("FY2025 実績", R), th("FY2025 モデル", R)],
    [td("平均価格（円/kWh）"), r("12.64"), r("12.12"), r("11.70"), r("10.99")],
    [td("下限価格の時間（時間/年）"), r("138"), r("157"), r("205"), r("221")],
    [td("1日の値幅（円/kWh）"), r("9.18"), r("9.60"), r("10.49"), r("9.65")],
    [td("値差の粗利（円/kW-年）"), r("10,859"), r("11,517"), r("12,767"), r("11,753")],
    [td("火力の粗利（億円/年）"), r("379.3"), r("322.3"), r("463.2"), r("349.0")],
  ], { x: ML, y: TOP, w: CW, colW: [4.13, 2.0, 2.0, 2.0, 2.0], ...TBL, rowH: 0.42 });
  bullets(s, [
    ["北海道と東北の価格が一致しない時間（年の約3割）の R²：モデル 0.40・0.40、東北の価格をそのまま使う予測 0.24・0.34"],
    ["値差の粗利の誤差は FY2024 が＋6%、FY2025 が−8%。較正に使っていない FY2023 でも−3%"],
    ["価格の水準はモデルが0.5〜0.7円/kWh低い。上乗せそのものは現行の規則では観察できないので検証していない"],
  ], { x: ML, y: TOP + 2.85, w: CW, h: 2.2, fontSize: FS.body }, 8);
  s.addNotes("（質疑用）モデルの当てはまりを聞かれたときに使う。");
}

// ---------------------------------------------------------------- 補足4 主な前提
{
  const s = newSlide("補足", "補足");
  head(s, "補足5", "基準シナリオの主な前提",
    "出所）OCCTO 供給計画・需要想定、第7次エネルギー基本計画、北海道電力ネットワークなど（論文の表4.2・表4.4）");
  s.addTable([
    [th("項目"), th("前提")],
    [td("需要"), td("30.4 → 41.0TWh（2026 → 2040年度、OCCTO の11,000億kWh ケース）")],
    [td("太陽光・風力"), td("太陽光 243 → 698万kW、風力 137 → 615万kW（2025年度末 → 2040年度）")],
    [td("原子力"), td("泊3号機のみ運転（2027年10月から）")],
    [td("本州との連系線"), td("東北向き 70 → 100万kW、北海道向き 90 → 120万kW（2028年度から）")],
    [td("燃料費"), td("FY2024〜25 の平均で一定")],
    [td("容量価格"), td("2029年度まで約定実績、2030年度以降は14,972円/kWで据え置き")],
    [td("蓄電池"), td("4時間、4.8万円/kWh（FY2025、以後低下）、割引率6%、寿命20年、調整係数0.861")],
    [td("既設とLTDAの蓄電池"), td("98.8万kW（既設21万kW ＋ LTDAの落札分77.8万kW）")],
    [td("含めない収入"), td("需給調整市場、補助金、相対契約")],
  ], { x: ML, y: TOP, w: CW, colW: [2.8, CW - 2.8], ...TBL, rowH: 0.42 });
  s.addNotes("（質疑用）前提を聞かれたときに使う。2036年度以降の結果は、国の見通しに向けた再エネ導入の加速を前提としている。");
}

// ---------------------------------------------------------------- 補足5 費用の内訳
{
  const s = newSlide("補足", "補足");
  head(s, "補足6", "値差収益で賄う額は費用の約3割で、量は前提に敏感である",
    "注）2040年度、蓄電池1kWあたり年あたりの額（円/kW-年）。筆者の計算");
  const fr = { x: ML, y: TOP + 0.35, w: CW, h: 2.3 };
  const lay = { x: 0.08, y: 0.08, w: 0.9, h: 0.84 };
  const TOT = 18527;
  const cats = ["費用", "収入"];
  const ser = [
    ["年あたりの建設費", [11492, 0]], ["運転維持費", [5000, 0]], ["託送等", [2035, 0]],
    ["容量収入", [0, 12891]], ["値差収益で賄う額", [0, 5637]],
  ];
  s.addChart(pres.charts.BAR, ser.map(([n, v]) => ({ name: n, labels: cats, values: v })), {
    ...fr, ...AXIS, layout: lay, barDir: "bar", barGrouping: "stacked", barGapWidthPct: 40, catAxisOrientation: "maxMin",
    chartColors: ["C9C9C9", "DADADA", "E8E8E8", "C9C9C9", HEX.blue], valAxisHidden: true, valGridLine: { style: "none" },
    valAxisMinVal: 0, valAxisMaxVal: TOT, catAxisLabelFontSize: FS.label, catAxisLabelColor: HEX.ink,
    showValue: true, dataLabelPosition: "ctr", dataLabelFontSize: FS.label, dataLabelColor: HEX.ink, dataLabelFontBold: true,
    dataLabelFontFace: "+mn-lt", dataLabelFormatCode: "#,##0;-#,##0;;", altText: "費用18,527円の内訳と、それを賄う収入" });
  const P = plotBox(fr, lay);
  const xs = (v) => P.L + (v / TOT) * P.W;
  [["年あたりの建設費", 0, 11492], ["運転維持費", 11492, 16492], ["託送等", 16492, 18527]]
    .forEach(([t, a, b]) => label(s, t, xs(a), fr.y - 0.32, xs(b) - xs(a), { align: "center", fontSize: FS.chart, color: C.text2 }));
  [["容量収入（0.861 × 14,972円）", 0, 12891], ["値差収益で賄う額＝しきい値", 12891, 18527]]
    .forEach(([t, a, b]) => label(s, t, xs(a), fr.y + fr.h + 0.02, xs(b) - xs(a), { align: "center", fontSize: FS.chart, color: C.text2 }));
  bullets(s, [
    ["しきい値か値差収益が100円/kW-年動くと、2040年度の普及均衡点は約3万kW動く"],
    ["財務レバレッジと同じ形：費用を資産、容量収入を負債とみれば、しきい値は自己資本にあたる。費用が1%変わると、しきい値は約3.3%変わる"],
    ["割引率を6%から8%に上げると、年あたりの建設費は16%、しきい値は33%上がり、普及均衡点は約143万kWに減る"],
  ], { x: ML, y: TOP + 3.25, w: CW, h: 2.1, fontSize: FS.body }, 8);
  s.addNotes("（質疑用）水準の不確かさを聞かれたときに使う。");
}

// ---------------------------------------------------------------- 補足6・7 頑健性の全体
for (const [no, group, title] of [[7, "需給と価格", "頑健性：需給と価格の前提を変える"], [8, "費用と収入", "頑健性：蓄電池の費用と収入の前提を変える"]]) {
  const s = newSlide("補足", "補足");
  head(s, `補足${no}`, title,
    "注）論文の表C.1。2040年度の量（万kW）。98.8は既設＋LTDAを超える参入がないこと");
  const list = D.robust.filter((r) => r.group === "基準" || r.group === group);
  const f = (v) => v.toFixed(1);
  const rows = [[th("変えた前提"), th("スポット回収", R), th("燃料費入札", R)]]
    .concat(list.map((r) => [td(r.label, r.group === "基準" ? { bold: true } : {}), td(f(r.spot), R), td(f(r.fuel), R)]));
  s.addTable(rows, { x: ML, y: TOP, w: 8.4, colW: [5.0, 1.7, 1.7], ...TBL, rowH: 0.42 });
  s.addNotes(`（質疑用）前提を1つずつ変えたときの2040年度の設置量。${group}の前提。`);
}

// ---------------------------------------------------------------- 書き出し
(async () => {
  await pres.writeFile({ fileName: OUT });
  const { applyTheme } = require(path.join(SKILL, "scripts", "apply_theme.js"));
  await applyTheme(OUT, THEME);
  const JSZip = require(require.resolve("jszip", { paths: [require.resolve("pptxgenjs")] }));
  const zip = await JSZip.loadAsync(fs.readFileSync(OUT));
  // テーマの東アジアの書体も Meiryo UI にする（pptxgenjs は空欄と Yu Gothic を書く）
  const part = "ppt/theme/theme1.xml";
  let xml = await zip.file(part).async("string");
  xml = xml.replace(/<a:ea typeface=""\/>/g, `<a:ea typeface="${FONT}"/>`)
    .replace(/<a:font script="Jpan" typeface="[^"]*"\/>/g, `<a:font script="Jpan" typeface="${FONT}"/>`);
  zip.file(part, xml);
  // pptxgenjs は、書式の違う文字が並ぶ段落で、2つ目以降の文字の前にも段落の書式（<a:pPr>）を書く。
  // 段落の書式は段落の先頭に1つだけ置けるので、文字の後ろにあるものを取り除く
  for (const name of Object.keys(zip.files)) {
    if (!/^ppt\/slides\/slide\d+\.xml$/.test(name)) continue;
    const x0 = await zip.file(name).async("string");
    const x1 = x0.replace(/(<\/a:r>|<a:br\/>|<a:br>[\s\S]*?<\/a:br>)<a:pPr\b[^>]*?(?:\/>|>[\s\S]*?<\/a:pPr>)/g, "$1");
    if (x1 !== x0) zip.file(name, x1);
  }
  // フォルダの項目を除いて書き直す（クラウドで開けなくなることがあるため）
  const clean = new JSZip();
  for (const name of Object.keys(zip.files)) {
    if (zip.files[name].dir) continue;
    clean.file(name, await zip.file(name).async("uint8array"), { createFolders: false });
  }
  fs.writeFileSync(OUT, await clean.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
  console.log("wrote", OUT);
})();
