// 1_리눅스_명령.js — quiz_launcher 플러그인: 리눅스 명령 완성 · 실행 (오픈소스소프트웨어 4 · 5장)
// 실행기가 일반 <script>로 실행한다. 실행기 공통 함수(escHtml, registerPractice 등)를 전역으로 쓴다. 최상위 이름은 모두 lx / LX 접두어.
//
// 빈칸을 채워 명령을 완성하면 진짜 우분투 터미널(집 PC 의 격리 컨테이너, tools/shell-runner)에 그대로 쳐 넣고,
// 실행 뒤 컨테이너의 상태 · 출력으로 채점한다(같은 결과를 내는 다른 표기도 정답). 실행 서버가 꺼져 있으면 글자 비교로 채점한다.
//   연결: 웹소켓 /api/shell/term (apps/server/src/shell.ts) — 로그인 쿠키로 확인, 사람마다 컨테이너 하나.
//   문제를 넘기면 새 컨테이너 + 준비 스크립트(setup), 채점은 검사 스크립트(chk)를 그 컨테이너 안에서 oss 계정으로 돌린다.
//   터미널 화면은 xterm.js (apps/web/public/vendor/xterm, CSP 때문에 같은 사이트에서 받는다).
//
// 문항 기준: 강의 OpenSW_04_LINUX명령(1).pptx · OpenSW_05_LINUX명령(2).pptx 슬라이드 예시 (출처 쪽 = 슬라이드 번호).
//   과제(#3 · #4)에서만 쓴 명령 조합(wc, 파이프 조합 등)은 내지 않는다(출제 규칙).
//   mount · fdisk · fsck · shutdown 처럼 컨테이너에서 동작하지 않거나 끝나지 않는 명령(tail -f)은 noexec — 빈칸만 글자로 채점.
//
// 문항 필드: id, t(분야), src, kind(빈칸 종류), sudo, q(상황 · HTML), st(준비된 상태 · HTML), setup(준비 bash), tpl('___' 가 빈칸),
//   ans(대표 정답), alt(다른 정답 표기 — 글자 채점 · 해설용), chk: { test: 'bash' }(종료 코드 0 = 정답)
//   | { same: '참조 명령' }(사용자 명령과 출력이 같으면 정답, 읽기만 하는 명령) | { run: '{CMD} 가 든 bash' } | { text: true }(글자 채점),
//   hint, exp(해설 · HTML), noexec

const LX_TOPICS = [
  ['all', '전체'], ['dir', '디렉터리'], ['file', '파일 다루기'], ['link', '링크 · 시간'], ['search', '검색 · 위치'],
  ['perm', '권한'], ['proc', '프로세스'], ['user', '사용자 (sudo)'], ['group', '그룹 · 소유'], ['info', '사용자 정보 · 디스크'], ['sys', '마운트 · 디스크 · 종료 (빈칸만)'],
];
const LX_PID_OF_TERM = 'readlink /proc/$(pgrep -o -u oss -x bash)/cwd';
const LX_SLEEP_BG = 'setsid nohup sleep 1000 >/dev/null 2>&1 < /dev/null & echo $! > sleep.pid; sleep 0.2';

