#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v2 のモデルの検証（プレ報告会の表4）: 1日の値幅の当てはまりと、FY2025 の決定係数が低い理由の内訳（2026-12-07）

1日の値幅 ＝ その日の価格の高い4時間の平均 − 安い4時間の平均。モデルは上乗せ前（燃料費で入札）、受電の上限は運用容量（基準）。
1. 年度ごとの当てはまり（表4 と同じ指標）と、3年の平均。完全予見の値差の粗利も並べる
2. FY2025 の誤差がどの日に集まっているか
   - 「夕方（16〜21時）の平均で、北海道の価格が東北より1円/kWh 以上高い日」の日数、誤差の2乗和に占める比、その日を除いた決定係数
   - 誤差の2乗が大きい日の上位10日・30日が、誤差の2乗和に占める比
   - 北海道の価格が東北より10円以上高い時間、北海道の火力のいちばん高い燃料費を超えた時間（東北は超えていない時間）、その時間の北本連系線の受電
3. 受電の上限を変えた場合（倍率、年間計画のマージンを引く、北海道が高かった時間だけ実績の受電を上限にする）の、1日の値幅の当てはまり
出力: data/processed/v2_fit_daily_spread.csv（1・2）、v2_fit_daily_spread_import.csv（3）
"""
import importlib.util
import os
import sys
import warnings

import numpy as np
import pandas as pd

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
sys.path.insert(0, ROOT)
from model import params as PR, balance as B, merit as MO, price as PZ, simple as SM

PROC = os.path.join(ROOT, "data", "processed")
FYS = (2023, 2024, 2025)
TOL = 0.005                                                    # 価格が一致しないとみなす差（円/kWh、89 と同じ）
EVENING = slice(16, 22)                                        # 夕方（16〜21時）
GAP_DAY = 1.0                                                  # 「北海道だけ高い日」の線（円/kWh）


def _load(name):
    spec = importlib.util.spec_from_file_location("m" + name.split("_")[0], os.path.join(HERE, name))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def spread(x):
    s = np.sort(x, 1)
    return s[:, -4:].mean(1) - s[:, :4].mean(1)


def r2(a, b):
    return float(1 - ((a - b) ** 2).sum() / ((a - a.mean()) ** 2).sum())


def fit(pa, pm):
    """表4 の指標（日ごとの値）"""
    sa, sm = spread(pa), spread(pm)
    return {"値幅 実績": sa.mean(), "値幅 モデル": sm.mean(), "誤差(%)": (sm.mean() / sa.mean() - 1) * 100, "決定係数": r2(sa, sm),
            "平均絶対誤差": np.abs(sm - sa).mean(), "平均絶対誤差率(%)": (np.abs(sm - sa) / sa).mean() * 100}


def main():
    warnings.filterwarnings("ignore")
    pd.set_option("display.width", 250)
    pd.set_option("display.max_columns", 40)
    F = _load("89_v2_fit_direction.py")
    rows, alt = [], []
    for fy in FYS:
        I0 = F.inputs(fy)
        I, R = F.run(I0, fy, 1.0)
        pa, pm, pt = I["p_act"], R["p0"], I["pT"]
        sa, sm = spread(pa), spread(pm)
        se = (sm - sa) ** 2
        gap = pa - pt
        hot = gap[:, EVENING].mean(1) > GAP_DAY                # 夕方に北海道だけ高い日
        vmax = np.nanmax(R["vc"], 2)                           # その時間の、北海道の火力のいちばん高い燃料費
        imp_a, imp_m = np.maximum(-I["X"], 0.0), np.maximum(-R["X"], 0.0)
        big = gap > 10.0
        top = np.sort(se)[::-1]
        va, vm = PZ.daily_value(pa).sum(), PZ.daily_value(pm).sum()
        rows.append({"年度": fy, "日数": len(sa), **fit(pa, pm),
                     "完全予見の粗利 実績(円/kW-年)": va, "完全予見の粗利 モデル(円/kW-年)": vm, "粗利の誤差(%)": (vm / va - 1) * 100,
                     "高い4時間の平均 実績": np.sort(pa, 1)[:, -4:].mean(), "高い4時間の平均 モデル": np.sort(pm, 1)[:, -4:].mean(),
                     "安い4時間の平均 実績": np.sort(pa, 1)[:, :4].mean(), "安い4時間の平均 モデル": np.sort(pm, 1)[:, :4].mean(),
                     "夕方に北海道だけ高い日(日)": int(hot.sum()), "その日の誤差の2乗和の比(%)": se[hot].sum() / se.sum() * 100,
                     "その日の値幅 実績": sa[hot].mean(), "その日の値幅 モデル": sm[hot].mean(),
                     "ほかの日の値幅 実績": sa[~hot].mean(), "ほかの日の値幅 モデル": sm[~hot].mean(),
                     "ほかの日だけの決定係数": r2(sa[~hot], sm[~hot]), "ほかの日だけの平均絶対誤差率(%)": (np.abs(sm - sa)[~hot] / sa[~hot]).mean() * 100,
                     "上位10日の誤差の2乗和の比(%)": top[:10].sum() / se.sum() * 100, "上位30日の誤差の2乗和の比(%)": top[:30].sum() / se.sum() * 100,
                     "北海道が高い時間": int((gap > TOL).sum()), "差が10円を超える時間": int(big.sum()),
                     "北海道≥30円で東北<30円の時間": int(((pa >= 30) & (pt < 30)).sum()),
                     "燃料費の最高を超えた時間（北海道だけ）": int(((pa > vmax + 0.01) & (pt <= vmax + 0.01) & (gap > TOL)).sum()),
                     "燃料費の最高（年平均）": float(np.nanmean(vmax)),
                     "北海道が高い時間の受電の中央値 実績(MW)": float(np.median(imp_a[gap > TOL])),
                     "北海道が高い時間の受電の中央値 モデル(MW)": float(np.median(imp_m[gap > TOL])),
                     "差が10円を超える時間の受電の中央値 実績(MW)": float(np.median(imp_a[big])) if big.any() else np.nan,
                     "差が10円を超える時間の受電の中央値 モデル(MW)": float(np.median(imp_m[big])) if big.any() else np.nan})
        # 3. 受電の上限を変えた場合
        alt.append({"年度": fy, "受電の上限": "運用容量（基準）", **fit(pa, pm)})
        for m in (0.5, 0.3):
            _, Rm = F.run(I0, fy, m)
            alt.append({"年度": fy, "受電の上限": f"運用容量×{m}", **fit(pa, Rm["p0"])})
        E, M = I0["link"]
        Ih = {**I0, "link": (E, np.where(gap > TOL, np.minimum(imp_a, float(M)), float(M)))}
        Rh = SM.dispatch(Ih, B.fleet(fy), mode="commit")
        cap = int((Rh["p0"] >= PR.PRICE_CAP - 1e-6).sum())
        alt.append({"年度": fy, "受電の上限": "北海道が高かった時間は実績の受電", **fit(pa, Rh["p0"]), "上限価格の時間": cap})
        alt.append({"年度": fy, "受電の上限": "同（上限価格の時間を60円に抑える）", **fit(pa, np.minimum(Rh["p0"], 60.0))})
        PR.LINK_RULE = "margin_both"
        Ig = MO.inputs_actual(fy)
        Rg = SM.dispatch(Ig, B.fleet(fy), mode="commit")
        PR.LINK_RULE = "opcap"
        alt.append({"年度": fy, "受電の上限": "年間計画のマージンを引く（両方向）", **fit(pa, Rg["p0"])})
    T = pd.DataFrame(rows)
    avg = {"年度": "3年の平均", "値幅 実績": T["値幅 実績"].mean(), "値幅 モデル": T["値幅 モデル"].mean(),
           "完全予見の粗利 実績(円/kW-年)": T["完全予見の粗利 実績(円/kW-年)"].mean(), "完全予見の粗利 モデル(円/kW-年)": T["完全予見の粗利 モデル(円/kW-年)"].mean()}
    avg["誤差(%)"] = (avg["値幅 モデル"] / avg["値幅 実績"] - 1) * 100
    avg["粗利の誤差(%)"] = (avg["完全予見の粗利 モデル(円/kW-年)"] / avg["完全予見の粗利 実績(円/kW-年)"] - 1) * 100
    T = pd.concat([T, pd.DataFrame([avg])], ignore_index=True)
    A = pd.DataFrame(alt)
    T.to_csv(os.path.join(PROC, "v2_fit_daily_spread.csv"), index=False, encoding="utf-8-sig")
    A.to_csv(os.path.join(PROC, "v2_fit_daily_spread_import.csv"), index=False, encoding="utf-8-sig")
    print(T.set_index("年度").T.round(3).to_string())
    print(A.round(3).to_string(index=False))


if __name__ == "__main__":
    main()
