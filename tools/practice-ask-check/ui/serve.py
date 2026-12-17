#!/usr/bin/env python3
"""화면 검사용 서버: python3 tools/practice-ask-check/ui/serve.py <플러그인 경로>  (첫 줄에 포트를 찍는다)
ui.tsx 를 esbuild 로 묶어 /__ui.js 로, 플러그인을 /__plugin.js 로 낸다. 열 주소: /tools/practice-ask-check/ui/ui.html?subject=운영체제"""
import glob, os, subprocess, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
import run  # noqa: E402

REPO = run.REPO
exe = glob.glob(os.path.join(REPO, 'node_modules/.pnpm/@esbuild+linux-x64@*/node_modules/@esbuild/linux-x64/bin/esbuild'))[0]
env = dict(os.environ, NODE_PATH=os.pathsep.join([os.path.join(REPO, 'apps/web/node_modules'), os.path.join(REPO, 'packages/core/node_modules')]))
ui = subprocess.run([exe, os.path.join(os.path.dirname(__file__), 'ui.tsx'), '--bundle', '--format=iife', '--jsx=automatic', '--jsx-import-source=preact',
                     '--alias:@quiz/core=' + os.path.join(REPO, 'packages/core/src/index.ts'), '--loader:.css=empty', '--log-level=warning'],
                    check=True, capture_output=True, env=env).stdout
plugin = open(os.path.join(REPO, sys.argv[1]), 'rb').read()
srv = run.serve({'/__ui.js': (ui, 'text/javascript'), '/__plugin.js': (plugin, 'text/javascript')})
print(srv.server_address[1], flush=True)
while True:
    time.sleep(3600)