const LX_Q = [
  // ── 디렉터리 (4장 p.3 · 7~9) ──
  { id: 'pwd', t: 'dir', src: '4장 p.7', kind: '명령', q: '현재 작업 디렉터리의 <b>절대 경로</b>를 출력하세요.', st: '홈 디렉터리 <code>~</code>', setup: '', tpl: '___', ans: 'pwd', alt: [],
    chk: { same: 'pwd' }, hint: 'print working directory', exp: '<code>pwd</code> 는 현재 디렉터리를 절대 경로(<code>/home/oss</code>)로 출력한다.' },
  { id: 'cdabs', t: 'dir', src: '4장 p.7', kind: '인자', q: '디렉터리 <code>/usr/lib</code> 로 이동하세요 (<b>절대 경로</b>).', st: '홈 디렉터리 <code>~</code>', setup: '', tpl: 'cd ___', ans: '/usr/lib', alt: ['/usr/lib/'],
    chk: { test: `[ "$(${LX_PID_OF_TERM})" = /usr/lib ]` }, hint: '절대 경로는 / 로 시작', exp: '절대 경로는 루트(<code>/</code>)부터 쓴다. 이동한 뒤 프롬프트가 <code>oss@Ubuntu:/usr/lib$</code> 로 바뀐다. 인자 없이 <code>cd</code> 만 치면 홈으로 돌아간다.' },
  { id: 'cdup', t: 'dir', src: '4장 p.5 · 7', kind: '인자', q: '지금 <code>/usr/lib</code> 에 있다고 할 때, <b>상대 경로</b>로 루트(<code>/</code>)까지 올라가세요.', st: '터미널 위치 <code>/usr/lib</code>', setup: '', pre: 'cd /usr/lib', tpl: 'cd ___', ans: '../..', alt: ['../../', './../..'],
    chk: { test: `[ "$(${LX_PID_OF_TERM})" = / ]` }, hint: '상위 디렉터리는 ..', exp: '<code>..</code> 은 상위 디렉터리. <code>/usr/lib</code> → <code>..</code> = <code>/usr</code> → <code>../..</code> = <code>/</code>. 강의 예시는 <code>cd ./../..</code>.' },
  { id: 'lsa', t: 'dir', src: '4장 p.8', kind: '옵션', q: '<b>숨김 파일</b>(<code>.</code> 으로 시작)까지 모두 나열하세요.', st: '홈 디렉터리 (<code>.bashrc</code> 등 숨김 파일 있음)', setup: '', tpl: 'ls ___', ans: '-a', alt: ['--all'],
    chk: { same: 'ls -a' }, hint: 'all', exp: '<code>ls -a</code>: 숨김 파일과 <code>.</code> · <code>..</code> 까지 나열. 이름이 <code>.</code> 으로 시작하면 숨김 파일이다(4장 p.6).' },
  { id: 'lsl', t: 'dir', src: '4장 p.8', kind: '옵션', q: '<code>dir1</code> 안 파일의 <b>상세 정보</b>(종류 · 권한 · 링크 수 · 소유자 · 크기 · 수정 시간)를 출력하세요.', st: '<code>~/dir1/text1</code>, <code>text2</code> 있음', setup: 'mkdir dir1 && cp /etc/hosts dir1/text1 && cp /etc/hosts dir1/text2', tpl: 'ls ___ dir1', ans: '-l', alt: [],
    chk: { same: 'ls -l dir1' }, hint: 'long listing', exp: '<code>ls -l</code> 한 줄 = [종류][권한] [링크 수] [소유자] [그룹] [크기] [수정 시간] [이름]. 종류: <code>-</code> 일반, <code>d</code> 디렉터리, <code>l</code> 심볼릭 링크.' },
  { id: 'lsi', t: 'dir', src: '4장 p.15', kind: '옵션', q: '홈 디렉터리 파일들의 <b>inode 번호</b>를 함께 출력하세요.', st: '홈 디렉터리', setup: '', tpl: 'ls ___', ans: '-i', alt: ['--inode'],
    chk: { same: 'ls -i' }, hint: 'inode', exp: '파일 = 파일명 + inode + 데이터 블록. <code>ls -i</code> 는 이름 앞에 inode 번호를 붙인다.' },
  { id: 'lsF', t: 'dir', src: '4장 p.8', kind: '옵션', q: '이름 뒤에 <b>종류 기호</b>(디렉터리 <code>/</code>, 실행 파일 <code>*</code>, 심볼릭 링크 <code>@</code>)를 붙여 나열하세요.', st: '<code>~/run.sh</code>(실행 가능), <code>~/link</code>(링크) 있음', setup: 'printf "#!/bin/sh\\necho hi\\n" > run.sh && chmod 755 run.sh && ln -s run.sh link', tpl: 'ls ___', ans: '-F', alt: ['--classify'],
    chk: { same: 'ls -F' }, hint: '대문자 옵션', exp: '<code>ls -F</code>: <code>/</code> 디렉터리 · <code>@</code> 심볼릭 링크 · <code>*</code> 실행 파일. 강의 예시 <code>ls -aF /</code>.' },
  { id: 'lsR', t: 'dir', src: '4장 p.8 · 9', kind: '옵션', q: '<code>dir5</code> 와 그 <b>하위 디렉터리까지 재귀적으로</b> 나열하세요.', st: '<code>~/dir5/dir6/dir7</code> 있음', setup: 'mkdir -p dir5/dir6/dir7', tpl: 'ls ___ dir5', ans: '-R', alt: ['--recursive'],
    chk: { same: 'ls -R dir5' }, hint: 'recursive (대문자)', exp: '<code>ls -R</code> 은 하위 디렉터리를 차례로 내려가며 나열한다. 소문자 <code>-r</code> 은 역순 정렬이라 다르다.' },
  { id: 'mkdirp', t: 'dir', src: '4장 p.9', kind: '옵션', q: '중간 디렉터리까지 한 번에 만들어 <code>dir5/dir6/dir7</code> 을 생성하세요.', st: '<code>~</code> 에 dir5 없음', setup: '', tpl: 'mkdir ___ dir5/dir6/dir7', ans: '-p', alt: ['--parents'],
    chk: { test: 'test -d dir5/dir6/dir7' }, hint: '부모(parent) 디렉터리를 함께', exp: '<code>-p</code> 는 없는 중간 디렉터리(dir5, dir6)를 함께 만든다. 빼면 "그런 파일이나 디렉터리가 없습니다".' },
  { id: 'mkdirs', t: 'dir', src: '4장 p.9', kind: '명령', q: '디렉터리 <code>dir2</code> · <code>dir3</code> · <code>dir4</code> 를 <b>한 명령으로</b> 만드세요.', st: '<code>~</code>', setup: '', tpl: '___ dir2 dir3 dir4', ans: 'mkdir', alt: [],
    chk: { test: 'test -d dir2 && test -d dir3 && test -d dir4' }, hint: 'make directory', exp: '<code>mkdir</code> 에 이름을 여러 개 주면 모두 만든다.' },
  { id: 'rmdirp', t: 'dir', src: '4장 p.9', kind: '옵션', q: '비어 있는 <code>dir5/dir6/dir7</code> 을 <b>상위 디렉터리까지</b> 한 번에 지우세요.', st: '<code>~/dir5/dir6/dir7</code> (모두 비어 있음)', setup: 'mkdir -p dir5/dir6/dir7', tpl: 'rmdir ___ dir5/dir6/dir7', ans: '-p', alt: ['--parents'],
    chk: { test: '! test -e dir5' }, hint: 'mkdir 과 같은 글자', exp: '<code>rmdir -p</code> 는 dir7 → dir6 → dir5 순서로 지운다. <code>rmdir dir5</code> 만 하면 비어 있지 않아 실패한다.' },

  // ── 파일 다루기 (4장 p.10~14) ──
  { id: 'catn', t: 'file', src: '4장 p.10', kind: '옵션', q: '<code>/etc/hosts</code> 내용을 <b>행 번호를 붙여</b> 출력하세요.', st: '', setup: '', tpl: 'cat ___ /etc/hosts', ans: '-n', alt: ['--number'],
    chk: { same: 'cat -n /etc/hosts' }, hint: 'number', exp: '<code>cat -n</code> 은 줄마다 번호를 붙인다. 화면 단위로 보려면 <code>more</code> · <code>less</code>.' },
  { id: 'head7', t: 'file', src: '4장 p.11', kind: '옵션', q: '<code>/etc/services</code> 의 <b>앞 7줄</b>만 출력하세요.', st: '', setup: '', tpl: 'head ___ /etc/services', ans: '-7', alt: ['-n 7', '-n7'],
    chk: { same: 'head -7 /etc/services' }, hint: '줄 수를 옵션으로', exp: '<code>head -행수</code>(또는 <code>-n 행수</code>). 기본은 10줄.' },
  { id: 'tail3', t: 'file', src: '4장 p.11', kind: '옵션', q: '<code>/etc/services</code> 의 <b>마지막 3줄</b>만 출력하세요.', st: '', setup: '', tpl: 'tail ___ /etc/services', ans: '-3', alt: ['-n 3', '-n3'],
    chk: { same: 'tail -3 /etc/services' }, hint: '줄 수를 옵션으로', exp: '<code>tail -행수</code>. 기본 10줄. <code>-f</code> 는 늘어나는 로그를 계속 따라가며 출력한다.' },
  { id: 'cpf', t: 'file', src: '4장 p.12', kind: '명령', q: '<code>/etc/hosts</code> 를 복사해 <code>dir1/text2</code> 를 만드세요.', st: '<code>~/dir1</code> 있음', setup: 'mkdir dir1', tpl: '___ /etc/hosts dir1/text2', ans: 'cp', alt: [],
    chk: { test: 'cmp -s /etc/hosts dir1/text2' }, hint: 'copy', exp: '<code>cp 원본 대상</code>. 대상이 디렉터리면 그 안에 같은 이름으로 복사된다.' },
  { id: 'cpr', t: 'file', src: '4장 p.12', kind: '옵션', q: '디렉터리 <code>dir1</code> 을 안의 파일까지 통째로 <code>dir2</code> 로 복사하세요.', st: '<code>~/dir1/text1</code> 있음, dir2 없음', setup: 'mkdir dir1 && cp /etc/hosts dir1/text1', tpl: 'cp ___ dir1 dir2', ans: '-r', alt: ['-R', '-a'],
    chk: { test: 'test -f dir2/text1' }, hint: '하위까지 재귀적으로', exp: '디렉터리 복사는 <code>-r</code> 이 있어야 한다. 빼면 "-r not specified; omitting directory" 로 실패.' },
  { id: 'cpi', t: 'file', src: '4장 p.12', kind: '옵션', q: '<code>text1</code> 이 이미 있을 때 <b>덮어쓸지 물어보며</b> <code>/etc/hosts</code> 를 <code>text1</code> 로 복사하세요 (물으면 <code>y</code>).', st: '<code>~/text1</code> 있음', setup: 'echo old > text1', tpl: 'cp ___ /etc/hosts text1', ans: '-i', alt: ['--interactive'],
    chk: { text: true }, hint: 'interactive', exp: '<code>-i</code> 는 덮어쓰기 전에 "덮어쓸까요?" 를 묻는다. <code>mv -i</code> · <code>rm -i</code> 도 같은 뜻.' },
  { id: 'mvren', t: 'file', src: '4장 p.13', kind: '명령', q: '파일 <code>text1</code> 의 이름을 <code>data1</code> 로 바꾸세요.', st: '<code>~/text1</code> 있음', setup: 'cp /etc/hosts text1', tpl: '___ text1 data1', ans: 'mv', alt: [],
    chk: { test: 'test -f data1 && ! test -e text1' }, hint: 'move', exp: '리눅스에는 이름 바꾸기 명령이 따로 없고 <code>mv</code> 로 옮기듯 바꾼다. 디렉터리 이름도 같다.' },
  { id: 'mvdir', t: 'file', src: '4장 p.13', kind: '인자', q: '<code>dir1/data1</code> 을 <b>현재 디렉터리로</b> 옮기세요.', st: '<code>~/dir1/data1</code> 있음', setup: 'mkdir dir1 && cp /etc/hosts dir1/data1', tpl: 'mv dir1/data1 ___', ans: '.', alt: ['./', '~', '~/'],
    chk: { test: 'test -f data1 && ! test -e dir1/data1' }, hint: '현재 디렉터리를 나타내는 기호', exp: '<code>.</code> 은 현재 디렉터리. 강의 예시 <code>mv dir1/data1 dir1/data2 .</code>' },
  { id: 'rmr', t: 'file', src: '4장 p.14', kind: '옵션', q: '디렉터리 <code>dir4</code> 를 <b>안의 내용까지</b> 지우세요.', st: '<code>~/dir4/sub/a</code> 있음', setup: 'mkdir -p dir4/sub && touch dir4/sub/a', tpl: 'rm ___ dir4', ans: '-r', alt: ['-R', '-rf', '-fr'],
    chk: { test: '! test -e dir4' }, hint: 'recursive', exp: '<code>rm</code> 은 디렉터리를 바로 못 지운다("디렉터리입니다"). <code>-r</code> 로 하위까지 지운다. <code>-ri</code> 는 하나씩 물어본다.' },

  // ── 링크 · 시간 (4장 p.16~17) ──
  { id: 'lnh', t: 'link', src: '4장 p.16', kind: '명령', q: '<code>dir1/text1</code> 과 <b>같은 inode</b> 를 쓰는 하드 링크 <code>dir1/text1.ln</code> 을 만드세요.', st: '<code>~/dir1/text1</code> 있음', setup: 'mkdir dir1 && cp /etc/hosts dir1/text1', tpl: '___ dir1/text1 dir1/text1.ln', ans: 'ln', alt: [],
    chk: { test: '[ "$(stat -c %i dir1/text1)" = "$(stat -c %i dir1/text1.ln 2>/dev/null)" ] && ! test -L dir1/text1.ln' }, hint: 'link', exp: '옵션 없는 <code>ln</code> = 하드 링크: inode 가 같고 링크 수가 2 로 늘어난다(<code>ls -i</code> · <code>ls -l</code> 로 확인).' },
  { id: 'lns', t: 'link', src: '4장 p.16', kind: '옵션', q: '<code>dir1/text1</code> 을 가리키는 <b>심볼릭 링크</b> <code>dir1/text1.sl</code> 을 만드세요.', st: '<code>~/dir1/text1</code> 있음', setup: 'mkdir dir1 && cp /etc/hosts dir1/text1', tpl: 'ln ___ text1 dir1/text1.sl', ans: '-s', alt: ['--symbolic'],
    chk: { test: 'test -L dir1/text1.sl && test -f dir1/text1.sl' }, hint: 'symbolic', exp: '<code>ln -s</code> 는 바로가기 같은 심볼릭 링크(<code>ls -l</code> 에서 <code>l</code>, <code>-&gt;</code> 표시). 원본 경로는 링크가 있는 디렉터리 기준이라 여기서는 <code>text1</code>.' },
  { id: 'touch', t: 'link', src: '4장 p.17', kind: '명령', q: '내용이 없는 <b>빈 파일</b> <code>empty.txt</code> 를 만드세요.', st: '<code>~</code>', setup: '', tpl: '___ empty.txt', ans: 'touch', alt: [],
    chk: { test: 'test -f empty.txt && ! test -s empty.txt' }, hint: '수정 시간을 바꾸는 명령이기도 하다', exp: '<code>touch</code> 는 파일이 없으면 빈 파일을 만들고, 있으면 수정 시간만 지금으로 바꾼다.' },
  { id: 'toucht', t: 'link', src: '4장 p.17', kind: '옵션', q: '<code>dir1/text1</code> 의 수정 시간을 <b>12월 31일 01:01</b> 로 바꾸세요.', st: '<code>~/dir1/text1</code> 있음', setup: 'mkdir dir1 && cp /etc/hosts dir1/text1', tpl: 'touch ___ 12310101 dir1/text1', ans: '-t', alt: [],
    chk: { test: '[ "$(date -r dir1/text1 +%m%d%H%M)" = 12310101 ]' }, hint: 'time', exp: '<code>touch -t MMDDhhmm 파일</code> (앞에 연도를 붙일 수도 있다). <code>ls -l</code> 로 바뀐 시간을 확인.' },

  // ── 검색 · 위치 (4장 p.18~20) ──
  { id: 'grep', t: 'search', src: '4장 p.18', kind: '명령', q: '<code>/etc/passwd</code> 에서 <code>root</code> 가 들어간 줄을 출력하세요.', st: '', setup: '', tpl: '___ root /etc/passwd', ans: 'grep', alt: [],
    chk: { same: 'grep root /etc/passwd' }, hint: 'global regular expression print', exp: '<code>grep 패턴 파일</code> 은 패턴이 든 행을 출력한다.' },
  { id: 'grepn', t: 'search', src: '4장 p.18', kind: '옵션', q: '<code>svc.txt</code> 에서 <code>HTTP</code> 가 든 줄을 <b>행 번호와 함께</b> 출력하세요.', st: '<code>~/svc.txt</code> (/etc/services 복사본)', setup: 'cp /etc/services svc.txt', tpl: 'grep ___ HTTP svc.txt', ans: '-n', alt: ['--line-number'],
    chk: { same: 'grep -n HTTP svc.txt' }, hint: 'number', exp: '<code>grep -n</code> 은 행 번호를 붙인다. <code>-l</code> 은 파일 이름만.' },
  { id: 'grepl', t: 'search', src: '4장 p.18', kind: '옵션', q: '<code>.txt</code> 파일 가운데 <code>HTTP</code> 가 들어 있는 <b>파일 이름만</b> 출력하세요.', st: '<code>~/svc.txt</code>, <code>~/hosts.txt</code> 있음', setup: 'cp /etc/services svc.txt && cp /etc/hosts hosts.txt', tpl: 'grep ___ HTTP *.txt', ans: '-l', alt: ['--files-with-matches'],
    chk: { same: 'grep -l HTTP *.txt' }, hint: 'list', exp: '<code>grep -l</code> 은 패턴이 든 파일의 이름만 출력한다.' },
  { id: 'findname', t: 'search', src: '4장 p.18', kind: '옵션', q: '<code>/etc</code> 아래에서 <b>이름이</b> <code>hosts</code> 인 파일을 찾으세요.', st: '', setup: '', tpl: 'find /etc ___ hosts', ans: '-name', alt: [],
    chk: { same: 'find /etc -name hosts' }, hint: '이름으로 검색', exp: '<code>find 경로 -name 이름</code>. 강의 예시 <code>find /bin/. -name ls</code>.' },
  { id: 'finduser', t: 'search', src: '4장 p.18', kind: '옵션', q: '<code>/tmp</code> 에서 <b>root 가 소유한</b> 파일을 찾으세요.', st: '<code>/tmp/r1</code> · <code>/tmp/r2</code> (root 소유), <code>/tmp/o1</code> (oss 소유)', setup: 'sudo touch /tmp/r1 /tmp/r2 && touch /tmp/o1', tpl: 'find /tmp ___ root', ans: '-user', alt: [],
    chk: { same: 'find /tmp -user root' }, hint: '소유자로 검색', exp: '<code>find 경로 -user 사용자</code>. 찾은 파일에 명령을 실행하려면 <code>-exec 명령 {} \\;</code> (묻고 실행은 <code>-ok</code>).' },
  { id: 'findexec', t: 'search', src: '4장 p.18', kind: '옵션', q: '<code>/tmp</code> 에서 oss 가 소유한 파일을 찾아 <b>각각 바로 지우세요</b> (묻지 않고).', st: '<code>/tmp/o1</code> · <code>/tmp/o2</code> (oss 소유)', setup: 'touch /tmp/o1 /tmp/o2', tpl: 'find /tmp -user oss ___ rm {} \\;', ans: '-exec', alt: [],
    chk: { test: '! test -e /tmp/o1 && ! test -e /tmp/o2' }, hint: '실행(execute)', exp: '<code>-exec 명령 {} \\;</code>: 찾은 파일마다(<code>{}</code>) 명령을 실행한다. <code>-ok</code> 는 하나씩 물어본다.' },
  { id: 'which', t: 'search', src: '4장 p.19', kind: '명령', q: '<code>PATH</code> 환경변수 경로에서 <code>ls</code> 명령 파일의 <b>위치</b>를 찾으세요.', st: '', setup: '', tpl: '___ ls', ans: 'which', alt: [],
    chk: { same: 'which ls' }, hint: 'PATH 에서 찾는 쪽', exp: '<code>which</code> 는 PATH 경로에서, <code>whereis</code> 는 /bin · /usr/bin · /usr/share/man 등 정해진 디렉터리에서 찾는다(설명서 위치까지).' },
  { id: 'whereis', t: 'search', src: '4장 p.19', kind: '명령', q: '<code>mv</code> 명령의 실행 파일과 <b>설명서(man) 위치까지</b> 정해진 디렉터리에서 찾으세요.', st: '', setup: '', tpl: '___ mv', ans: 'whereis', alt: [],
    chk: { same: 'whereis mv' }, hint: 'where is', exp: '<code>whereis mv</code> → <code>mv: /usr/bin/mv /usr/share/man/man1/mv.1.gz</code>' },
  { id: 'file', t: 'search', src: '4장 p.20', kind: '명령', q: '<code>/etc/hosts</code> 의 <b>파일 종류</b>를 확인하세요.', st: '', setup: '', tpl: '___ /etc/hosts', ans: 'file', alt: [],
    chk: { same: 'file /etc/hosts' }, hint: '명령 이름이 그대로', exp: '<code>file</code> 은 파일 내용을 보고 종류(ASCII text, ELF 실행 파일 등)를 알려 준다.' },

  // ── 권한 (4장 p.21~23) ──
  { id: 'chmoduw', t: 'perm', src: '4장 p.22', kind: '인자', q: '<code>dir1/text1</code> 에서 <b>소유자의 쓰기 권한만</b> 빼세요.', st: '<code>dir1/text1</code> 권한 <code>-rw-r--r--</code>', setup: 'mkdir dir1 && cp /etc/hosts dir1/text1 && chmod 644 dir1/text1', tpl: 'chmod ___ dir1/text1', ans: 'u-w', alt: ['444', 'a-w', 'ugo-w'],
    chk: { test: '[ "$(stat -c %a dir1/text1)" = 444 ]' }, hint: '대상(u·g·o) + 연산(+ - =) + 권한(r w x)', exp: '기호 모드 <code>u-w</code>: 소유자(u)에서 쓰기(w) 제거 → <code>r--r--r--</code>. 결과로 채점하므로 같은 결과인 숫자 모드 <code>444</code> 도 정답.' },
  { id: 'chmod755', t: 'perm', src: '4장 p.21 · 22', kind: '인자', q: '<code>run.sh</code> 를 소유자 <code>rwx</code>, 그룹 · 기타 사용자 <code>r-x</code> 로 바꾸세요 (<b>숫자 모드</b>).', st: '<code>~/run.sh</code> 권한 <code>-rw-r--r--</code>', setup: 'printf "#!/bin/sh\\necho hi\\n" > run.sh && chmod 644 run.sh', tpl: 'chmod ___ run.sh', ans: '755', alt: ['u=rwx,go=rx', 'a+x'],
    chk: { test: '[ "$(stat -c %a run.sh)" = 755 ]' }, hint: 'r=4, w=2, x=1 을 묶음마다 더하기', exp: '<code>rwx</code>=4+2+1=7, <code>r-x</code>=4+1=5 → <code>755</code>. 바꾼 뒤 <code>./run.sh</code> 로 실행해 보세요.' },
  { id: 'chmod777', t: 'perm', src: '4장 p.22', kind: '인자', q: '<code>dir1/data1</code> 을 <b>모든 사용자가 읽기 · 쓰기 · 실행</b>할 수 있게 하세요.', st: '<code>dir1/data1</code> 권한 <code>-r--r--r--</code>', setup: 'mkdir dir1 && cp /etc/hosts dir1/data1 && chmod 444 dir1/data1', tpl: 'chmod ___ dir1/data1', ans: '777', alt: ['a+rwx', 'ugo+rwx', 'a=rwx'],
    chk: { test: '[ "$(stat -c %a dir1/data1)" = 777 ]' }, hint: '세 묶음 모두 rwx', exp: '<code>777</code> = <code>rwxrwxrwx</code>. 기호로는 <code>a+rwx</code> · <code>a=rwx</code> · <code>ugo+rwx</code> (강의 p.22).' },
  { id: 'umaskS', t: 'perm', src: '4장 p.23', kind: '옵션', q: '현재 기본 접근 권한 마스크를 <b>기호</b>(<code>u=…,g=…,o=…</code>)로 출력하세요.', st: '', setup: '', tpl: 'umask ___', ans: '-S', alt: [],
    chk: { same: 'umask -S' }, hint: 'Symbolic (대문자)', exp: '<code>umask</code> 는 새 파일에서 뺄 권한. <code>umask -S</code> → <code>u=rwx,g=rwx,o=rx</code>. <code>umask 077</code> 이면 새 파일이 <code>rw-------</code>.' },

  // ── 프로세스 (4장 p.25~37) ──
  { id: 'psf', t: 'proc', src: '4장 p.25', kind: '옵션', q: '현재 터미널의 프로세스를 <b>상세 정보</b>(UID · PID · PPID …)로 출력하세요.', st: '', setup: '', tpl: 'ps ___', ans: '-f', alt: [],
    chk: { run: 'out=$({CMD}); echo "$out" | head -1 | grep -qE "^UID +PID +PPID" && ! echo "$out" | grep -q "[q]uiz-idle"' }, hint: 'full format', exp: '<code>ps -f</code> 는 UID · PID · PPID · C · STIME · TTY · TIME · CMD 열로 자세히 보여 준다.' },
  { id: 'psef', t: 'proc', src: '4장 p.26', kind: '옵션', q: '시스템의 <b>전체 프로세스</b>를 상세 목록으로 출력하세요 (유닉스 옵션).', st: '', setup: '', tpl: 'ps ___', ans: '-ef', alt: ['-fe', '-e -f'],
    chk: { run: 'out=$({CMD}); echo "$out" | head -1 | grep -qE "^UID +PID +PPID" && echo "$out" | grep -q "[q]uiz-idle"' }, hint: '전체(e) + 상세(f)', exp: '유닉스 옵션은 붙임표로 시작하고 묶어 쓸 수 있다(<code>-ef</code>). BSD 옵션은 붙임표 없이 <code>aux</code>.' },
  { id: 'pgrepx', t: 'proc', src: '4장 p.27', kind: '옵션', q: '이름이 <b>정확히</b> <code>sleep</code> 인 프로세스의 PID 를 찾으세요.', st: '<code>sleep 1000</code> 이 백그라운드에서 실행 중', setup: LX_SLEEP_BG, tpl: 'pgrep ___ sleep', ans: '-x', alt: [],
    chk: { same: 'pgrep -x sleep' }, hint: 'exact', exp: '<code>pgrep -x</code> 는 이름이 정확히 같은 것만, <code>-l</code> 은 이름도 함께 출력한다.' },
  { id: 'kill', t: 'proc', src: '4장 p.29', kind: '명령', q: '<code>sleep</code> 프로세스(PID 는 <code>sleep.pid</code> 파일에)에 <b>기본 시그널</b>을 보내 종료하세요.', st: '<code>sleep 1000</code> 실행 중, <code>~/sleep.pid</code> 에 PID', setup: LX_SLEEP_BG, tpl: '___ $(cat sleep.pid)', ans: 'kill', alt: [],
    chk: { test: 'sleep 0.3; ! kill -0 "$(cat sleep.pid)" 2>/dev/null' }, hint: '시그널을 보내는 명령', exp: '<code>kill PID</code> 는 기본으로 SIGTERM(15) 을 보낸다. 무시하는 프로세스는 <code>kill -9</code>(SIGKILL).' },
  { id: 'kill9', t: 'proc', src: '4장 p.28 · 30', kind: '옵션', q: 'SIGTERM 을 무시하는 프로세스(PID 는 <code>stub.pid</code>)를 <b>강제 종료</b>하세요.', st: 'TERM 시그널을 무시하는 셸 실행 중 (<code>kill PID</code> 로는 안 죽음)', setup: 'setsid nohup bash -c \'trap "" TERM; while :; do sleep 1; done\' >/dev/null 2>&1 < /dev/null & echo $! > stub.pid; sleep 0.2', tpl: 'kill ___ $(cat stub.pid)', ans: '-9', alt: ['-KILL', '-SIGKILL', '-s KILL', '-s 9'],
    chk: { test: 'sleep 0.3; ! kill -0 "$(cat stub.pid)" 2>/dev/null' }, hint: '무시할 수 없는 시그널 번호', exp: 'SIGKILL(9) 은 프로세스가 무시할 수 없다. 먼저 <code>kill $(cat stub.pid)</code> 로 안 죽는 것을 확인해 보세요.' },
  { id: 'pkill', t: 'proc', src: '4장 p.31', kind: '명령', q: 'PID 를 몰라도 <b>이름으로</b> <code>sleep</code> 프로세스를 종료하세요.', st: '<code>sleep 1000</code> 실행 중', setup: LX_SLEEP_BG, tpl: '___ sleep', ans: 'pkill', alt: ['killall'],
    chk: { test: 'sleep 0.3; ! pgrep -x sleep >/dev/null' }, hint: 'pgrep 의 짝', exp: '<code>pkill 이름</code> 은 이름이 맞는 프로세스에 시그널을 보낸다(<code>pgrep</code> 으로 확인).' },
  { id: 'bgamp', t: 'proc', src: '4장 p.33', kind: '인자', q: '<code>sleep 100</code> 을 <b>백그라운드 작업</b>으로 실행하세요.', st: '', setup: '', tpl: 'sleep 100 ___', ans: '&', alt: [],
    chk: { test: 'pgrep -x sleep >/dev/null' }, hint: '명령 뒤에 붙이는 기호', exp: '명령 뒤 <code>&amp;</code> → 백그라운드 실행, <code>[1] PID</code> 가 출력된다. <code>jobs</code> 로 목록, <code>fg</code> 로 앞으로 가져온다.' },
  { id: 'jobs', t: 'proc', src: '4장 p.34', kind: '명령', q: '현재 셸의 <b>백그라운드 작업 목록</b>을 보세요.', st: '<code>sleep 100 &amp;</code> · <code>sleep 200 &amp;</code> 실행 중 (터미널에서 먼저 실행됨)', setup: '', pre: 'sleep 100 & sleep 200 &', tpl: '___', ans: 'jobs', alt: [],
    chk: { text: true }, hint: '작업(job)', exp: '<code>jobs</code> → <code>[1]- 실행중 sleep 100 &amp;</code>, <code>[2]+ …</code>. <code>+</code> 는 가장 최근 작업. <code>fg %1</code> · <code>bg %1</code> · <code>kill %1</code>.' },
  { id: 'fg', t: 'proc', src: '4장 p.36', kind: '명령', q: '백그라운드 작업 <code>%1</code> 을 <b>포그라운드로</b> 가져오세요 (가져온 뒤 <kbd>Ctrl</kbd>+<kbd>C</kbd> 로 끝내기).', st: '<code>sleep 100 &amp;</code> 실행 중', setup: '', pre: 'sleep 100 &', tpl: '___ %1', ans: 'fg', alt: [],
    chk: { text: true }, hint: 'foreground', exp: '<code>fg %번호</code> 로 앞으로, <kbd>Ctrl</kbd>+<kbd>Z</kbd> 로 멈춘 작업은 <code>bg %번호</code> 로 백그라운드에서 다시 실행.' },

  // ── 사용자 (5장 p.8~16) ──
  { id: 'sudo', t: 'user', src: '5장 p.8', kind: '명령', q: '<b>root 소유</b>의 디렉터리 <code>dir-root1</code> 을 만드세요.', st: 'oss 는 sudo 가능', setup: '', tpl: '___ mkdir dir-root1', ans: 'sudo', alt: [],
    chk: { test: '[ "$(stat -c %U dir-root1)" = root ]' }, hint: '다른 계정(root)의 권한을 빌려 실행', exp: '<code>sudo 명령</code> 은 root 권한을 빌려 실행한다. <code>ls -l</code> 로 소유자가 root 인지 확인해 보세요.' },
  { id: 'useraddm', t: 'user', src: '5장 p.10', kind: '옵션', sudo: true, q: '홈 디렉터리 <code>/home/user2</code> 를 <b>실제로 만들면서</b> 사용자 <code>user2</code> 를 추가하세요.', st: 'user2 없음', setup: '', tpl: 'sudo useradd ___ -d /home/user2 user2', ans: '-m', alt: ['--create-home'],
    chk: { test: 'id user2 >/dev/null 2>&1 && test -d /home/user2' }, hint: 'make home', exp: '<code>-d</code> 는 홈 경로만 /etc/passwd 에 적고, 디렉터리를 실제로 만드는 건 <code>-m</code>. <code>tail /etc/passwd</code> · <code>ls /home</code> 으로 확인.' },
  { id: 'useraddu', t: 'user', src: '5장 p.10', kind: '옵션', sudo: true, q: '<b>UID 가 2000</b> 인 사용자 <code>user3</code> 을 추가하세요.', st: 'user3 없음', setup: '', tpl: 'sudo useradd ___ 2000 user3', ans: '-u', alt: ['--uid'],
    chk: { test: '[ "$(id -u user3 2>/dev/null)" = 2000 ]' }, hint: 'UID', exp: '<code>useradd -u UID -g GID -s 셸 -d 홈 -m 이름</code> (강의 p.10). 일반 사용자 UID 는 1000 번부터.' },
  { id: 'useradds', t: 'user', src: '5장 p.10', kind: '옵션', sudo: true, q: '로그인 셸이 <code>/bin/sh</code> 인 사용자 <code>user3</code> 을 추가하세요.', st: 'user3 없음', setup: '', tpl: 'sudo useradd ___ /bin/sh user3', ans: '-s', alt: ['--shell'],
    chk: { test: '[ "$(getent passwd user3 | cut -d: -f7)" = /bin/sh ]' }, hint: 'shell', exp: '<code>-s</code> 로 로그인 셸 지정. /etc/passwd 마지막 칸이 로그인 셸이다(우분투 기본 /bin/bash).' },
  { id: 'useraddD', t: 'user', src: '5장 p.11', kind: '옵션', q: 'useradd 의 <b>기본 설정값</b>(GROUP · HOME · SHELL · SKEL …)을 확인하세요.', st: '', setup: '', tpl: 'useradd ___', ans: '-D', alt: ['--defaults'],
    chk: { same: 'useradd -D' }, hint: 'Default (대문자)', exp: '<code>useradd -D</code> 의 값은 <code>/etc/default/useradd</code> 에 있다. SKEL=/etc/skel 은 홈에 복사할 기본 환경 파일.' },
  { id: 'usermodl', t: 'user', src: '5장 p.13', kind: '옵션', sudo: true, q: '사용자 <code>user1</code> 의 <b>로그인 이름</b>을 <code>user111</code> 로 바꾸세요.', st: 'user1 있음', setup: 'sudo useradd user1', tpl: 'sudo usermod ___ user111 user1', ans: '-l', alt: ['--login'],
    chk: { test: 'id user111 >/dev/null 2>&1 && ! id user1 >/dev/null 2>&1' }, hint: 'login name', exp: '<code>usermod -l 새이름 옛이름</code>. <code>-u</code> 는 UID, <code>-d</code> 는 홈 디렉터리 변경.' },
  { id: 'usermodu', t: 'user', src: '5장 p.13', kind: '명령', sudo: true, q: '사용자 <code>user1</code> 의 <b>UID 를 1111</b> 로 바꾸세요.', st: 'user1 있음', setup: 'sudo useradd user1', tpl: 'sudo ___ -u 1111 user1', ans: 'usermod', alt: [],
    chk: { test: '[ "$(id -u user1)" = 1111 ]' }, hint: 'user modify', exp: '계정 정보 수정은 <code>usermod</code>. <code>grep user1 /etc/passwd</code> 로 확인.' },
  { id: 'passwdd', t: 'user', src: '5장 p.14', kind: '옵션', sudo: true, q: '사용자 <code>user2</code> 의 <b>비밀번호를 삭제</b>하세요.', st: 'user2 있음 (비밀번호 설정됨)', setup: 'sudo useradd user2 && echo "user2:Passw0rd!" | sudo chpasswd', tpl: 'sudo passwd ___ user2', ans: '-d', alt: ['--delete'],
    chk: { test: '[ -z "$(sudo getent shadow user2 | cut -d: -f2)" ]' }, hint: 'delete', exp: '<code>passwd -d</code> 는 /etc/shadow 의 암호 칸을 비운다. <code>sudo tail /etc/shadow</code> 로 확인.' },
  { id: 'chageM', t: 'user', src: '5장 p.15', kind: '옵션', sudo: true, q: '<code>user2</code> 의 암호 <b>최대 사용 기간</b>을 100일로 정하세요.', st: 'user2 있음', setup: 'sudo useradd user2', tpl: 'sudo chage ___ 100 user2', ans: '-M', alt: ['--maxdays'],
    chk: { test: '[ "$(sudo getent shadow user2 | cut -d: -f5)" = 100 ]' }, hint: 'Max (대문자)', exp: '<code>chage -m</code> 최소 · <code>-M</code> 최대 · <code>-W</code> 경고 · <code>-I</code> 비활성 · <code>-E</code> 계정 만료 (min, Max, Warning, Inactive, Expire).' },
  { id: 'chagel', t: 'user', src: '5장 p.15', kind: '옵션', sudo: true, q: '<code>user2</code> 의 암호 유효기간 <b>설정 상태를 확인</b>하세요.', st: 'user2 있음', setup: 'sudo useradd user2', tpl: 'sudo chage ___ user2', ans: '-l', alt: ['--list'],
    chk: { same: 'sudo chage -l user2' }, hint: 'list', exp: '<code>chage -l</code> → 마지막 변경일 · 암호 만료 · 최소/최대 날 수 · 경고 날 수.' },
  { id: 'userdelr', t: 'user', src: '5장 p.16', kind: '옵션', sudo: true, q: '사용자 <code>user3</code> 을 <b>홈 디렉터리까지</b> 삭제하세요.', st: 'user3 있음 (<code>/home/user3</code>)', setup: 'sudo useradd -m user3', tpl: 'sudo userdel ___ user3', ans: '-r', alt: ['--remove'],
    chk: { test: '! id user3 >/dev/null 2>&1 && ! test -e /home/user3' }, hint: 'remove', exp: '<code>userdel</code> 만 하면 홈 디렉터리가 남는다. <code>-r</code> 은 홈까지 지운다.' },

  // ── 그룹 · 소유 (5장 p.17~24) ──
  { id: 'groupaddg', t: 'group', src: '5장 p.17', kind: '옵션', sudo: true, q: '<b>GID 가 3000</b> 인 그룹 <code>testgrp2</code> 를 만드세요.', st: '', setup: '', tpl: 'sudo groupadd ___ 3000 testgrp2', ans: '-g', alt: ['--gid'],
    chk: { test: '[ "$(getent group testgrp2 | cut -d: -f3)" = 3000 ]' }, hint: 'GID', exp: '<code>groupadd -g GID 이름</code>. <code>grep test /etc/group</code> 으로 확인.' },
  { id: 'groupmodn', t: 'group', src: '5장 p.18', kind: '옵션', sudo: true, q: '그룹 <code>testgrp4</code> 의 <b>이름</b>을 <code>testgrp44</code> 로 바꾸세요.', st: 'testgrp4 있음', setup: 'sudo groupadd testgrp4', tpl: 'sudo groupmod ___ testgrp44 testgrp4', ans: '-n', alt: ['--new-name'],
    chk: { test: 'getent group testgrp44 >/dev/null && ! getent group testgrp4 >/dev/null' }, hint: 'new name', exp: '<code>groupmod -n 새이름 옛이름</code>, <code>-g</code> 는 GID 변경(<code>-o</code> 로 중복 허용).' },
  { id: 'groupdel', t: 'group', src: '5장 p.18', kind: '명령', sudo: true, q: '그룹 <code>testgrp3</code> 을 <b>삭제</b>하세요.', st: 'testgrp3 있음', setup: 'sudo groupadd testgrp3', tpl: 'sudo ___ testgrp3', ans: 'groupdel', alt: [],
    chk: { test: '! getent group testgrp3 >/dev/null' }, hint: 'group + delete', exp: '그룹 삭제는 <code>groupdel 그룹명</code>.' },
  { id: 'gpasswda', t: 'group', src: '5장 p.19', kind: '옵션', sudo: true, q: '사용자 <code>user4</code> 를 그룹 <code>testgrp1</code> 의 <b>멤버로 추가</b>하세요.', st: 'user4 · testgrp1 있음', setup: 'sudo useradd user4 && sudo groupadd testgrp1', tpl: 'sudo gpasswd ___ user4 testgrp1', ans: '-a', alt: ['--add'],
    chk: { test: 'id -nG user4 | grep -qw testgrp1' }, hint: 'add', exp: '<code>gpasswd -a</code> 추가 · <code>-d</code> 삭제 · 옵션 없이 그룹 암호 설정 · <code>-r</code> 암호 제거.' },
  { id: 'gpasswdd', t: 'group', src: '5장 p.19', kind: '옵션', sudo: true, q: '사용자 <code>user4</code> 를 그룹 <code>testgrp1</code> 에서 <b>빼세요</b>.', st: 'user4 는 testgrp1 멤버', setup: 'sudo useradd user4 && sudo groupadd testgrp1 && sudo gpasswd -a user4 testgrp1 >/dev/null', tpl: 'sudo gpasswd ___ user4 testgrp1', ans: '-d', alt: ['--delete'],
    chk: { test: '! id -nG user4 | grep -qw testgrp1' }, hint: 'delete', exp: '<code>gpasswd -d 사용자 그룹</code>. <code>grep testgrp1 /etc/group</code> 으로 멤버 칸을 확인.' },
  { id: 'chown', t: 'group', src: '5장 p.23', kind: '명령', sudo: true, q: '<code>hosts</code> 파일의 <b>소유자</b>를 <code>user4</code> 로 바꾸세요.', st: '<code>~/hosts</code> 소유자 oss, user4 있음', setup: 'cp /etc/hosts hosts && sudo useradd user4', tpl: 'sudo ___ user4 hosts', ans: 'chown', alt: [],
    chk: { test: '[ "$(stat -c %U hosts)" = user4 ]' }, hint: 'change owner', exp: '<code>chown 사용자 파일</code> 은 소유자, <code>chgrp 그룹 파일</code> 은 소유 그룹을 바꾼다. 남에게 넘기는 일이라 <code>sudo</code> 필요.' },
  { id: 'chgrp', t: 'group', src: '5장 p.24', kind: '명령', sudo: true, q: '<code>hosts</code> 파일의 <b>소유 그룹</b>을 <code>user4</code> 로 바꾸세요.', st: '<code>~/hosts</code> 그룹 oss, user4 그룹 있음', setup: 'cp /etc/hosts hosts && sudo useradd user4', tpl: 'sudo ___ user4 hosts', ans: 'chgrp', alt: [],
    chk: { test: '[ "$(stat -c %G hosts)" = user4 ]' }, hint: 'change group', exp: '<code>chgrp 그룹 파일</code>. <code>ls -l hosts</code> 의 네 번째 칸(그룹)이 바뀐다.' },

  // ── 사용자 정보 · 디스크 (5장 p.22~23 · 32) ──
  { id: 'whoami', t: 'info', src: '5장 p.22', kind: '명령', q: '지금 명령을 수행하는 사용자(<b>EUID</b>)의 이름을 출력하세요.', st: '', setup: '', tpl: '___', ans: 'whoami', alt: [],
    chk: { same: 'whoami' }, hint: 'who am I', exp: '<code>whoami</code> = <code>id -un</code>. <code>sudo whoami</code> 는 root.' },
  { id: 'idu', t: 'info', src: '5장 p.22', kind: '옵션', q: '현재 사용자의 <b>UID 숫자만</b> 출력하세요.', st: '', setup: '', tpl: 'id ___', ans: '-u', alt: ['--user'],
    chk: { same: 'id -u' }, hint: 'user', exp: '<code>id -u</code> UID · <code>-g</code> GID · <code>-G</code> 소속 GID 모두 · <code>-n</code> 숫자 대신 이름.' },
  { id: 'idnG', t: 'info', src: '5장 p.22', kind: '옵션', q: '현재 사용자가 속한 <b>그룹을 모두 이름으로</b> 출력하세요.', st: '', setup: '', tpl: 'id ___', ans: '-nG', alt: ['-Gn', '-n -G', '-G -n'],
    chk: { same: 'id -nG' }, hint: '이름(n) + 모든 그룹(G)', exp: '<code>id -nG</code> 는 <code>groups</code> 와 같은 결과다.' },
  { id: 'groups', t: 'info', src: '5장 p.23', kind: '명령', q: '사용자 <code>oss</code> 의 <b>소속 그룹</b>을 확인하세요.', st: '', setup: '', tpl: '___ oss', ans: 'groups', alt: [],
    chk: { same: 'groups oss' }, hint: '그룹들', exp: '<code>groups [사용자]</code> → <code>oss : oss adm cdrom sudo …</code>' },
  { id: 'dfh', t: 'info', src: '5장 p.32', kind: '옵션', q: '파일 시스템별 디스크 사용량을 <b>알아보기 쉬운 단위</b>(K · M · G)로 출력하세요.', st: '', setup: '', tpl: 'df ___', ans: '-h', alt: ['--human-readable'],
    chk: { run: '{CMD} | head -1 | grep -q "크기\\|Size"' }, hint: 'human readable', exp: '<code>df -h</code>. <code>-k</code> KB · <code>-m</code> MB · <code>-T</code> 파일 시스템 종류 표시.' },
  { id: 'dush', t: 'info', src: '5장 p.32', kind: '옵션', q: '홈 디렉터리 <code>~</code> 의 <b>전체 사용량 합계만</b> 알아보기 쉬운 단위로 출력하세요.', st: '', setup: '', tpl: 'du ___ ~', ans: '-sh', alt: ['-hs', '-s -h', '-h -s'],
    chk: { same: 'du -sh ~' }, hint: '합계(s) + 쉬운 단위(h)', exp: '<code>du -s</code> 합계만, <code>-h</code> 쉬운 단위. <code>df</code> 는 파일 시스템, <code>du</code> 는 디렉터리 기준.' },

  // ── 마운트 · 디스크 · 종료: 컨테이너에서 동작하지 않거나 끝나지 않음 → 빈칸만 ──
  { id: 'tailf', t: 'sys', noexec: '끝나지 않는 명령', src: '4장 p.11', kind: '옵션', q: '로그 파일 <code>/var/log/syslog</code> 에 줄이 추가될 때마다 <b>계속 따라가며</b> 출력하세요.', st: '', setup: '', tpl: 'tail ___ /var/log/syslog', ans: '-f', alt: ['--follow'],
    chk: { text: true }, hint: 'follow', exp: '<code>tail -f</code> 는 <kbd>Ctrl</kbd>+<kbd>C</kbd> 로 끝낼 때까지 계속 출력한다(로그 모니터링).' },
  { id: 'mountt', t: 'sys', noexec: '컨테이너에서는 마운트 불가', src: '5장 p.30', kind: '옵션', q: 'CD-ROM 을 <b>파일 시스템 종류</b> iso9660 으로 지정해 <code>/mnt/cdrom</code> 에 마운트하세요.', st: '', setup: '', tpl: 'sudo mount ___ iso9660 /dev/cdrom /mnt/cdrom', ans: '-t', alt: [],
    chk: { text: true }, hint: 'type', exp: '<code>mount -t 종류 장치 마운트포인트</code>. 부팅 때 자동 마운트는 <code>/etc/fstab</code>.' },
  { id: 'umount', t: 'sys', noexec: '컨테이너에서는 마운트 불가', src: '5장 p.30', kind: '명령', q: '<code>/mnt</code> 에 마운트된 파일 시스템을 <b>해제</b>하세요.', st: '', setup: '', tpl: 'sudo ___ /mnt', ans: 'umount', alt: [],
    chk: { text: true }, hint: 'unmount 에서 n 이 빠진 이름', exp: '마운트 해제는 <code>umount</code> (unmount 아님). 장치명이나 마운트 포인트를 준다.' },
  { id: 'fdiskl', t: 'sys', noexec: '컨테이너에는 디스크 장치가 없음', src: '5장 p.31', kind: '옵션', q: '<code>/dev/sda</code> 의 <b>파티션 목록</b>을 보세요.', st: '', setup: '', tpl: 'sudo fdisk ___ /dev/sda', ans: '-l', alt: ['--list'],
    chk: { text: true }, hint: 'list', exp: '<code>fdisk -l</code> 로 파티션을 본다. 새 디스크 없이 파티션을 바꾸면 시스템 오류.' },
  { id: 'fsckf', t: 'sys', noexec: '컨테이너에는 디스크 장치가 없음', src: '5장 p.33', kind: '옵션', q: '<code>/dev/sda1</code> 파일 시스템을 <b>강제로 검사</b>하세요.', st: '', setup: '', tpl: 'sudo fsck ___ /dev/sda1', ans: '-f', alt: [],
    chk: { text: true }, hint: 'force', exp: '<code>fsck -f</code> 강제 검사, <code>-fa</code> 자동 복구. ext 계열 전용은 <code>e2fsck</code>, 배드 블록은 <code>badblocks</code>.' },
  { id: 'shutdown', t: 'sys', noexec: '컨테이너는 종료 명령을 쓰지 않음', src: '5장 p.39', kind: '인자', q: '시스템을 <b>지금 바로</b> 종료하세요.', st: '', setup: '', tpl: 'sudo shutdown ___', ans: 'now', alt: [],
    chk: { text: true }, hint: '지금', exp: '<code>sudo shutdown now</code>. 이 밖에 <code>init 0</code>, <code>poweroff</code>, <code>halt -p</code>, 재시작은 <code>init 6</code> · <code>reboot</code>.' },
];

