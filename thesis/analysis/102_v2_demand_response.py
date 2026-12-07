# -*- coding: utf-8 -*-
"""需要が価格に反応する場合の感応度（2040年度、基準シナリオ）。プレ報告会（2026-12-07）の指導教員の指摘(2)への対応。

置き方
  現行制度（燃料費で入札、μ＝0）の均衡の時間別の価格 p_cur（K＝現行制度の均衡点）を基準に、上乗せ入札の価格 p_up との差 Δp＝p_up−p_cur に需要が反応する。
    需要の倍率 m ＝ ((r ＋ Δp) / r)^(−ε)     r: 小売価格の水準（モデルの単位＝実際の円×k、既定は25円/kWh）、ε: 価格弾力性の絶対値
  料金の形 gran:
    flat    年平均の価格差（需要加重）に、どの時間も一律に反応する
    tou     月×時刻ごとの平均の価格差に反応する（すべての時間帯）
    evening tou と同じだが、夕方から夜（16〜23時）の需要だけが反応する
    hourly  各時間が、その時間の価格差に反応する（境目の時間が行き来して収束しにくい。参考）
  型 mode:
    conserve 減らすだけ
    shift    減らした分を、同じ日の（その月の平均価格が）安い4つの時刻に移す。移す先は繰り返しごとに選び直す（収束しにくい。参考）
    shiftfix shift と同じだが、移す先の時刻を現行制度の価格で固定する
解き方
  量 K を10万kW 刻みの格子で動かし、各 K で（価格 → 需要 → 価格 …）の不動点を解く。π(K) が採算ライン（しきい値）と等しくなる K* を、
  はさむ2つの格子点の線形補間で求める（本文の K* と同じ決め方）。最後に K* で解き直し、需要家の負担を付録B.4（analysis/95）と同じ式で計算する。
  負担の増加（支払い）＝上乗せ入札（反応した需要、K*）− 現行制度（もとの需要、K＝132.7、火力への kW の支払い X*）。
  減らした消費の価値＝Σ(D0−D1)×(p_cur＋Δp/2)÷k（需要曲線の下の面積を卸価格で測ったもの。小売価格で測ればもっと大きい）。
使い方: WORKERS=4 python analysis/102_v2_demand_response.py
  環境変数 CASES（"料金:型:ε" をカンマでつなぐ）、R_REAL（小売価格、円/kWh）、OUT_DIR（場合ごとの記録の置き場）
出力: data/processed/v2_demand_response_2040.csv
"""
import importlib.util, json, os, sys, time, warnings
warnings.filterwarnings("ignore")
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, ROOT)
import numpy as np, pandas as pd
from model import params as PR, merit as MO, simple as SM, entry as EN

HERE = os.environ.get("OUT_DIR") or os.path.join(ROOT, "data", "interim", "demand_response")   # 場合ごとの記録（git には入れない）
os.makedirs(HERE, exist_ok=True)
OUTCSV = os.path.join(ROOT, "data", "processed", "v2_demand_response_2040.csv")
P = 14_972.0
Y = 2040
K_CUR = 132.72028934379048        # 現行制度の均衡点（本文の基準）
X_STAR = 11_686.015857            # 現行制度と同じ結果になる、火力への kW の支払い（付録B.4 の B の点）
R_REAL = float(os.environ.get("R_REAL", "25"))


def threshold():
    return EN.annual_cost(Y) + PR.OM + PR.NET_FIX - PR.KAPPA_BATT * P


def base_inputs():
    sc = PR.SCENARIOS["主"]
    return MO.inputs_future(PR.scenario_year(Y, sc), sc)


def solve(I, cal, K, standard):
    T, _, st = SM.run_year(I, cal, Ks=[K], P_list=(P,), standard=standard, p_sched=P, drop=(), return_state=True)
    return T.iloc[0], st


def month_hour_mean(x, month, w=None):
    out = np.zeros_like(x, dtype=float)
    mon = month[:, 0] if getattr(month, "ndim", 1) == 2 else month
    for mth in range(1, 13):
        r = mon == mth
        if r.any():
            out[r] = (x[r].mean(0) if w is None else (x[r] * w[r]).sum(0) / np.maximum(w[r].sum(0), 1e-9))[None, :]
    return out


def response(I0, D0, p_up, p_cur, eps, r, gran, mode):
    dp = p_up - p_cur
    if gran == "flat":
        sig = np.full_like(dp, (dp * D0).sum() / D0.sum())
    elif gran == "tou":
        sig = month_hour_mean(dp, I0["month"], D0)
    elif gran == "evening":                                        # 夕方から夜（16〜23時）の需要だけが反応する
        sig = month_hour_mean(dp, I0["month"], D0)
        sig[:, :16] = 0.0
    else:
        sig = dp
    m = ((r + sig) / r) ** (-eps)
    if mode in ("shift", "shiftfix"):                              # shiftfix: 移す先の時刻を、現行制度の価格（月×時刻の平均）で固定する
        D1 = D0 * m
        cut = (D0 - D1).sum(1)
        prof = month_hour_mean(p_up if mode == "shift" else p_cur, I0["month"])
        order = np.argsort(prof, 1, kind="stable")[:, :4]
        add = np.zeros_like(D0)
        np.put_along_axis(add, order, np.repeat(cut[:, None] / 4.0, 4, 1), 1)
        m = (D1 + add) / D0
    return m


