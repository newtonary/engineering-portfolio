"""Three independent checks of the wrench arm stress.
1. Composite-beam bending, as in report A3 (plane sections stay plane across both walls).
2. Frame model: the two walls are beams joined only at their ends (Vierendeel action).
3. Plane-stress finite elements, eight-node quadrilaterals.
Widths are read from report A3, Figure 3. Run: python3 checks/wrench_arm.py"""
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve

E, NU, F, LOAD = 3000.0, 0.35, 16.49, 121.3
PARTS = {
    # window start, window end, slot start, slot end, full thickness, thickness beside the slot
    "CAD2 (tested)": (27.0, 110.4, 0, 0, 17.0, 17.0),
    "CAD3 (redesign)": (26.7, 110.15, 31.6, 104.2, 16.9, 6.4),
}
dW = np.array([26.7, 31.6, 36.7, 46.6, 57.0, 66, 76, 86, 96, 110.15, 121.3])
W_ = np.array([33.6, 31.6, 30.0, 27.0, 24.5, 22.7, 21.0, 19.6, 18.6, 18.0, 18.0])
w_ = np.array([24.0, 22.0, 20.0, 16.4, 13.3, 11.3, 9.9, 8.7, 8.1, 8.4, 8.4])
W = lambda d: np.interp(d, dW, W_)
w = lambda d: np.interp(d, dW, w_)


def thick(d, p):
    return p[5] if p[2] <= d <= p[3] else p[4]


def composite(p):
    d = np.linspace(p[0], p[1], 800)
    t = np.array([thick(x, p) for x in d]); b = (W(d) - w(d)) / 2
    I = 2 * (t * b**3 / 12 + t * b * ((w(d) + b) / 2) ** 2)
    s = F * (LOAD - d) * W(d) / 2 / I
    return s.max(), d[s.argmax()]


def frame(p, n=160):
    """Two walls as Euler beam-columns, clamped at the hub and joined to a rigid tip."""
    d = np.linspace(p[0], p[1], n + 1); N = n + 1
    K = np.zeros((6 * N + 3, 6 * N + 3)); els = []
    y = [(W(d) + w(d)) / 4, -(W(d) + w(d)) / 4]
    for r in (0, 1):
        for i in range(n):
            m = (d[i] + d[i + 1]) / 2; b = (W(m) - w(m)) / 2; t = thick(m, p)
            dx, dy = d[i + 1] - d[i], y[r][i + 1] - y[r][i]; L = np.hypot(dx, dy); c, s = dx / L, dy / L
            A, I = t * b, t * b**3 / 12; a = E * A / L; k = E * I / L**3
            ke = np.array([[a,0,0,-a,0,0],[0,12*k,6*k*L,0,-12*k,6*k*L],[0,6*k*L,4*k*L*L,0,-6*k*L,2*k*L*L],[-a,0,0,a,0,0],[0,-12*k,-6*k*L,0,12*k,-6*k*L],[0,6*k*L,2*k*L*L,0,-6*k*L,4*k*L*L]])
            T = np.zeros((6, 6)); R = np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]]); T[:3, :3] = T[3:, 3:] = R
            q = [3 * (r * N + i) + j for j in range(3)] + [3 * (r * N + i + 1) + j for j in range(3)]
            K[np.ix_(q, q)] += T.T @ ke @ T; els.append((q, ke @ T, A, t * b * b / 6, m))
    tip = 6 * N; big = 1e9
    for r in (0, 1):  # rigid tip block, penalty constraint
        q = 3 * (r * N + n)
        for con in ({q: 1, tip: -1, tip + 2: y[r][-1]}, {q + 1: 1, tip + 1: -1}, {q + 2: 1, tip + 2: -1}):
            idx = list(con); v = np.array([con[i] for i in idx]); K[np.ix_(idx, idx)] += big * np.outer(v, v)
    f = np.zeros(6 * N + 3); f[tip + 1] = F; f[tip + 2] = F * (LOAD - p[1])
    fix = [3 * r * N + j for r in (0, 1) for j in range(3)]; free = np.setdiff1d(np.arange(6 * N + 3), fix)
    u = np.zeros(6 * N + 3); u[free] = np.linalg.solve(K[np.ix_(free, free)], f[free])
    out = []
    for q, S, A, Z, m in els:
        g = S @ u[q]; out.append((abs(g[3]) / A + max(abs(g[2]), abs(g[5])) / Z, m))
    return max(out) + (u[tip + 1] + u[tip + 2] * (LOAD - p[1]),)


