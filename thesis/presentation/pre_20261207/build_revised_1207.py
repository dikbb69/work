# -*- coding: utf-8 -*-
"""プレ報告会（2026-12-07）のスライドに、指導教員の3つの指摘への対応を入れる。
入力: Drive の最新版（BM25F037_松葉大希_修士論文プレ報告会_Drive版_1207.pptx。2026-12-07 に Drive から落としたもの）。出力: 修正版の pptx。
  (1) p.5: 上乗せ入札 → 昼と夜の価格差 → 蓄電池の利益 → 参入、の経路を図で入れる
  (3) p.12: 2035年度まで増えない理由を右の文に入れる。補足4（値差収益と採算ライン）を足す
  (2) 補足5（需要が価格に反応する場合の試算）を足す
  変えたスライドと足したスライドには、読み上げ用の原稿をノートに入れる
数字の出所: data/processed/v2_table63.csv（値差収益・採算ライン・K*）、v2_demand_response_2040.csv（analysis/102）
使い方（thesis のフォルダで）:
  python presentation/pre_20261207/build_revised_1207.py
"""
import copy, os, sys
import pandas as pd
from pptx import Presentation
from pptx.util import Pt, Emu
from pptx.chart.data import CategoryChartData
from pptx.enum.chart import XL_CHART_TYPE, XL_MARKER_STYLE, XL_TICK_MARK, XL_TICK_LABEL_POSITION, XL_LABEL_POSITION
from pptx.enum.dml import MSO_LINE
from pptx.dml.color import RGBColor
from pptx.oxml import parse_xml
from pptx.oxml.ns import qn

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..", "..")
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "BM25F037_松葉大希_修士論文プレ報告会_Drive版_1207.pptx")
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, "BM25F037_松葉大希_修士論文プレ報告会_1207修正.pptx")
NS = ('xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
      'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"')
IN = 914400
BLUE, GRAY, ORANGE, INK, MUTE, GRID, AXIS = "1F6FD1", "8C8C8C", "E8641E", "1A1A1A", "595959", "D9D9D9", "BFBFBF"


def emu(x):
    return int(round(x * IN))


def esc(t):
    return t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def clr(c):
    return f'<a:srgbClr val="{c}"/>' if len(c) == 6 and all(ch in "0123456789ABCDEFabcdef" for ch in c) else f'<a:schemeClr val="{c}"/>'


def run(text, sz, bold=False, color="tx1"):
    b = ' b="1"' if bold else ""
    return f'<a:r><a:rPr lang="ja-JP" altLang="en-US" sz="{int(round(sz * 100))}"{b} dirty="0"><a:solidFill>{clr(color)}</a:solidFill></a:rPr><a:t>{esc(text)}</a:t></a:r>'


def para(runs, algn=None, marL=0, indent=0, spcBef=None, spcAft=None, bullet=False):
    a = f' algn="{algn}"' if algn else ""
    sb = f'<a:spcBef><a:spcPts val="{int(spcBef * 100)}"/></a:spcBef>' if spcBef else ""
    sa = f'<a:spcAft><a:spcPts val="{int(spcAft * 100)}"/></a:spcAft>' if spcAft else ""
    bu = '<a:buSzPct val="100000"/><a:buChar char="•"/>' if bullet else "<a:buNone/>"
    return f'<a:p><a:pPr marL="{marL}" indent="{indent}"{a}>{sb}{sa}{bu}</a:pPr>{"".join(runs)}</a:p>'


def xfrm(x, y, w, h):
    return f'<a:xfrm><a:off x="{emu(x)}" y="{emu(y)}"/><a:ext cx="{emu(w)}" cy="{emu(h)}"/></a:xfrm>'


def textbox(sid, name, x, y, w, h, paras, anchor="t"):
    return parse_xml(
        f'<p:sp {NS}><p:nvSpPr><p:cNvPr id="{sid}" name="{name}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>'
        f'<p:spPr>{xfrm(x, y, w, h)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln/></p:spPr>'
        f'<p:txBody><a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" rtlCol="0" anchor="{anchor}"/><a:lstStyle/>{"".join(paras)}</p:txBody></p:sp>')