def run_case(spec):
    gran, mode, eps = spec
    tag = f"{gran}_{mode}_{eps}"
    logf = open(os.path.join(HERE, f"log_{tag}.txt"), "a", buffering=1)
    log = lambda *a: print(time.strftime("%H:%M:%S"), *a, file=logf)
    cal = SM.calibration("commit", None)
    k = cal["k"]
    r = R_REAL * k
    th = threshold()
    I0 = base_inputs()
    D0 = I0["D"].copy()
    yrs = D0.shape[0] / 365.25
    rowc, stc = solve(I0, cal, K_CUR, True)
    p_cur = stc["p"]
    msa = gran == "hourly"
    itmax = 14 if msa else 8
    state = {"m": np.ones_like(D0)}

    def eval_K(K):
        m = state["m"]
        prev, t0 = None, time.time()
        for it in range(1, itmax + 1):
            row, st = solve(dict(I0, D=D0 * m), cal, K, False)
            pi, mu = float(row["π(円/kW-年)"]), float(row["上乗せ μ(円/kWh)"])
            if eps == 0:
                break
            f = response(I0, D0, st["p"], p_cur, eps, r, gran, mode)
            gap = float(np.abs(f - m).mean())
            log(f"  K={K:.2f} it={it} π={pi:.1f} μ={mu:.4f} gap={gap:.2e} 需要={100 * ((D0 * m).sum() / D0.sum() - 1):+.3f}%")
            if prev is not None and abs(pi - prev[0]) < 1.0 and abs(mu - prev[1]) < 5e-4 and gap < 3e-5:
                break
            prev = (pi, mu)
            if msa:
                m = m + (f - m) / it
            else:
                m = f if it <= 3 else 0.5 * m + 0.5 * f
        state["m"] = m
        log(f"K={K:.2f} → π={pi:.1f}（しきい値 {th:.1f}） μ={mu:.4f} 繰り返し {it} 秒 {time.time() - t0:.0f}")
        return pi, row, st, m.copy(), it

    ev = {}
    K = 200.0
    ev[K] = eval_K(K)
    step = 10.0 if ev[K][0] > th else -10.0
    while True:
        K2 = K + step
        if K2 < 100 or K2 > 400:
            break
        ev[K2] = eval_K(K2)
        if (ev[K][0] - th) * (ev[K2][0] - th) <= 0:
            break
        K = K2
    lo, hi = sorted([K, K2])
    pl, ph = ev[lo][0], ev[hi][0]
    kstar = lo + (hi - lo) * (pl - th) / (pl - ph) if pl != ph else np.nan
    log(f"K* = {kstar:.2f}（{lo:.0f} と {hi:.0f} の間）")
    state["m"] = ev[lo][3] + (ev[hi][3] - ev[lo][3]) * (kstar - lo) / (hi - lo)
    pi, row, st, m, it = eval_K(kstar)
    p = st["p"]
    D1 = D0 * m
    dp = p - p_cur
    # 需要家の負担（付録B.4 の式）: 上乗せ入札（反応した需要、K*）− 現行制度（もとの需要、K_CUR）
    spec95 = importlib.util.spec_from_file_location("burden95", os.path.join(ROOT, "analysis", "95_v2_appendixB4_burden.py"))
    B95 = importlib.util.module_from_spec(spec95); spec95.loader.exec_module(B95)
    drop = B95.exit_drop()
    orig = MO.inputs_future

    def patched(sy, sc):
        I = orig(sy, sc)
        return dict(I, D=I["D"] * m) if int(I["year"]) == Y else I
    MO.inputs_future = patched
    try:
        up, upx = B95.solve_point("A", P, kstar, cal, drop)
    finally:
        MO.inputs_future = orig
    cur, curx = B95.solve_point("B", X_STAR, K_CUR, cal, drop)
    pay = {v: up[v] - cur[v] for v in ("主（全国の需要家）", "北海道の需要家の請求だけ", "感応度: ÷k をしない")}
    forgone = float(((D0 - D1) * (p_cur + dp / 2.0)).sum() * 1000 / yrs / 1e8 / k)       # 減らした消費の価値（需要曲線の下の面積、実際の円）
    hours = lambda a, b: slice(a, b)
    out = {"料金": gran, "型": mode, "ε": eps, "小売価格の水準(円/kWh)": R_REAL, "K*(万kW)": kstar, "格子": [lo, hi], "π 格子": [pl, ph], "K* での π": pi, "しきい値": th,
           "繰り返し（K* で）": it, "μ(円/kWh)": float(row["上乗せ μ(円/kWh)"]), "μ 実際の円": float(row["上乗せ μ(円/kWh)"]) / k,
           "日の値幅": float(row["日の値幅 高い4時間−安い4時間(円/kWh)"]), "高い4時間": float(row["高い4時間の平均(円/kWh)"]), "安い4時間": float(row["安い4時間の平均(円/kWh)"]),
           "0.01円の時間": float(row["0.01円の時間(h/年)"]), "需要(TWh)": float(D1.sum() / yrs / 1e6), "需要の変化(%)": float((D1.sum() / D0.sum() - 1) * 100),
           "17〜21時の需要の変化(%)": float((D1[:, 17:22].sum() / D0[:, 17:22].sum() - 1) * 100), "17〜21時の需要の変化(万kW)": float((D1[:, 17:22] - D0[:, 17:22]).mean() / 10.0),
           "10〜14時の需要の変化(%)": float((D1[:, 10:15].sum() / D0[:, 10:15].sum() - 1) * 100), "10〜14時の需要の変化(万kW)": float((D1[:, 10:15] - D0[:, 10:15]).mean() / 10.0),
           "価格差の平均(需要加重、モデルの円)": float((dp * D0).sum() / D0.sum()), "価格差 17〜21時": float(dp[:, 17:22].mean()), "価格差 10〜14時": float(dp[:, 10:15].mean()),
           "火力の発電量(TWh)": float(row["火力の発電量(TWh)"]), "抑制(TWh)": float(row["抑制(TWh)"]), "退出する号機": str(row["退出する号機"]),
           "負担の増加 支払い 主（全国の需要家）(億円/年)": pay["主（全国の需要家）"], "負担の増加 支払い 北海道の請求だけ(億円/年)": pay["北海道の需要家の請求だけ"],
           "負担の増加 支払い ÷k なし(億円/年)": pay["感応度: ÷k をしない"], "減らした消費の価値(億円/年)": forgone,
           "負担の増加 消費者余剰（支払い＋減らした消費の価値）(億円/年)": pay["主（全国の需要家）"] + forgone,
           "上乗せ: スポットの支払い(億円/年)": up["スポットの支払い Σp×需要(億円/年)"], "現行: スポットの支払い(億円/年)": cur["スポットの支払い Σp×需要(億円/年)"],
           "上乗せ: 容量市場の支払い(億円/年)": up["容量市場の支払い LTDA を除く(億円/年)"], "現行: 容量市場の支払い(億円/年)": cur["容量市場の支払い LTDA を除く(億円/年)"],
           "現行: 火力への kW の支払い(億円/年)": cur["火力への kW の支払い(億円/年)"], "上乗せ: μ（B.4 の解き直し）": up["上乗せ μ(円/kWh)"], "上乗せ: π（B.4 の解き直し）": up["π(円/kW-年)"],
           "格子の点": {str(kk): [float(v[0]), float(v[1]["上乗せ μ(円/kWh)"]), int(v[4])] for kk, v in ev.items()}}
    json.dump(out, open(os.path.join(HERE, f"res_{tag}.json"), "w"), ensure_ascii=False, indent=1)
    np.save(os.path.join(HERE, f"m_{tag}.npy"), m)
    log("done", json.dumps({kk: out[kk] for kk in ("K*(万kW)", "μ(円/kWh)", "需要の変化(%)", "負担の増加 支払い 主（全国の需要家）(億円/年)", "負担の増加 消費者余剰（支払い＋減らした消費の価値）(億円/年)")}, ensure_ascii=False))
    return out


