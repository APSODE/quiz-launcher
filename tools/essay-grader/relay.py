#!/usr/bin/env python3
"""서술형 AI 채점기 — 집 PC에서 돌린다 (apps/server/src/essay.ts 와 짝).

서버에 작업을 받으러 나가는 연결만 쓴다(집 PC에 열린 포트 없음).
  POST {SERVER}/api/grader/claim   (긴 대기 20초, 신호 겸용) → 작업이 있으면 지시문 · 출력 형식
  로컬 ollama(127.0.0.1:11434)로 채점 → POST {SERVER}/api/grader/result
환경 변수: SERVER (기본 https://quiz.apsode.co.kr) · TOKEN_FILE (기본 ~/.config/essay-grader/token)
           OLLAMA (기본 http://127.0.0.1:11434) · MODEL (기본 gemma4:31b)
"""
import json, os, socket, sys, time, urllib.error, urllib.request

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


def model_loaded():
    try:
        with urllib.request.urlopen(OLLAMA + "/api/ps", timeout=3) as r:
            return any(m.get("name", "").startswith(MODEL) or m.get("model", "").startswith(MODEL) for m in json.load(r).get("models", []))
    except Exception:
        return None  # ollama 가 꺼져 있음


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
