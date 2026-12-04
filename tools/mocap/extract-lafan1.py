#!/usr/bin/env python3
"""Build a private Next90Sim gait overlay from an official LaFAN1 ZIP."""
import argparse
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import re
import tempfile
from zipfile import ZipFile

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SPEC = importlib.util.spec_from_file_location("extract_gaits", HERE / "extract-gaits.py")
GAITS = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(GAITS)
JOINTS = dict(GAITS.ACCAD, LeftToe="LeftToe", RightToe="RightToe", Chest3="Spine2")
CLIP = re.compile(r"(walk|run|sprint)\d+_subject\d+\.bvh")
SOURCE = "https://github.com/ubisoft/ubisoft-laforge-animation-dataset"
LICENSE = "https://creativecommons.org/licenses/by-nc-nd/4.0/"


def steady_windows(data, dt, min_speed, width):
    """Select separated clips with fast enough, nearly straight root travel."""
    root = data[:, [0, 2]] / 100
    smooth = np.apply_along_axis(lambda x: np.convolve(x, np.ones(5) / 5, "valid"), 0, root)
    options = []
    for start in range(0, len(smooth) - width, round(.4 / dt)):
        steps = np.diff(smooth[start:start + width:4], axis=0)
        lengths = np.linalg.norm(steps, axis=1)
        speed = lengths / (4 * dt)
        direct = np.linalg.norm(steps.sum(axis=0)) / max(1e-6, lengths.sum())
        if direct >= .98 and np.percentile(speed, 10) >= min_speed:
            options.append((direct - .08 * np.std(speed) / np.mean(speed), start + 2))
    return [start for _, start in sorted(options, reverse=True)]


def archive_gaits(archive):
    samples = {key: [] for key in ("walk", "run", "sprint")}
    clip_counts = dict.fromkeys(samples, 0)
    with ZipFile(archive) as zip_file, tempfile.TemporaryDirectory() as tmp:
        local_clip = Path(tmp) / "input.bvh"
        for member in sorted(zip_file.namelist()):
            match = CLIP.fullmatch(Path(member).name)
            if not match:
                continue
            key = match[1]
            local_clip.write_bytes(zip_file.read(member))
            joints, data, dt = GAITS.parse_bvh(local_clip)
            indices = {name: GAITS.idx(joints, joint) for name, joint in JOINTS.items()}
            before = len(samples[key])
            picked = []
            width = round(3.2 / dt)
            speed_floor = {"walk": .65, "run": 1.55, "sprint": 3.0}[key]
            for start in steady_windows(data, dt, min(1.0, speed_floor * .55), width):
                if any(abs(start - other) < width for other in picked):
                    continue
                points, _ = GAITS.fk(joints, data[start:start + width])
                source = ({name: points[:, index] for name, index in indices.items()}, dt)
                # Skip walks backwards and lateral passes through a straight recording.
                part = GAITS._collect(source)
                if part["move"][1] >= .9 and part["speed"] >= speed_floor and len(part["cycles"]) >= 2:
                    samples[key].append(source)
                    picked.append(start)
                    if len(picked) == 4:
                        break
            clip_counts[key] += len(samples[key]) > before
    result = {}
    for key, sources in samples.items():
        if clip_counts[key] < 2:
            raise ValueError(f"{key}: need usable cycles from at least two clips")
        gait = GAITS.extract(sources)
        if gait["cycles"] < 4 or not all(np.isfinite(v).all() for v in gait["curves"].values()):
            raise ValueError(f"{key}: insufficient or invalid gait curves")
        result[key] = gait
    return result, clip_counts


def jump_balance(archive):
    """Measure upper-body trends around real two-foot jump peaks."""
    segments = []
    with ZipFile(archive) as zip_file, tempfile.TemporaryDirectory() as tmp:
        clip = Path(tmp) / "jump.bvh"
        for member in sorted(zip_file.namelist()):
            if not re.fullmatch(r"jumps1_subject\d+\.bvh", Path(member).name):
                continue
            clip.write_bytes(zip_file.read(member))
            joints, data, dt = GAITS.parse_bvh(clip)
            y = data[:, 1] / 100
            span = round(.36 / dt)
            peaks = []
            for frame in range(span, len(y) - span):
                if y[frame] != max(y[frame-span:frame+span+1]):
                    continue
                if y[frame] - max(y[frame-span], y[frame+span]) < .17:
                    continue
                if not peaks or frame - peaks[-1] > 2*span:
                    peaks.append(frame)
            index = {name: GAITS.idx(joints, joint) for name, joint in JOINTS.items()}
            for frame in peaks[:16]:
                points, _ = GAITS.fk(joints, data[frame-span:frame+span+1])
                parts = {key: points[:, value] for key, value in index.items()}
                hip = parts["Hips"]
                side = parts["LeftHip"] - parts["RightHip"]
                side[:, 1] = 0
                side /= np.maximum(np.linalg.norm(side, axis=1, keepdims=True), 1e-6)
                forward = np.stack([-side[:, 2], np.zeros(len(side)), side[:, 0]], axis=1)
                torso = parts["Neck"] - hip
                lean = np.arctan2(np.sum(torso * forward, axis=1), torso[:, 1])
                arm = np.mean([
                    np.arctan2(np.abs(np.sum((parts[k+"Elbow"]-parts[k+"Shoulder"])*side, axis=1)),
                               np.abs((parts[k+"Elbow"]-parts[k+"Shoulder"])[:, 1])+.04)
                    for k in ("Left","Right")
                ], axis=0)
                phase = np.linspace(0, len(lean)-1, 17)
                segment = [np.interp(phase, np.arange(len(v)), v) for v in (lean, arm)]
                if np.isfinite(segment).all():
                    segments.append(segment)
    if len(segments) < 4:
        raise ValueError("Too few valid jumps for a balance profile")
    lean, arms = np.median(segments, axis=0)
    return {"count": len(segments), "lean": lean.round(4).tolist(), "arms": arms.round(4).tolist()}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--balance", action="store_true", help="Also measure jump posture for the private studio")
    parser.add_argument("archive", type=Path, help="Official LaFAN1 ZIP")
    parser.add_argument("--out", required=True, type=Path, help="New JSON file outside the repository")
    args = parser.parse_args()
    out = args.out.resolve()
    if out.is_relative_to(ROOT):
        parser.error("--out must be outside the repository")
    if out.exists():
        parser.error("--out must name a new file")
    gaits, clips = archive_gaits(args.archive)
    with args.archive.open("rb") as archive:
        checksum = hashlib.file_digest(archive, "sha256").hexdigest()
    overlay = {"schema": 1, "samples": GAITS.N, "source": SOURCE, "license": LICENSE,
               "archiveSha256": checksum, "gaits": gaits}
    if args.balance:
        overlay["jumpBalance"] = jump_balance(args.archive)
    payload = json.dumps(overlay, allow_nan=False, separators=(",", ":"))
    with open(out, "x", opener=lambda path, flags: os.open(path, flags, 0o600)) as output:
        output.write(payload + "\n")
    print(json.dumps({"clips": clips, "cycles": {k: v["cycles"] for k, v in gaits.items()}, "jumps": overlay.get("jumpBalance", {}).get("count", 0)}, indent=2))


if __name__ == "__main__":
    main()
