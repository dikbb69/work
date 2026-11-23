// プレ報告会（2026-12-07）のスライドを PowerPoint で作る。
//
//   NODE_PATH=<pptxgenjs のある node_modules> node presentation/pre_20261207/build_deck.js   （thesis/ で実行）
//
// 入力: presentation/pre_20261207/deck_data.json（export_deck_data.py が書き出す）
// 出力: presentation/pre_20261207/pre_report_20261207.pptx
//
// 体裁の決まり（2026-11-23）
//   背景は白、書体は Meiryo UI。文字は原則黒。色は黒・青・橙の3色だけで、灰色は黒の濃淡として注などに使う。
//   青＝主色（スポット回収と各スライドの要点）、灰色＝比較の相手（燃料費入札）、橙＝差し色（逆向き・負担増などの注意だけ）。
//   色を付ける文字は太字にし、白黒で印刷しても分かるようにする。
//   文字の大きさ：タイトル32pt、本文20〜22pt、図の中18pt以上、注14〜16pt。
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
const HEX = { ink: "1A1A1A", muted: "595959", blue: "1F6FD1", orange: "E8641E", gray: "8C8C8C", fuel: "8C8C8C", ref: "BFBFBF", grid: "D9D9D9", band: "EDEDED", card: "F2F2F2" };

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in
pres.theme = { headFontFace: FONT, bodyFontFace: FONT };
pres.title = "北海道における系統用蓄電池の普及均衡点（修士論文プレ報告会）";
pres.author = "松葉 大希";
const C = pres.SchemeColor;

// ---------------------------------------------------------------- 枠
const W = 13.333, ML = 0.6, CW = W - 2 * ML; // 本文の幅 12.133
const TOP = 1.6; // 本文の上端
const BOT = 6.75; // 本文の下端

pres.defineSlideMaster({
  title: "表紙",
  background: { color: "FFFFFF" },
  objects: [
    { placeholder: { options: { name: "date", type: "body", x: 0.9, y: 1.55, w: 11.5, h: 0.45, fontSize: 18, color: C.text2, margin: 0, valign: "top", align: "left" }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: 0.9, y: 2.15, w: 11.5, h: 0.9, fontSize: 40, bold: true, color: C.text1, margin: 0, valign: "top", align: "left" }, text: "" } },
    { placeholder: { options: { name: "subtitle", type: "body", x: 0.9, y: 3.2, w: 11.5, h: 0.6, fontSize: 24, color: C.text1, margin: 0, valign: "top", align: "left" }, text: "" } },
    { placeholder: { options: { name: "meta", type: "body", x: 0.9, y: 5.15, w: 11.5, h: 0.95, fontSize: 18, color: C.text2, margin: 0, valign: "top", align: "left" }, text: "" } },
  ],
});
for (const name of ["本文", "補足"]) {
  pres.defineSlideMaster({
    title: name,
    background: { color: "FFFFFF" },
    margin: [0.4, 0.6, 0.7, 0.6],
    objects: [
      { placeholder: { options: { name: "kicker", type: "body", x: ML, y: 0.3, w: 9, h: 0.34, fontSize: 16, color: C.text2, margin: 0, valign: "top", align: "left" }, text: "" } },
      { placeholder: { options: { name: "title", type: "title", x: ML, y: 0.66, w: CW, h: 0.62, fontSize: 32, bold: true, color: C.text1, margin: 0, valign: "top", align: "left" }, text: "" } },
      { placeholder: { options: { name: "source", type: "body", x: ML, y: 6.98, w: 10.8, h: 0.32, fontSize: 14, color: C.text2, margin: 0, valign: "top", align: "left" }, text: "" } },
    ],
    slideNumber: { x: 12.13, y: 6.98, w: 0.6, h: 0.32, fontSize: 14, color: HEX.muted, align: "right", fontFace: FONT },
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
  slide.addText(runs(parts), { isTextBox: true, margin: 0, fontSize: 22, color: C.text1, valign: "top", lang: JA, ...o });
}
// 段落の並び（各段落は parts）。段落の間を paraSpaceAfter で空ける
function paras(slide, list, o, space = 10) {
  const all = [];
  list.forEach((parts, i) => {
    const rs = runs(parts, o.runBase || {});
    rs[rs.length - 1].options.breakLine = i < list.length - 1;
    rs.forEach((r) => (r.options.paraSpaceAfter = space));
    all.push(...rs);
  });
  const opts = { isTextBox: true, margin: 0, fontSize: 22, color: C.text1, valign: "top", lang: JA, ...o };
  delete opts.runBase;
  slide.addText(all, opts);
}
function bullets(slide, list, o, space = 8) {
  const all = [];
  list.forEach((parts, i) => {
    const rs = runs(parts);
    rs[0].options.bullet = { indent: 18 };
    rs.forEach((r) => (r.options.paraSpaceAfter = space));
    rs[rs.length - 1].options.breakLine = i < list.length - 1;
    all.push(...rs);
  });
  slide.addText(all, { isTextBox: true, margin: 0, fontSize: 20, color: C.text1, valign: "top", lang: JA, ...o });
}
function card(slide, x, y, w, h, name) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: C.background2 }, line: { color: C.background2, width: 0.5 }, rectRadius: 0.06, objectName: name });
}
function frame(slide, x, y, w, h, name) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: C.background1 }, line: { color: HEX.grid, width: 1.25 }, rectRadius: 0.06, objectName: name });
}
function numberMark(slide, n, x, y, d = 0.62) {
  slide.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: C.background2 }, line: { color: C.background2, width: 0.5 }, objectName: `番号${n}` });
  slide.addText(String(n), { isTextBox: true, x, y, w: d, h: d, margin: 0, fontSize: 24, bold: true, color: C.text1, align: "center", valign: "middle", lang: JA });
}
function swatch(slide, x, y, color, label, w = 2.2) {
  slide.addShape(pres.shapes.RECTANGLE, { x, y: y + 0.11, w: 0.36, h: 0.1, fill: { color }, line: { color, width: 0.5 } });
  slide.addText(runs(label), { isTextBox: true, x: x + 0.46, y, w, h: 0.34, margin: 0, fontSize: 18, color: C.text1, valign: "middle", lang: JA });
}
function head(slide, kicker, title, source) {
  slide.addText(runs(kicker), { placeholder: "kicker" });
  slide.addText(runs(title), { placeholder: "title" });
  if (source) slide.addText(runs(source), { placeholder: "source" });
}
function newSlide(master, section) {
  return pres.addSlide({ masterName: master, sectionTitle: section });
}

