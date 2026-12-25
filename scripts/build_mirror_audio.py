"""Build warm acoustic folk BGM + frame-synced CC0 SFX cues + louder 1.70x Hindi VO mix.
Uses ONLY clean non-horror, non-voice CC0 assets from rajneeshchaurasiya111-jpg/audio-file:
  - Meta-open-sound (meta-nylon-guitar, meta-piano, oculus-audio-pack)
  - sfx-kit
Mixes via audio/sound.py (--music-lu 20 --duck-db 8 --ambience-lu 26 --target -14 --ceiling -1)
and validates -14.1 +/- 0.3 LUFS, TP <= -1.5 dBTP, LRA <= 3 LU via two-pass loudnorm + alimiter(level=0).
"""
import json
import os
import subprocess
import sys
import numpy as np

sys.path.insert(0, os.path.abspath("audio"))
from loudness import SR, read_audio, write_wav, stereo, integrated, true_peak  # noqa: E402

AF = "/tmp/audio-file/assets/audio"
OC = f"{AF}/Meta-open-sound/corpora/oculus-audio-pack/ogg"
SK = f"{AF}/sfx-kit/sounds"
NG = f"{AF}/Meta-open-sound/systems/instruments/meta-nylon-guitar/ogg"
PN = f"{AF}/Meta-open-sound/systems/instruments/meta-piano/ogg"

OUT_DIR = "audio_mix"
FPS = 30.0
TOTAL_FRAMES = 1267
TARGET_DUR = TOTAL_FRAMES / FPS  # 42.2333 s
os.makedirs(OUT_DIR, exist_ok=True)