def fem(p, nb=8, solid=False):
    """Mapped Q8 mesh. The hub edge at 21.5 mm is clamped."""
    xs = np.unique(np.concatenate([np.linspace(a, b, max(2, int(round((b - a) / 0.6))) + 1) for a, b in zip(*(lambda c: (c[:-1], c[1:]))(sorted({21.5, p[0], p[1], 130.0, *([p[2], p[3]] if p[2] else [])})))]))
    nw = 12; ncol = 2 * nb + nw; X = np.empty((2 * len(xs) - 1, 2 * ncol + 1, 2))
    gx = np.empty(2 * len(xs) - 1); gx[::2] = xs; gx[1::2] = (xs[1:] + xs[:-1]) / 2
    for i, d in enumerate(gx):
        H, h = W(d) / 2, w(d) / 2
        X[i, :, 1] = np.concatenate([np.linspace(-H, -h, 2 * nb + 1), np.linspace(-h, h, 2 * nw + 1)[1:], np.linspace(h, H, 2 * nb + 1)[1:]]); X[i, :, 0] = d
    num = lambda i, j: i * (2 * ncol + 1) + j
    D = E / (1 - NU**2) * np.array([[1, NU, 0], [NU, 1, 0], [0, 0, (1 - NU) / 2]])
    g3 = [(-np.sqrt(.6), 5 / 9), (0, 8 / 9), (np.sqrt(.6), 5 / 9)]
    xi = np.array([-1, 1, 1, -1, 0, 1, 0, -1]); et = np.array([-1, -1, 1, 1, -1, 0, 1, 0])
    def dN(a, b):
        r = np.zeros((2, 8))
        for k in range(4):
            r[0, k] = xi[k] * (1 + et[k] * b) * (2 * xi[k] * a + et[k] * b) / 4; r[1, k] = et[k] * (1 + xi[k] * a) * (xi[k] * a + 2 * et[k] * b) / 4
        for k in (4, 6): r[0, k] = -a * (1 + et[k] * b); r[1, k] = et[k] * (1 - a * a) / 2
        for k in (5, 7): r[0, k] = xi[k] * (1 - b * b) / 2; r[1, k] = -b * (1 + xi[k] * a)
        return r
    def Bm(xy, a, b):
        d = dN(a, b); J = d @ xy; g = np.linalg.solve(J, d); B = np.zeros((3, 16))
        B[0, ::2] = g[0]; B[1, 1::2] = g[1]; B[2, ::2] = g[1]; B[2, 1::2] = g[0]
        return B, np.linalg.det(J)
    I, J_, V, elems = [], [], [], []
    for i in range(len(xs) - 1):
        m = (xs[i] + xs[i + 1]) / 2
        for j in range(ncol):
            if not solid and p[0] < m < p[1] and nb <= j < nb + nw: continue
            a, b = 2 * i, 2 * j; loc = [(a, b), (a + 2, b), (a + 2, b + 2), (a, b + 2), (a + 1, b), (a + 2, b + 1), (a + 1, b + 2), (a, b + 1)]
            n = [num(*q) for q in loc]; xy = np.array([X[q] for q in loc]); q = np.array([[2 * k, 2 * k + 1] for k in n]).ravel(); ke = np.zeros((16, 16))
            for g, wa in g3:
                for h, wb in g3: B, det = Bm(xy, g, h); ke += B.T @ D @ B * det * wa * wb * thick(m, p)
            I.append(np.repeat(q, 16)); J_.append(np.tile(q, 16)); V.append(ke.ravel()); elems.append((q, xy, m, j))
    nd = 2 * X.shape[0] * X.shape[1]
    K = coo_matrix((np.concatenate(V), (np.concatenate(I), np.concatenate(J_))), (nd, nd)).tocsr()
    used = np.unique(np.concatenate(I)); clamp = [2 * num(0, j) + k for j in range(2 * ncol + 1) for k in (0, 1)]
    free = np.setdiff1d(used, clamp); f = np.zeros(nd); row = int(np.abs(gx - LOAD).argmin())
    for j in range(2 * ncol + 1): f[2 * num(row, j) + 1] = F / (2 * ncol + 1)
    f = np.where(np.isin(np.arange(nd), used), f, 0); f *= F / f.sum()
    u = np.zeros(nd); u[free] = spsolve(K[free][:, free], f[free])
    st = []
    for q, xy, m, j in elems:
        if p[0] < m < p[1]:
            for b in (-1, 1): st.append((abs((D @ Bm(xy, 0, b)[0] @ u[q])[0]), m))
    st = np.array(st); keep = (st[:, 1] > p[0] + 3) & (st[:, 1] < p[1] - 3)
    if p[2]: keep &= (abs(st[:, 1] - p[2]) > 2) & (abs(st[:, 1] - p[3]) > 2)
    k = st[keep][:, 0].argmax()
    return st[keep][k], u[2 * num(row, ncol) + 1]


if __name__ == "__main__":
    for name, p in PARTS.items():
        s, d = composite(p); fs, fd, tip = frame(p)
        print(f"{name}\n  composite beam {s:.2f} MPa at {d:.0f} mm\n  frame          {fs:.2f} MPa at {fd:.0f} mm, tip {tip:.2f} mm")
        for nb in (4, 8):
            (q, x), t = fem(p, nb); print(f"  FE, {nb} elements across a wall: {q:.2f} MPa at {x:.0f} mm away from corners, tip {t:.2f} mm")
        (q, x), t = fem((p[0], p[1], 0, 0, p[4], p[4]), 4, solid=True); d = np.linspace(30, 105, 200)
        print(f"  FE with the window filled {q:.2f} MPa, beam theory {(6*F*(LOAD-d)/(p[4]*W(d)**2)).max():.2f} MPa (method check)")
