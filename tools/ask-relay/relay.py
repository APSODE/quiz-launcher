#!/usr/bin/env python3
"""AI에게 물어보기 연결 프로그램 — 집 PC에서 돌린다 (apps/server/src/ask.ts 와 짝).

서버에 질문을 받으러 나가는 연결만 쓴다(집 PC에 열린 포트 없음).
  POST {SERVER}/api/ask-relay/claim   (긴 대기 20초, 신호 겸용) → 질문이 있으면 지시문
  컨테이너(agy-fam2)에 물어봄        → POST {SERVER}/api/ask-relay/result (원문과 종료 코드)
다시 시도 · 쉬기 · 멈추기는 서버가 정한다. 이 프로그램은 서버가 again 이라고 하면 확장 사고로 한 번 더 물어볼 뿐이다.

물어보는 부분은 기존 도구 gemini-sum 의 ask() 를 그대로 쓴다: 계정 잠금(~/.local/state/gemini-locks) · 오류 문장 판별 · 화면용 태그 제거.
출제 도구가 같은 계정을 쓰는 동안에는 새 질문을 가져오지 않고, 가져온 뒤에 겹치면 줄을 서서 기다린다.
글은 표준 입력으로만 넘긴다(셸 문자열 · 명령 인자에 넣지 않음). 컨테이너가 화면에 쓰는 글은 기록하지 않는다(계정 정보가 섞일 수 있음).

환경 변수: SERVER (기본 https://quiz.apsode.co.kr) · TOKEN_FILE (기본 ~/.config/ask-relay/token)
           GEMINI_SUM (기본 ~/.local/bin/gemini-sum) · ASK_CONTAINER (기본 agy-fam2) · ASK_MODEL (기본 hydrogen)
           ASK_TIMEOUT (보통 120초) · ASK_TIMEOUT_THINK (확장 사고 240초) · ASK_GAP (질문 사이 간격 4초)
"""
import fcntl, importlib.machinery, importlib.util, json, os, pathlib, random, signal, socket, subprocess, sys, threading, time, urllib.error, urllib.request

SERVER = os.environ.get("SERVER", "https://quiz.apsode.co.kr").rstrip("/")
TOKEN_FILE = os.path.expanduser(os.environ.get("TOKEN_FILE", "~/.config/ask-relay/token"))
GEMINI_SUM = os.path.expanduser(os.environ.get("GEMINI_SUM", "~/.local/bin/gemini-sum"))
CONTAINER = os.environ.get("ASK_CONTAINER", "agy-fam2")
MODEL = os.environ.get("ASK_MODEL", "hydrogen")
LIMIT = int(os.environ.get("ASK_TIMEOUT", "120"))
LIMIT_THINK = int(os.environ.get("ASK_TIMEOUT_THINK", "240"))
GAP = float(os.environ.get("ASK_GAP", "4"))
BEAT = float(os.environ.get("ASK_BEAT", "15"))
HOST = os.environ.get("ASK_HOST") or socket.gethostname()
LOCK = pathlib.Path.home() / ".local/state/gemini-locks" / f"{CONTAINER}.lock"
TOKEN = ""
STATE = {"asking": False, "stop": False}


def on_term(*_):
    """끄라는 신호: 묻는 중이면 그 질문만 끝내고 나간다"""
    if not STATE["asking"]:
        os._exit(0)
    STATE["stop"] = True


def log(*a):
    print(time.strftime("%H:%M:%S"), *a, flush=True)


