# -*- coding: utf-8 -*-
"""蓄電池がないとき（K＝0）の値差収益 π(0) の年度の間の変化を、要因に分ける（Shapley 値）。プレ報告会（2026-12-07）の指導教員の指摘(3)への対応。
「2035年度まで均衡点が増えない理由」: π(0) が採算ライン（年あたりの費用 − 容量収入）を上回る年度だけ K* ＞ 0 になる。
  2029 → 2035年度: π(0) が下がる（要因: 火力の入れ替え＝石油火力の廃止と石狩湾新港2号・3号の運転開始）
  2035 → 2040年度: π(0) が上がる（要因: 太陽光・風力の増加）
要因を「切る」＝その要因だけ基準の年の値に戻す（analysis/92 と同じやり方）。現行制度（μ＝0）と上乗せ入札の両方。
「基準の年の値」は、年 y のモデルで4つの要因を全部基準の年に戻した値。基準の年そのものの π(0) とは1〜2%ずれる（4つの要因以外の、年ごとに変わる前提が残るため）。
使い方: python analysis/101_v2_pi0_decomposition.py
出力: data/processed/v2_pi0_decomp_shapley.csv（要因ごとの Shapley 値）、v2_pi0_decomp_grid.csv（組み合わせごとの結果）
"""
import itertools, os, sys, time
from math import factorial

import numpy as np
import pandas as pd

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, ROOT)
from model import params as PR, merit as MO, simple as SM, balance as BAL  # noqa: E402

OUT = os.path.join(ROOT, "data", "processed")
P = 14_972.0
FACTORS = ["需要", "太陽光・風力", "地熱・バイオマス", "火力の入れ替え"]     # 2029年度以降に変わる要因（原子力と北本連系線は2029年度から変わらない）
KEYS = {"需要": ("demand_gwh", "dc_gwh"), "太陽光・風力": ("solar_mw", "selfcons_mw", "wind_mw"), "地熱・バイオマス": ("biomass_add_mw", "geo_add_mw")}
COLS = ("π", "値幅", "高い4時間", "安い4時間", "0.01円の時間", "μ", "平均価格")


def job(base_y, y, std, on, cal):
    sc = PR.SCENARIOS["主"]
    sy, s0 = PR.scenario_year(y, sc), PR.scenario_year(base_y, sc)
    for f, ks in KEYS.items():
        if not on[f]:
            for k in ks:
                sy[k] = s0[k]
    I = MO.inputs_future(sy, sc)
    orig, orig_amm = BAL.fleet, PR.ltda_ammonia
    if not on["火力の入れ替え"]:
        BAL.fleet = lambda year, drop=(): orig(base_y, drop)
        PR.ltda_ammonia = lambda year: orig_amm(base_y)
    try:
        T, _ = SM.run_year(I, cal, Ks=[0.0], P_list=(P,), standard=std, mode="commit", p_sched=P, drop=(), mustrun=None, losses="spot", shape="flat")
    finally:
        BAL.fleet, PR.ltda_ammonia = orig, orig_amm
    r = T.iloc[0]
    return {"基準の年": base_y, "年": y, "設計": "現行制度" if std else "上乗せ入札", **{f: int(on[f]) for f in FACTORS},
            "π": float(r["π(円/kW-年)"]), "値幅": float(r["日の値幅 高い4時間−安い4時間(円/kWh)"]), "高い4時間": float(r["高い4時間の平均(円/kWh)"]),
            "安い4時間": float(r["安い4時間の平均(円/kWh)"]), "0.01円の時間": float(r["0.01円の時間(h/年)"]), "μ": float(r["上乗せ μ(円/kWh)"]),
            "平均価格": float(r["平均価格（需要加重）"])}


def shapley(df, col):
    n = len(FACTORS)
    val = {tuple(int(r[f]) for f in FACTORS): r[col] for _, r in df.iterrows()}
    out = {}
    for i, f in enumerate(FACTORS):
        s = 0.0
        for S in itertools.product((0, 1), repeat=n):
            if S[i]:
                continue
            k = sum(S)
            S1 = list(S); S1[i] = 1
            s += factorial(k) * factorial(n - k - 1) / factorial(n) * (val[tuple(S1)] - val[S])
        out[f] = s
    return out


if __name__ == "__main__":
    cal = SM.calibration("commit", None)
    t0 = time.time()
    G, SH = [], []
    for base_y, y in ((2029, 2035), (2035, 2040), (2029, 2030), (2032, 2033)):     # 後の2つは、均衡点が0に戻る年度（2030、2033）の前後
        for std in (True, False):
            rows = [job(base_y, y, std, dict(zip(FACTORS, map(bool, S))), cal) for S in itertools.product((0, 1), repeat=len(FACTORS))]
            D = pd.DataFrame(rows)
            G.append(D)
            full, base = D[(D[FACTORS] == 1).all(1)].iloc[0], D[(D[FACTORS] == 0).all(1)].iloc[0]
            for col in COLS:
                sh = shapley(D, col)
                SH.append({"基準の年": base_y, "年": y, "設計": "現行制度" if std else "上乗せ入札", "指標": col, **sh, "合計": sum(sh.values()),
                           "基準の年の値": base[col], "年の値": full[col]})
    pd.concat(G).to_csv(os.path.join(OUT, "v2_pi0_decomp_grid.csv"), index=False, encoding="utf-8-sig")
    S = pd.DataFrame(SH)
    S.to_csv(os.path.join(OUT, "v2_pi0_decomp_shapley.csv"), index=False, encoding="utf-8-sig")
    pd.set_option("display.width", 250); pd.set_option("display.max_columns", 30)
    print(S[S["指標"].isin(["π", "値幅", "高い4時間", "安い4時間"])].round(2).to_string(index=False))
    print("秒", round(time.time() - t0, 1))