// ---------------------------------------------------------------- 図の共通の書式
const AXIS = {
  catAxisLabelColor: HEX.muted, valAxisLabelColor: HEX.muted,
  catAxisLabelFontSize: 18, valAxisLabelFontSize: 18,
  catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt",
  catAxisLineShow: true, catAxisLineColor: "BFBFBF", valAxisLineShow: false,
  catAxisMajorTickMark: "none", valAxisMajorTickMark: "none",
  valGridLine: { color: HEX.grid, size: 1 }, catGridLine: { style: "none" },
  showLegend: false, showTitle: false, lang: JA,
};
// 図の中の点の位置（インチ）。frame は図の枠、layout は描画域の比率
function plotBox(fr, lay) {
  return { L: fr.x + lay.x * fr.w, T: fr.y + lay.y * fr.h, W: lay.w * fr.w, H: lay.h * fr.h };
}
function label(slide, s, x, y, w, o = {}) {
  slide.addText(runs(s), { isTextBox: true, x, y, w, h: 0.36, margin: 0, fontSize: 18, color: C.text1, valign: "middle", lang: JA, ...o });
}

// =================================================================== 本編
pres.addSection({ title: "本編" });

// ---------------------------------------------------------------- 1 表紙
{
  const s = newSlide("表紙", "本編");
  s.addText(runs("修士論文プレ報告会　2026年12月7日"), { placeholder: "date" });
  s.addText(runs("北海道における系統用蓄電池の普及均衡点"), { placeholder: "title" });
  s.addText(runs(["火力発電の収入不足の", ["回収方法", "b"], "は、蓄電池の導入量をどう変えるか"]), { placeholder: "subtitle" });
  s.addText(runs(["一橋大学大学院 経営管理研究科 金融戦略・経営財務プログラム", ["", "br"], "松葉 大希　　指導教員：大橋 和彦 教授"]), { placeholder: "meta" });
  s.addNotes("（約15秒）松葉です。北海道の系統用蓄電池が、補助金なしでどこまで普及するかを分析しました。お伝えしたいのは、火力発電の収入不足をどこで回収するかによって、蓄電池の導入量が大きく変わるという点です。");
}

// ---------------------------------------------------------------- 2 背景
{
  const s = newSlide("本文", "本編");
  head(s, "1　背景", "再エネが増えると、火力発電は収入不足になる",
    "出所）北海道電力ネットワーク、OCCTO 供給計画、第7次エネルギー基本計画。時間数は筆者の計算（基準シナリオ）");
  const cw = 3.85, gap = (CW - 3 * cw) / 2, y = TOP + 0.1, h = 2.35;
  const tiles = [
    ["太陽光・風力の設備", "1,313", "万kW", "2040年度。2025年度末は380万kW"],
    ["価格が下限になる時間", "2,897", "時間", "2040年度の年間。2026年度は335時間"],
    ["系統用蓄電池の契約申込", "238", "万kW", "導入がほぼ確定しているのは98.8万kW"],
  ];
  tiles.forEach(([lab, num, unit, sub], i) => {
    const x = ML + i * (cw + gap);
    card(s, x, y, cw, h, `数字${i + 1}`);
    text(s, lab, { x: x + 0.25, y: y + 0.22, w: cw - 0.5, h: 0.4, fontSize: 20, bold: true });
    s.addText([{ text: num, options: { fontSize: 54, bold: true, lang: JA } }, { text: " " + unit, options: { fontSize: 24, lang: JA } }],
      { isTextBox: true, x: x + 0.25, y: y + 0.72, w: cw - 0.5, h: 0.85, margin: 0, color: C.text1, valign: "middle" });
    text(s, sub, { x: x + 0.25, y: y + 1.62, w: cw - 0.5, h: 0.6, fontSize: 18, color: C.text2 });
  });
  const y2 = y + h + 0.45;
  paras(s, [
    [["火力発電　", "k"], "止められない号機は、価格が燃料費を下回る時間も運転し、", ["運転損失", "b"], "を出す"],
    [["蓄電池　", "k"], "安い時間に充電し、高い時間に放電して、価格差（値差収益）で稼ぐ"],
  ], { x: ML, y: y2, w: CW, h: 1.5, fontSize: 22 }, 14);
  s.addNotes(`（約60秒）
北海道では、太陽光と風力が2040年度までに現在の約3.5倍に増える見通しです。再エネは燃料費がかからないので、増えるほど卸売価格の安い時間が増えます。価格が下限の0.01円になる時間は、年335時間から約2,900時間に増えます。
このとき火力発電のうち、系統の安定のために止められない号機は、価格が燃料費を下回る時間にも運転を続けるので、損失が出ます。これを運転損失と呼びます。
一方、蓄電池は安い時間に充電し、高い時間に放電して稼ぎます。契約申込は238万kWに上りますが、導入がほぼ確定しているのは98.8万kWです。`);
}

// ---------------------------------------------------------------- 3 問い
{
  const s = newSlide("本文", "本編");
  head(s, "2　問い", "火力発電の収入不足を、どこで回収するか");
  text(s, [["問い　", "k"], "火力の収入不足の回収方法によって、蓄電池の普及均衡点はどれだけ、なぜ変わるか"],
    { x: ML, y: TOP + 0.05, w: CW, h: 0.9, fontSize: 22 });
  const cw = 5.85, y = TOP + 1.1, h = 1.95;
  const cards = [
    [[["スポット回収", "b"], "（仮想的なルール）"], "入札価格 ＝ 燃料費 ＋ 上乗せ", "収入不足を、スポット価格への上乗せで回収する"],
    [[["燃料費入札", "k"], "（現行の規則と同じ）"], "入札価格 ＝ 燃料費", "収入不足は、スポット市場の外（契約など）で補う"],
  ];
  cards.forEach(([lab, eq, desc], i) => {
    const x = ML + i * (cw + (CW - 2 * cw));
    card(s, x, y, cw, h, `回収方法${i + 1}`);
    text(s, lab, { x: x + 0.3, y: y + 0.22, w: cw - 0.6, h: 0.42, fontSize: 22, bold: true });
    text(s, eq, { x: x + 0.3, y: y + 0.75, w: cw - 0.6, h: 0.42, fontSize: 22 });
    text(s, desc, { x: x + 0.3, y: y + 1.27, w: cw - 0.6, h: 0.42, fontSize: 20, color: C.text2 });
  });
  paras(s, [
    [["普及均衡点　", "k"], "長期契約や補助金なしで、蓄電池の採算が合う最大の導入量"],
    [["先行研究との違い　", "k"], "先行研究（Butters et al., 2025; Karaduman, 2023）は、発電設備を固定した短期のモデルで価格を求めるため、火力の収入不足とその回収方法を扱っていない"],
  ], { x: ML, y: y + h + 0.35, w: CW, h: 1.6, fontSize: 20 }, 12);
  s.addNotes(`（約60秒）
そこで本研究は、火力の収入不足をどこで回収するかによって、蓄電池の導入量がどれだけ、なぜ変わるかを問います。
比べるのは2つです。スポット回収は、火力が燃料費に上乗せをして入札し、収入不足をスポット価格で回収する仮想的なルールです。燃料費入札は現行の規則と同じで、不足は市場の外で補います。需給の前提はすべて共通で、回収方法だけを変えます。
導入量は普及均衡点で測ります。長期契約や補助金なしで、蓄電池の採算が合う最大の量です。
先行研究は発電設備を固定した短期のモデルを使うため、この回収方法の違いを扱っていません。`);
}

