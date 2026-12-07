#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v2 のモデルの検証を季節ごとに分ける（プレ報告会のコメント「季節ごとのモデルの検証はしたのか」への対応、2026-12-07）

103 と同じ求め方（上乗せ前、受電の上限は運用容量）で FY2023〜25 を解き、日を季節に分けて、実績とモデルを比べる。
季節は、春（3〜5月）、夏（6〜8月）、秋（9〜11月）、冬（12〜2月）。
指標: 1日の値幅（高い4時間の平均 − 安い4時間の平均）の平均・決定係数・平均絶対誤差率、完全予見の値差の粗利、
      平均価格、高い4時間・安い4時間の平均、価格が下限になる時間。
出力: data/processed/v2_fit_by_season.csv（年度×季節、3年を合わせた季節別、年度の計）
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
from model import price as PZ

PROC = os.path.join(ROOT, "data", "processed")
FYS = (2023, 2024, 2025)
SEASONS = (("春（3〜5月）", (3, 4, 5)), ("夏（6〜8月）", (6, 7, 8)), ("秋（9〜11月）", (9, 10, 11)), ("冬（12〜2月）", (12, 1, 2)))
FLOOR = 0.011                                                  # 価格が下限（0.01円）とみなす線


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


def stats(pa, pm):
    sa, sm = spread(pa), spread(pm)
    va, vm = PZ.daily_value(pa).sum(), PZ.daily_value(pm).sum()
    return {"日数": len(sa),
            "値幅 実績": sa.mean(), "値幅 モデル": sm.mean(), "値幅の誤差(%)": (sm.mean() / sa.mean() - 1) * 100,
            "決定係数": r2(sa, sm), "平均絶対誤差率(%)": (np.abs(sm - sa) / sa).mean() * 100,
            "完全予見の粗利 実績(円/kW)": va, "完全予見の粗利 モデル(円/kW)": vm, "粗利の誤差(%)": (vm / va - 1) * 100,
            "平均価格 実績": pa.mean(), "平均価格 モデル": pm.mean(),
            "高い4時間 実績": np.sort(pa, 1)[:, -4:].mean(), "高い4時間 モデル": np.sort(pm, 1)[:, -4:].mean(),
            "安い4時間 実績": np.sort(pa, 1)[:, :4].mean(), "安い4時間 モデル": np.sort(pm, 1)[:, :4].mean(),
            "下限の時間 実績": int((pa <= FLOOR).sum()), "下限の時間 モデル": int((pm <= FLOOR).sum())}


def main():
    warnings.filterwarnings("ignore")
    pd.set_option("display.width", 250)
    pd.set_option("display.max_columns", 40)
    F = _load("89_v2_fit_direction.py")
    rows, pool = [], {s: ([], []) for s, _ in SEASONS}
    for fy in FYS:
        I, R = F.run(F.inputs(fy), fy, 1.0)
        pa, pm = I["p_act"], R["p0"]
        month = pd.date_range(f"{fy}-04-01", periods=len(pa), freq="D").month.values
        for s, ms in SEASONS:
            k = np.isin(month, ms)
            rows.append({"年度": fy, "季節": s, **stats(pa[k], pm[k])})
            pool[s][0].append(pa[k])
            pool[s][1].append(pm[k])
        rows.append({"年度": fy, "季節": "年度の計", **stats(pa, pm)})
    for s, _ in SEASONS:
        rows.append({"年度": "3年", "季節": s, **stats(np.vstack(pool[s][0]), np.vstack(pool[s][1]))})
    T = pd.DataFrame(rows)
    T.to_csv(os.path.join(PROC, "v2_fit_by_season.csv"), index=False, encoding="utf-8-sig")
    print(T.round(2).to_string(index=False))


if __name__ == "__main__":
    main()
