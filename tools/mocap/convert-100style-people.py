#!/usr/bin/env python3
"""V441: people around the football (celebrating, walking off, waiting, let down) from real motion capture.

100STYLE (Ian Mason, CC BY 4.0) holds one person walking, running and standing in a hundred manners. A few seconds of the manners
that belong to a football match are retargeted to the 13 joints of the player rig and written to assets/mocap-people.js:

* stand clips: a seamless loop of a standing person (whole body, hip height and hip sway over planted feet);
* walk/run clips: whole gait cycles, resampled by phase (0 = left foot touches down), upper body only. The legs of a walking player
  belong to the step system of the game; trunk, head and arms are read at the same phase, so they keep time with the steps.

Usage: python3 tools/mocap/convert-100style-people.py --dir <folder with <Style>_<ID|FW|FR>.bvh and Frame_Cuts.csv> --out assets/mocap-people.js
Data: https://zenodo.org/records/8127870 (100STYLE.zip, single files read by byte range). No raw capture files are shipped.
"""
import argparse, base64, csv, json, pathlib
import numpy as np

# key -> file, kind, wanted length (seconds of a loop / number of gait cycles)
PLAN = {
    'hips': ('Akimbo_ID', 'stand', 5), 'low': ('Depressed_ID', 'stand', 6), 'bent': ('BentForward_ID', 'stand', 5),
    'calm': ('Neutral_ID', 'stand', 6), 'proud': ('LeanBack_ID', 'stand', 5), 'joy': ('Elated_ID', 'stand', 5),
    'wild': ('WildArms_ID', 'stand', 4), 'chest': ('BeatChest_ID', 'stand', 3), 'folded': ('ArmsFolded_ID', 'stand', 5),
    'behind': ('ArmsBehindBack_ID', 'stand', 5), 'up': ('ArmsAboveHead_ID', 'stand', 4), 'open': ('Superman_ID', 'stand', 4),
    'walkHips': ('Akimbo_FW', 'gait', 3), 'walkLow': ('Depressed_FW', 'gait', 4), 'walkBent': ('BentForward_FW', 'gait', 3),
    'walkCalm': ('Neutral_FW', 'gait', 4), 'walkProud': ('Strutting_FW', 'gait', 3), 'walkJoy': ('Elated_FW', 'gait', 3),
    'walkUp': ('ArmsAboveHead_FW', 'gait', 3),
    'runUp': ('ArmsAboveHead_FR', 'gait', 4), 'runPlane': ('Aeroplane_FR', 'gait', 4), 'runJoy': ('Elated_FR', 'gait', 3),
    'runWild': ('WildArms_FR', 'gait', 4), 'runPunch': ('Punch_FR', 'gait', 4), 'runOpen': ('Superman_FR', 'gait', 4),
    'runArm': ('RaisedLeftArm_FR', 'gait', 3),
}
RIG_HIP = .96  # hip joint height of the clip convention used by player-acts.js
NODES = {  # node: joint, child (gives the segment direction), direction of the segment on the resting rig, parent node
    'body': ('Hips', 'Chest2', (0, 1, 0), None), 'middle': ('Chest4', 'Neck', (0, 1, 0), 'body'), 'neck': ('Head', 'Head_end', (0, 1, 0), 'middle'),
    'right_shoulder': ('RightShoulder', 'RightElbow', (0, -1, 0), 'middle'), 'right_elbow': ('RightElbow', 'RightWrist', (0, -1, 0), 'right_shoulder'),
    'left_shoulder': ('LeftShoulder', 'LeftElbow', (0, -1, 0), 'middle'), 'left_elbow': ('LeftElbow', 'LeftWrist', (0, -1, 0), 'left_shoulder'),
    'right_thigh': ('RightHip', 'RightKnee', (0, -1, 0), 'body'), 'right_knee': ('RightKnee', 'RightAnkle', (0, -1, 0), 'right_thigh'), 'right_ankle': ('RightAnkle', 'RightToe', (0, -.25, 1), 'right_knee'),
    'left_thigh': ('LeftHip', 'LeftKnee', (0, -1, 0), 'body'), 'left_knee': ('LeftKnee', 'LeftAnkle', (0, -1, 0), 'left_thigh'), 'left_ankle': ('LeftAnkle', 'LeftToe', (0, -.25, 1), 'left_knee')}