// ---------------------------------------------------------------- 4 答え
{
  const s = newSlide("本文", "本編");
  head(s, "3　結論の先取り", "回収方法で、導入量も、影響の向きも、負担も変わる");
  const rows = [
    ["導入量", ["2040年度の普及均衡点は、スポット回収で", ["202万kW", "b"], "、燃料費入札で", ["133万kW", "k"], "（約1.5倍）。差の源は火力の運転損失"]],
    ["影響の向き", ["風力と原子力が増えると、スポット回収では導入量が増え、燃料費入札では", ["減る", "o"]]],
    ["負担", ["スポット回収は需要家の", ["負担も増やす", "o"], "。火力と蓄電池に別々に支払う方が、同じ導入量を小さい負担で実現できる"]],
  ];
  rows.forEach(([lab, body], i) => {
    const y = TOP + 0.15 + i * 1.62;
    numberMark(s, i + 1, ML, y);
    text(s, lab, { x: ML + 0.95, y: y - 0.02, w: 10.9, h: 0.42, fontSize: 22, bold: true });
    text(s, body, { x: ML + 0.95, y: y + 0.45, w: 11.1, h: 0.95, fontSize: 22 });
  });
  s.addNotes(`（約45秒）
先に答えを申し上げます。3点です。
第1に、2040年度の普及均衡点は、スポット回収で202万kW、燃料費入札で133万kWと、約1.5倍違います。差の源は火力の運転損失です。
第2に、風力と原子力が増えたときの影響は、回収方法によって向きが逆になります。
第3に、スポット回収は需要家の負担も増やします。火力と蓄電池に別々に支払う方が、負担は小さくなります。
以下、方法を簡単に説明したうえで、この3点を順に示します。`);
}

// ---------------------------------------------------------------- 5 方法
{
  const s = newSlide("本文", "本編");
  head(s, "4　方法", "1時間ごとの価格を求め、採算が合う最大の量を解く");
  const bw = 3.55, aw = (CW - 3 * bw) / 2, y = TOP + 0.05, h = 2.05;
  const steps = [
    ["① 価格を求める", "火力の燃料費と本州との連系線から、1時間ごとの価格を求める"],
    ["② 上乗せを決める", "スポット回収では、収入不足をちょうど賄う額を入札価格に加える"],
    ["③ 参入を解く", "蓄電池の量を変えて①②を解き直し、採算が合う最大の量を求める"],
  ];
  steps.forEach(([lab, body], i) => {
    const x = ML + i * (bw + aw);
    card(s, x, y, bw, h, `手順${i + 1}`);
    text(s, lab, { x: x + 0.25, y: y + 0.2, w: bw - 0.5, h: 0.42, fontSize: 22, bold: true });
    text(s, body, { x: x + 0.25, y: y + 0.72, w: bw - 0.5, h: 1.2, fontSize: 20 });
    if (i < 2) s.addShape(pres.shapes.RIGHT_ARROW, { x: x + bw + 0.12, y: y + h / 2 - 0.2, w: aw - 0.24, h: 0.4, fill: { color: C.accent4 }, line: { color: C.accent4, width: 0.5 }, objectName: `矢印${i + 1}` });
  });
  const y2 = y + h + 0.3;
  frame(s, ML, y2, CW, 1.65, "参入の条件");
  text(s, "参入の条件（蓄電池1kWあたり、年あたり）", { x: ML + 0.3, y: y2 + 0.17, w: 11, h: 0.36, fontSize: 18, color: C.text2 });
  text(s, "値差収益 ＋ 容量収入 ≧ 年あたりの費用", { x: ML + 0.3, y: y2 + 0.55, w: CW - 0.6, h: 0.5, fontSize: 24 });
  text(s, [["等号が成り立つ量＝普及均衡点", "k"], "（NPV＝0）"], { x: ML + 0.3, y: y2 + 1.1, w: CW - 0.6, h: 0.4, fontSize: 20 });
  const y3 = y2 + 1.65 + 0.28;
  const facts = [
    ["対象", "北海道、2026〜40年度"],
    ["蓄電池", "4時間、割引率6%"],
    ["需要と再エネ", "FY2023〜25の実績の形"],
    ["検証", "値幅の誤差は1割以内"],
  ];
  const fw = CW / 4;
  facts.forEach(([a, b], i) => {
    text(s, [[a, "k"], ["", "br"], b], { x: ML + i * fw, y: y3, w: fw - 0.2, h: 0.85, fontSize: 18 });
  });
  s.addNotes(`（約60秒）
方法は3段階です。まず、火力の号機ごとの燃料費と本州との連系線から、1時間ごとの価格を求めます。次に、スポット回収の場合は、火力の収入不足をちょうど賄う上乗せを決めます。最後に、蓄電池の量を変えながら価格を解き直し、採算が合う最大の量を求めます。
採算の条件は、1kWあたりの値差収益と容量収入の合計が、年あたりの費用以上になることで、NPVが0以上という条件にあたります。蓄電池が増えるほど値差は縮むので、等号が成り立つ量が普及均衡点です。
モデルは、足元の1日の値幅を誤差1割以内で再現します。`);
}

