#!/usr/bin/env python3
"""서술형 AI 채점기 — 집 PC에서 돌린다 (apps/server/src/essay.ts 와 짝).

서버에 작업을 받으러 나가는 연결만 쓴다(집 PC에 열린 포트 없음).
  POST {SERVER}/api/grader/claim   (긴 대기 20초, 신호 겸용) → 작업이 있으면 지시문 · 출력 형식
  로컬 ollama(127.0.0.1:11434)로 채점 → POST {SERVER}/api/grader/result
그래픽카드 상태: 2초마다 nvidia-smi 로 재고 6초마다 POST {SERVER}/api/grader/gpu 로 보낸다(관리자 → AI 채점 탭).
  ollama 가 실제로 쓰는 VRAM 은 nvidia-smi 프로세스 목록에서 잰다(ollama /api/ps 의 size_vram 은 모델에 따라 틀리게 나옴).
  컨테이너에서는 --gpus all 이 있어야 nvidia-smi 가 보이고, --pid=host 가 있어야 ollama 컨테이너의 프로세스가 보인다. 없으면 그래픽카드 정보 없이 채점만 한다.
환경 변수: SERVER (기본 https://quiz.apsode.co.kr) · TOKEN_FILE (기본 ~/.config/essay-grader/token)
           OLLAMA (기본 http://127.0.0.1:11434) · MODEL (기본 gemma4:31b)
"""
import collections, json, os, re, shutil, socket, subprocess, sys, threading, time, urllib.error, urllib.request
from datetime import datetime

SERVER = os.environ.get("SERVER", "https://quiz.apsode.co.kr").rstrip("/")
OLLAMA = os.environ.get("OLLAMA", "http://127.0.0.1:11434").rstrip("/")
MODEL = os.environ.get("MODEL", "gemma4:31b")
TOKEN = open(os.path.expanduser(os.environ.get("TOKEN_FILE", "~/.config/essay-grader/token"))).read().strip()
HOST = os.environ.get("GRADER_HOST") or socket.gethostname()


def log(*a):
    print(time.strftime("%H:%M:%S"), *a, flush=True)