def shape(sid, name, x, y, w, h, paras=None, fill="FFFFFF", line=None, prst="rect", anchor="ctr", inset=0.1, line_w=12700, dash=None):
    f = "<a:noFill/>" if fill is None else f"<a:solidFill>{clr(fill)}</a:solidFill>"
    d = f'<a:prstDash val="{dash}"/>' if dash else ""
    ln = "<a:ln><a:noFill/></a:ln>" if line is None else f'<a:ln w="{line_w}"><a:solidFill>{clr(line)}</a:solidFill>{d}</a:ln>'
    body = "".join(paras) if paras else '<a:p><a:endParaRPr lang="ja-JP" altLang="en-US"/></a:p>'
    return parse_xml(
        f'<p:sp {NS}><p:nvSpPr><p:cNvPr id="{sid}" name="{name}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>'
        f'<p:spPr>{xfrm(x, y, w, h)}<a:prstGeom prst="{prst}"><a:avLst/></a:prstGeom>{f}{ln}</p:spPr>'
        f'<p:txBody><a:bodyPr wrap="square" lIns="{emu(inset)}" tIns="{emu(0.03)}" rIns="{emu(inset)}" bIns="{emu(0.03)}" rtlCol="0" anchor="{anchor}"/><a:lstStyle/>{body}</p:txBody></p:sp>')


def next_id(slide):
    return max([int(e.get("id")) for e in slide.shapes._spTree.iter(qn("p:cNvPr"))] + [1]) + 1


def add(slide, el):
    slide.shapes._spTree.append(el)
    return el


def set_notes(slide, text):
    ns = slide.notes_slide
    if ns.notes_text_frame is None:                                 # 新しいスライド: ノートの枠を既存のスライドのノートから写す
        tree = ns.shapes._spTree
        for el in list(tree):
            if el.tag == qn("p:sp"):
                tree.remove(el)
        for shp in prs.slides[15].notes_slide.shapes:
            el = copy.deepcopy(shp._element)
            f = el.find(".//" + qn("a:fld"))
            if f is not None and f.find(qn("a:t")) is not None:
                f.find(qn("a:t")).text = str(list(prs.slides).index(slide) + 1)
            tree.append(el)
    ns.notes_text_frame.text = text


def numbered(points, sz_head=18, sz_body=16):
    """① 見出し（太字）＋ 説明、の並び（補足1 と同じ形）"""
    ps = []
    for i, (head, body) in enumerate(points):
        hs = [head] if isinstance(head, str) else list(head)        # 見出しを決めた位置で改行する（フォントが変わっても1文字だけ次の行に残らないように）
        rs = [run(hs[0], sz_head, True)]
        for h in hs[1:]:
            rs += [f'<a:br><a:rPr lang="ja-JP" altLang="en-US" sz="{sz_head * 100}" b="1" dirty="0"/></a:br>', run(h, sz_head, True)]
        ps.append(para(rs, marL=329184, indent=-329184, spcBef=16 if i else None, spcAft=3))
        ps.append(para([run(body, sz_body)], marL=329184, indent=0))
    return ps


prs = Presentation(SRC)

# ───────────────────────── (1) p.5 本研究の着眼点 ─────────────────────────
s5 = prs.slides[4]
sh = {s.name: s for s in s5.shapes}
sh["アイデアの見出し"].top = emu(4.31)
band, idea, why = sh["アイデアの帯"], sh["アイデア"], sh["固定する理由"]
band.top, band.height = emu(4.65), emu(1.46)
idea.top, idea.height = emu(4.71), emu(0.42)
ps = idea._element.txBody.findall(qn("a:p"))
assert len(ps) == 2 and "火力を維持する費用" in "".join(t.text for t in ps[1].iter(qn("a:t")))
idea._element.txBody.remove(ps[1])
for e in ps[0].find(qn("a:pPr")).findall(qn("a:spcAft")):
    ps[0].find(qn("a:pPr")).remove(e)
why.top = emu(6.23)
X0, BW, GAP, BY, BH = 0.85, 3.45, 0.64, 5.21, 0.76
chain = [("① 昼と夜の価格差が広がる", "夕方から夜の価格だけが上がる"),
         ("② 蓄電池の利益が増える", "昼に充電し、夕方から夜に放電する"),
         ("③ 蓄電池の参入が増える", "均衡点が大きくなる")]