// ---------------------------------------------------------------- 6 仕組み
{
  const s = newSlide("本文", "本編");
  head(s, "5　仕組み", "上乗せは夕方から夜の価格を上げ、1日の値幅が広がる",
    "注）2040年度、蓄電池100万kWのときの時刻別の平均価格（3つの気象年の平均）。筆者の計算");
  const H = D.hourly;
  const fr = { x: ML, y: TOP + 0.1, w: 7.6, h: 4.95 };
  const lay = { x: 0.1, y: 0.1, w: 0.68, h: 0.78 };
  const YMAX = 13;
  const labels = H.hours.map((h) => (h % 6 === 0 ? `${h}時` : ""));
  const band = (hs) => H.hours.map((h) => (hs.includes(h) ? YMAX : 0));
  s.addChart([
    { type: pres.charts.BAR, data: [{ name: "充電の時間", labels, values: band(H.charge_hours) }, { name: "放電の時間", labels, values: band(H.discharge_hours) }],
      options: { barDir: "col", barGrouping: "clustered", barGapWidthPct: 0, barOverlapPct: 100, chartColors: [HEX.band, HEX.band] } },
    { type: pres.charts.LINE, data: [{ name: "スポット回収", labels, values: H.spot }, { name: "燃料費入札", labels, values: H.fuel }],
      options: { chartColors: [HEX.blue, HEX.fuel], lineSize: 3, lineDataSymbol: "circle", lineDataSymbolSize: 7 } },
  ], { ...fr, ...AXIS, layout: lay, valAxisMinVal: 0, valAxisMaxVal: YMAX, valAxisMajorUnit: 4, catAxisLabelFrequency: 1,
    altText: "2040年度の時刻別の平均価格。スポット回収は燃料費入札より、昼は約1円、夕方から夜は約3円高い" });
  const P = plotBox(fr, lay);
  const xc = (i) => P.L + ((i + 0.5) / 24) * P.W;
  const yv = (v) => P.T + (1 - v / YMAX) * P.H;
  label(s, "（円/kWh）", fr.x, P.T - 0.42, 2, { fontSize: 16, color: C.text2 });
  const bandLab = (hs, t) => { const x0 = xc(hs[0]) - P.W / 48, x1 = xc(hs[hs.length - 1]) + P.W / 48; label(s, t, x0, P.T + 0.06, x1 - x0, { align: "center", fontSize: 18, color: C.text2 }); };
  bandLab(H.charge_hours, "充電");
  bandLab(H.discharge_hours, "放電");
  const last = H.hours.length - 1;
  label(s, [["スポット回収", "k"]], P.L + P.W + 0.12, yv(H.spot[last]) - 0.18, 1.7);
  label(s, [["燃料費入札", "k"]], P.L + P.W + 0.12, yv(H.fuel[last]) - 0.18, 1.7);
  const i19 = H.hours.indexOf(19), i12 = H.hours.indexOf(12);
  label(s, "差 約3円", xc(i19) - 0.55, (yv(H.spot[i19]) + yv(H.fuel[i19])) / 2 - 0.18, 1.3, { align: "center" });
  label(s, "差 約1円", xc(i12) - 0.65, yv(H.fuel[i12]) + 0.1, 1.3, { align: "center" });
  // 右の説明
  const tx = fr.x + fr.w + 0.35, tw = W - ML - tx;
  paras(s, [
    [["① ", "k"], "再エネが余る時間に、止められない火力が損失を出す（年約214億円）"],
    [["② ", "k"], "スポット回収は、その損失を上乗せ（4.43円/kWh）で回収する"],
    [["③ ", "k"], "上乗せは火力が価格を決める夕方から夜にだけ加わり、1日の値幅は 6.89 → ", ["9.18円", "b"], " に広がる"],
  ], { x: tx, y: TOP + 0.35, w: tw, h: 4.6, fontSize: 20 }, 22);
  s.addNotes(`（約90秒）
回収方法で結果が変わる仕組みです。この図で言いたいのは、上乗せが主に夕方から夜の価格を上げることです。
横軸は時刻、縦軸は2040年度の平均価格で、単位は円/kWhです。青がスポット回収、灰色の線が燃料費入札です。灰色の帯は、蓄電池が充電する昼と、放電する夕方から夜です。
再エネが余る時間に、止められない火力は損失を出し、その額は年約214億円になります。スポット回収はこれを上乗せで回収しますが、上乗せは火力が価格を決める時間にしか加わりません。そのため、昼の差は約1円、夕方から夜の差は約3円になり、1日の値幅は6.89円から9.18円に広がります。
損失が出るのは昼、回収するのは夕方から夜という時間のずれが、蓄電池の収益になります。`);
}

// ---------------------------------------------------------------- 7 結果1
{
  const s = newSlide("本文", "本編");
  head(s, "6　結果1：導入量", "2040年度の普及均衡点は、回収方法で約1.5倍違う",
    "注）基準シナリオ。薄い灰色の線は既設とLTDA（長期脱炭素電源オークション）の落札分の導入の経路。筆者の計算");
  const P0 = D.path;
  const fr = { x: ML, y: TOP + 0.1, w: 7.9, h: 4.95 };
  const lay = { x: 0.1, y: 0.08, w: 0.66, h: 0.8 };
  const YMAX = 250;
  const labels = P0.years.map((y) => ([2026, 2030, 2035, 2040].includes(y) ? String(y) : ""));
  s.addChart(pres.charts.LINE, [
    { name: "スポット回収", labels, values: P0.spot },
    { name: "燃料費入札", labels, values: P0.fuel },
    { name: "既設＋LTDA", labels, values: P0.stock },
  ], { ...fr, ...AXIS, layout: lay, chartColors: [HEX.blue, HEX.fuel, HEX.ref], lineSize: 3, lineDataSymbol: "circle", lineDataSymbolSize: 7,
    valAxisMinVal: 0, valAxisMaxVal: YMAX, valAxisMajorUnit: 50, catAxisLabelFrequency: 1,
    altText: "普及均衡点の経路。2040年度はスポット回収202万kW、燃料費入札133万kW。どちらも2036年度から増える" });
  const P = plotBox(fr, lay);
  const n = P0.years.length, last = n - 1;
  const yv = (v) => P.T + (1 - v / YMAX) * P.H;
  label(s, "（万kW）", fr.x, P.T - 0.42, 2, { fontSize: 16, color: C.text2 });
  label(s, "（年度）", P.L + P.W + 0.12, P.T + P.H + 0.04, 1.0, { fontSize: 16, color: C.text2 });
  label(s, [["スポット回収", "k"]], P.L + P.W + 0.12, yv(P0.spot[last]) - 0.18, 1.7);
  label(s, [["燃料費入札", "k"]], P.L + P.W + 0.12, yv(P0.fuel[last]) - 0.18, 1.7);
  label(s, [["既設＋LTDA", "g"]], P.L + P.W + 0.12, yv(P0.stock[last]) - 0.12, 1.7);
  // 右の数字
  const tx = fr.x + fr.w + 0.4, tw = W - ML - tx;
  text(s, "スポット回収", { x: tx, y: TOP + 0.2, w: tw, h: 0.4, fontSize: 20 });
  s.addText([{ text: "202", options: { fontSize: 54, bold: true, color: C.accent1, lang: JA } }, { text: " 万kW", options: { fontSize: 24, lang: JA } }], { isTextBox: true, x: tx, y: TOP + 0.6, w: tw, h: 0.85, margin: 0, color: C.text1 });
  text(s, "燃料費入札", { x: tx, y: TOP + 1.65, w: tw, h: 0.4, fontSize: 20 });
  s.addText([{ text: "133", options: { fontSize: 54, bold: true, color: C.text1, lang: JA } }, { text: " 万kW", options: { fontSize: 24, lang: JA } }], { isTextBox: true, x: tx, y: TOP + 2.05, w: tw, h: 0.85, margin: 0, color: C.text1 });
  text(s, [["差は約69万kW", "k"], ["", "br"], "（約1.5倍）"], { x: tx, y: TOP + 3.1, w: tw, h: 0.85, fontSize: 22 });
  text(s, "既設＋LTDA（98.8万kW）を超えるのは2038年度（燃料費入札は2039年度）", { x: tx, y: TOP + 4.1, w: tw, h: 1.0, fontSize: 18, color: C.text2 });
  s.addNotes(`（約60秒）
主な結果です。この図は、普及均衡点の2040年度までの経路です。横軸は年度、縦軸は導入量で、単位は万kWです。青がスポット回収、濃い灰色が燃料費入札、薄い灰色の線は既設と長期脱炭素電源オークションで落札された蓄電池の合計です。
2040年度の普及均衡点は、スポット回収で202万kW、燃料費入札で133万kWで、差は約69万kWです。
どちらも2036年度から増えますが、これは再エネの導入が加速して値幅が広がり、建設費も下がるからです。既設と落札分の98.8万kWを超えるのは、スポット回収で2038年度、燃料費入札で2039年度です。`);
}