const LX_CSS = `
.lx-wrap { --lx-bg: #300A24; }
.lx-wrap.black { --lx-bg: #171421; }
.lx-top { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.lx-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
.lx-chip { border: 1px solid var(--line); background: var(--card); color: var(--sub); border-radius: 999px; padding: 5px 11px; font-size: 12.5px; cursor: pointer; font-family: var(--sans); }
.lx-chip.on { background: var(--band); color: var(--band-ink); border-color: var(--band); }
.lx-chip .n { opacity: .6; margin-left: 4px; }
.lx-grid { display: grid; grid-template-columns: minmax(300px, 420px) minmax(0, 1fr); gap: 16px; align-items: start; }
@media (max-width: 900px) { .lx-grid { grid-template-columns: minmax(0, 1fr); } }
.lx-meta { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; font-size: 12px; color: var(--sub); margin-bottom: 8px; }
.lx-tag { background: var(--wait-bg); color: var(--wait-ink); border-radius: 6px; padding: 2px 7px; font-size: 11.5px; }
.lx-tag.sudo { background: #FDE9E1; color: #B7410E; } .lx-tag.kind { background: var(--sage-bg); color: var(--ok-ink); } .lx-tag.noexec { background: #EEE8F5; color: #5B3F86; }
.lx-q { font-size: 15.5px; line-height: 1.6; margin: 4px 0 12px; color: var(--ink); }
.lx-q code, .lx-state code, .lx-exp code, .lx-res code, .lx-ref code { font-family: 'Ubuntu Mono', var(--mono); font-size: 0.95em; background: rgba(0,0,0,.05); padding: 0 4px; border-radius: 4px; }
.lx-state { background: var(--bg); border-radius: 10px; padding: 9px 11px; font-size: 12.5px; color: var(--sub); margin-bottom: 12px; line-height: 1.6; }
.lx-cmd { background: var(--lx-bg); border-radius: 10px; padding: 12px; font-family: 'Ubuntu Mono', monospace; font-size: 17px; color: #fff; display: flex; flex-wrap: wrap; align-items: center; line-height: 1.9; word-break: break-all; }
.lx-cmd .pu { color: #8AE234; font-weight: 700; } .lx-cmd .pp { color: #729FCF; font-weight: 700; }
.lx-cmd input { font-family: 'Ubuntu Mono', monospace; font-size: 17px; background: rgba(255,255,255,.1); color: #FCE94F; border: 0; border-bottom: 2px dashed #FCE94F; outline: none; padding: 0 4px; margin: 0 4px; border-radius: 3px 3px 0 0; width: 5ch; min-width: 3ch; max-width: 100%; }
.lx-cmd input.full { flex: 1 1 12ch; width: auto; margin-left: 6px; }
.lx-cmd input:focus { background: rgba(252,233,79,.15); }
.lx-cmd input.ok { border-bottom: 2px solid #8AE234; color: #8AE234; } .lx-cmd input.ng { border-bottom: 2px solid #EF2929; color: #FF8A80; }
.lx-help { font-size: 12px; color: var(--faint); margin: 6px 2px 0; line-height: 1.5; }
.lx-hint { margin-top: 10px; background: #FFF8DC; color: #6B5A10; border-radius: 10px; padding: 9px 11px; font-size: 13px; }
.lx-res { margin-top: 12px; border-radius: 12px; padding: 12px 13px; font-size: 13.5px; line-height: 1.65; }
.lx-res.good { background: var(--ok-bg); color: var(--ok-ink); } .lx-res.bad { background: var(--bad-bg); color: var(--bad-tag); } .lx-res.wait { background: var(--wait-bg); color: var(--wait-ink); }
.lx-res h4 { margin: 0 0 4px; font-size: 14.5px; }
.lx-res .chk { font-family: 'Ubuntu Mono', var(--mono); font-size: 13px; background: rgba(255,255,255,.55); border-radius: 6px; padding: 5px 8px; margin: 6px 0; color: var(--ink); white-space: pre-wrap; word-break: break-all; }
.lx-exp { color: var(--ink); margin-top: 6px; }
.lx-term { border-radius: 12px; overflow: hidden; box-shadow: 0 8px 30px rgba(0,0,0,.22), 0 0 0 1px rgba(0,0,0,.35); background: var(--lx-bg); }
.lx-bar { height: 40px; background: #2B2B2B; display: flex; align-items: center; padding: 0 8px; position: relative; user-select: none; }
.lx-bar .ttl { position: absolute; left: 60px; right: 60px; text-align: center; color: #F2F2F2; font: 500 14px 'Ubuntu', var(--sans); pointer-events: none; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.lx-bar .ib { width: 30px; height: 28px; border-radius: 7px; color: #ddd; display: grid; place-items: center; font-size: 14px; }
.lx-bar .r { margin-left: auto; display: flex; gap: 10px; padding-right: 4px; }
.lx-bar .wb { width: 20px; height: 20px; border-radius: 50%; background: #424242; color: #eee; display: grid; place-items: center; font-size: 10px; }
.lx-bar .wb.x { background: #E95420; color: #fff; }
@media (max-width: 600px) { .lx-bar .ib { display: none; } .lx-bar .ttl { left: 12px; right: 96px; text-align: left; } }
.lx-screen { height: 440px; padding: 6px 4px 6px 10px; position: relative; }
@media (max-width: 900px) { .lx-screen { height: 340px; } }
.lx-screen .xterm-viewport { background: transparent !important; }
.lx-screen .xterm-viewport::-webkit-scrollbar { width: 10px; } .lx-screen .xterm-viewport::-webkit-scrollbar-thumb { background: rgba(255,255,255,.25); border-radius: 5px; }
.lx-over { position: absolute; inset: 0; display: grid; place-items: center; text-align: center; color: #eee; font: 14px/1.7 var(--sans); background: rgba(20,4,15,.82); padding: 20px; z-index: 5; }
.lx-over b { color: #fff; font-size: 15px; } .lx-over .pr-btn { margin-top: 10px; }
.lx-keys { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 8px; }
.lx-keys button { font: 12px 'Ubuntu Mono', var(--mono); border: 1px solid var(--line); background: var(--card); border-radius: 7px; padding: 5px 9px; cursor: pointer; color: var(--ink); }
.lx-status { display: flex; flex-wrap: wrap; gap: 6px 14px; align-items: center; font-size: 12px; color: var(--sub); margin: 8px 2px 0; }
.lx-status .dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: var(--off); margin-right: 5px; vertical-align: 1px; }
.lx-status .dot.on { background: #3E8A60; } .lx-status .dot.wait { background: #D9A400; }
.lx-status a { color: var(--sub); cursor: pointer; text-decoration: underline; }
.lx-ref { width: 100%; border-collapse: collapse; }
.lx-ref td { padding: 6px 8px; border-bottom: 1px solid var(--line); vertical-align: top; font-size: 13px; }
.lx-ref td:first-child { font-family: 'Ubuntu Mono', var(--mono); font-size: 14px; }
.lx-ref td:last-child { color: var(--faint); white-space: nowrap; }
`;
const LX_REF = [
  ['pwd · cd · ls -a -l -d -R -F -i', '4장 p.7~8, 15'], ['mkdir -p · rmdir -p', '4장 p.9'], ['cat -n · more · less · head · tail -f', '4장 p.10~11'],
  ['cp -i -r · mv -i · rm -i -r', '4장 p.12~14'], ['ln · ln -s · touch -t', '4장 p.16~17'], ['grep -l -n · find -name -user -exec -ok', '4장 p.18'],
  ['whereis · which · file · groups', '4장 p.19~20'], ['chmod (기호 · 숫자) · umask -S', '4장 p.21~23'], ['ps -f -e -ef a au ax aux -u -p · pgrep -x -l', '4장 p.25~27'],
  ['kill · kill -9 · pkill · top · jobs · bg · fg · nohup · &amp;', '4장 p.29~37'], ['sudo -u -i · su · su -', '5장 p.8~9'],
  ['useradd -m -d -u -g -s -D · adduser · usermod -u -l -d', '5장 p.10~13'], ['passwd -d · chage -l -m -M -W -I -E · userdel -r', '5장 p.14~16'],
  ['groupadd -g · addgroup · groupmod -g -o -n · groupdel · gpasswd -a -d -r · newgrp', '5장 p.17~20'],
  ['who -H -q -b · w · last · whoami · id -u -g -G -n', '5장 p.21~22'], ['chown · chgrp', '5장 p.23~24'], ['df -a -k -m -h -Th · du -s -sh', '5장 p.32'],
  ['mount -t · umount · fdisk -l · fsck -f · e2fsck · badblocks · shutdown · init · reboot', '5장 p.30~39 · 빈칸만'],
];
const LX_REASON = {
  runner: ['실행 서버가 꺼져 있습니다', '빈칸은 글자 비교로 채점합니다. 서버가 켜지면 저절로 연결됩니다.'],
  full: ['지금 자리가 다 찼습니다', '동시에 쓸 수 있는 인원이 꽉 찼어요. 잠시 뒤 다시 연결합니다.'],
  idle: ['10분 동안 입력이 없어 환경을 정리했습니다', ''],
  life: ['30분이 지나 환경을 정리했습니다', '새 환경으로 다시 연결합니다.'],
  'other-tab': ['다른 탭에서 터미널을 열었습니다', '이 탭의 연결은 끊겼어요.'],
  error: ['우분투 환경이 멈췄습니다', '메모리(256MB) · 프로세스(128개) 한도를 넘었거나 컨테이너를 띄우지 못했어요. 새 환경으로 다시 연결합니다.'],
};

