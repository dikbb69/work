# -*- coding: utf-8 -*-
"""プレ報告会（2026-12-07）の PowerPoint 用に、図の元データを JSON に書き出す。

  python presentation/pre_20261207/export_deck_data.py   （thesis/ で実行）

出力: presentation/pre_20261207/deck_data.json（build_deck.js が読む）
入力: data/processed/v2_hourly_price_by_rule.csv, v2_table63.csv, simple_source_scenarios.csv
"""
import json
import os

import pandas as pd

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
PROC = os.path.join(ROOT, "data", "processed")
STOCK = 98.8


def r(v, n=2):
    return round(float(v), n)


def hourly():
    H = pd.read_csv(os.path.join(PROC, "v2_hourly_price_by_rule.csv"))
    H = H[(H["年"] == 2040) & (H["K(万kW)"] == 100)]
    a = H[H["回収方法"] == "スポット回収"].sort_values("時刻")
    b = H[H["回収方法"] == "燃料費入札"].sort_values("時刻")
    return {
        "hours": [int(h) for h in a["時刻"]],
        "spot": [r(v) for v in a["価格(円/kWh)"]],
        "fuel": [r(v) for v in b["価格(円/kWh)"]],
        "charge_hours": sorted(int(h) for h in a.nlargest(5, "充電(MW)")["時刻"]),
        "discharge_hours": sorted(int(h) for h in a.nlargest(5, "放電(MW)")["時刻"]),
    }


def path():
    T = pd.read_csv(os.path.join(PROC, "v2_table63.csv"))
    T = T[(T["シナリオ"] == "主") & (T["年"] <= 2040)]
    col = "採算が合う量 K*(万kW)"
    a = T[T["場合"] == "スポットで回収（主）"].sort_values("年")
    b = T[T["場合"] == "すべて市場外"].sort_values("年")
    return {
        "years": [int(y) for y in a["年"]],
        "spot": [r(v, 1) for v in a[col]],
        "fuel": [r(v, 1) for v in b[col]],
        # 既設と LTDA の落札分の導入の経路（経路の量のうち 98.8万kW までの部分）
        "stock": [r(min(v, STOCK), 1) for v in a["経路の量(万kW)"]],
    }


def mix():
    S = pd.read_csv(os.path.join(PROC, "simple_source_scenarios.csv"))
    D = S[S["年"] == 2040]
    name = {"spot": "スポットで回収（主）", "fuel": "すべて市場外"}
    units = {"なし": 0, "3号だけ": 1, "3号＋1号": 2, "3基": 3}
    ycol = "市場だけで入る量(万kW)"
    out = {}
    for g, key in (("太陽光", "solar"), ("風力", "wind"), ("原子力", "nuclear")):
        panel = {}
        for lab, case in name.items():
            d = D[(D["場合"] == case) & D["動かす電源"].isin([g, "主"])].copy()
            d["x"] = d["泊"].map(units) if g == "原子力" else d[f"{g}(万kW)"]
            d = d.sort_values("x")
            panel[lab] = {"x": [r(v, 0) for v in d["x"]], "y": [r(v, 1) for v in d[ycol]]}
            base = d[d["動かす電源"] == "主"].iloc[0]
            panel[lab + "_base"] = [r(base["x"], 0), r(base[ycol], 1)]
        out[key] = panel
    return out


DAY = "2025-05-13"  # 電力の仕組みの説明に使う日（太陽光が多い春の平日。8〜14時は価格が下限）


def day_profile():
    """北海道エリアの1日の実績（1時間ごと、万kW と 円/kWh）。出所は北電NW のエリア需給実績と JEPX。"""
    P = pd.read_csv(os.path.join(PROC, "hokkaido_hourly_panel.csv"), parse_dates=["ts"])
    x = P[P["ts"].dt.strftime("%Y-%m-%d") == DAY].sort_values("ts")
    mw = lambda s: [r(v / 10, 1) for v in s]  # MW → 万kW
    return {
        "date": DAY,
        "hours": [int(t.hour) for t in x["ts"]],
        "demand": mw(x["demand"]),
        "hydro_etc": mw(x["hydro"] + x["geothermal"] + x["biomass"] + x["nuclear"]),
        "wind": mw(x["wind"]),
        "solar": mw(x["solar"]),
        "thermal": mw(x["thermal"]),
        # 揚水・本州との連系・蓄電池の差し引き。＋は発電・受電、−はくみ上げ・送電
        "pump_link": mw(x["pumped"] + x["interconn"] + x["battery"].fillna(0)),
        "price": [r(v) for v in x["p_hokkaido"]],
    }


def basic_stats():
    """FY2023〜25 の1時間ごとの実績の基本統計量（需要・出力は万kW、価格は円/kWh）。"""
    P = pd.read_csv(os.path.join(PROC, "hokkaido_hourly_panel.csv"))
    x = P[P["fy"].isin([2023, 2024, 2025])]
    rows = []
    for col, name, div in (("demand", "需要（万kW）", 10), ("solar", "太陽光（万kW）", 10), ("wind", "風力（万kW）", 10),
                           ("thermal", "火力（万kW）", 10), ("p_hokkaido", "北海道の価格（円/kWh）", 1), ("p_tohoku", "東北の価格（円/kWh）", 1)):
        s = x[col] / div
        rows.append({"name": name, "mean": r(s.mean(), 1), "sd": r(s.std(), 1), "min": r(s.min(), 1), "max": r(s.max(), 1)})
    return {"n": int(len(x)), "rows": rows}


ROBUST = [  # (前提, スポット回収, 燃料費入札, 区分)。提出版の表C.1（2040年度の設置量、万kW）
    ("基準シナリオ", 202.1, 132.7, "基準"),
    ("東北の価格が北海道の再エネに連動", 368.4, 207.7, "需給と価格"),
    ("上乗せを燃料費に比例", 246.2, 132.7, "需給と価格"),
    ("燃料費 +20%", 231.1, 165.7, "需給と価格"),
    ("燃料費 −20%", 160.0, 98.8, "需給と価格"),
    ("需要が少ないケース", 234.3, 98.8, "需給と価格"),
    ("マストランなし", 174.0, 146.9, "需給と価格"),
    ("建設費の低下が速い", 349.3, 303.3, "費用と収入"),
    ("建設費の低下が遅い", 98.8, 98.8, "費用と収入"),
    ("調整係数を量に応じて下げる", 124.5, 98.8, "費用と収入"),
    ("寿命15年", 133.9, 98.8, "費用と収入"),
    ("割引率4%", 262.1, 203.1, "費用と収入"),
    ("割引率8%", 142.6, 98.8, "費用と収入"),
    ("実現率0.70", 161.4, 98.8, "費用と収入"),
    ("実現率0.90", 222.0, 152.8, "費用と収入"),
]

if __name__ == "__main__":
    data = {
        "hourly": hourly(),
        "path": path(),
        "mix": mix(),
        "day": day_profile(),
        "stats": basic_stats(),
        "robust": [{"label": a, "spot": b, "fuel": c, "group": d} for a, b, c, d in ROBUST],
    }
    with open(os.path.join(HERE, "deck_data.json"), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    print(json.dumps(data, ensure_ascii=False)[:3000])