// ---------------------------------------------------------------- 8 結果2
{
  const s = newSlide("本文", "本編");
  head(s, "7　結果2：電源構成", "風力と原子力の影響は、回収方法で向きが逆になる",
    "注）基準シナリオ（太陽光698万kW・風力615万kW・泊1基）から電源を1つだけ動かした。筆者の計算");
  text(s, "縦軸：2040年度の普及均衡点（万kW）", { x: ML, y: TOP - 0.02, w: 6, h: 0.36, fontSize: 16, color: C.text2 });
  swatch(s, 7.55, TOP - 0.02, HEX.blue, "スポット回収", 1.8);
  swatch(s, 10.25, TOP - 0.02, HEX.fuel, "燃料費入札", 1.8);
  const panels = [
    ["太陽光の設備（万kW）", D.mix.solar, 200, 850, 200],
    ["風力の設備（万kW）", D.mix.wind, 0, 1300, 400],
    ["原子力（泊発電所の基数）", D.mix.nuclear, 0, 3, 1],
  ];
  const pw = 3.95, pg = (CW - 3 * pw) / 2, py = TOP + 0.45, ph = 2.7;
  panels.forEach(([title, P0, x0, x1, xu], i) => {
    const x = ML + i * (pw + pg);
    text(s, [[title, "k"]], { x, y: py, w: pw, h: 0.36, fontSize: 18 });
    s.addChart(pres.charts.SCATTER, [
      { name: "x", values: P0.spot.x },
      { name: "スポット回収", values: P0.spot.y },
      { name: "燃料費入札", values: P0.fuel.y },
    ], { x, y: py + 0.4, w: pw, h: ph, ...AXIS, catGridLine: { style: "none" }, valGridLine: { color: HEX.grid, size: 1 },
      chartColors: [HEX.blue, HEX.fuel], lineSize: 3, lineDataSymbol: "circle", lineDataSymbolSize: 7,
      catAxisMinVal: x0, catAxisMaxVal: x1, catAxisMajorUnit: xu, valAxisMinVal: 0, valAxisMaxVal: 300, valAxisMajorUnit: 100,
      valAxisLabelFormatCode: "#,##0", altText: `${title}を変えたときの2040年度の普及均衡点` });
  });
  const by = py + ph + 0.55, bw2 = (CW - 0.5) / 2;
  paras(s, [
    [["風力を2倍にすると（2040年度、万kW）", "k"]],
    ["スポット回収　202 → 約252（", ["増える", "b"], "）"],
    ["燃料費入札　　133 → 約72（", ["減る", "o"], "）"],
  ], { x: ML, y: by, w: bw2, h: 1.25, fontSize: 20 }, 2);
  paras(s, [
    [["向きが逆になる理由", "k"]],
    ["風力と原子力は夕方や夜も発電し、高い時間の価格を下げる。スポット回収では運転損失が増え、上乗せが上がる"],
  ], { x: ML + bw2 + 0.5, y: by, w: bw2, h: 1.25, fontSize: 20 }, 2);
  s.addNotes(`（約70秒）
2つ目の結果です。この図で言いたいのは、風力と原子力の影響の向きが、回収方法で逆になることです。
3つの図は、太陽光、風力、原子力を1つずつ動かしたときの、2040年度の普及均衡点です。青がスポット回収、灰色が燃料費入札です。
太陽光が増えると、どちらの回収方法でも導入量は増えます。ところが風力と原子力では、スポット回収は増え、燃料費入札は減ります。たとえば風力を2倍にすると、スポット回収では約252万kWに増え、燃料費入札では約72万kWに減ります。
風力と原子力は夕方や夜にも発電するので、高い時間の価格を下げます。燃料費入札ではこれがそのまま値幅を縮めますが、スポット回収では運転損失が増えて上乗せが上がるので、高い時間の価格が保たれます。`);
}