for i, (head, body) in enumerate(chain):
    x = X0 + i * (BW + GAP)
    add(s5, shape(next_id(s5), f"経路{i + 1}", x, BY, BW, BH,
                  [para([run(head, 16, True)], algn="ctr", spcAft=2), para([run(body, 14)], algn="ctr")], fill="FFFFFF", line=None))
    if i < 2:
        add(s5, shape(next_id(s5), f"経路の矢印{i + 1}", x + BW + (GAP - 0.36) / 2, BY + BH / 2 - 0.17, 0.36, 0.34, fill="accent1", prst="rightArrow"))
set_notes(s5, "\n".join([
    "【指摘(1)：経路を、ここで口頭でも言い切る】",
    "現行制度では、火力は収入の不足を、容量市場などスポット市場の外で回収します。本研究は、これを入札価格への上乗せで回収する仮想の設計と比べます。",
    "上乗せ入札で蓄電池の参入が増える経路は、3段階です。",
    "第1に、上乗せで上がるのは、火力が価格を決める夕方から夜の価格だけです。再エネが余る昼の価格は下限のままなので、昼と夜の価格差、つまり1日の値幅が広がります。",
    "第2に、蓄電池は昼に充電して夕方から夜に放電するので、値幅が広がると、運用の利益である値差収益が増えます。",
    "第3に、利益が増えると採算が合う量が増えるので、蓄電池の参入の均衡点が大きくなります。",
    "このあとのモデルと結果は、この3段階を数字で確かめるものです。"]))

# ───────────────────────── (3) p.12 分析結果①：導入量 ─────────────────────────
s12 = prs.slides[11]
t13 = [s for s in s12.shapes if s.name == "Text 13"][0]
ps = t13._element.txBody.findall(qn("a:p"))
assert len(ps) == 3
new = ["2035年度まで：収入が費用に届かない。2030年度から再エネの設備がほぼ横ばいで、値幅が広がらない（補足4）",
       "2036年度から：再エネが5年で約2倍に増えて値幅が広がり、採算が合い始める"]
for p_, txt in zip(ps[:2], new):
    rs = p_.findall(qn("a:r"))
    rs[0].find(qn("a:t")).text = txt
    for r_ in rs[1:]:
        p_.remove(r_)
set_notes(s12, "\n".join([
    "【指摘(3)：2035年度まで均衡点が増えない理由】",
    "2035年度まで均衡点がほぼ0なのは、蓄電池の収入が費用に届かないためです。",
    "2029年度までは、建設費が高く、容量収入もまだ小さいためです。",
    "2030年度からは、理由が2つあります。1つ目に、再エネの設備が、OCCTOの供給計画では2030年度から2035年度にほとんど増えません（608万kW → 631万kW）。昼の安い時間が増えず、値幅が広がりません。",
    "2つ目に、2030年度と2033年度に新しいLNG火力が動き始めて石油火力に置き換わり、夕方の価格が下がります。",
    "この間、蓄電池の建設費は下がりますが、値差収益も同じように下がるため、採算が合いません。",
    "2036年度からは、第7次エネルギー基本計画の2040年度の見通しに向けて、再エネが5年で約2倍に増える前提です。価格が下限になる時間が増えて値幅が広がり、採算が合い始めます。（図は補足4）",
    "",
    "※「2030年度までは再エネが増えているのに、なぜ均衡点が増えないのか」と聞かれたら：2026 → 2030年度に再エネは407 → 608万kW に増え、値差収益も少し増える（現行制度で2026年度 9,008 → 2029年度 9,993円/kW-年）。ただ、この時期は採算ラインが高い（2026年度 16,503円、2027年度 11,626円）。建設費が高く、容量価格も上がる途中（2026年度 8,749 → 2029年度 14,972円/kW）のため。2028〜29年度に値差収益がわずかに上回り、均衡点が4〜17万kW になる。2030年度に石油火力がLNG火力に入れ替わって夕方の価格が下がり、再び0になる。",
    "※「現実には蓄電池の導入が進んでいるのでは」と聞かれたら：この図は、補助金や長期脱炭素電源オークションに頼らず、スポット市場の値差収益と容量収入だけで採算が合う量。既設と長期脱炭素電源オークションの落札分（計 約99万kW）は別にあり、市場の収入だけでこれを超えるのは、上乗せ入札で2038年度、現行制度で2039年度。",
    "※「2036年度から急に増えるのは前提のせいでは」と聞かれたら：そのとおりで、再エネの設備を「2035年度まではOCCTOの供給計画、2040年度は第7次エネルギー基本計画の見通し」とつないだ前提による。再エネがもっと早く増えれば、採算が合い始める時期も早まる。2つの設計の差が開く向きは変わらない。"]))