def post(path, data, timeout=40):
    req = urllib.request.Request(SERVER + path, json.dumps(data).encode(),
                                 {"Content-Type": "application/json", "X-Grader-Token": TOKEN, "User-Agent": "essay-grader"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.load(r)


def ollama_ps():
    """ollama 에 올라간 모델 목록. ollama 가 꺼져 있으면 None"""
    try:
        with urllib.request.urlopen(OLLAMA + "/api/ps", timeout=3) as r:
            return json.load(r).get("models", [])
    except Exception:
        return None


def model_loaded():
    ps = ollama_ps()
    return None if ps is None else any((m.get("name") or m.get("model") or "").startswith(MODEL) for m in ps)


def model_view(m):
    exp = None
    try:  # "2026-12-04T23:51:02.123456789+09:00" → 남은 초 (파이썬은 소수점 6자리까지만 읽음)
        e = re.sub(r"(\.\d{6})\d+", r"\1", m.get("expires_at", "")).replace("Z", "+00:00")
        exp = max(0, round(datetime.fromisoformat(e).timestamp() - time.time()))
    except Exception:
        pass
    return {"name": m.get("name") or m.get("model"), "size": m.get("size"), "vram": m.get("size_vram"), "expiresIn": exp}


# ── 그래픽카드 ──
GPU_FIELDS = "name,driver_version,memory.total,power.limit,utilization.gpu,memory.used,temperature.gpu,power.draw,fan.speed,clocks.sm"
SAMPLE_SEC, SEND_SEC = 2, 6


def num(x):
    try:
        return round(float(x), 1)
    except ValueError:
        return None  # [N/A] 등


def ollama_mem(exe):
    """ollama 프로세스(llama-server 등)가 쓰는 VRAM 합(MiB). 프로세스가 안 보이면 None"""
    try:
        out = subprocess.run([exe, "--query-compute-apps=process_name,used_memory", "--format=csv,noheader,nounits"],
                             capture_output=True, text=True, timeout=5).stdout
        xs = [num(l.rsplit(",", 1)[1]) for l in out.splitlines() if "," in l and "ollama" in l.rsplit(",", 1)[0].lower()]
        return round(sum(x for x in xs if x is not None), 1) if xs else None
    except Exception:
        return None


def gpu_loop():
    exe = shutil.which("nvidia-smi")
    if not exe:
        log("nvidia-smi 없음 — 그래픽카드 상태는 보내지 않음 (컨테이너에 --gpus all 필요)")
        return
    buf = collections.deque(maxlen=900)  # 못 보낸 측정값 (2초 × 900 = 30분)
    info, last_send, fails = None, 0.0, 0
    while True:
        t0 = time.time()
        try:
            out = subprocess.run([exe, f"--query-gpu={GPU_FIELDS}", "--format=csv,noheader,nounits"],
                                 capture_output=True, text=True, timeout=5).stdout.splitlines()[0]
            f = [x.strip() for x in out.split(",")]
            info = {"name": f[0], "driver": f[1], "memTotal": num(f[2]), "powerLimit": num(f[3])}
            buf.append({"t": t0, "util": num(f[4]), "mem": num(f[5]), "temp": num(f[6]),
                        "power": num(f[7]), "fan": num(f[8]), "clock": num(f[9])})
        except Exception as e:
            log("nvidia-smi 실패", e)
        if info and buf and t0 - last_send >= SEND_SEC * (1 if fails == 0 else min(10, 2 ** fails)):
            last_send = time.time()
            # 시각은 '몇 ms 전'으로 보내 서버 시계와 어긋나지 않게
            samples = [{k: v for k, v in s.items() if k != "t"} | {"ago": round((last_send - s["t"]) * 1000)} for s in buf]
            try:
                post("/api/grader/gpu", {**info, "samples": samples, "models": [model_view(m) for m in ollama_ps() or []],
                                         "ollamaMem": ollama_mem(exe)}, timeout=10)
                buf.clear(); fails = 0
            except Exception as e:
                fails += 1
                if fails in (1, 5) or fails % 50 == 0:
                    log("그래픽카드 상태 전송 실패", e)
        time.sleep(max(0.2, SAMPLE_SEC - (time.time() - t0)))


def grade(job):
    body = {
        "model": MODEL,
        "messages": [{"role": "system", "content": job["system"]}, {"role": "user", "content": job["prompt"]}],
        "format": job["schema"], "stream": False, "think": False,
        "options": {"temperature": 0, "num_ctx": 8192},
    }
    req = urllib.request.Request(OLLAMA + "/api/chat", json.dumps(body).encode(), {"Content-Type": "application/json"})
    t = time.time()
    with urllib.request.urlopen(req, timeout=600) as r:
        out = json.load(r)
    return out["message"]["content"], time.time() - t


def main():
    log(f"채점기 시작 · 서버 {SERVER} · 모델 {MODEL} · {HOST}")
    threading.Thread(target=gpu_loop, daemon=True).start()
    backoff = 2
    while True:
        loaded = model_loaded()
        if loaded is None:  # ollama 가 없으면 신호를 보내지 않는다(서버에서 '꺼짐'으로 보이게)
            log("ollama 에 연결할 수 없음 — 10초 뒤 다시")
            time.sleep(10)
            continue
        try:
            r = post("/api/grader/claim", {"host": HOST, "model": MODEL, "loaded": loaded, "waitMs": 20000})
            backoff = 2
        except urllib.error.HTTPError as e:
            log("서버 오류", e.code, e.read()[:200])
            time.sleep(backoff); backoff = min(backoff * 2, 60)
            continue
        except Exception as e:
            log("서버 연결 실패", e)
            time.sleep(backoff); backoff = min(backoff * 2, 60)
            continue
        job = r.get("job")
        if not job:
            continue
        try:
            content, sec = grade(job)
            res = post("/api/grader/result", {"id": job["id"], "ok": True, "output": content, "model": MODEL, "sec": sec})
            log(f"작업 {job['id']} 채점 {sec:.1f}s →", res)
        except Exception as e:
            log(f"작업 {job['id']} 실패", e)
            try:
                post("/api/grader/result", {"id": job["id"], "ok": False, "error": f"채점기 오류: {e}"[:300]})
            except Exception:
                pass


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        sys.exit(0)