// ---------------------------------------------------------------- 9 結果3
{
  const s = newSlide("本文", "本編");
  head(s, "8　結果3：負担", "スポット回収は、需要家の負担も増やす",
    "注）北海道エリアの正味の負担（2040年度）。比べたのは誰が支払うかで、資源配分の効率ではない");
  const opts3 = [
    ["A", HEX.blue, "スポット回収", "収入不足を上乗せで回収する"],
    ["B", "BFBFBF", "火力にkWあたりの定額を支払う", "上乗せはなくなる"],
    ["C", "7F7F7F", "B ＋ 蓄電池にも支払う", "蓄電池に年約1,700円/kW"],
  ];
  opts3.forEach(([k, col, lab, sub], i) => {
    const y = TOP + 0.2 + i * 1.25;
    s.addShape(pres.shapes.RECTANGLE, { x: ML, y: y + 0.04, w: 0.42, h: 0.42, fill: { color: col }, line: { color: col, width: 0.5 }, objectName: `方法${k}` });
    s.addText(k, { isTextBox: true, x: ML, y: y + 0.04, w: 0.42, h: 0.42, margin: 0, fontSize: 20, bold: true, color: k === "B" ? C.text1 : C.background1, align: "center", valign: "middle", lang: JA });
    text(s, [[lab, "k"]], { x: ML + 0.6, y, w: 4.5, h: 0.45, fontSize: 20 });
    text(s, sub, { x: ML + 0.6, y: y + 0.47, w: 4.5, h: 0.45, fontSize: 18, color: C.text2 });
  });
  const charts = [
    ["2040年度の蓄電池（万kW）", [202.1, 132.7, 202.1], 260],
    ["負担の減少（億円/年）", [0, 529, 495], 680],
  ];
  charts.forEach(([title, vals, vmax], i) => {
    const x = 5.75 + i * 3.6, y = TOP + 0.05;
    text(s, [[title, "k"]], { x, y, w: 3.45, h: 0.36, fontSize: 18 });
    s.addChart(pres.charts.BAR, [{ name: title, labels: ["A", "B", "C"], values: vals }], {
      x, y: y + 0.4, w: 3.45, h: 3.35, ...AXIS, barDir: "col", barGapWidthPct: 60,
      chartColors: [HEX.blue, "BFBFBF", "7F7F7F"], valAxisHidden: true, valGridLine: { style: "none" },
      valAxisMinVal: 0, valAxisMaxVal: vmax, catAxisLabelFontSize: 20, catAxisLabelColor: HEX.ink,
      showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 20, dataLabelFontBold: true, dataLabelColor: HEX.ink,
      dataLabelFontFace: "+mn-lt", dataLabelFormatCode: "#,##0", altText: title });
  });
  text(s, [["負担が減る理由　", "k"], "上乗せは火力以外の電源（水力、原子力、本州からの受電など）の収入も増やす。火力に1円支払って上乗せをなくすと、スポット市場での支払いは", ["約2.8円", "b"], "減る"],
    { x: ML, y: TOP + 4.05, w: CW, h: 1.0, fontSize: 20 });
  s.addNotes(`（約70秒）
3つ目の結果は負担です。2040年度で3つの方法を比べます。
Aはスポット回収です。Bは、上乗せの代わりに火力にkWあたりの定額を支払う方法で、需要家の負担はAより年529億円小さくなりますが、蓄電池は133万kWに減ります。Cは、Bに加えて蓄電池にも年約1,700円/kWを支払う方法で、蓄電池はAと同じ202万kWになり、負担はAより年約495億円小さくなります。
負担が減るのは、上乗せが火力以外の電源の収入も増やすからです。火力に1円支払って上乗せをなくすと、スポット市場での支払いは約2.8円減ります。
ただし、比べたのは誰が支払うかであり、資源の使い方の効率ではありません。`);
}

// ---------------------------------------------------------------- 10 頑健性
{
  const s = newSlide("本文", "本編");
  head(s, "9　頑健性と限界", "大小関係は保たれるが、水準は前提に左右される",
    "注）2040年度の量（万kW）。98.8は既設＋LTDAを超える参入がないこと。全体は補足6・7");
  const pick = ["基準シナリオ", "割引率8%", "調整係数を量に応じて下げる", "燃料費 −20%", "建設費の低下が速い", "東北の価格が北海道の再エネに連動"];
  const short = { "調整係数を量に応じて下げる": "調整係数を量で下げる", "東北の価格が北海道の再エネに連動": "東北価格の再エネ連動" };
  const rows = pick.map((p) => D.robust.find((r) => r.label === p));
  const labels = rows.map((r) => short[r.label] || r.label);
  swatch(s, ML, TOP - 0.02, HEX.blue, "スポット回収", 1.8);
  swatch(s, ML + 2.6, TOP - 0.02, HEX.fuel, "燃料費入札", 1.8);
  s.addChart(pres.charts.BAR, [
    { name: "スポット回収", labels, values: rows.map((r) => r.spot) },
    { name: "燃料費入札", labels, values: rows.map((r) => r.fuel) },
  ], { x: ML, y: TOP + 0.45, w: 7.3, h: 4.6, ...AXIS, barDir: "bar", barGrouping: "clustered", barGapWidthPct: 45,
    catAxisOrientation: "maxMin", chartColors: [HEX.blue, HEX.fuel], valAxisHidden: true, valGridLine: { style: "none" },
    valAxisMinVal: 0, valAxisMaxVal: 430, catAxisLabelColor: HEX.ink,
    showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 16, dataLabelColor: HEX.ink, dataLabelFontFace: "+mn-lt", dataLabelFormatCode: "0.0",
    altText: "前提を変えたときの2040年度の量。どの前提でもスポット回収は燃料費入札以上" });
  const tx = 8.4, tw = W - ML - tx;
  paras(s, [
    [["変わらないこと", "k"]],
    ["確かめたすべての前提で、スポット回収 ≧ 燃料費入札"],
  ], { x: tx, y: TOP + 0.05, w: tw, h: 1.3, fontSize: 20 }, 4);
  paras(s, [
    [["変わること", "k"]],
    ["スポット回収の量は、25通りの前提で ", ["134〜262万kW", "b"]],
  ], { x: tx, y: TOP + 1.45, w: tw, h: 1.3, fontSize: 20 }, 4);
  text(s, [["主な限界", "k"]], { x: tx, y: TOP + 2.85, w: tw, h: 0.4, fontSize: 20 });
  bullets(s, [["待つ価値を含めると約120〜138万kW"], ["容量価格と調整係数は据え置き"], ["本州との連系が増えると差は縮む"]],
    { x: tx, y: TOP + 3.3, w: tw, h: 1.7, fontSize: 20 }, 6);
  s.addNotes(`（約50秒）
結果が前提にどれだけ依存するかです。図は、前提を1つずつ変えたときの2040年度の量です。
確かめたすべての前提で、スポット回収の量は燃料費入札を下回りません。一方、水準は大きく動き、スポット回収の量は25通りの前提で134万kWから262万kWの範囲にあります。
主な限界は3つです。待つ価値を含めると量は約120〜138万kWに下がります。容量価格と調整係数は据え置いています。本州との連系が大きく増えると、回収方法による差は縮みます。`);
}

// ---------------------------------------------------------------- 11 まとめ
{
  const s = newSlide("本文", "本編");
  head(s, "10　まとめ", "回収方法は、蓄電池の普及均衡点を大きく変える");
  const rows = [
    ["2040年度の普及均衡点は ", ["202万kW", "b"], " と ", ["133万kW", "k"], " に分かれる。差の源は火力の運転損失"],
    ["風力と原子力の影響は、回収方法で", ["向きが逆", "o"], "になる"],
    ["火力と蓄電池に別々に支払う方が、同じ導入量を小さい負担で実現できる"],
  ];
  rows.forEach((body, i) => {
    const y = TOP + 0.1 + i * 0.95;
    numberMark(s, i + 1, ML, y, 0.56);
    text(s, body, { x: ML + 0.85, y: y + 0.06, w: 11.2, h: 0.8, fontSize: 22 });
  });
  const y2 = TOP + 3.05;
  frame(s, ML, y2, CW, 1.85, "ご意見をいただきたい点");
  text(s, [["ご意見をいただきたい点", "k"]], { x: ML + 0.3, y: y2 + 0.2, w: 11, h: 0.4, fontSize: 20 });
  bullets(s, [["主目的（回収方法が均衡を変えること）の打ち出し方と、題目"], ["制度の説明を補う範囲（本文と付録の分担）"]],
    { x: ML + 0.3, y: y2 + 0.72, w: CW - 0.6, h: 1.0, fontSize: 20 }, 6);
  s.addNotes(`（約60秒）
まとめます。第1に、2040年度の普及均衡点は202万kWと133万kWに分かれ、差の源は火力の運転損失です。第2に、風力と原子力の影響は、回収方法で向きが逆になります。第3に、火力と蓄電池に別々に支払う方が、同じ導入量を小さい負担で実現できます。
蓄電池への投資を導く価格のシグナルは、火力の費用をどこで支払うかに左右される、というのが結論です。
最終稿に向けて、主目的の打ち出し方と題目、制度の説明を補う範囲について、ご意見をいただければ幸いです。ありがとうございました。`);
}