def post(path, data, timeout=40):
    req = urllib.request.Request(SERVER + "/api/ask-relay/" + path, json.dumps(data).encode(),
                                 {"Content-Type": "application/json", "X-Ask-Token": TOKEN, "User-Agent": "ask-relay"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.load(r)


def account_busy():
    """출제 도구 등이 같은 계정을 쓰는 중인가 (잡아 보고 바로 놓는다)"""
    try:
        with open(LOCK, "a") as f:
            fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
        return False
    except BlockingIOError:
        return True
    except FileNotFoundError:
        return False


# ── 물어보는 자식 프로세스: 표준 입력 = 지시문, 표준 출력 = 한 줄에 하나씩 JSON ──
def child(thinking):
    out = os.fdopen(os.dup(1), "w")
    os.dup2(2, 1)                      # 라이브러리가 화면에 쓰는 글이 결과에 섞이지 않게

    def say(**k):
        out.write(json.dumps(k) + "\n"); out.flush()

    loader = importlib.machinery.SourceFileLoader("gemini_sum", GEMINI_SUM)
    sys.dont_write_bytecode = True
    gs = importlib.util.module_from_spec(importlib.util.spec_from_loader("gemini_sum", loader))
    loader.exec_module(gs)
    get_lock, limit = gs.account_lock, LIMIT_THINK if thinking else LIMIT

    def lock(container):
        say(ev="wait"); f = get_lock(container); say(ev="start"); return f

    class Sub:
        """오래 걸리면 컨테이너 안에서 끊는다(밖에서 docker 만 끊으면 안쪽은 계속 돌기 때문). 종료 코드 124"""
        def __getattr__(self, k): return getattr(subprocess, k)

        @staticmethod
        def run(cmd, *a, **k):
            if CONTAINER in cmd and "gemini" in cmd:
                i = cmd.index("gemini"); cmd = cmd[:i] + ["timeout", "-k", "5", str(limit)] + cmd[i:]
            return subprocess.run(cmd, *a, **k)

    gs.account_lock, gs.subprocess = lock, Sub()
    try:
        rc, text = gs.ask(CONTAINER, sys.stdin.read(), [], MODEL, False, thinking)
    except Exception as e:             # 이유는 종류만 남긴다
        say(ev="done", rc=1, text="", err=type(e).__name__); return
    say(ev="done", rc=rc, text=text or "")


def ask(job, thinking):
    """(종료 코드, 글, 걸린 초) — 기다리는 동안 서버에 신호를 보낸다"""
    env = {k: v for k, v in os.environ.items() if k != "AGY_ALIAS"}
    env.update(GEMINI_NO_FALLBACK="1", PYTHONIOENCODING="utf-8")
    p = subprocess.Popen([sys.executable, os.path.abspath(__file__), "--ask"] + (["-t"] if thinking else []), env=env, text=True, encoding="utf-8",
                         stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, start_new_session=True)
    st = {"waiting": False, "t0": time.time(), "end": False, "gone": False}

    def beat():
        n = 0
        while not st["end"]:
            time.sleep(0.5); n += 0.5
            if n >= BEAT and not st["end"]:
                n = 0
                try:
                    if not post("beat", {"id": job["id"], "attempt": job["attempt"], "waiting": st["waiting"]}, 10)["ok"]:
                        st["gone"] = True
                except Exception:
                    pass                # 서버가 잠깐 안 되는 것은 넘어간다(90초 넘게 끊기면 서버가 되돌린다)
            # 잠금을 기다리는 중인데 서버가 이 질문을 거둬 갔으면 그만둔다(묻는 중이면 끝까지 둔다)
            over = not st["waiting"] and time.time() - st["t0"] > (LIMIT_THINK if thinking else LIMIT) + 30
            if (st["gone"] and st["waiting"]) or over:
                try: os.killpg(p.pid, signal.SIGKILL)
                except ProcessLookupError: pass
                return

    threading.Thread(target=beat, daemon=True).start()
    rc, text = 124, ""
    try:
        try:
            p.stdin.write(job["prompt"]); p.stdin.close()
        except BrokenPipeError:
            pass
        for line in p.stdout:
            m = json.loads(line)
            if m["ev"] == "wait":
                st["waiting"] = True
            elif m["ev"] == "start":
                st["t0"] = time.time(); st["waiting"] = False
            else:
                rc, text = m["rc"], m["text"]
    finally:
        st["end"] = True
        p.wait()
    return rc, text, time.time() - st["t0"]


def send_result(data):
    """결과 보내기: 서버가 잠깐 꺼져 있으면 1분까지 다시 보낸다"""
    for i in range(6):
        try:
            return post("result", data, 20)
        except urllib.error.HTTPError as e:
            if e.code < 500: raise
        except Exception:
            pass
        time.sleep(2 + 3 * i)
    raise RuntimeError("결과를 보내지 못함")


def handle(job):
    for thinking in (False, True):
        rc, text, sec = ask(job, thinking)
        r = send_result({"id": job["id"], "attempt": job["attempt"], "rc": rc, "text": text, "sec": round(sec, 1)})
        log(f"질문 {job['id']}{' (확장 사고)' if thinking else ''}: 종료 코드 {rc} · {sec:.1f}초 · {len(text)}자 →",
            "저장" if r["ok"] else f"{r.get('reason') or r.get('status')}{' · 한 번 더' if r.get('again') else ''}")
        if not r.get("again"):
            return
        time.sleep(GAP)


def main():
    global TOKEN
    TOKEN = open(TOKEN_FILE).read().strip()
    LOCK.parent.mkdir(parents=True, exist_ok=True)
    signal.signal(signal.SIGTERM, on_term)
    log(f"시작 — {SERVER} · {CONTAINER} · {MODEL}")
    fails, was_busy = 0, False
    while True:
        try:
            busy = account_busy()
            if busy != was_busy:
                log("다른 도구가 계정을 쓰는 중 — 기다림" if busy else "계정이 비었음"); was_busy = busy
            job = post("claim", {"host": HOST, "busy": busy}).get("job")
            if fails:
                log("서버에 다시 연결됨"); fails = 0
            if job:
                STATE["asking"] = True
                try: handle(job)
                finally: STATE["asking"] = False
                if STATE["stop"]: return
                time.sleep(GAP + random.random() * 2)
            elif busy:
                time.sleep(3)
        except KeyboardInterrupt:
            return
        except Exception as e:
            if STATE["stop"]: return
            fails += 1
            if fails in (1, 5) or fails % 50 == 0:
                log("서버 연결 실패:", type(e).__name__, getattr(e, "code", ""))
            time.sleep(min(60, 2 ** min(fails, 6)))


if __name__ == "__main__":
    if sys.argv[1:2] == ["--ask"]:
        child("-t" in sys.argv[2:])
    else:
        main()