# ───────────────────────── 補足のスライドを足す ─────────────────────────
base = prs.slides[15]                                               # 補足1（同じレイアウトと見出しの形を使う）
layout = base.slide_layout


def new_slide(title, lead, footer=None):
    s = prs.slides.add_slide(layout)
    tree = s.shapes._spTree
    for el in list(tree):
        if el.tag in (qn("p:sp"), qn("p:pic"), qn("p:graphicFrame"), qn("p:grpSp"), qn("p:cxnSp")):
            tree.remove(el)
    for shp in base.shapes:
        if not shp.is_placeholder:
            continue
        el = copy.deepcopy(shp._element)
        c = el.find(".//" + qn("p:cNvPr"))
        for e in c.findall(qn("a:extLst")):
            c.remove(e)
        tree.append(el)
        ph = el.find(".//" + qn("p:ph"))
        idx, typ = ph.get("idx"), ph.get("type")
        if typ == "title":
            el.find(".//" + qn("a:t")).text = title
        elif typ == "sldNum":
            el.find(".//" + qn("a:fld")).find(qn("a:t")).text = str(len(prs.slides))
        elif idx == "100":
            el.find(".//" + qn("a:t")).text = lead
        elif idx == "102" and footer:
            tb = el.find(qn("p:txBody"))
            for p_ in tb.findall(qn("a:p")):
                tb.remove(p_)
            tb.append(parse_xml(f'<a:p {NS}><a:pPr marL="0" indent="0" algn="l"><a:buNone/></a:pPr><a:r><a:rPr lang="ja-JP" altLang="en-US" sz="1200" dirty="0"><a:solidFill><a:schemeClr val="tx2"/></a:solidFill></a:rPr><a:t>{esc(footer)}</a:t></a:r></a:p>'))
    return s


def style_axes_text(chart, sz=14, color=MUTE):
    chart.font.size = Pt(sz)
    chart.font.color.rgb = RGBColor.from_string(color)


def plot_layout(chart, x, y, w, h):
    pa = chart._chartSpace.find(".//" + qn("c:plotArea"))
    old = pa.find(qn("c:layout"))
    if old is not None:
        pa.remove(old)
    pa.insert(0, parse_xml('<c:layout xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:manualLayout><c:layoutTarget val="inner"/><c:xMode val="edge"/><c:yMode val="edge"/>'
                           f'<c:x val="{x}"/><c:y val="{y}"/><c:w val="{w}"/><c:h val="{h}"/></c:manualLayout></c:layout>'))


def no_border(chart):
    cs = chart._chartSpace
    for parent in (cs, cs.find(".//" + qn("c:plotArea"))):
        sp = parent.find(qn("c:spPr"))
        if sp is not None:
            parent.remove(sp)
    C = 'xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"'
    sp = f'<c:spPr {C}><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr>'
    cs.find(".//" + qn("c:plotArea")).append(parse_xml(sp))
    tx = cs.find(qn("c:txPr"))
    (tx.addprevious if tx is not None else cs.find(qn("c:chart")).addnext)(parse_xml(sp))


# ───────────────────────── 補足4: 2035年度まで増えない理由 ─────────────────────────
T = pd.read_csv(os.path.join(ROOT, "data", "processed", "v2_table63.csv"), encoding="utf-8-sig")
T = T[T["シナリオ"] == "主"]
cases = list(dict.fromkeys(T["場合"]))
up = T[T["場合"] == "スポットで回収（主）"].set_index("年")
cur = T[T["場合"] == "すべて市場外"].set_index("年")              # 現行制度: 火力は収入不足をすべてスポット市場の外で回収する（μ＝0）
assert abs(float(up.loc[2040, "採算が合う量 K*(万kW)"]) - 202.1) < 0.1 and abs(float(cur.loc[2040, "採算が合う量 K*(万kW)"]) - 132.7) < 0.1
years = list(range(2026, 2041))
pi_up, pi_cur, line = [float(up.loc[y, "π 0万kW"]) for y in years], [float(cur.loc[y, "π 0万kW"]) for y in years], [float(up.loc[y, "参入のしきい値"]) for y in years]
ks_up, ks_cur = [float(up.loc[y, "採算が合う量 K*(万kW)"]) for y in years], [float(cur.loc[y, "採算が合う量 K*(万kW)"]) for y in years]
for y, a, b, c, d, e in zip(years, pi_up, pi_cur, line, ks_up, ks_cur):
    assert (a > c) == (d > 0) and (b > c) == (e > 0), (y, a, b, c, d, e)      # 値差収益が採算ラインを上回る年だけ K* ＞ 0
