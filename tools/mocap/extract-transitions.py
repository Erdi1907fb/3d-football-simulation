#!/usr/bin/env python3
"""V288 run-transition curves from real motion capture (100STYLE, CC BY 4.0, Ian Mason).

The V256 gait curves (extract-gaits.py) describe steady cyclic running. This tool measures what a real person does
*between* steady states, from the StartStop (repeated starts/stops), Neutral TR1 (turning) and CrossOver
(cross-over side steps) captures, and reduces it to small response tables the procedural rig reads:

* trunk pitch (pelvis -> neck, sagittal) as a function of forward acceleration, minus the steady-speed lean;
* trunk roll as a function of centripetal acceleration (v * yaw rate);
* pelvis height drop (by standing hip height) as a function of acceleration (braking sits lower);
* step length factor (stride / steady stride at that speed) as a function of acceleration;
* head yaw lead (head heading - travel heading) as a function of yaw rate (people look into a turn first);
* pelvis yaw lag relative to travel direction while turning.

Each table is a per-bin median over every frame inside the dataset's clean cut window, so capture noise and the
actor's individual habits average out. The tables are written to assets/mocap-transitions.js.

Usage: python3 tools/mocap/extract-transitions.py --dir <folder with StartStop_*.bvh, Neutral_TR1.bvh,
       CrossOver_*.bvh and Frame_Cuts.csv> [--write]
Data: https://zenodo.org/records/8127870 (100STYLE.zip; the files above are read by byte range).
"""
import argparse, csv, json, math, pathlib, importlib.util
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('gaits', ROOT / 'tools/mocap/extract-gaits.py')
G = importlib.util.module_from_spec(spec); spec.loader.exec_module(G)