// =================================================================== 補足
pres.addSection({ title: "補足" });
const TBL = { fontSize: 18, color: C.text1, border: { type: "solid", pt: 0.75, color: HEX.grid }, valign: "middle", margin: [4, 8, 4, 8], lang: JA };
const th = (t, o = {}) => ({ text: t, options: { bold: true, fill: { color: HEX.card }, lang: JA, ...o } });
const td = (t, o = {}) => ({ text: t, options: { lang: JA, ...o } });

// ---------------------------------------------------------------- 補足1 用語
{
  const s = newSlide("補足", "補足");
  head(s, "補足1", "本報告で使う電力市場の用語");
  const rows = [
    [th("用語"), th("意味")],
    [td("スポット市場"), td("翌日に受け渡す電力の卸売市場。30分ごとに価格が決まる")],
    [td("下限価格の時間"), td("再エネが余り、価格が取引の下限（0.01円/kWh）になる時間")],
    [td("容量市場・容量価格"), td("4年後の供給力（kW）に、1kWあたり年間の定額を払う制度（北海道は14,972円/kW）")],
    [td("LTDA"), td("長期脱炭素電源オークション。脱炭素の電源に原則20年間、固定費に見合う収入を保証する")],
    [td("マストラン"), td("系統の安定のため、再エネが余る時間も止められない火力（北海道で3台）")],
    [td("値差収益"), td("蓄電池が安い時間に充電し、高い時間に放電して、価格差から得る収益")],
    [td("調整係数"), td("蓄電池1kWのうち、供給力として数える割合（4時間の蓄電池で0.861）")],
  ];
  s.addTable(rows, { x: ML, y: TOP, w: CW, colW: [3.0, CW - 3.0], ...TBL });
  s.addNotes("（質疑用）用語を聞かれたときに使う。");
}

// ---------------------------------------------------------------- 補足2 火力の収入不足と上乗せ
{
  const s = newSlide("補足", "補足");
  head(s, "補足2", "上乗せの大半は、運転損失の回収にあてられる",
    "注）2040年度、基準シナリオ。金額はモデルの尺度（実際の円はおよそ1/0.797倍）。筆者の計算");
  const tiles = [
    ["火力の必要粗利", "84", "億円/年", "スポットから得る必要のある粗利"],
    ["マストランの損失", "214", "億円/年", "必要粗利の約2.5倍"],
    ["上乗せで回収する額", "190", "億円/年", "必要粗利 − 上乗せ前の粗利"],
    ["上乗せ", "4.43", "円/kWh", "2030〜35年度は1.2〜1.3円"],
  ];
  const cw = (CW - 3 * 0.3) / 4;
  tiles.forEach(([lab, num, unit, sub], i) => {
    const x = ML + i * (cw + 0.3), y = TOP + 0.1;
    card(s, x, y, cw, 2.3, `数字${i + 1}`);
    text(s, [[lab, "k"]], { x: x + 0.2, y: y + 0.2, w: cw - 0.4, h: 0.4, fontSize: 18 });
    s.addText([{ text: num, options: { fontSize: 44, bold: true, lang: JA } }, { text: " " + unit, options: { fontSize: 18, lang: JA } }], { isTextBox: true, x: x + 0.2, y: y + 0.7, w: cw - 0.4, h: 0.75, margin: 0, color: C.text1 });
    text(s, sub, { x: x + 0.2, y: y + 1.5, w: cw - 0.4, h: 0.7, fontSize: 16, color: C.text2 });
  });
  paras(s, [
    ["下限価格の時間は 335（2026年度）→ 2,897時間/年（2040年度）。マストランの損失で上乗せ前の粗利が負になるため、回収する額は必要粗利を大きく上回る"],
    ["値差収益（蓄電池100万kW）：燃料費入札 6,520 → スポット回収 8,879 円/kW-年"],
  ], { x: ML, y: TOP + 2.75, w: CW, h: 2.0, fontSize: 20 }, 14);
  s.addNotes("（質疑用）上乗せが大きい理由を聞かれたときに使う。必要粗利は足元の総収入から容量収入を引いた額で、2032年度以降は83.8億円。");
}

// ---------------------------------------------------------------- 補足3 モデルの検証
{
  const s = newSlide("補足", "補足");
  head(s, "補足3", "モデルは、足元の1日の値幅を誤差1割以内で再現する",
    "出所）実績は JEPX、OCCTO、北海道電力ネットワーク。モデルは上乗せ前の値。筆者の計算");
  const r = (t) => td(t, { align: "right" });
  const rows = [
    [th("指標"), th("FY2024 実績", { align: "right" }), th("FY2024 モデル", { align: "right" }), th("FY2025 実績", { align: "right" }), th("FY2025 モデル", { align: "right" })],
    [td("平均価格（円/kWh）"), r("12.64"), r("12.12"), r("11.70"), r("10.99")],
    [td("下限価格の時間（時間/年）"), r("138"), r("157"), r("205"), r("221")],
    [td("1日の値幅（円/kWh）"), r("9.18"), r("9.60"), r("10.49"), r("9.65")],
    [td("値差の粗利（円/kW-年）"), r("10,859"), r("11,517"), r("12,767"), r("11,753")],
    [td("火力の粗利（億円/年）"), r("379.3"), r("322.3"), r("463.2"), r("349.0")],
  ];
  s.addTable(rows, { x: ML, y: TOP, w: CW, colW: [3.93, 2.05, 2.05, 2.05, 2.05], ...TBL });
  bullets(s, [
    ["北海道と東北の価格が一致しない時間（年の約3割）の R²：モデル 0.40・0.40、東北の価格をそのまま使う予測 0.24・0.34"],
    ["価格の水準はモデルが0.5〜0.7円/kWh低い。上乗せそのものは現行の規則では観察できないので検証していない"],
  ], { x: ML, y: TOP + 3.35, w: CW, h: 1.6, fontSize: 18 }, 8);
  s.addNotes("（質疑用）モデルの当てはまりを聞かれたときに使う。値差の粗利の誤差は FY2024 が＋6%、FY2025 が−8%、較正に使っていない FY2023 で−3%。");
}