LEGS = ('thigh', 'knee', 'ankle')


def parse(path):
    head, motion = pathlib.Path(path).read_text().split('MOTION', 1); J = []; stack = []; order = []
    for line in head.splitlines():
        t = line.split()
        if not t: continue
        if t[0] in ('ROOT', 'JOINT'): J.append(dict(name=t[1], parent=stack[-1] if stack else -1, offset=None, ch=[])); order.append(len(J) - 1)
        elif t[0] == 'End': J.append(dict(name=J[stack[-1]]['name'] + '_end', parent=stack[-1], offset=None, ch=[])); order.append(len(J) - 1)
        elif t[0] == '{': stack.append(order[-1])
        elif t[0] == '}': stack.pop()
        elif t[0] == 'OFFSET': J[stack[-1]]['offset'] = np.array([float(x) for x in t[1:4]])
        elif t[0] == 'CHANNELS': J[stack[-1]]['ch'] = t[2:]
    lines = motion.strip().splitlines(); n = int(lines[0].split()[1])
    return J, np.array([[float(x) for x in l.split()] for l in lines[2:2 + n]]), float(lines[1].split()[2])


def turn(axis, deg):
    a = np.radians(deg); c, s, o, i = np.cos(a), np.sin(a), np.zeros_like(a), np.ones_like(a)
    m = {'X': [[i, o, o], [o, c, -s], [o, s, c]], 'Y': [[c, o, s], [o, i, o], [-s, o, c]], 'Z': [[c, -s, o], [s, c, o], [o, o, i]]}[axis]
    return np.stack([np.stack(r, -1) for r in m], -2)


def pose(J, D):
    F = len(D); P = np.zeros((F, len(J), 3)); R = np.zeros((F, len(J), 3, 3)); col = 0
    for j, q in enumerate(J):
        local = np.broadcast_to(np.eye(3), (F, 3, 3)).copy(); pos = np.broadcast_to(q['offset'], (F, 3)).copy()
        for ch in q['ch']:
            v = D[:, col]; col += 1
            if ch.endswith('position'): pos[:, 'XYZ'.index(ch[0])] = v
            else: local = local @ turn(ch[0], v)
        p = q['parent']
        if p < 0: P[:, j], R[:, j] = pos, local
        else: P[:, j] = P[:, p] + np.einsum('fij,fj->fi', R[:, p], pos); R[:, j] = R[:, p] @ local
    return P / 100, R


def between(a, b):
    """shortest rotation that takes direction a to direction b"""
    a = np.array(a, float) / np.linalg.norm(a); b = np.array(b, float) / np.linalg.norm(b); v = np.cross(a, b); c = a @ b
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)


def quat(M):
    w = np.sqrt(np.maximum(0, 1 + M[..., 0, 0] + M[..., 1, 1] + M[..., 2, 2])) / 2; x = np.sqrt(np.maximum(0, 1 + M[..., 0, 0] - M[..., 1, 1] - M[..., 2, 2])) / 2
    y = np.sqrt(np.maximum(0, 1 - M[..., 0, 0] + M[..., 1, 1] - M[..., 2, 2])) / 2; z = np.sqrt(np.maximum(0, 1 - M[..., 0, 0] - M[..., 1, 1] + M[..., 2, 2])) / 2
    q = np.stack([np.copysign(x, M[..., 2, 1] - M[..., 1, 2]), np.copysign(y, M[..., 0, 2] - M[..., 2, 0]), np.copysign(z, M[..., 1, 0] - M[..., 0, 1]), w], -1)
    q /= np.linalg.norm(q, axis=-1, keepdims=True)
    for i in range(1, len(q)):
        if q[i] @ q[i - 1] < 0: q[i] = -q[i]
    return q