let LX = null;   // 화면 상태 (mount 마다 새로)

function lxEsc(s) { return escHtml(s); }
function lxList() { return LX_Q.filter(q => LX.topic === 'all' || q.t === LX.topic); }
function lxCur() { return LX.list[LX.i] || null; }

/** 글자 채점용 정규화: 공백 정리, 한 글자 옵션 묶음(-la, -l -a)은 글자 집합으로 */
function lxNorm(s) {
  const toks = String(s == null ? '' : s).trim().replace(/\s+/g, ' ').split(' ').filter(Boolean);
  const out = [], flags = new Set();
  for (const t of toks) { if (/^-[A-Za-z]{2,}$/.test(t) || /^-[A-Za-z]$/.test(t)) for (const c of t.slice(1)) flags.add(c); else out.push(t); }
  return (flags.size ? '-' + [...flags].sort().join('') + ' ' : '') + out.join(' ');
}
function lxFull(q, typed) { return LX.view === 'full' ? typed.trim().replace(/\s+/g, ' ') : q.tpl.replace('___', typed.trim()).replace(/\s+/g, ' ').trim(); }
function lxTextOk(q, typed) {
  const cands = [q.ans, ...q.alt].map(a => lxNorm(q.tpl.replace('___', a)));
  return cands.includes(lxNorm(lxFull(q, typed)));
}

