#!/usr/bin/env python3
"""Posname besedila igre s sintezo govora (Soniox) v mp3 datoteke, da jih igra samo predvaja.

    python3 tools/glas.py besedila.json assets/<id>/glas      # posname samo tisto, česar še ni

besedila.json: [{"l": "sl" | "en", "t": "besedilo"}, ...]. Ime datoteke je zgoščena vrednost jezika in
besedila (glej ime() tukaj in fnv() v igri), zato se spremenjeno besedilo posname na novo, odvečne datoteke pa izbrišejo.
Ključ ostane na strežniku: program se tja pošlje po ssh in teče v spominu, nazaj pridejo samo posnetki.
"""
import io, json, os, subprocess, sys, tarfile
from pathlib import Path

VOICE = os.environ.get("GLAS", "Nina")
SERVER = os.environ.get("SERVER", "examio")
REMOTE = r'''
import io, json, os, sys, tarfile, time, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
JOBS = json.loads(%r)
api = os.environ.get("SONIOX_API_BASE") or "https://api.soniox.com/v1"
host = api.split("//", 1)[1].split("/", 1)[0].replace("api.", "tts-rt.", 1)
def one(j):
    body = {"model": "tts-rt-v2", "language": j["l"], "voice": j["v"], "audio_format": "mp3", "sample_rate": 24000, "bitrate": 64000, "text": j["t"]}
    for k in range(9):
        r = urllib.request.Request(f"https://{host}/tts", data=json.dumps(body).encode(), method="POST", headers={"Authorization": "Bearer " + os.environ["SONIOX_API_KEY"], "Content-Type": "application/json", "User-Agent": "tts-client/1.0"})
        try:
            with urllib.request.urlopen(r, timeout=90) as f: d = f.read()
            if d: return j["n"], d
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503): sys.stderr.write(f"{e.code} {e.read()[:200]!r} {j['t'][:60]}\n"); return j["n"], b""
        except OSError: pass
        time.sleep(4 + 5 * k)
    sys.stderr.write("ni slo: " + j["t"][:60] + "\n"); return j["n"], b""
out = tarfile.open(fileobj=sys.stdout.buffer, mode="w|")
with ThreadPoolExecutor(2) as ex:
    for n, d in ex.map(one, JOBS):
        if d: i = tarfile.TarInfo(n); i.size = len(d); out.addfile(i, io.BytesIO(d))
out.close()
'''


def ime(l, t):
    """FNV-1a (32 bitov) čez UTF-8, dvakrat z različnim začetkom; enako računa igra."""
    def f(h):
        for b in (l + "|" + t).encode(): h = ((h ^ b) * 16777619) & 0xFFFFFFFF
        return h
    return f"{f(2166136261):08x}{f(84696351) & 0xFFFF:04x}"


def main():
    texts, out = json.loads(Path(sys.argv[1]).read_text()), Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
    want = {ime(x["l"], x["t"]) + ".mp3": x for x in texts}; have = {p.name for p in out.glob("*.mp3") if p.stat().st_size}
    todo = [{"n": n, "l": x["l"], "t": x["t"], "v": VOICE} for n, x in want.items() if n not in have]
    print(f"besedil {len(want)}, manjka {len(todo)}")
    for k in range(0, len(todo), 60):
        part = todo[k:k + 60]
        r = subprocess.run(["ssh", SERVER, "systemd-run --quiet --wait --pipe --collect -p User=cehovnik -p EnvironmentFile=/etc/cehovnik/prod.env /usr/bin/python3 -"], input=(REMOTE % json.dumps(part)).encode(), stdout=subprocess.PIPE)
        with tarfile.open(fileobj=io.BytesIO(r.stdout)) as tar:
            for m in tar:
                if m.isfile() and m.name in want: (out / m.name).write_bytes(tar.extractfile(m).read())
        print(f"{min(k + 60, len(todo))}/{len(todo)}", flush=True)
    if "--ohrani" not in sys.argv:
        for n in have - set(want): (out / n).unlink()
    miss = [n for n in want if not (out / n).exists()]; print("manjka še:", len(miss)); sys.exit(1 if miss else 0)


main()