def smooth(x, n):
    k = np.hanning(n + 2)[1:-1]; k /= k.sum(); return np.stack([np.convolve(np.pad(c, n // 2, mode='edge'), k, 'valid') for c in x.T], 1)


def heading(P, ix, window):
    a = P[:, ix['LeftHip']] - P[:, ix['RightHip']]; f = np.stack([-a[:, 2], a[:, 0]], 1); f /= np.linalg.norm(f, axis=1, keepdims=True)
    f = smooth(f, window) if window else np.repeat(f.mean(0, keepdims=True), len(f), 0); return np.arctan2(f[:, 0], f[:, 1])


# The bones of the capture lean a few degrees when the person stands upright. The neutral stance defines "upright" for all manners.
FIX, UPRIGHT = {}, {'body': 1.5, 'middle': 4, 'neck': 1}


def calibrate(J, R, P, ix):
    yaw = heading(P, ix, 0); W = {}
    for n, q in nodes(J, R, yaw).items(): p = NODES[n][3]; W[n] = W[p] @ q if p else q
    for n, lean in UPRIGHT.items():
        u, _, v = np.linalg.svd(W[n].mean(0)); m = u @ np.diag([1, 1, np.linalg.det(u @ v)]) @ v; FIX[n] = m.T @ turn('X', np.array([float(lean)]))[0]


def nodes(J, R, yaw):
    ix = {q['name']: i for i, q in enumerate(J)}; c, s, o, i = np.cos(-yaw), np.sin(-yaw), np.zeros_like(yaw), np.ones_like(yaw)
    align = np.stack([np.stack(r, -1) for r in [[c, o, s], [o, i, o], [-s, o, c]]], -2); W = {}; bind = np.zeros((len(J), 3))
    for k, q in enumerate(J): bind[k] = q['offset'] + (bind[q['parent']] if q['parent'] >= 0 else 0)
    for n, (joint, child, rest, _) in NODES.items():
        d = bind[ix[child]] - bind[ix[joint]]; W[n] = align @ R[:, ix[joint]] @ between(rest, d) @ FIX.get(n, np.eye(3))
    return {n: (np.transpose(W[p], (0, 2, 1)) @ W[n] if p else W[n]) for n, (_, _, _, p) in NODES.items()}


C = turn('X', np.array([-90.]))[0]


def store(M): return quat(C.T @ M @ C)


def slerp(a, b, t):
    d = np.sum(a * b, -1, keepdims=True); b = np.where(d < 0, -b, b); d = np.clip(np.abs(d), 0, 1); th = np.arccos(d); s = np.sin(th); t = np.reshape(t, (-1, 1))
    q = np.where(s < 1e-5, a + (b - a) * t, (np.sin((1 - t) * th) * a + np.sin(t * th) * b) / np.where(s < 1e-5, 1, s)); return q / np.linalg.norm(q, axis=-1, keepdims=True)


def ease(n): x = (np.arange(n) + 1) / (n + 1); return x * x * (3 - 2 * x)


def stand(J, P, R, dt, seconds, fps):
    ix = {q['name']: i for i, q in enumerate(J)}; Q = {n: store(m) for n, m in nodes(J, R, heading(P, ix, 0)).items()}; F = len(P); fade = int(.45 / dt); n = int(seconds / dt)
    # the best seam: the two moments whose pose and movement agree most
    big = np.concatenate([Q[k] for k in Q], 1); vel = np.gradient(big, axis=0) * 20; best = None
    for a in range(fade, F - int(.7 * n) - 1, 4):
        for b in range(a + int(.7 * n), min(F, a + int(1.3 * n)), 4):
            c = np.abs(big[a] - big[b]).sum() + np.abs(vel[a] - vel[b]).sum()
            if best is None or c < best[0]: best = (c, a, b)
    _, a, b = best; w = ease(fade)
    hip = (P[:, ix['LeftHip']] + P[:, ix['RightHip']]) / 2; feet = (P[:, ix['LeftAnkle']] + P[:, ix['RightAnkle']]) / 2; floor = np.percentile(np.minimum(P[:, ix['LeftToe'], 1], P[:, ix['RightToe'], 1]), 5)
    yaw = heading(P, ix, 0)[0]; d = hip - feet[a:b].mean(0); d = np.stack([d[:, 0] * np.cos(yaw) - d[:, 2] * np.sin(yaw), hip[:, 1] - floor, d[:, 0] * np.sin(yaw) + d[:, 2] * np.cos(yaw)], 1)
    def loop(x, spin):
        y = x[a:b].copy(); tail, lead = x[b - fade:b], x[a - fade:a]; y[-fade:] = slerp(tail, lead, w) if spin else tail + (lead - tail) * w[:, None]; return y
    Q = {k: loop(v, True) for k, v in Q.items()}; d = loop(d, False); count = int(round((b - a) * dt * fps)); at = np.arange(count) / count * (b - a)
    return Q, d, at, best[0], (b - a) * dt


def gait(J, P, R, dt, cycles, samples):
    ix = {q['name']: i for i, q in enumerate(J)}; F = len(P); yaw = heading(P, ix, 61); Q = {n: store(m) for n, m in nodes(J, R, yaw).items()}
    # one cycle = the left foot from front to front; its touch-down follows the foremost point by a sixteenth of a cycle
    d = P[:, ix['LeftAnkle']] - P[:, ix['RightAnkle']]; x = smooth((d[:, 0] * np.sin(yaw) + d[:, 2] * np.cos(yaw))[:, None], 9)[:, 0]; x = x - x.mean()
    lags = np.arange(int(.5 / dt), int(1.7 / dt)); fit = np.array([(x[:-l] * x[l:]).mean() for l in lags]); peaks = [i for i in range(1, len(fit) - 1) if fit[i] > fit[i - 1] and fit[i] >= fit[i + 1] and fit[i] > .75 * fit.max()]; T = lags[peaks[0] if peaks else fit.argmax()]
    s = []
    for i in range(1, F - 1):
        if x[i] > x[i - 1] and x[i] >= x[i + 1] and x[i] > .35 * x.max() and x[i] >= x[max(0, i - T // 3):i + T // 3].max() - 1e-9 and (not s or i - s[-1] > .6 * T): s.append(i)
    s = [min(F - 2, i + T // 16) for i in s]; best = None; big = np.concatenate([Q[k] for k in Q], 1)
    for k in range(1, len(s) - cycles - 1):
        a, b = s[k], s[k + cycles]; L = np.diff(s[k:k + cycles + 1]); spin = abs(np.unwrap(yaw)[a:b] - np.unwrap(yaw)[a]).max(); c = np.abs(big[a] - big[b]).sum() + 6 * L.std() / L.mean() + 3 * spin
        if best is None or c < best[0]: best = (c, k)
    k = best[1]; marks = s[k:k + cycles + 1]; at = np.concatenate([np.linspace(marks[i], marks[i + 1], samples, endpoint=False) for i in range(cycles)]); fade = int(samples * .6); w = ease(fade)
    before = np.linspace(s[k - 1], s[k], samples, endpoint=False)[-fade:]
    def read(x, t): i = np.minimum(np.floor(t).astype(int), F - 2); return slerp(x[i], x[i + 1], t - i)
    out = {}
    for n, x in Q.items():
        if any(l in n for l in LEGS): continue
        y = read(x, at); y[-fade:] = slerp(y[-fade:], read(x, before), w); out[n] = y
    speed = np.linalg.norm((P[marks[-1], ix['Hips']] - P[marks[0], ix['Hips']])[[0, 2]]) / ((marks[-1] - marks[0]) * dt); return out, best[0], speed, (marks[-1] - marks[0]) * dt / cycles


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--dir', required=True); ap.add_argument('--out', required=True); arg = ap.parse_args(); D = pathlib.Path(arg.dir)
    cuts = {r['STYLE_NAME']: r for r in csv.DictReader(open(D / 'Frame_Cuts.csv'))}; enc = lambda a: base64.b64encode(np.round(np.clip(a, -1, 1) * 32767).astype('<i2').tobytes()).decode(); clips = []; J, D0, dt = parse(D / 'Neutral_ID.bvh')
    r = cuts['Neutral']; P, R = pose(J, D0[int(r['ID_START']):int(r['ID_STOP'])]); ix = {q['name']: i for i, q in enumerate(J)}; calibrate(J, R, P, ix)
    tall = float(np.median(((P[:, ix['LeftHip']] + P[:, ix['RightHip']]) / 2)[:, 1]) - np.percentile(np.minimum(P[:, ix['LeftToe'], 1], P[:, ix['RightToe'], 1]), 5)); print('standing hip joint', round(tall, 3))
    for key, (name, kind, size) in PLAN.items():
        style, move = name.rsplit('_', 1); J, data, dt = parse(D / (name + '.bvh')); r = cuts[style]; P, R = pose(J, data[int(r[move + '_START']):int(r[move + '_STOP'])])
        if kind == 'stand':
            quick = key in ('wild', 'chest', 'joy'); fps = 24 if quick else 12; Q, d, at, cost, length = stand(J, P, R, dt, size, fps); n = len(next(iter(Q.values()))); i = np.minimum(np.floor(at).astype(int), n - 1); j = (i + 1) % n; f = at - i
            tracks = {k: slerp(v[i], v[j], f) for k, v in Q.items()}; d = d[i] + (d[j] - d[i]) * f[:, None]; k = RIG_HIP / tall; tracks = {k2: np.concatenate([v, v[:1]]) for k2, v in tracks.items()}; d = np.concatenate([d, d[:1]])
            clips.append(dict(key=key, source=name, kind=kind, frames=len(d), duration=round(length, 4), hip=enc(np.stack([d[:, 0] * k, -d[:, 2] * k, (d[:, 1] - tall) * k], 1)), tracks={a: enc(b) for a, b in tracks.items()})); print(key, name, 'loop %.2f s, seam %.2f, frames %d, hip x %.3f..%.3f y %.3f..%.3f' % (length, cost, len(d), d[:, 0].min(), d[:, 0].max(), d[:, 1].min() - tall, d[:, 1].max() - tall))
        else:
            Q, cost, speed, period = gait(J, P, R, dt, size, 20); Q = {a: np.concatenate([b, b[:1]]) for a, b in Q.items()}; clips.append(dict(key=key, source=name, kind=kind, cycles=size, frames=len(next(iter(Q.values()))), speed=round(float(speed), 2), tracks={a: enc(b) for a, b in Q.items()})); print(key, name, 'cycles %d, seam %.2f, %.2f m/s, %.2f s a cycle' % (size, cost, speed, period))
    js = '/* Generated by tools/mocap/convert-100style-people.py (V441). Joint rotations (13 player joints, int16 quaternions, soccerviewer axis\n   convention) retargeted from The 100STYLE Dataset - Ian Mason, CC BY 4.0, https://zenodo.org/records/8127870. See ASSET-LICENSES.md. */\n(function(r,f){if(typeof module===\'object\'&&module.exports)module.exports=f();else r.Next90MocapPeople=f();})(typeof globalThis!==\'undefined\'?globalThis:this,function(){return ' + json.dumps(dict(schema=1, source='The 100STYLE Dataset - Ian Mason (CC BY 4.0)', clips=clips), separators=(',', ':')) + ';});\n'
    pathlib.Path(arg.out).write_text(js); print('wrote', arg.out, len(js) // 1024, 'KB')


if __name__ == '__main__': main()