// ── xterm 불러오기 (같은 사이트 /vendor/xterm) ──
let lxXtermP = null;
function lxLoadXterm() {
  if (window.Terminal && window.FitAddon) return Promise.resolve();
  if (lxXtermP) return lxXtermP;
  const add = (tag, attrs) => new Promise((res, rej) => { const el = document.createElement(tag); Object.assign(el, attrs); el.onload = res; el.onerror = () => rej(new Error(attrs.src || attrs.href)); document.head.appendChild(el); });
  lxXtermP = Promise.all([
    add('link', { rel: 'stylesheet', href: '/vendor/xterm/xterm.css' }),
    add('link', { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Ubuntu+Mono:wght@400;700&family=Ubuntu:wght@500&display=swap' }).catch(() => {}),
    add('script', { src: '/vendor/xterm/xterm.js' }).then(() => add('script', { src: '/vendor/xterm/addon-fit.js' })),
  ]).then(() => (document.fonts ? Promise.all([document.fonts.load('16px "Ubuntu Mono"'), document.fonts.load('bold 16px "Ubuntu Mono"')]).catch(() => {}) : null));
  return lxXtermP;
}

function lxMount(root) {
  if (LX) lxTeardown();
  if (!document.getElementById('lx-style')) { const st = document.createElement('style'); st.id = 'lx-style'; st.textContent = LX_CSS; document.head.appendChild(st); }
  LX = { root, view: 'drill', topic: 'all', i: 0, list: [], done: null, hint: false, score: 0, tried: 0, black: false,
    ws: null, conn: 'off', reason: null, term: null, fit: null, left: 0, leftAt: 0, lastOut: 0, freshId: 0, checkId: 0,
    pending: new Map(), loadedQ: null, timers: [], retry: null, busy: false };
  LX.list = lxList();
  root.innerHTML = `<div class="lx-wrap" id="lx-wrap">
    <div class="lx-top">
      <div class="pr-seg" id="lx-views">${[['drill', '빈칸 채우기'], ['full', '명령 전체 입력'], ['free', '자유 터미널'], ['ref', '명령 목록']].map(([v, n]) => `<button data-v="${v}" class="${v === 'drill' ? 'active' : ''}">${n}</button>`).join('')}</div>
      <div class="pr-seg" id="lx-theme"><button data-t="p" class="active">우분투 보라</button><button data-t="b">검정</button></div>
    </div>
    <div class="lx-chips" id="lx-chips"></div>
    <div class="lx-grid">
      <div id="lx-left"></div>
      <div>
        <div class="lx-term">
          <div class="lx-bar"><span class="ib">⊞</span><div class="ttl" id="lx-ttl">oss@Ubuntu: ~</div><div class="r"><span class="ib">⌕</span><span class="ib">☰</span><span class="wb">–</span><span class="wb">□</span><span class="wb x">✕</span></div></div>
          <div class="lx-screen" id="lx-screen"><div class="lx-over" id="lx-over"><div><b>터미널 준비 중…</b></div></div></div>
        </div>
        <div class="lx-keys" id="lx-keys">${[['Tab', '\t'], ['Ctrl+C', '\x03'], ['Ctrl+D', '\x04'], ['Ctrl+Z', '\x1a'], ['Esc', '\x1b'], ['↑', '\x1b[A'], ['↓', '\x1b[B'], ['q', 'q']].map(([n, s]) => `<button data-k="${encodeURIComponent(s)}">${n}</button>`).join('')}</div>
        <div class="lx-status" id="lx-status"></div>
      </div>
    </div></div>`;
  root.querySelector('#lx-views').addEventListener('click', e => { const b = e.target.closest('button'); if (b) lxSetView(b.dataset.v); });
  root.querySelector('#lx-theme').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    LX.black = b.dataset.t === 'b';
    root.querySelector('#lx-wrap').classList.toggle('black', LX.black);
    root.querySelectorAll('#lx-theme button').forEach(x => x.classList.toggle('active', x === b));
    if (LX.term) LX.term.options.theme = lxTheme();
  });
  root.querySelector('#lx-keys').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; lxSend({ t: 'in', d: decodeURIComponent(b.dataset.k) }); if (LX.term) LX.term.focus(); });
  lxRenderChips(); lxRenderLeft(); lxRenderStatus();
  // 화면에서 빠지면(다른 연습 · 페이지로 이동) 연결을 닫는다 — 실행기 쪽 컨테이너는 5분 유예
  LX.timers.push(setInterval(() => { if (LX && !LX.root.isConnected) lxTeardown(); else lxTick(); }, 1000));
  lxLoadXterm().then(() => { if (LX && LX.root === root) { lxInitTerm(); lxConnect(); } })
    .catch(() => { lxOver('<b>터미널 화면을 불러오지 못했습니다</b><br>빈칸은 글자 비교로 채점합니다.'); LX.conn = 'off'; LX.reason = 'runner'; lxRenderStatus(); });
}

