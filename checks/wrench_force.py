"""Checks on the wrench force test. Run: python3 checks/wrench_force.py"""
import numpy as np
from scipy import stats
F = np.array([16.71, 16.54, 16.49, 16.46, 16.49, 16.51, 16.43, 16.55, 16.47, 16.85]); T = np.array([2, 2.01, 2, 2, 2.01, 2, 2, 2.01, 2, 2])
print("mean %.2f sd %.3f, lever from data %.1f mm" % (F.mean(), F.std(ddof=1), 1000 * T.mean() / F.mean()))
for n, r in (("seat centre on the CAD2 drawing", 120.2), ("end arc centre", 130.2)): p = 1000 * T.mean() / r; print(n, r, "-> %.2f N, measured differs %+.1f%%" % (p, 100 * (F.mean() / p - 1)))
print("Shapiro-Wilk p", round(stats.shapiro(F).pvalue, 3), " without trial 10", round(stats.shapiro(F[:9]).pvalue, 3))
rng = np.random.default_rng(3); b = rng.choice(F, (200000, 10)).mean(1); print("bootstrap 95%", np.percentile(b, [2.5, 97.5]).round(2)); print("Student 95%", np.round(F.mean() + np.array([-1, 1]) * stats.t.ppf(.975, 9) * F.std(ddof=1) / 10**.5, 2), "median", np.median(F))
print("order trend: Spearman p", round(stats.spearmanr(np.arange(10), F).pvalue, 2)); w = stats.wilcoxon(F - 1000 * T.mean() / 120.2); print("Wilcoxon against drawing prediction p", round(w.pvalue, 3))
u = lambda r: 1000 * T.mean() / r; print("uncertainty of prediction: lever 1 mm -> %.2f N" % (u(119.2) - u(120.2)))
Vp = 26.6 / 1.24e-3; print("printed material fraction by true density %.2f" % (Vp / 41801.8))
# hollow wall beside the slot: 4.8 wide, 3.2 thick, 0.8 mm shell
B, H, s = 3.2, 4.8, .8; I = lambda x: (B * H**3 - (B - 2 * s) * (H - 2 * s)**3 * (1 - x)) / 12; A = lambda x: B * H - (B - 2 * s) * (H - 2 * s) * (1 - x)
print("wall stress factor, bending %.2f axial %.2f" % (I(1) / I(.19), A(1) / A(.19)))