pd.DataFrame({"年度": years, "値差収益 上乗せ入札 K=0(円/kW-年)": pi_up, "値差収益 現行制度 K=0(円/kW-年)": pi_cur, "採算ライン(円/kW-年)": line,
              "K* 上乗せ入札(万kW)": ks_up, "K* 現行制度(万kW)": ks_cur}).to_csv(os.path.join(HERE, "figA2_data.csv"), index=False, encoding="utf-8-sig")

s19 = new_slide("補足4　2035年度まで均衡点が増えない理由", "値差収益が採算ラインをはっきり上回るのは、再エネが急増する2036年度から",
                "注）値差収益は、蓄電池の量が0のときの値。採算ライン ＝ 年あたりの費用 − 容量収入。上回る年度に参入が起きる")
add(s19, textbox(next_id(s19), "図の題", 0.6, 1.30, 7.6, 0.30, [para([run("図A2　蓄電池1kWの値差収益と採算ライン（北海道）", 16, True)])], anchor="b"))
cd = CategoryChartData()
cd.categories = [str(y) if y in (2026, 2030, 2035, 2040) else "" for y in years]
cd.add_series("値差収益（上乗せ入札）", pi_up)
cd.add_series("値差収益（現行制度）", pi_cur)
cd.add_series("採算ライン", line)
CX, CY, CW, CH = 0.6, 1.62, 7.15, 4.95
gf = s19.shapes.add_chart(XL_CHART_TYPE.LINE_MARKERS, emu(CX), emu(CY), emu(CW), emu(CH), cd)
gf.name = "Chart A2"
ch = gf.chart
ch.has_legend, ch.has_title = False, False
style_axes_text(ch)
PX, PY, PW, PH = 0.105, 0.08, 0.68, 0.80
plot_layout(ch, PX, PY, PW, PH)
VMAX = 18000
va, ca = ch.value_axis, ch.category_axis
va.maximum_scale, va.minimum_scale, va.major_unit = VMAX, 0, 3000
va.has_major_gridlines = True
va.major_gridlines.format.line.color.rgb = RGBColor.from_string(GRID)
va.major_gridlines.format.line.width = Pt(1)
va.format.line.fill.background()
va.major_tick_mark = va.minor_tick_mark = XL_TICK_MARK.NONE
va.tick_labels.number_format, va.tick_labels.number_format_is_linked = "#,##0", False
ca.format.line.color.rgb = RGBColor.from_string(AXIS)
ca.format.line.width = Pt(1)
ca.major_tick_mark = ca.minor_tick_mark = XL_TICK_MARK.NONE
ca.tick_label_position = XL_TICK_LABEL_POSITION.LOW
for ser, col, dash in zip(ch.plots[0].series, (BLUE, GRAY, ORANGE), (None, None, MSO_LINE.DASH)):
    ser.smooth = False
    ser.format.line.color.rgb = RGBColor.from_string(col)
    ser.format.line.width = Pt(3)
    if dash:
        ser.format.line.dash_style = dash
        ser.marker.style = XL_MARKER_STYLE.NONE
    else:
        ser.marker.style, ser.marker.size = XL_MARKER_STYLE.CIRCLE, 6
        ser.marker.format.fill.solid()
        ser.marker.format.fill.fore_color.rgb = RGBColor.from_string(col)
        ser.marker.format.line.color.rgb = RGBColor.from_string(col)