function lxTeardown() {
  if (!LX) return;
  LX.timers.forEach(clearInterval); clearTimeout(LX.retry); clearTimeout(LX.predT);
  if (LX.ws) { try { LX.ws.onclose = null; LX.ws.close(); } catch (e) { /* 무시 */ } }
  if (LX.term) { try { LX.term.dispose(); } catch (e) { /* 무시 */ } }
  if (LX.ro) LX.ro.disconnect();
  LX = null;
}

function lxTheme() {
  return { background: LX && LX.black ? '#171421' : '#300A24', foreground: '#FFFFFF', cursor: '#FFFFFF', cursorAccent: '#300A24', selectionBackground: 'rgba(255,255,255,.3)',
    black: '#2E3436', red: '#CC0000', green: '#4E9A06', yellow: '#C4A000', blue: '#3465A4', magenta: '#75507B', cyan: '#06989A', white: '#D3D7CF',
    brightBlack: '#555753', brightRed: '#EF2929', brightGreen: '#8AE234', brightYellow: '#FCE94F', brightBlue: '#729FCF', brightMagenta: '#AD7FA8', brightCyan: '#34E2E2', brightWhite: '#EEEEEC' };
}
function lxInitTerm() {
  const el = LX.root.querySelector('#lx-screen');
  const term = new window.Terminal({ fontFamily: '"Ubuntu Mono", "D2Coding", "Noto Sans Mono CJK KR", monospace', fontSize: window.innerWidth < 600 ? 14 : 16, lineHeight: 1.05,
    cursorBlink: true, scrollback: 3000, theme: lxTheme(), allowProposedApi: false, convertEol: false, drawBoldTextInBrightColors: true });
  const fit = new window.FitAddon.FitAddon();
  term.loadAddon(fit);
  term.open(el);
  LX.term = term; LX.fit = fit;
  try { fit.fit(); } catch (e) { /* 무시 */ }
  term.onData(d => { if (lxSend({ t: 'in', d })) lxPredict(d); });
  term.onTitleChange(t => { const x = LX && LX.root.querySelector('#lx-ttl'); if (x && t) x.textContent = t; });
  term.onResize(({ cols, rows }) => lxSend({ t: 'resize', cols, rows }));
  if (window.ResizeObserver) { LX.ro = new ResizeObserver(() => { try { fit.fit(); } catch (e) { /* 무시 */ } }); LX.ro.observe(el); }
}