// ---------------------------------------------------------------- 補足4 主な前提
{
  const s = newSlide("補足", "補足");
  head(s, "補足4", "基準シナリオの主な前提",
    "出所）OCCTO 供給計画・需要想定、第7次エネルギー基本計画、北海道電力ネットワークなど（論文の表4.2・表4.4）");
  const rows = [
    [th("項目"), th("前提")],
    [td("需要"), td("30.4 → 41.0TWh（2026 → 2040年度、OCCTO の想定）")],
    [td("太陽光・風力"), td("太陽光 243 → 698万kW、風力 137 → 615万kW（→ 2040年度）")],
    [td("原子力"), td("泊3号機のみ運転（2027年10月から）")],
    [td("本州との連系線"), td("東北向き 70 → 100万kW、北海道向き 90 → 120万kW（2028年度から）")],
    [td("燃料費"), td("FY2024〜25 の平均で一定")],
    [td("容量価格"), td("2030年度以降は14,972円/kWで据え置き")],
    [td("蓄電池"), td("4時間、4.8万円/kWh（FY2025、以後低下）、割引率6%、寿命20年")],
    [td("既設とLTDAの蓄電池"), td("98.8万kW（既設21万kW ＋ LTDAの落札分77.8万kW）")],
  ];
  s.addTable(rows, { x: ML, y: TOP, w: CW, colW: [3.0, CW - 3.0], ...TBL, rowH: 0.5 });
  s.addNotes("（質疑用）前提を聞かれたときに使う。2036年度以降の結果は、国の見通しに向けた再エネ導入の加速を前提としている。需給調整市場と補助金の収入は含めていない。");
}

// ---------------------------------------------------------------- 補足5 費用の内訳
{
  const s = newSlide("補足", "補足");
  head(s, "補足5", "値差収益で賄う額は費用の約3割で、量は前提に敏感である",
    "注）2040年度、蓄電池1kWあたり年あたりの額（円/kW-年）。筆者の計算");
  const fr = { x: ML, y: TOP + 0.2, w: CW, h: 2.6 };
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
    valAxisMinVal: 0, valAxisMaxVal: TOT, catAxisLabelFontSize: 20, catAxisLabelColor: HEX.ink,
    showValue: true, dataLabelPosition: "ctr", dataLabelFontSize: 18, dataLabelColor: HEX.ink, dataLabelFontBold: true,
    dataLabelFontFace: "+mn-lt", dataLabelFormatCode: "#,##0;-#,##0;;", altText: "費用18,527円の内訳と、それを賄う収入" });
  const P = plotBox(fr, lay);
  const xs = (v) => P.L + (v / TOT) * P.W;
  const segs = [["年あたりの建設費", 0, 11492], ["運転維持費", 11492, 16492], ["託送等", 16492, 18527]];
  segs.forEach(([t, a, b]) => label(s, t, xs(a), fr.y - 0.38, xs(b) - xs(a), { align: "center", fontSize: 16, color: C.text2 }));
  const segs2 = [["容量収入（0.861 × 14,972円）", 0, 12891], ["値差収益で賄う額＝しきい値", 12891, 18527]];
  segs2.forEach(([t, a, b]) => label(s, t, xs(a), fr.y + fr.h + 0.02, xs(b) - xs(a), { align: "center", fontSize: 16, color: C.text2 }));
  bullets(s, [
    ["しきい値か値差収益が100円/kW-年動くと、2040年度の普及均衡点は約3万kW動く"],
    ["財務レバレッジと同じ形：割引率を6%から8%に上げると、建設費は16%、しきい値は33%上がり、普及均衡点は約143万kWに減る"],
  ], { x: ML, y: TOP + 3.4, w: CW, h: 1.6, fontSize: 20 }, 8);
  s.addNotes("（質疑用）水準の不確かさを聞かれたときに使う。費用を資産、容量収入を負債とみれば、しきい値は自己資本にあたる。費用が1%変わると、しきい値は約3.3%変わる。");
}

// ---------------------------------------------------------------- 補足6・7 頑健性の全体
for (const [no, group, title] of [[6, "需給と価格", "頑健性：需給と価格の前提を変える"], [7, "費用と収入", "頑健性：蓄電池の費用と収入の前提を変える"]]) {
  const s = newSlide("補足", "補足");
  head(s, `補足${no}`, title,
    "注）論文の表C.1。2040年度の量（万kW）。98.8は既設＋LTDAを超える参入がないこと");
  const list = D.robust.filter((r) => r.group === "基準" || r.group === group);
  const f = (v) => v.toFixed(1);
  const rows = [[th("変えた前提"), th("スポット回収", { align: "right" }), th("燃料費入札", { align: "right" })]]
    .concat(list.map((r) => [td(r.label, r.group === "基準" ? { bold: true } : {}), td(f(r.spot), { align: "right" }), td(f(r.fuel), { align: "right" })]));
  s.addTable(rows, { x: ML, y: TOP, w: 9.0, colW: [5.4, 1.8, 1.8], ...TBL, rowH: 0.44 });
  s.addNotes(`（質疑用）前提を1つずつ変えたときの2040年度の設置量。${group}の前提。`);
}

// ---------------------------------------------------------------- 書き出し
(async () => {
  await pres.writeFile({ fileName: OUT });
  const { applyTheme } = require(path.join(SKILL, "scripts", "apply_theme.js"));
  await applyTheme(OUT, THEME);
  // テーマの東アジアの書体も Meiryo UI にする（pptxgenjs は空欄と Yu Gothic を書く）
  const JSZip = require(require.resolve("jszip", { paths: [require.resolve("pptxgenjs")] }));
  const zip = await JSZip.loadAsync(fs.readFileSync(OUT));
  const part = "ppt/theme/theme1.xml";
  let xml = await zip.file(part).async("string");
  xml = xml.replace(/<a:ea typeface=""\/>/g, `<a:ea typeface="${FONT}"/>`)
    .replace(/<a:font script="Jpan" typeface="[^"]*"\/>/g, `<a:font script="Jpan" typeface="${FONT}"/>`);
  zip.file(part, xml);
  // フォルダの項目を除いて書き直す（クラウドで開けなくなることがあるため）
  const clean = new JSZip();
  for (const name of Object.keys(zip.files)) {
    if (zip.files[name].dir) continue;
    clean.file(name, await zip.file(name).async("uint8array"), { createFolders: false });
  }
  fs.writeFileSync(OUT, await clean.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
  console.log("wrote", OUT);
})();