if __name__ == "__main__":
    from concurrent.futures import ProcessPoolExecutor
    default = ("なし:conserve:0,evening:conserve:0.1,evening:conserve:0.3,evening:shiftfix:0.1,evening:shiftfix:0.3,"
               "tou:conserve:0.1,tou:conserve:0.2,tou:conserve:0.3,flat:conserve:0.1,flat:conserve:0.2,flat:conserve:0.3,"
               "tou:shiftfix:0.1,tou:shiftfix:0.3,tou:shift:0.1,tou:shift:0.3,hourly:conserve:0.1")
    cases = [(a, b, float(c)) for a, b, c in (s.split(":") for s in os.environ.get("CASES", default).split(","))]
    with ProcessPoolExecutor(max_workers=int(os.environ.get("WORKERS", "4"))) as ex:
        res = list(ex.map(run_case, cases, chunksize=1))
    S = pd.DataFrame([{kk: vv for kk, vv in r_.items() if not isinstance(vv, (list, dict))} for r_ in res])
    S.insert(3, "現行制度の K*(万kW)", K_CUR)
    S["K* での π としきい値の差"] = S["K* での π"] - S["しきい値"]
    S.to_csv(OUTCSV, index=False, encoding="utf-8-sig")
    pd.set_option("display.width", 320); pd.set_option("display.max_columns", 60)
    print(S[["料金", "型", "ε", "K*(万kW)", "μ(円/kWh)", "需要の変化(%)", "17〜21時の需要の変化(万kW)", "10〜14時の需要の変化(万kW)",
             "負担の増加 支払い 主（全国の需要家）(億円/年)", "負担の増加 消費者余剰（支払い＋減らした消費の価値）(億円/年)", "K* での π としきい値の差"]].round(2).to_string(index=False))
    print("wrote", OUTCSV)
