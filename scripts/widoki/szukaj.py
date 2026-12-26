#!/usr/bin/env python3
"""Szuka najlepszego punktu widokowego w pobliżu: PYLIB=… python3 -I scripts/widoki/szukaj.py kanion|szczyt|woda <id> [promień m]
kanion: przepaść przed nami i ściana naprzeciwko; szczyt: cel z miejsca.json widoczny jak największy i niezasłonięty; woda: dużo tafli i góry za nią."""
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wypal as w
import numpy as np
rodz = sys.argv[1]
for id in sys.argv[2].split(','):
    M = json.load(open(w.K + '/scripts/widoki/miejsca.json'))[id]; R = float(sys.argv[3]) if len(sys.argv) > 3 else 1500; la0, lo0 = M.get('srodek', M['oko']); k = math.cos(math.radians(la0)); Z = 9000 if rodz != 'szczyt' else 20000
    n = 700; s = 2 * (Z + R) / n; g = (np.arange(n) - n / 2) * s; X, Y = np.meshgrid(g, -g); H = w.probki('t', 13 if rodz != 'szczyt' else 12, la0 + Y / 111320, lo0 + X / 111320 / k)[0][..., 0]
    W = w.pokrycie(la0 + Y / 111320, lo0 + X / 111320 / k, 3) if rodz == 'woda' else None
    h = lambda x, y, T=H: T[np.clip((n / 2 - y / s).astype(int), 0, n - 1), np.clip((x / s + n / 2).astype(int), 0, n - 1)]
    m = 41; q = np.linspace(-R, R, m); px, py = [a.ravel() for a in np.meshgrid(q, q)]; z0 = h(px, py); rs = np.geomspace(60, Z, 90); A = np.radians(np.arange(0, 360, 7.5))
    ex, ny = np.sin(A), np.cos(A); hx = px[:, None, None] + ex[None, :, None] * rs; hy = py[:, None, None] + ny[None, :, None] * rs; T = h(hx, hy) - rs ** 2 * 6.83e-8; e = (T - z0[:, None, None] - 6) / rs; wid = e >= np.maximum.accumulate(e, 2) - 1e-6
    if rodz == 'kanion':
        ev = np.where(wid, e, 0); dol = -ev.min(2); far = rs > 500; przec = np.where(far, e, -9).max(2); bl = np.where(rs < 450, e, -9).max(2)
        S = np.minimum(dol, .7) + .8 * np.clip(przec + .06, -.2, .14) - 3 * np.maximum(0, bl + .12)
        # Im więcej różnych ścian widać w głębi, tym lepiej.
        S += .5 * (wid & (rs > 700) & (e < -.03)).mean(2)
    elif rodz == 'woda':
        wo = h(hx, hy, W) == 80; ev = np.where(wid & wo, 1, 0); S = 1.6 * (ev * (rs > 60)).mean(2) + np.minimum(.45, np.where(rs > 700, e, -9).max(2)) - 2 * np.maximum(0, np.where(rs < 250, e, -9).max(2) + .02)
    else:
        cx, cy = (M['cel'][1] - lo0) * 111320 * k, (M['cel'][0] - la0) * 111320; d = np.hypot(cx - px, cy - py); az = np.arctan2(cx - px, cy - py); top = h(np.array([cx]), np.array([cy]))[0]; r2 = np.linspace(.02, .93, 70); t = h(px[:, None] + (cx - px)[:, None] * r2, py[:, None] + (cy - py)[:, None] * r2); ez = ((t - z0[:, None] - 6) / (d[:, None] * r2)).max(1); ec = (top - z0 - 6) / d; S = np.where(d > 600, ec - np.maximum(0, ez - ec * .35) * 2.5, -9)
        for i in np.argsort(-S)[:3]: print(id, 'szczyt', round(float(S[i]), 3), f'{la0 + py[i] / 111320:.4f},{lo0 + px[i] / 111320 / k:.4f}', 'wys', round(float(z0[i])), 'odl', round(float(d[i])))
        continue
    J = np.ones(9) / 9; S3 = np.concatenate([S[:, -4:], S, S[:, :4]], 1); S = np.apply_along_axis(lambda v: np.convolve(v, J, 'valid'), 1, S3); used = []
    for i in np.argsort(-S.ravel()):
        a, b = divmod(int(i), S.shape[1])
        if any(np.hypot(px[a] - u, py[a] - v) < R * .3 for u, v in used): continue
        used.append((px[a], py[a])); print(id, rodz, round(float(S[a, b]), 3), f'{la0 + py[a] / 111320:.4f},{lo0 + px[a] / 111320 / k:.4f} @ {b * 7.5:.0f}', 'wys', round(float(z0[a])))
        if len(used) == 3: break