no_border(ch)
yv = lambda v: CY + CH * (PY + PH * (1 - v / VMAX))                 # 値 → スライド上の高さ（インチ）
xr = CX + CW * (PX + PW)                                            # 図の右端
add(s19, textbox(next_id(s19), "軸の単位", CX, CY - 0.02, 2.0, 0.30, [para([run("（円/kW-年）", 14, False, MUTE)])]))
add(s19, textbox(next_id(s19), "年度", xr + 0.05, yv(0) + 0.06, 1.0, 0.30, [para([run("（年度）", 14, False, MUTE)])]))
add(s19, textbox(next_id(s19), "線の名前 上乗せ", xr + 0.12, yv(pi_up[-1]) - 0.30, 1.5, 0.60,
                 [para([run("値差収益", 14, True)]), para([run("上乗せ入札", 14, True, "accent1")])], anchor="ctr"))
add(s19, textbox(next_id(s19), "線の名前 現行", xr + 0.12, yv(pi_cur[-1]) - 0.30, 1.5, 0.60,
                 [para([run("値差収益", 14, True)]), para([run("現行制度", 14, True, GRAY)])], anchor="ctr"))
add(s19, textbox(next_id(s19), "線の名前 採算ライン", xr + 0.12, yv(line[-1]) - 0.30, 1.5, 0.60,
                 [para([run("採算ライン", 14, True, "accent2")]), para([run("費用 − 容量収入", 12, False, MUTE)])], anchor="ctr"))
add(s19, textbox(next_id(s19), "3つの文", 7.95, 1.50, 4.78, 4.95, numbered([
    (("① 2029年度まで：", "採算ラインが高い"), "建設費が高く、容量収入もまだ小さい。採算ラインは年々下がる"),
    (("② 2030〜35年度：", "値差収益が下がる"), "再エネの設備がほぼ横ばい（2030年度 608 → 2035年度 631万kW）。石油火力がLNG火力に入れ替わり、夕方の価格が下がる"),
    (("③ 2036年度から：", "値差収益が上がる"), "再エネが5年で約2倍（631 → 1,313万kW）に増え、値幅が広がる")])))
set_notes(s19, "\n".join([
    "【指摘(3)の補足】値差収益（蓄電池の量が0のとき）と、採算ライン（年あたりの費用 − 容量収入）を年度ごとに比べた図。値差収益が採算ラインを上回る年度だけ、蓄電池が参入する（均衡点 ＞ 0）。",
    f"・採算ライン：2026年度 {line[0]:,.0f}円 → 2029年度 {line[3]:,.0f}円 → 2035年度 {line[9]:,.0f}円 → 2040年度 {line[14]:,.0f}円/kW-年。建設費の低下と容量価格の上昇による（容量価格は2026年度 8,749 → 2029年度 14,972円/kW。2030年度からは一定で、下がるのは建設費の分）。",
    f"・2029年度まで：再エネは2026 → 2030年度に407 → 608万kW に増え、値差収益も少し増える（現行制度で {pi_cur[0]:,.0f} → {pi_cur[3]:,.0f}円）。ただ、採算ラインのほうが高い。2028〜29年度にわずかに上回る。",
    f"・値差収益（現行制度）：2029年度 {pi_cur[3]:,.0f}円 → 2035年度 {pi_cur[9]:,.0f}円。この減少を要因に分けると、火力の入れ替え（石油火力の廃止、石狩湾新港2号・3号の運転開始）が約−3,900円、再エネの増加が約＋500円、需要の増加はほぼ0。夕方の高い4時間の平均価格が約15円 → 約12円/kWh に下がる。",
    f"・2035 → 2040年度：値差収益は現行制度で {pi_cur[9]:,.0f} → {pi_cur[14]:,.0f}円、上乗せ入札で {pi_up[9]:,.0f} → {pi_up[14]:,.0f}円。増加のほぼすべてが再エネの増加による。",
    "・2028〜29年度や2032年度に小さな山があるのは、値差収益と採算ラインがほぼ同じ水準で、わずかに上回る年があるため。",
    "・2036年度から急に増えるのは、再エネの設備を「2035年度まではOCCTOの供給計画、2040年度は第7次エネルギー基本計画の見通し」とつないだ前提による。"]))

# ───────────────────────── 補足5: 需要が価格に反応する場合 ─────────────────────────
DRT = pd.read_csv(os.path.join(ROOT, "data", "processed", "v2_demand_response_2040.csv"), encoding="utf-8-sig")