def smooth(x, n):
    if n <= 1: return x
    k = np.ones(n) / n
    pad = np.pad(x, [(n // 2, n - 1 - n // 2)] + [(0, 0)] * (x.ndim - 1), mode='edge')
    return np.apply_along_axis(lambda v: np.convolve(v, k, mode='valid'), 0, pad)


def wrap(a): return (a + math.pi) % (2 * math.pi) - math.pi


def load(path, start, stop):
    joints, data, dt = G.parse_bvh(path)
    P, R = G.fk(joints, data[start:stop])
    i = lambda n: G.idx(joints, n)
    return {n: P[:, i(n)] for n in G.NAMES}, R[:, i('Head')], dt


def series(path, start, stop):
    J, headR, dt = load(path, start, stop)
    hips = J['Hips']; F = len(hips)
    across = J['LeftHip'] - J['RightHip']; across[:, 1] = 0
    across /= np.linalg.norm(across, axis=1, keepdims=True) + 1e-9
    facing = np.stack([across[:, 2] * -1, np.zeros(F), across[:, 0]], 1)  # up x across -> forward
    # BVH: Y up, Z forward; left hip at +X for a Z-facing actor -> forward = (−across.z, 0, across.x)
    yaw = np.unwrap(np.arctan2(facing[:, 0], facing[:, 2]))
    pos = smooth(hips[:, [0, 2]], 7)
    vel = np.gradient(pos, dt, axis=0); vel = smooth(vel, 9)
    speed = np.linalg.norm(vel, axis=1)
    travel = np.unwrap(np.arctan2(vel[:, 0], vel[:, 1]))
    fwd = vel[:, 0] * np.sin(yaw) + vel[:, 1] * np.cos(yaw)
    acc = smooth(np.gradient(fwd, dt), 15)
    yawRate = smooth(np.gradient(smooth(yaw, 15), dt), 9)
    travelRate = smooth(np.gradient(smooth(travel, 15), dt), 9)
    trunk = J['Neck'] - hips
    tf = trunk[:, 0] * np.sin(yaw) + trunk[:, 2] * np.cos(yaw)
    tl = trunk[:, 0] * np.cos(yaw) - trunk[:, 2] * np.sin(yaw)
    pitch = np.arctan2(tf, trunk[:, 1]); roll = np.arctan2(tl, trunk[:, 1])
    hf = headR[:, :, 2]  # head local +Z (forward) in world
    headYaw = np.unwrap(np.arctan2(hf[:, 0], hf[:, 2]))
    height = hips[:, 1]
    # stride: distance between successive foot contacts (lowest toe height minima)
    contacts = []
    for foot in ('LeftToe', 'RightToe'):
        y = smooth(J[foot][:, 1], 5); v = np.linalg.norm(np.gradient(J[foot][:, [0, 2]], dt, axis=0), axis=1)
        low = (y < np.percentile(y, 25)) & (v < np.percentile(v, 30))
        on = np.flatnonzero(low[1:] & ~low[:-1]) + 1
        contacts += [(k, foot) for k in on]
    contacts.sort()
    step = np.full(F, np.nan)
    for (a, fa), (b, fb) in zip(contacts, contacts[1:]):
        if fa != fb and 6 < b - a < 60:
            step[a:b] = np.linalg.norm(hips[b, [0, 2]] - hips[a, [0, 2]])
    return dict(speed=speed, fwd=fwd, acc=acc, yawRate=yawRate, travelRate=travelRate, pitch=pitch, roll=roll,
                headLead=np.array([wrap(x) for x in headYaw - travel]), pelvisLag=np.array([wrap(x) for x in yaw - travel]),
                height=height, step=step, yaw=yaw, travel=travel)


def binned(x, y, edges, mask=None):
    out = []
    for a, b in zip(edges, edges[1:]):
        m = (x >= a) & (x < b) & np.isfinite(y)
        if mask is not None: m &= mask
        out.append([round(float((a + b) / 2), 3), round(float(np.median(y[m])), 4) if m.sum() > 30 else None, int(m.sum())])
    return out


def baseline(s, key, speedEdges):
    """steady-state value of `key` per speed bin (|acc| small, nearly straight)"""
    calm = (np.abs(s['acc']) < .35) & (np.abs(s['travelRate']) < .25)
    table = binned(s['speed'], s[key], speedEdges, calm)
    xs = np.array([t[0] for t in table if t[1] is not None]); ys = np.array([t[1] for t in table if t[1] is not None])
    return lambda v: np.interp(v, xs, ys) if len(xs) else np.zeros_like(v)


def cat(parts):
    return {k: np.concatenate([p[k] for p in parts]) for k in parts[0]}


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--dir', required=True); ap.add_argument('--write', action='store_true')
    a = ap.parse_args(); d = pathlib.Path(a.dir)
    cuts = {r['STYLE_NAME']: r for r in csv.DictReader(open(d / 'Frame_Cuts.csv'))}
    def clip(style, kind):
        r = cuts[style]; return series(d / f'{style}_{kind}.bvh', int(r[kind + '_START']), int(r[kind + '_STOP']))
    run = cat([clip('StartStop', 'FR'), clip('StartStop', 'FW'), clip('Neutral', 'FR'), clip('Neutral', 'FW'), clip('Rushed', 'FR')])
    turn = cat([clip('Neutral', 'TR1'), clip('StartStop', 'TR1'), clip('Rushed', 'TR1')])
    stand = clip('Neutral', 'ID'); hipStand = float(np.median(stand['height']))
    speedEdges = np.arange(0, 4.01, .25)
    moving = run['speed'] > .4
    pitch0 = baseline(run, 'pitch', speedEdges); h0 = baseline(run, 'height', speedEdges); st0 = baseline(run, 'step', speedEdges)
    accEdges = np.arange(-4, 4.01, .5)
    pitchAcc = binned(run['acc'], run['pitch'] - pitch0(run['speed']), accEdges, moving)
    dropAcc = binned(run['acc'], (h0(run['speed']) - run['height']) / hipStand, accEdges, moving)
    stepAcc = binned(run['acc'], run['step'] / np.maximum(.05, st0(run['speed'])), accEdges, moving & (run['speed'] > .8))
    cent = turn['speed'] * turn['travelRate']; mt = turn['speed'] > .6
    rollCent = binned(cent, turn['roll'], np.arange(-4, 4.01, .5), mt)
    rateEdges = np.arange(-2.5, 2.51, .25)
    headLead = binned(turn['travelRate'], turn['headLead'], rateEdges, mt)
    pelvisLag = binned(turn['travelRate'], turn['pelvisLag'], rateEdges, mt)
    peak = dict(accel=float(np.percentile(run['acc'][moving], 98)), brake=float(np.percentile(run['acc'][moving], 2)),
                yawRate=float(np.percentile(np.abs(turn['travelRate'][mt]), 98)))
    out = {'schema': 1, 'source': '100STYLE StartStop FR/FW/TR1, Neutral FR/FW/TR1, Rushed FR/TR1 (Ian Mason, CC BY 4.0, https://zenodo.org/records/8127870)',
           'credit': 'The 100STYLE Dataset - Ian Mason', 'hipStand': round(hipStand, 4), 'peak': {k: round(v, 3) for k, v in peak.items()},
           'units': {'pitch': 'rad, + forward, relative to steady lean at same speed', 'drop': 'fraction of standing hip height',
                     'step': 'stride / steady stride', 'roll': 'rad, + toward actor left', 'headLead': 'rad, head heading - travel heading',
                     'pelvisLag': 'rad, pelvis heading - travel heading'},
           'pitchByAccel': pitchAcc, 'dropByAccel': dropAcc, 'stepByAccel': stepAcc, 'rollByCentripetal': rollCent,
           'headLeadByYawRate': headLead, 'pelvisLagByYawRate': pelvisLag}
    print(json.dumps(out, indent=1)[:6000])
    if a.write:
        js = ('/* Generated by tools/mocap/extract-transitions.py from the 100STYLE dataset (Ian Mason, CC BY 4.0). '
              'Data-driven responses for starts, stops and turns. */\n'
              "(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f();else r.Next90MocapTransitions=f();})"
              "(typeof globalThis!=='undefined'?globalThis:this,function(){return " + json.dumps(out, separators=(',', ':')) + ';});\n')
        (ROOT / 'assets/mocap-transitions.js').write_text(js)


if __name__ == '__main__':
    main()