function lxOver(html) {
  const el = LX && LX.root.querySelector('#lx-over'); if (!el) return;
  if (html == null) { el.style.display = 'none'; return; }
  el.style.display = ''; el.innerHTML = `<div>${html}</div>`;
}

// ── 연결 ──
function lxSend(m) { if (LX && LX.ws && LX.ws.readyState === 1 && LX.conn === 'on') { LX.ws.send(JSON.stringify(m)); return true; } return false; }
async function lxConnect() {
  if (!LX || (LX.ws && LX.ws.readyState <= 1)) return;
  clearTimeout(LX.retry);
  LX.conn = 'wait'; lxRenderStatus();
  lxOver('<b>우분투에 연결하는 중…</b>');
  // 실행 서버가 꺼져 있으면 웹소켓을 열지 않고 10초 뒤 다시 본다
  let st = null;
  try { const r = await fetch('/api/shell/status', { credentials: 'same-origin' }); st = r.ok ? await r.json() : null; } catch (e) { st = null; }
  if (!LX || (LX.ws && LX.ws.readyState <= 1)) return;
  if (!st || !st.enabled || !st.online) {
    LX.conn = 'off'; LX.reason = 'runner'; lxRenderStatus(); lxRenderLeft();
    lxOver(`<b>${LX_REASON.runner[0]}</b><br>${LX_REASON.runner[1]}`);
    LX.retry = setTimeout(lxConnect, 10000);
    return;
  }
  const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/shell/term');
  LX.ws = ws;
  ws.onopen = () => {
    const q = LX.view === 'drill' || LX.view === 'full' ? lxCur() : null;
    ws.send(JSON.stringify({ t: 'open', cols: LX.term.cols, rows: LX.term.rows, setup: q && LX.loadedQ === null ? lxSetup(q) : '' }));
    LX.conn = 'open';
  };
  ws.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; } lxOnMsg(m); };
  ws.onclose = () => {
    if (!LX || LX.ws !== ws) return;
    LX.ws = null;
    const r = LX.reason;
    LX.conn = 'off'; lxRenderStatus(); lxRenderLeft();
    for (const [, f] of LX.pending) f({ code: -1, out: '', err: '연결 끊김' });
    LX.pending.clear();
    if (r === 'other-tab' || r === 'idle') { lxOver(`<b>${LX_REASON[r][0]}</b><br>${LX_REASON[r][1]}<br><button class="pr-btn indigo" onclick="lxReconnect()">다시 연결</button>`); return; }
    const [h, s] = LX_REASON[r] || ['연결이 끊겼습니다', '다시 연결합니다.'];
    lxOver(`<b>${h}</b><br>${s}`);
    LX.retry = setTimeout(lxConnect, r === 'runner' || r === 'full' ? 10000 : 1500);
  };
}
function lxReconnect() { if (!LX) return; LX.reason = null; LX.loadedQ = null; lxConnect(); }
function lxSetup(q) { return q.setup || ''; }

function lxOnMsg(m) {
  switch (m.t) {
    case 'ready':
      LX.conn = 'on'; LX.reason = null; LX.left = m.left || 0; LX.leftAt = Date.now();
      lxOver(null);
      if (!m.resumed) { lxClear(); const q = lxCur(); if ((LX.view === 'drill' || LX.view === 'full') && q) { LX.loadedQ = q.id; lxAfterFresh(q); } else LX.loadedQ = '__free'; }
      else if (LX.loadedQ === null && (LX.view === 'drill' || LX.view === 'full')) lxLoad();     // 새로고침한 뒤 다시 붙음 → 지금 문제로 새 환경
      LX.term.focus();
      lxRenderStatus(); lxRenderLeft();
      break;
    case 'out': {
      const bin = atob(m.d), u8 = new Uint8Array(bin.length);
      for (let k = 0; k < bin.length; k++) u8[k] = bin.charCodeAt(k);
      LX.term.write(lxPredMatch(u8)); LX.lastOut = Date.now();
      break;
    }
    case 'freshed': {
      if (m.id !== LX.freshId) break;
      lxClear();
      const q = lxCur();
      if (!m.ok) LX.term.write(`\x1b[31m# 준비 스크립트 오류: ${String(m.out || '').replace(/\n/g, '\r\n')}\x1b[0m\r\n`);
      if (q && (LX.view === 'drill' || LX.view === 'full')) lxAfterFresh(q); else LX.term.write('\x1b[2m# 환경을 처음 상태로 되돌렸습니다\x1b[0m\r\n');
      LX.busy = false; lxRenderLeft();
      break;
    }
    case 'checked': { const f = LX.pending.get(m.id); if (f) { LX.pending.delete(m.id); f(m); } break; }
    case 'closed': LX.reason = m.reason; break;
  }
}
/** 화면 지우기 — term.reset() 은 쓰기 대기열을 건너뛰어 화면 갱신이 꼬일 수 있어 RIS 이스케이프로 순서대로 */
function lxClear() { lxPredDrop(); LX.term.write('\x1bc'); }

/* ── 입력 글자 미리 보여주기 (mosh 방식) — 시안 ~/.local/share/quiz-tools/mockups/linux-echo-2026-12-11
   친 글자를 서버 답(왕복 약 0.1초)을 기다리지 않고 먼저 그리고, 서버 출력이 그 글자로 시작하면 그만큼 떼고 쓴다.
   - 한 글자 영문 · 숫자 · 기호(0x20~0x7e)만, 일반 화면일 때만(vi · less · man · top 같은 전체 화면은 끔), 줄 끝 두 칸 전까지만
   - 서버 출력이 다르게 오면 미리 그린 칸만큼 되돌려 지우고 서버 출력을 쓴다(줄 가운데 끼워 넣기는 서버가 그 칸을 다시 그림)
   - 1초 남짓 안에 돌아오지 않으면(passwd 같은 숨김 입력) 지운다 */
function lxPredict(d) {
  const t = LX.term, b = t && t.buffer.active;
  if (!b || LX.busy || d.length !== 1 || d < ' ' || d > '~' || b.type !== 'normal' || b.cursorX >= t.cols - 2) return;
  t.write(d); LX.pred = (LX.pred || '') + d;
  clearTimeout(LX.predT); LX.predT = setTimeout(lxPredUndo, 1200);
}
function lxPredUndo() { const n = (LX && LX.pred || '').length; if (n) LX.term.write(`\x1b[${n}D\x1b[${n}X`); lxPredDrop(); }
function lxPredDrop() { if (!LX) return; LX.pred = ''; clearTimeout(LX.predT); }
function lxPredMatch(u8) {
  const p = LX.pred; if (!p) return u8;
  let i = 0; while (i < p.length && i < u8.length && u8[i] === p.charCodeAt(i)) i++;
  LX.pred = p.slice(i); u8 = u8.subarray(i);
  if (LX.pred && u8.length) lxPredUndo(); else if (!LX.pred) clearTimeout(LX.predT);
  return u8;
}
/** 새 환경이 준비된 뒤: 안내 한 줄 + (있으면) 미리 칠 명령 */
function lxAfterFresh(q) {
  LX.term.write(`\x1b[2m# ${LX.i + 1}번 문제 준비 완료${q.st ? ' — ' + q.st.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&') : ''}\x1b[0m\r\n`);
  if (q.pre) setTimeout(() => lxSend({ t: 'in', d: q.pre + '\r' }), 600);
}
function lxCheck(cmd) {
  return new Promise(res => {
    const id = ++LX.checkId;
    LX.pending.set(id, res);
    if (!lxSend({ t: 'check', id, cmd })) { LX.pending.delete(id); res({ code: -1, out: '', err: '연결 안 됨' }); }
    setTimeout(() => { if (LX && LX.pending.has(id)) { LX.pending.delete(id); res({ code: -1, out: '', err: '시간 초과' }); } }, 20000);
  });
}
/** 터미널 출력이 잠잠해질 때까지(명령이 끝날 때까지) 기다린다 */
function lxQuiet(maxMs) {
  return new Promise(res => { const start = Date.now(); const t = setInterval(() => { if (!LX) { clearInterval(t); res(); return; } const now = Date.now(); if ((now - LX.lastOut > 450 && now - start > 500) || now - start > maxMs) { clearInterval(t); res(); } }, 60); });
}