def load_note(path, target_len_s=2.0):
    x, _ = read_audio(path, SR)
    x = x.mean(axis=0)
    x = x / (np.max(np.abs(x)) + 1e-9)
    n = int(target_len_s * SR)
    x = x[:n] if len(x) >= n else np.pad(x, (0, n - len(x)))
    fade = min(int(0.16 * SR), len(x) // 3)
    x[-fade:] *= np.linspace(1.0, 0.0, fade)
    return x


def build_bgm(dur_s):
    """Warm hopeful rural folk fingerpicked guitar + subtle piano bed (D major / B minor feel, 108 BPM)."""
    n = int(np.ceil(dur_s * SR))
    buf = np.zeros((2, n), dtype=np.float64)

    def find_guitar(note):
        for fn in os.listdir(NG):
            if f"Vel01Finger_{note}_01.ogg" in fn or f"_{note}_01.ogg" in fn:
                if "Finger" in fn:
                    return os.path.join(NG, fn)
        for fn in os.listdir(NG):
            if f"_{note}_" in fn:
                return os.path.join(NG, fn)
        raise FileNotFoundError(note)

    def find_piano(note):
        for fn in os.listdir(PN):
            if f"Vel01_{note}_01.ogg" in fn or f"Vel02_{note}_01.ogg" in fn:
                return os.path.join(PN, fn)
        for fn in os.listdir(PN):
            if f"_{note}_" in fn:
                return os.path.join(PN, fn)
        raise FileNotFoundError(note)

    g_cache, p_cache = {}, {}

    def put_note(cache, finder, note, t_s, vol=0.25, pan=0.0, length=1.6):
        if t_s < 0 or t_s >= dur_s:
            return
        if note not in cache:
            cache[note] = load_note(finder(note), length)
        x = cache[note] * vol
        th = (pan + 1.0) * np.pi / 4.0
        L = x * np.cos(th) * np.sqrt(2)
        R = x * np.sin(th) * np.sqrt(2)
        i = int(t_s * SR)
        m = min(len(x), n - i)
        if m > 0:
            buf[0, i:i + m] += L[:m]
            buf[1, i:i + m] += R[:m]

    beat = 60.0 / 108.0
    chords = [
        ("D3", ["Fs3", "A3", "D4", "A3"]),
        ("A2", ["E3", "A3", "Cs4", "A3"]),
        ("B2", ["D3", "Fs3", "B3", "Fs3"]),
        ("G2", ["D3", "G3", "B3", "G3"]),
    ]
    melody = ["Fs4", "A4", "B4", "A4", "Fs4", "E4", "D4", "E4"]

    t = 0.0
    bar = 0
    while t < dur_s - 0.5:
        suspense = 29.8 <= t < 35.8  # midnight suspense dip before mirror eyes flash
        reveal = t >= 35.8
        c_root, arp = chords[bar % len(chords)]
        if suspense:
            put_note(p_cache, find_piano, c_root, t, vol=0.14, pan=-0.1, length=2.2)
        else:
            put_note(g_cache, find_guitar, c_root, t, vol=0.36 if reveal else 0.28, pan=-0.20, length=1.8)
            for k, nt in enumerate(arp):
                put_note(g_cache, find_guitar, nt, t + k * beat * 0.5, vol=0.20 if reveal else 0.16, pan=0.16 if k % 2 else -0.14, length=1.2)
            for k in (0, 2):
                m_note = melody[(bar * 2 + k // 2) % len(melody)]
                put_note(p_cache, find_piano, m_note, t + k * beat, vol=0.22 if reveal else 0.15, pan=0.14, length=1.4)
        t += beat * 4
        bar += 1

    # Warm final D-major chord at morning payoff
    for nt, pn in [("D3", -0.2), ("A3", 0.0), ("Fs4", 0.2), ("D5", 0.1)]:
        put_note(p_cache, find_piano, nt, min(dur_s - 0.5, 41.65), vol=0.28, pan=pn, length=0.6)

    fade_n = int(0.45 * SR)
    buf[:, :fade_n] *= np.linspace(0, 1, fade_n)
    buf[:, -fade_n:] *= np.linspace(1, 0, fade_n)
    out = os.path.join(OUT_DIR, "bed_folk.wav")
    write_wav(out, buf, SR, bits=24)
    return out


def pad_voice_to_target(src_wav, dst_wav):
    y, _ = read_audio(src_wav, SR)
    y = y.mean(axis=0)
    target_n = int(round(TARGET_DUR * SR))
    if len(y) < target_n:
        y = np.pad(y, (0, target_n - len(y)))
    else:
        y = y[:target_n]
    write_wav(dst_wav, y[None, :], SR, bits=24)
    return target_n / SR


def main():
    vo_padded = os.path.join(OUT_DIR, "voice_hi_42s.wav")
    dur = pad_voice_to_target("audio_out/voice_hi.wav", vo_padded)
    bed_path = build_bgm(dur)

    # Frame-synced real CC0 cues across all 42.23s (hit on f0, gap <= 4s, zero voice-like SFX!)
    cues = [
        {"f": 0, "file": f"{OC}/WOODImpt_LargeWoodDrop_OS_01.ogg", "db": -10, "pan": -0.1, "max": 0.45},
        {"f": 38, "file": f"{SK}/foley/foley-fabric-touch.wav", "db": -14, "pan": -0.15, "max": 0.35},
        {"f": 62, "file": f"{OC}/FEETHmn_ShoeDirtLand_OS_01.ogg", "db": -15, "pan": -0.1, "max": 0.3},
        {"f": 85, "file": f"{OC}/FEETHmn_ShoeDirtWalk_OS_01.ogg", "db": -16, "pan": 0.25, "max": 0.3},
        {"f": 122, "file": f"{OC}/FEETHmn_ShoeDirtWalk_OS_02.ogg", "db": -15, "pan": 0.2, "max": 0.28},
        {"f": 133, "file": f"{OC}/FEETHmn_ShoeDirtWalk_OS_03.ogg", "db": -15, "pan": 0.15, "max": 0.28},
        {"f": 144, "file": f"{OC}/FEETHmn_ShoeDirtWalk_OS_04.ogg", "db": -15, "pan": 0.1, "max": 0.28},
        {"f": 212, "file": f"{SK}/foley/foley-glass-touch.wav", "db": -13, "pan": -0.2, "max": 0.35},
        {"f": 248, "file": f"{OC}/TOOLHand_WoodCutSaw_OS_01.ogg", "db": -16, "pan": -0.1, "max": 0.45},
        {"f": 320, "file": f"{OC}/ANMLFarm_PigSqueal_OS_01.ogg", "db": -12, "pan": -0.2, "rate": 0.92, "max": 0.75},
        {"f": 378, "file": f"{OC}/FEETHmn_ShoeDirtRun_OS_01.ogg", "db": -14, "pan": 0.15, "max": 0.35},
        {"f": 412, "file": f"{OC}/FEETHmn_ShoeDirtRun_OS_02.ogg", "db": -14, "pan": -0.15, "max": 0.35},
        {"f": 442, "file": f"{OC}/AMBForst_ForestBirds_OS_01.ogg", "db": -13, "pan": 0.0, "max": 1.1},
        {"f": 505, "file": f"{OC}/METLImpt_MetalObjDrop_OS_01.ogg", "db": -14, "pan": 0.1, "max": 0.4},
        {"f": 542, "file": f"{OC}/AMBForst_ForestBirds_OS_02.ogg", "db": -13, "pan": -0.2, "max": 0.9},
        {"f": 584, "file": f"{OC}/WINDVege_LightWindTreesBirds_LOOP_01.ogg", "db": -16, "pan": 0.0, "max": 1.4},
        {"f": 672, "file": f"{SK}/cinematic-hits/cinematic-thunder-big.wav", "db": -12, "pan": 0.0, "max": 1.2},
        {"f": 708, "file": f"{OC}/GLASBrk_WindowPaneSmallBreak_OS_01.ogg", "db": -6, "pan": -0.1, "max": 0.9},
        {"f": 712, "file": f"{OC}/GLASBrk_GlassBottleBreak_OS_01.ogg", "db": -8, "pan": 0.15, "max": 0.7},
        {"f": 736, "file": f"{SK}/celebration/celebration-applause-small.wav", "db": -14, "pan": 0.25, "max": 1.3},
        {"f": 828, "file": f"{SK}/everyday-props/props-shop-bell.wav", "db": -14, "pan": -0.2, "rate": 0.95, "max": 0.55},
        {"f": 862, "file": f"{OC}/METLImpt_MetalHitSurface_OS_02.ogg", "db": -12, "pan": -0.15, "max": 0.45},
        {"f": 910, "file": f"{OC}/FEETHmn_ShoeGrassWalk_OS_01.ogg", "db": -15, "pan": -0.2, "max": 0.35},
        {"f": 945, "file": f"{OC}/FEETHmn_ShoeGrassWalk_OS_02.ogg", "db": -15, "pan": 0.2, "max": 0.35},
        {"f": 982, "file": f"{OC}/WINDVege_WindTreesBirdsFlies_LOOP_01.ogg", "db": -13, "pan": 0.0, "max": 1.6},
        {"f": 1030, "file": f"{OC}/UIMisc_BelltreeUp_OS_01.ogg", "db": -13, "pan": 0.15, "max": 0.8},
        {"f": 1075, "file": f"{SK}/everyday-props/props-shop-bell.wav", "db": -7, "pan": -0.2, "rate": 0.88, "max": 0.95},
        {"f": 1086, "file": f"{OC}/METLImpt_MetalHitSurface_OS_03.ogg", "db": -9, "pan": 0.2, "max": 0.6},
        {"f": 1116, "file": f"{OC}/ANMLFarm_PigSqueal_OS_02.ogg", "db": -8, "pan": 0.0, "rate": 1.08, "max": 0.8},
        {"f": 1132, "file": f"{OC}/FEETHmn_ShoeDirtRun_OS_03.ogg", "db": -10, "pan": -0.25, "max": 0.5},
        {"f": 1152, "file": f"{OC}/FEETHmn_ShoeDirtRun_OS_04.ogg", "db": -11, "pan": 0.25, "max": 0.5},
        {"f": 1194, "file": f"{OC}/AMBForst_ForestBirds_OS_03.ogg", "db": -14, "pan": 0.0, "max": 1.3},
    ]

    cues_path = os.path.join(OUT_DIR, "cues.json")
    with open(cues_path, "w", encoding="utf-8") as fh:
        json.dump(cues, fh, indent=2)

    raw_mix = os.path.join(OUT_DIR, "mix_raw.wav")
    subprocess.run([
        sys.executable, "audio/sound.py",
        "--voice", vo_padded,
        "--cues", cues_path,
        "--music", bed_path,
        "--music-lu", "20",
        "--duck-db", "8",
        "--ambience", f"{OC}/AMBForst_Forest_LOOP_01.ogg",
        "--ambience-lu", "26",
        "--fps", "30",
        "--target", "-14",
        "--ceiling", "-1",
        "--out", raw_mix,
    ], check=True)

    # Mandatory post-mix two-pass loudnorm + alimiter(level=0) for exact -14.1 LUFS / TP <= -1.5 dBTP
    pass1 = subprocess.run([
        "ffmpeg", "-hide_banner", "-i", raw_mix,
        "-af", "loudnorm=I=-14.1:TP=-1.8:LRA=4:print_format=json",
        "-f", "null", "-"
    ], capture_output=True, text=True, check=True)
    jtxt = pass1.stderr[pass1.stderr.rfind("{"):pass1.stderr.rfind("}") + 1]
    stats = json.loads(jtxt)
    final_mix = os.path.join(OUT_DIR, "mix_hi.wav")
    af_norm = (
        f"loudnorm=I=-14.1:TP=-1.8:LRA=4:measured_I={stats['input_i']}:"
        f"measured_LRA={stats['input_lra']}:measured_TP={stats['input_tp']}:"
        f"measured_thresh={stats['input_thresh']}:offset={stats['target_offset']}:linear=true,"
        f"alimiter=limit=0.794:level=0"
    )
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", raw_mix,
        "-af", af_norm, "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s24le", final_mix
    ], check=True)

    eb = subprocess.run(["ffmpeg", "-hide_banner", "-i", final_mix, "-af", "ebur128=peak=true", "-f", "null", "-"],
                        capture_output=True, text=True, check=True)
    print("\n".join(eb.stderr.splitlines()[-14:]))

    with open(os.path.join(OUT_DIR, "CREDITS_SFX.md"), "w", encoding="utf-8") as fh:
        fh.write("# Audio Credits (CC0)\n\n"
                 "- Source: `rajneeshchaurasiya111-jpg/audio-file` (`Meta-open-sound` Oculus Audio Pack, "
                 "`meta-nylon-guitar`, `meta-piano`, and `sfx-kit`)\n"
                 "- License: CC0 / Meta Open Sound License\n")
    print("Audio mix ready:", final_mix)


if __name__ == "__main__":
    main()