def res(tag):
    gran, mode, eps = tag.split("_")
    r = DRT[(DRT["料金"] == gran) & (DRT["型"] == mode) & (abs(DRT["ε"] - float(eps)) < 1e-9)]
    assert len(r) == 1, tag
    return r.iloc[0].to_dict()


r0 = res("なし_conserve_0.0")
c1, c3 = res("evening_conserve_0.1"), res("evening_conserve_0.3")       # 夕方から夜（16〜23時）の需要だけが減る
m1, m3 = res("evening_shiftfix_0.1"), res("evening_shiftfix_0.3")       # 減らした分が、同じ日の安い4時間に移る
a1, a3 = res("tou_conserve_0.1"), res("tou_conserve_0.3")               # 参考: すべての時間帯で反応する
K_CUR = 132.7
kk = lambda r: r["K*(万kW)"]
mu = lambda r: r["μ(円/kWh)"]
pay = lambda r: r["負担の増加 支払い 主（全国の需要家）(億円/年)"]
cs = lambda r: r["負担の増加 消費者余剰（支払い＋減らした消費の価値）(億円/年)"]
ev = lambda r: -r["17〜21時の需要の変化(万kW)"]
print("K*:", [round(kk(r), 1) for r in (r0, c1, c3, m1, m3, a1, a3)], "μ:", [round(mu(r), 2) for r in (r0, c1, c3, m1, m3, a1, a3)],
      "負担:", [round(pay(r)) for r in (r0, c1, c3, m1, m3, a1, a3)])
assert abs(kk(r0) - 202.1) < 0.1 and min(kk(r) for r in (c1, c3, m1, m3, a1, a3)) > K_CUR
r10 = lambda x: f"{round(x, -1):.0f}"
s20 = new_slide("補足5　需要が価格に反応する場合（試算）", "需要が反応すると均衡点は小さくなるが、現行制度を上回る点は変わらない",
                "注）16〜23時の価格の上昇が小売価格（25円/kWh）に転嫁されると仮定。「昼に移る」は、減らした分を同じ日の安い4時間に移す場合")
add(s20, textbox(next_id(s20), "図の題", 0.6, 1.30, 7.3, 0.30, [para([run("図A3　需要が反応する場合の均衡点（2040年度、万kW）", 16, True)])], anchor="b"))
for i, (lab, col) in enumerate((("上乗せ入札", "accent1"), ("現行制度", "accent3"))):
    add(s20, shape(next_id(s20), f"凡例{i + 1}", 0.6 + i * 2.3, 1.76, 0.34, 0.09, fill=col))
    add(s20, textbox(next_id(s20), f"凡例の名前{i + 1}", 1.04 + i * 2.3, 1.66, 1.6, 0.30, [para([run(lab, 14)])], anchor="ctr"))
cd = CategoryChartData()
cd.categories = ["反応しない（本報告）", "需要が減る（弾力性0.1）", "需要が減る（弾力性0.3）", "昼に移る（弾力性0.1）", "昼に移る（弾力性0.3）"]
cd.add_series("上乗せ入札", [kk(r0), kk(c1), kk(c3), kk(m1), kk(m3)])
cd.add_series("現行制度", [K_CUR] * 5)
gf = s20.shapes.add_chart(XL_CHART_TYPE.BAR_CLUSTERED, emu(0.6), emu(1.98), emu(7.2), emu(4.62), cd)
gf.name = "Chart A3"
ch = gf.chart
ch.has_legend, ch.has_title = False, False
style_axes_text(ch, 14, INK)
pl = ch.plots[0]
pl.gap_width, pl.overlap = 50, 0
pl.has_data_labels = True
dl = pl.data_labels
dl.number_format, dl.number_format_is_linked, dl.show_value = "0", False, True
dl.position = XL_LABEL_POSITION.OUTSIDE_END
dl.font.size = Pt(14)
dl.font.color.rgb = RGBColor.from_string(INK)
for ser, col in zip(pl.series, (BLUE, GRAY)):
    ser.format.fill.solid()
    ser.format.fill.fore_color.rgb = RGBColor.from_string(col)
    ser.invert_if_negative = False