// ── 화면 ──
function lxSetView(v) {
  const prev = LX.view;
  LX.view = v;
  LX.root.querySelectorAll('#lx-views button').forEach(x => x.classList.toggle('active', x.dataset.v === v));
  lxRenderChips();
  if ((v === 'drill' || v === 'full') && !(prev === 'drill' || prev === 'full')) lxLoad();
  else if (v === 'drill' || v === 'full') { LX.done = null; LX.hint = false; lxRenderLeft(); }
  else lxRenderLeft();
  if (v === 'free' && LX.term) LX.term.focus();
}
function lxTopic(k) { LX.topic = k; LX.list = lxList(); LX.i = 0; lxLoad(); }
function lxRenderChips() {
  const el = LX.root.querySelector('#lx-chips');
  el.innerHTML = LX.view === 'ref' || LX.view === 'free' ? '' : LX_TOPICS.map(([k, nm]) => { const n = k === 'all' ? LX_Q.length : LX_Q.filter(q => q.t === k).length; return `<button class="lx-chip ${LX.topic === k ? 'on' : ''}" onclick="lxTopic('${k}')">${nm}<span class="n">${n}</span></button>`; }).join('');
}
function lxRenderStatus() {
  const el = LX && LX.root.querySelector('#lx-status'); if (!el) return;
  const c = LX.conn, mm = Math.max(0, LX.left - (Date.now() - LX.leftAt));
  const dot = c === 'on' ? 'on' : c === 'off' ? '' : 'wait';
  const txt = c === 'on' ? '연결됨 · Ubuntu 24.04 LTS · 격리 컨테이너 (네트워크 없음)' : c === 'off' ? (LX.reason === 'runner' ? '실행 서버 꺼짐 — 빈칸은 글자 비교로 채점' : '연결 끊김') : '연결하는 중';
  el.innerHTML = `<span><span class="dot ${dot}"></span>${txt}</span>` + (c === 'on' ? `<span>남은 시간 <b>${String(Math.floor(mm / 60000)).padStart(2, '0')}:${String(Math.floor(mm / 1000) % 60).padStart(2, '0')}</b></span><a onclick="lxReset()">환경 초기화</a>` : '');
}
function lxTick() { if (LX.conn === 'on') lxRenderStatus(); }
function lxReset() { if (!LX || LX.conn !== 'on') return; LX.freshId++; LX.busy = true; lxSend({ t: 'fresh', id: LX.freshId, setup: LX.view === 'free' ? '' : lxSetup(lxCur() || { setup: '' }) }); LX.done = null; lxRenderLeft(); }

function lxLoad() {
  LX.done = null; LX.hint = false;
  const q = lxCur();
  if (q && LX.conn === 'on') { LX.freshId++; LX.busy = true; LX.loadedQ = q.id; lxSend({ t: 'fresh', id: LX.freshId, setup: lxSetup(q) }); }
  lxRenderLeft();
}

function lxCmdLine(q) {
  const p = '<span class="pu">oss@Ubuntu</span>:<span class="pp">~</span>$&nbsp;';
  if (LX.view === 'full') return `<div class="lx-cmd">${p}<input id="lx-in" class="full" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="명령 전체를 입력"></div>`;
  const [l, r] = q.tpl.split('___');
  return `<div class="lx-cmd">${p}${lxEsc(l)}<input id="lx-in" autocomplete="off" autocapitalize="off" spellcheck="false">${lxEsc(r)}</div>`;
}
function lxRenderLeft() {
  const L = LX.root.querySelector('#lx-left');
  if (LX.view === 'free') {
    L.innerHTML = `<div class="pr-card"><div class="pr-h">자유 터미널</div>
      <p class="lx-q" style="font-size:14px">오른쪽 터미널을 눌러 아무 명령이나 쳐 보세요. 진짜 우분투라서 <code>vi</code> · <code>less</code> · <code>top</code> · <code>man</code> 도 열리고, <kbd>Tab</kbd> 자동 완성 · <kbd>↑</kbd> 기록 · <kbd>Ctrl</kbd>+<kbd>C</kbd> 가 됩니다.</p>
      <div class="lx-state">계정 <code>oss</code> (암호 없이 <code>sudo</code> 가능) · 사람마다 따로인 격리 컨테이너 · 네트워크가 없어 <code>apt install</code> 은 실패합니다<br>창을 닫거나 5분 넘게 끊기면, 또는 10분 동안 입력이 없거나 30분이 지나면 처음 상태로 돌아갑니다.</div>
      <div class="lx-help">문제를 풀던 터미널 상태가 그대로 이어집니다. 깨끗하게 시작하려면 아래 "환경 초기화".</div></div>`;
    return;
  }
  if (LX.view === 'ref') {
    L.innerHTML = `<div class="pr-card"><div class="pr-h">이 연습에서 쓰는 명령 (강의 4 · 5장)</div><table class="lx-ref">${LX_REF.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>
      <div class="lx-help" style="margin-top:8px">과제에서만 쓴 명령 조합(wc · 파이프 조합 등)은 문제로 내지 않습니다. 자유 터미널에서는 무엇이든 쳐 볼 수 있어요.</div></div>`;
    return;
  }
  const q = lxCur(); if (!q) { L.innerHTML = '<div class="pr-card">이 분야에는 문제가 없습니다.</div>'; return; }
  const d = LX.done, online = LX.conn === 'on' && !q.noexec;
  L.innerHTML = `<div class="pr-card">
    <div class="lx-meta"><span>문제 ${LX.i + 1} / ${LX.list.length}</span><span class="lx-tag">${q.src}</span><span class="lx-tag kind">빈칸: ${LX.view === 'full' ? '명령 전체' : q.kind}</span>${q.sudo ? '<span class="lx-tag sudo">sudo</span>' : ''}${q.noexec ? `<span class="lx-tag noexec">실행 안 함 · ${q.noexec}</span>` : ''}<span style="margin-left:auto">맞힘 ${LX.score} / ${LX.tried}</span></div>
    <div class="lx-q">${q.q}</div>
    ${q.st ? `<div class="lx-state">준비된 상태 · ${q.st}</div>` : ''}
    ${lxCmdLine(q)}
    <div class="lx-help">${q.noexec ? 'Enter = 채점 (이 명령은 터미널에서 실행하지 않습니다)' : online ? 'Enter = 오른쪽 터미널에서 실행 → 결과로 채점' : '실행 서버에 연결되지 않아 Enter = 글자 비교 채점'}${LX.busy ? ' · 새 환경 준비 중…' : ''}</div>
    ${LX.hint && !d ? `<div class="lx-hint">💡 ${q.hint}</div>` : ''}
    ${d ? lxResultHtml(q, d) : ''}
    <div class="pr-actions" style="margin-top:12px">
      ${d && d.state !== 'run' ? `<button class="pr-btn indigo" onclick="lxNext()">다음 문제 ⏎</button><button class="pr-btn ghost" onclick="lxLoad()">다시 풀기</button>`
        : `<button class="pr-btn indigo" onclick="lxRun()" ${d ? 'disabled' : ''}>${q.noexec || !online ? '채점 ⏎' : '실행 ⏎'}</button><button class="pr-btn ghost" onclick="LX.hint=true;lxRenderLeft()">힌트</button><button class="pr-btn ghost" onclick="lxReveal()">정답 보기</button>`}
      <span style="flex:1"></span><button class="pr-btn ghost" onclick="lxPrev()">←</button><button class="pr-btn ghost" onclick="lxNext()">→</button>
    </div></div>`;
  const inp = L.querySelector('#lx-in');
  if (!inp) return;
  if (d) { inp.value = d.typed; inp.disabled = true; if (d.state !== 'run') inp.classList.add(d.ok ? 'ok' : 'ng'); }
  else if (LX.view !== 'free' && document.activeElement !== (LX.term && LX.term.textarea)) setTimeout(() => inp.focus(), 0);
  const fitw = () => { if (!inp.classList.contains('full')) inp.style.width = Math.max(5, inp.value.length + 1) + 'ch'; };
  fitw();
  inp.addEventListener('input', fitw);
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); lxRun(); } });
}
function lxResultHtml(q, d) {
  if (d.state === 'run') return `<div class="lx-res wait"><h4>실행 중… 결과를 확인하고 있어요</h4></div>`;
  const others = [q.ans, ...q.alt].filter(x => lxNorm(x) !== lxNorm(d.typed));
  const how = d.how === 'text' ? '정답 표기와 글자 비교' : d.how === 'same' ? '같은 명령을 다시 돌려 정답 명령과 출력 비교' : '실행 뒤 컨테이너 상태 검사';
  const title = d.revealed ? '정답 공개' : d.ok ? '✔ 정답' + (d.how === 'text' ? '' : ' — 실행 결과가 맞습니다') : '✘ 아직 아닙니다';
  return `<div class="lx-res ${d.ok ? 'good' : 'bad'}"><h4>${title}</h4>
    ${d.revealed ? `<div class="chk">${lxEsc(q.tpl.replace('___', q.ans))}</div>` : `<div>채점: ${how}</div>${d.chkShow ? `<div class="chk">${lxEsc(d.chkShow)}  →  ${d.ok ? '통과' : '실패'}${d.err ? ' (' + lxEsc(d.err) + ')' : ''}</div>` : ''}`}
    ${others.length ? `<div>${d.revealed ? '다른' : d.ok ? '다른' : ''} 정답 표기: ${others.map(x => `<code>${lxEsc(x)}</code>`).join(' · ')}</div>` : ''}
    <div class="lx-exp">${q.exp}</div></div>`;
}

async function lxRun() {
  const q = lxCur(), inp = LX.root.querySelector('#lx-in');
  if (!q || !inp || LX.done || LX.busy) return;
  const typed = inp.value;
  if (!typed.trim()) { inp.focus(); return; }
  const cmd = lxFull(q, typed).replace(/[\r\n]+/g, ' ');
  const online = LX.conn === 'on' && !q.noexec;
  if (!online || q.chk.text) {
    if (online) { lxSend({ t: 'in', d: cmd + '\r' }); }    // 실행은 하되 글자로 채점 (jobs · fg 처럼 셸 안에서만 보이는 결과)
    lxFinish({ ok: lxTextOk(q, typed), typed, how: 'text' });
    return;
  }
  LX.done = { state: 'run', typed }; lxRenderLeft();
  LX.lastOut = Date.now();
  lxSend({ t: 'in', d: '\x15' + cmd + '\r' });      // Ctrl+U: 프롬프트에 남은 글자를 지우고 친다
  await lxQuiet(6000);
  if (!LX) return;
  let script, show, how;
  if (q.chk.test) { script = q.chk.test; show = q.chk.test; how = 'test'; }
  else if (q.chk.same) { script = `diff <( { ${cmd} ; } 2>&1 ) <( { ${q.chk.same} ; } 2>&1 ) >/dev/null`; show = `출력 비교: ${cmd}  ⇔  ${q.chk.same}`; how = 'same'; }
  else { script = q.chk.run.split('{CMD}').join(cmd); show = q.chk.run.split('{CMD}').join(cmd); how = 'test'; }
  const r = await lxCheck(script);
  if (!LX || lxCur() !== q) return;
  if (r.code === -1 && r.err) { lxFinish({ ok: lxTextOk(q, typed), typed, how: 'text', err: r.err }); return; }
  lxFinish({ ok: r.code === 0, typed, how, chkShow: show });
}
function lxFinish(d) { LX.tried++; if (d.ok) LX.score++; LX.done = Object.assign({ state: 'done' }, d); lxRenderLeft(); }
function lxReveal() { const q = lxCur(); if (!q || LX.done) return; LX.tried++; LX.done = { state: 'done', ok: false, revealed: true, typed: LX.view === 'full' ? q.tpl.replace('___', q.ans) : q.ans }; lxRenderLeft(); }
function lxNext() { if (!LX.list.length) return; LX.i = (LX.i + 1) % LX.list.length; lxLoad(); }
function lxPrev() { if (!LX.list.length) return; LX.i = (LX.i - 1 + LX.list.length) % LX.list.length; lxLoad(); }

registerPractice({
  id: 'linuxcmd', subject: '오픈소스소프트웨어', exams: ['기말고사'], icon: '🐧', title: '리눅스 명령 완성 · 실행',
  desc: '빈칸을 채워 명령을 완성하고 진짜 우분투(사람마다 따로인 격리 컨테이너)에서 실행해 보세요. 실행한 뒤의 상태와 출력으로 채점합니다 (강의 4 · 5장 명령, 자유 터미널 포함)',
  mount: lxMount,
  onEnter(e) { if (LX && LX.done && LX.done.state === 'done' && (LX.view === 'drill' || LX.view === 'full')) { e.preventDefault(); lxNext(); } },
});
