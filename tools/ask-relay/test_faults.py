#!/usr/bin/env python3
"""가짜 docker 명령 · 가짜 서버로 relay.py 전체(gemini-sum 포함)를 돌려 장애를 흉내 낸다. 실제 컨테이너 · 계정은 쓰지 않는다.
쉬기 · 멈추기 판단은 서버 몫이라 apps/server/test/ask.test.ts 에서 본다."""
import fcntl, http.server, json, os, pathlib, signal, subprocess, sys, tempfile, threading, time

HERE = pathlib.Path(__file__).resolve().parent
GS = os.path.expanduser(os.environ.get("GEMINI_SUM", "~/.local/bin/gemini-sum"))
tmp = pathlib.Path(tempfile.mkdtemp(prefix="ask-relay-test-"))
(tmp / "bin").mkdir(); (tmp / "token").write_text("tok\n")
locks = tmp / ".local/state/gemini-locks"; locks.mkdir(parents=True)
FAKE = '''#!/usr/bin/env python3
import json, os, sys, time, subprocess
d = os.environ["FAKE_DIR"]; a = sys.argv[1:]
text = sys.stdin.read()
mode = [l.split(":", 1)[1] for l in text.splitlines() if l.startswith("MODE:")][0].split(",")
think = "-t" in a
with open(d + "/calls", "a") as f: f.write(json.dumps({"args": a, "think": think, "text": text}) + "\\n")
m = mode[1] if think and len(mode) > 1 else mode[0]
sys.stderr.write("secret-cookie-path\\n")
if m == "ok": print("고르신 답은 순서가 달라요.\\n[끝]\\n<FollowUp label=\\"x\\" query=\\"y\\"/>")
elif m == "refuse": print("요청하신 작업을 처리하는 중에 오류가 발생했습니다.")
elif m == "cut": print("고르신 답은 순서가")
elif m == "empty": pass
elif m == "slow": sys.exit(subprocess.run(a[a.index("timeout"):a.index("gemini")] + ["sleep", "30"]).returncode)
else: sys.exit(int(m))
'''
(tmp / "bin/docker").write_text(FAKE); (tmp / "bin/docker").chmod(0o755)

jobs, results, claims, beats = [], [], [], []


class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass

    def do_POST(self):
        b = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        assert self.headers["X-Ask-Token"] == "tok"
        if self.path.endswith("claim"):
            claims.append(b); job = None
            if not b["busy"] and jobs: job = jobs.pop(0)
            if not job: time.sleep(0.2)
            out = {"job": job}
        elif self.path.endswith("beat"): beats.append(b); out = {"ok": True}
        else:
            first = not any(r["id"] == b["id"] for r in results); results.append(b)
            good = b["rc"] == 0 and "[끝]" in b["text"]
            out = {"ok": good, "again": not good and first and b["rc"] not in (2, 4, 5)}
        d = json.dumps(out).encode()
        self.send_response(200); self.send_header("Content-Length", str(len(d))); self.end_headers(); self.wfile.write(d)


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H)
threading.Thread(target=srv.serve_forever, daemon=True).start()
env = {**os.environ, "HOME": str(tmp), "PATH": f"{tmp}/bin:{os.environ['PATH']}", "FAKE_DIR": str(tmp), "GEMINI_SUM": GS, "AGY_ALIAS": "wrong",
       "SERVER": f"http://127.0.0.1:{srv.server_port}", "TOKEN_FILE": str(tmp / "token"), "ASK_CONTAINER": "fake-box",
       "ASK_GAP": "0.1", "ASK_TIMEOUT": "2", "ASK_TIMEOUT_THINK": "2", "ASK_BEAT": "0.5"}
logf = open(tmp / "log", "w")
start = lambda: subprocess.Popen([sys.executable, str(HERE / "relay.py")], env=env, stdout=logf, stderr=logf)
relay, n, bad = start(), 0, 0


def wait(f, sec=20):
    end = time.time() + sec
    while time.time() < end:
        if f(): return True
        time.sleep(0.05)
    return False


def run(name, mode, want):
    """want = 서버가 받은 종료 코드 목록"""
    global n, bad
    n += 1; i = n
    jobs.append({"id": i, "attempt": 1, "prompt": f"MODE:{mode}\n$(touch {tmp}/pwned) `id` \"따옴표\"", "thinking": False})
    ok = wait(lambda: len([r for r in results if r["id"] == i]) >= len(want)); time.sleep(0.3)
    got = [r["rc"] for r in results if r["id"] == i]
    good = ok and got == want; bad += not good
    print(("통과" if good else "실패"), "·", name, "· 종료 코드", got)


try:
    run("정상", "ok", [0])
    run("거절 문장 → 확장 사고로 성공", "refuse,ok", [6, 0])
    run("두 번 다 거절", "refuse,refuse", [6, 6])
    run("중간에 끊김 → 다시", "cut,ok", [0, 0])
    run("빈 답 → 다시", "empty,ok", [0, 0])
    run("시간 초과 → 다시", "slow,ok", [124, 0])
    run("로그인 만료: 다시 안 물음", "2,ok", [2])
    run("한도: 다시 안 물음", "4,ok", [4])
    run("차단: 다시 안 물음", "5,ok", [5])
    calls = [json.loads(l) for l in open(tmp / "calls")]
    checks = {
        "글은 표준 입력으로만, 셸이 풀지 않음": all("MODE" not in " ".join(c["args"]) and "$(touch" in c["text"] for c in calls) and not (tmp / "pwned").exists(),
        "임시 대화 · 정한 컨테이너": all("--temporary" in c["args"] and "fake-box" in c["args"] for c in calls),
        "화면용 태그 제거": not any("FollowUp" in r["text"] for r in results),
    }
    # 출제 도구가 계정을 쓰는 중
    with open(locks / "fake-box.lock", "w") as f:
        fcntl.flock(f, fcntl.LOCK_EX)
        wait(lambda: claims[-1]["busy"]); c0 = len(calls)
        n += 1; jobs.append({"id": n, "attempt": 1, "prompt": "MODE:ok", "thinking": False}); time.sleep(2)
        checks["다른 도구가 쓰는 동안 질문을 안 가져감"] = bool(jobs)
    checks["놓으면 바로 이어서 물음"] = wait(lambda: any(r["id"] == n and r["rc"] == 0 for r in results))
    # 묻는 도중 끄면 그 질문은 끝내고 나감 · 다시 켜면 이어서
    n += 1; jobs.append({"id": n, "attempt": 1, "prompt": "MODE:slow,ok", "thinking": False})
    wait(lambda: not jobs); time.sleep(0.7); relay.send_signal(signal.SIGTERM)
    checks["끄라고 하면 묻던 질문만 끝냄"] = relay.wait(15) == 0 and [r["rc"] for r in results if r["id"] == n] == [124, 0]
    checks["묻는 동안 신호를 보냄"] = any(b["id"] == n and not b["waiting"] for b in beats)
    relay = start()
    n += 1; jobs.append({"id": n, "attempt": 1, "prompt": "MODE:ok", "thinking": False})
    checks["다시 켜면 이어서 처리"] = wait(lambda: any(r["id"] == n for r in results))
    logf.flush()
    checks["기록에 계정 정보 · 질문 글이 안 남음"] = not any(w in open(tmp / "log").read() for w in ("cookie", "MODE"))
    for k, v in checks.items():
        bad += not v; print("통과" if v else "실패", "·", k)
finally:
    relay.kill()
print(f"\n실패 {bad}건" if bad else "\n모두 통과"); print("--- 기록 ---"); print(open(tmp / "log").read())
sys.exit(bool(bad))