va, ca = ch.value_axis, ch.category_axis
va.maximum_scale, va.minimum_scale = 260, 0
va.has_major_gridlines = False
va.visible = False
ca.reverse_order = True
ca.format.line.color.rgb = RGBColor.from_string(AXIS)
ca.major_tick_mark = ca.minor_tick_mark = XL_TICK_MARK.NONE
no_border(ch)
add(s20, textbox(next_id(s20), "3つの文", 7.95, 1.50, 4.78, 4.95, numbered([
    (("① 夕方から夜の需要が減る場合：", "均衡点は少し小さくなる"),
     f"{kk(r0):.0f} → {kk(c3):.0f}〜{kk(c1):.0f}万kW。火力の販売量が減り、同じ額を回収するための上乗せが大きくなる（{mu(r0):.1f} → {mu(c1):.1f}〜{mu(c3):.1f}円/kWh）ので、値幅はあまり縮まらない"),
    (("② 減らした分が昼に移る場合：", "均衡点はさらに小さくなる"), f"{kk(m3):.0f}〜{kk(m1):.0f}万kW。昼に移る需要は、蓄電池の充電と同じ働きをする"),
    (("③ 需要家の負担の増加は、", "やや小さくなる"), f"529 → 約{r10(pay(c3))}〜{r10(pay(c1))}億円（①の場合）。使う量が減るため")])))
set_notes(s20, "\n".join([
    "【指摘(2)：上乗せで夕方から夜の価格が上がると、需要が減るのではないか】",
    "本報告のモデルは、需要が価格に反応しないと置いています。短期の電力需要の価格弾力性は小さいという実証と、蓄電池の参入を扱う先行研究（Butters et al. 2025 など）と同じ扱いです。そのうえで、反応する場合を試算しました。",
    "置き方：現行制度と比べた夕方から夜（16〜23時）の価格の上昇が、小売価格（25円/kWh）にそのまま転嫁され、その時間帯の需要が弾力性0.1または0.3で反応する（2040年度）。",
    f"① 夕方から夜の需要が減る場合：17〜21時の需要は{ev(c1):.0f}万kW（弾力性0.1）〜{ev(c3):.0f}万kW（0.3）減る。均衡点は{kk(r0):.0f} → {kk(c1):.0f}万kW（0.1）、{kk(c3):.0f}万kW（0.3）で、少し小さくなる。"
    f"夕方の需要が減ると夕方の価格は下がる方向だが、火力の販売量も減る（{r0['火力の発電量(TWh)']:.1f} → {c1['火力の発電量(TWh)']:.1f}〜{c3['火力の発電量(TWh)']:.1f} TWh）ので、"
    f"同じ額を回収するための上乗せが大きくなり（{mu(r0):.2f} → {mu(c1):.2f}〜{mu(c3):.2f}円/kWh）、値幅の縮小を打ち消す。",
    f"② 減らした分が昼に移る場合（同じ日の安い4時間に移す）：均衡点は{kk(m1):.0f}万kW（弾力性0.1）、{kk(m3):.0f}万kW（0.3）。昼に移る需要は蓄電池の充電と同じ働きをするので、その分だけ蓄電池の参入が減る。",
    "どの場合も、現行制度の133万kWを上回る。上乗せ入札のほうが蓄電池の参入が多い、という結論は変わらない。",
    f"③ 需要家の負担の増加（支払い）：①の場合は 529億円 → 約{r10(pay(c1))}億円（弾力性0.1）、約{r10(pay(c3))}億円（0.3）。使う量を減らした結果でもあり、減らした消費の価値（卸価格で評価）を足すと約{r10(cs(c1))}億円、約{r10(cs(c3))}億円でほぼ同じ。"
    f"②の場合は約{r10(pay(m1))}〜{r10(pay(m3))}億円。",
    f"参考：すべての時間帯の需要が反応する置き方（月×時刻ごとの価格差に反応）では、需要は{-a1['需要の変化(%)']:.1f}〜{-a3['需要の変化(%)']:.1f}%減り、上乗せは{mu(a1):.1f}〜{mu(a3):.1f}円/kWh に上がって、均衡点は{kk(a1):.0f}万kWでほぼ変わらない。",
    "限界：弾力性の値は仮定（秋山・細江 2007 の地域別の短期の推計 0.07〜0.33 を参考）。現行制度の側の需要は動かしていない。"]))

prs.save(OUT)
print("saved", OUT, "slides", len(prs.slides))
