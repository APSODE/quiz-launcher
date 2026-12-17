#!/usr/bin/env python3
"""연습 메뉴 화면 글 모으기 검사 (AI에게 물어보기, 2026-12-17).

플러그인/<과목>/*.js 를 하나씩 headless 브라우저로 띄워 모드(탭)마다
  채점 전 글 → 값 넣고 채점 → 다음 문제
순서로 apps/web/src/lib/practiceContext.ts 의 collectPractice 결과를 모으고 확인한다.
  - 글이 비거나 undefined · NaN · [object 같은 깨진 값이 없는지
  - 채점 전은 graded=false, 채점 뒤는 graded=true 인지
  - 채점해도 지문(sig)이 그대로인지(대화가 끊기지 않음), 다음 문제로 가면 지문이 바뀌는지
쓰는 법: python3 tools/practice-ask-check/run.py [플러그인 경로 일부 ...]  (결과 JSON: --out 파일)
필요: 저장소 node_modules(esbuild), /usr/bin/naver-whale (BROWSER 로 바꿀 수 있음)
"""
import glob, html, http.server, json, os, re, socketserver, subprocess, sys, tempfile, threading, urllib.parse

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
BROWSER = os.environ.get('BROWSER', '/usr/bin/naver-whale')
BAD = re.compile(r'undefined|NaN|\[object |Infinity')


def build():
    exe = glob.glob(os.path.join(REPO, 'node_modules/.pnpm/@esbuild+linux-x64@*/node_modules/@esbuild/linux-x64/bin/esbuild'))
    if not exe:
        sys.exit('esbuild 가 없습니다: 먼저 pnpm install')
    return subprocess.run([exe[0], os.path.join(REPO, 'apps/web/src/lib/practiceContext.ts'), '--bundle', '--format=iife', '--global-name=PC', '--log-level=warning'],
                          check=True, capture_output=True).stdout


def pdata():
    out = []
    for f in sorted(glob.glob(os.path.join(REPO, '*/연습/**/*.jsx'), recursive=True)):
        code = open(f, encoding='utf-8').read()
        m = re.search(r"practice\s*:\s*['\"]([^'\"]+)", code)
        if m:
            out.append({'filename': os.path.relpath(f, REPO), 'practice': m.group(1), 'code': code})
    return json.dumps(out).encode()


def serve(extra):
    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(s, *a, **k): super().__init__(*a, directory=REPO, **k)
        def log_message(s, *a): pass
        def do_GET(s):
            p = urllib.parse.urlparse(s.path).path
            if p in extra:
                body, ty = extra[p]
                s.send_response(200); s.send_header('Content-Type', ty); s.send_header('Content-Length', str(len(body))); s.end_headers(); s.wfile.write(body)
            else:
                super().do_GET()
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), H)
    srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def run_one(port, plugin, prof):
    folder = os.path.dirname(plugin)
    deps = sorted((os.path.relpath(p, REPO) for p in glob.glob(os.path.join(REPO, folder, '*.js'))), key=lambda x: x)
    deps = [d for d in deps if d < plugin]
    url = f'http://127.0.0.1:{port}/tools/practice-ask-check/harness.html?p=' + urllib.parse.quote(plugin) + '&deps=' + urllib.parse.quote(json.dumps(deps))
    try:
        r = subprocess.run([BROWSER, '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', f'--user-data-dir={prof}',
                            '--window-size=1280,900', '--virtual-time-budget=40000', '--dump-dom', url], capture_output=True, text=True, timeout=180)
    except subprocess.TimeoutExpired:
        return {'plugin': plugin, 'modules': [], 'errors': ['브라우저가 180초 안에 끝나지 않음']}
    m = re.search(r'<pre id="out"[^>]*>(.*?)</pre>', r.stdout, re.S)
    if not m or not m.group(1).strip():
        return {'plugin': plugin, 'modules': [], 'errors': ['결과 없음: ' + r.stderr[-300:]]}
    return json.loads(html.unescape(m.group(1)))


def check(res):
    probs = []
    for mo in res['modules']:
        if mo.get('error'):
            probs.append(f"{mo['id']}: 띄우기 오류 {mo['error'][:120]}")
        for t in mo['tabs']:
            name = f"{mo['id']}[{t['tab'] or '-'}]"
            if t.get('error'):
                probs.append(f'{name}: 오류 {t["error"][:160]}'); continue
            b, a, n = t.get('before'), t.get('after'), t.get('next')
            for s in (b, a, n):
                if not s: continue
                if s['len'] < 20: probs.append(f"{name} {s['label']}: 글이 너무 짧음 ({s['len']}자)")
                if BAD.search(s['text']): probs.append(f"{name} {s['label']}: 깨진 값 {BAD.search(s['text']).group(0)}")
            if b and b['graded']: probs.append(f'{name}: 처음부터 채점 뒤로 판단')
            if t.get('gradeBtn'):
                if not a['graded']: probs.append(f"{name}: '{t['gradeBtn']}' 뒤에도 채점 전으로 판단")
                if not t.get('sameAfter'): probs.append(f"{name}: 채점 뒤 다른 문제로 판단(새 대화로 잘못 넘어감)")
            else:
                probs.append(f'{name}: 채점 버튼을 못 찾아 채점 뒤를 확인 못 함')
            if n:
                if t.get('sameNext'): probs.append(f"{name}: '{t['nextBtn']}' 뒤에도 같은 문제로 판단(새 대화가 안 됨)")
                if n['graded']: probs.append(f"{name}: 다음 문제인데 채점 뒤로 판단")
    return probs


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    out_file = next((a.split('=', 1)[1] for a in sys.argv[1:] if a.startswith('--out=')), None)
    plugins = sorted(os.path.relpath(p, REPO) for p in glob.glob(os.path.join(REPO, '플러그인/*/*.js')))
    if args:
        plugins = [p for p in plugins if any(a in p for a in args)]
    srv = serve({'/__bundle.js': (build(), 'text/javascript'), '/__pdata.json': (pdata(), 'application/json')})
    port = srv.server_address[1]
    all_res, bad = [], 0
    with tempfile.TemporaryDirectory() as prof:
        for p in plugins:
            res = run_one(port, p, prof)
            all_res.append(res)
            probs = check(res) + [f'페이지 오류: {e}' for e in res.get('errors', [])]
            tabs = sum(len(m['tabs']) for m in res['modules'])
            print(f"{'OK ' if not probs else '!! '} {p}  (메뉴 {len(res['modules'])} · 모드 {tabs})", flush=True)
            for x in probs: print('     - ' + x)
            bad += bool(probs)
    srv.shutdown()
    if out_file:
        json.dump(all_res, open(out_file, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'\n플러그인 {len(plugins)}개 중 문제 없음 {len(plugins) - bad}개')


if __name__ == '__main__':
    main()
