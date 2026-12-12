// 2_쉘_스크립트.js — quiz_launcher 플러그인: 쉘 스크립트 작성 · 실행 (오픈소스소프트웨어 7장)
// 실행기가 일반 <script>로 실행한다. 실행기 공통 함수(escHtml, registerPractice)를 전역으로 쓴다. 최상위 이름은 모두 shp / SHP 접두어.
//
// 터미널은 1_리눅스_명령.js 와 같은 서버 · 실행기(웹소켓 /api/shell/term, tools/shell-runner)를 쓴다 — 사람마다 컨테이너 하나.
//   [터미널에서 실행]: 코드를 ~/파일이름 으로 저장(check 메시지)하고 실행 권한을 준 뒤 터미널에 ./파일이름 을 친다. read 입력은 직접 친다.
//   [채점]: 같은 컨테이너의 새 임시 폴더에서 경우(cases)마다 입력을 넣어 돌리고 출력(+ 실행 뒤 상태)을 저장된 기대 출력과 비교한다.
//   실행 서버가 꺼져 있으면 빈칸 = 글자 비교, 결과 맞히기 = 저장된 정답, 고치기 · 작성 · 절차 = 모범 답안만.
//
// 문항 기준: 강의 OpenSW_07_LINUX개발환경(2).pptx p.2~18 (출처 쪽 = 슬라이드 번호). 값 · 상황은 바꿨고 과제 #6 은 그대로 옮기지 않는다.
// 문항을 고치면 tools/shell-runner/check-scripts.mjs 로 정답 · 다른 정답 · 틀린 답을 실제 컨테이너에서 확인한다.
//
// 공통 필드: id, tab(fill | pred | fix | write | step), t(분야), src, file, q(HTML), hint, exp(HTML), setup(준비 bash — 홈과 채점 폴더에서 돈다)
//   cases: [{ in: 표준 입력, args: 인자, pre / post: 앞뒤로 돌릴 bash(post 출력은 비교에 들어감), out: 기대 출력 | want: [차례로 들어 있어야 할 글] }]
//   fill: code('___' 가 빈칸), ans: [빈칸마다], alt: [[…]], bad: [[…]](확인 도구용 틀린 답)
//   pred: code, run(보여 줄 실행 명령), cases 1개, bad: [틀린 출력]
//   fix: code(틀린 코드), ans(고친 코드), alt, bad · write: spec(HTML), sample, ans, alt, bad
//   step: show(만들 파일 내용), steps: [[설명, 검사 bash]], ans(정답 절차 bash), bad: [bash]

const SHP_TOPICS = [['all', '전체'], ['var', '변수 · 입력'], ['calc', '연산'], ['cond', '조건문'], ['loop', '반복문'], ['case', 'case · select'], ['func', '함수 · 디버깅']];
const shpS = (...lines) => '#!/bin/bash\n' + lines.join('\n') + '\n';

const SHP_Q = [
  // ═══ 빈칸 채우기 (24) ═══
  { id: 'f-shebang', tab: 'fill', t: 'var', src: '7장 p.4', file: 'loop.sh', q: '이 스크립트를 <b>bash 쉘</b>이 처리하도록 첫 줄의 인터프리터를 지정하세요.',
    code: '#!___\nfor ((i=1; i<=3; i++)); do\n    echo "번호 $i"\ndone\n', ans: ['/bin/bash'], alt: [['/usr/bin/bash'], ['/usr/bin/env bash']], bad: [['/bin/sh'], ['/bin/csh'], ['bin/bash']],
    cases: [{ out: '번호 1\n번호 2\n번호 3' }], hint: '절대 경로로 쓴다', exp: '첫 줄 <code>#!인터프리터</code> 가 스크립트를 처리할 프로그램을 정한다. <code>#!/bin/sh</code> 로 바꾸면 우분투에서는 dash 가 처리해 <code>for (( ))</code> 문법이 오류가 난다.' },
  { id: 'f-use', tab: 'fill', t: 'var', src: '7장 p.5', file: 'hello.sh', q: '변수 <code>a</code> 에 저장한 <b>값</b>을 출력하세요.',
    code: shpS('a="hello, linux"', 'echo ___'), ans: ['$a'], alt: [['"$a"'], ['${a}']], bad: [['a'], ["'$a'"]],
    cases: [{ out: 'hello, linux' }], hint: '변수를 꺼내 쓸 때 앞에 붙이는 기호', exp: '저장할 때는 이름만(<code>a=…</code>), 사용할 때는 <code>$a</code>. <code>echo a</code> 는 글자 a 를 출력한다.' },
  { id: 'f-copy', tab: 'fill', t: 'var', src: '7장 p.5', file: 'copy.sh', q: '변수 <code>b</code> 에 변수 <code>a</code> 의 값을 <b>대입하는 한 줄</b>을 쓰세요.',
    code: shpS('a="oss"', 'b=10', '___', 'echo "$a ... $b"'), ans: ['b=$a'], alt: [['b="$a"'], ['b=${a}']], bad: [['b = $a'], ['b=a'], ['$b=$a']],
    cases: [{ out: 'oss ... oss' }], hint: '= 양쪽에는 공백이 없어야 한다', exp: '대입은 <code>이름=값</code> 이고 <code>=</code> 양쪽에 공백이 없어야 한다. <code>b = $a</code> 는 b 라는 명령을 실행하려다 실패한다.' },
  { id: 'f-read', tab: 'fill', t: 'var', src: '7장 p.6', file: 'name.sh', q: '키보드로 입력받은 값을 변수 <code>name</code> 에 저장하세요.',
    code: shpS('echo -n "이름: "', '___ name', 'echo "hello, $name"'), ans: ['read'], alt: [['read -r']], bad: [['input'], ['echo']],
    cases: [{ in: 'linus\n', out: '이름: hello, linus' }, { in: 'oss\n', out: '이름: hello, oss' }], hint: '읽다', exp: '<code>read 변수</code> 는 표준 입력 한 줄을 변수에 저장한다. 변수 앞에 <code>$</code> 를 붙이지 않는다.' },
  { id: 'f-echon', tab: 'fill', t: 'var', src: '7장 p.6', file: 'prompt.sh', q: '안내 문구 바로 뒤에서 입력받도록, <b>줄을 바꾸지 않고</b> 출력하세요.',
    code: shpS('echo ___ "Value: "', 'read v', 'echo "[$v]"'), ans: ['-n'], alt: [['-ne'], ['-en']], bad: [['-e'], ['-N']],
    cases: [{ in: '7\n', out: 'Value: [7]' }], hint: 'no newline', exp: '<code>echo</code> 는 끝에 개행 문자를 붙인다. <code>-n</code> 을 주면 개행 없이 출력한다.' },
  { id: 'f-grep', tab: 'fill', t: 'var', src: '7장 p.7', file: 'finduser.sh', q: '<code>users.txt</code> 에서 입력한 계정 이름으로 <b>시작하는 줄</b>만 출력하세요.', setup: "printf 'oss:x:1000::/home/oss\\nboss:x:1001::/home/boss\\nguest:x:1002::/home/oss2\\n' > users.txt",
    code: shpS('read username', 'cat users.txt | grep ___$username'), ans: ['^'], alt: [['-E ^'], ['"^"']], bad: [['-v '], ['.']],
    cases: [{ in: 'oss\n', out: 'oss:x:1000::/home/oss' }, { in: 'guest\n', out: 'guest:x:1002::/home/oss2' }], hint: '줄의 시작을 뜻하는 정규 표현식 기호', exp: '<code>^</code> 는 줄의 시작. 빼면 <code>boss</code> 나 홈 디렉터리에 <code>oss</code> 가 든 줄까지 나온다.' },

  { id: 'f-tick', tab: 'fill', t: 'calc', src: '7장 p.8', file: 'add.sh', q: '<code>expr</code> 의 계산 <b>결과</b>를 변수 <code>c</code> 에 저장하도록 연산식을 묶으세요. (앞 · 뒤 빈칸)',
    code: shpS('read a', 'read b', 'c=___expr $a + $b___', 'echo "$a + $b = $c"'), ans: ['`', '`'], alt: [['$(', ')']], bad: [["'", "'"], ['"', '"']],
    cases: [{ in: '10\n20\n', out: '10 + 20 = 30' }, { in: '7\n-3\n', out: '7 + -3 = 4' }], hint: '키보드 숫자 1 왼쪽에 있는 글자', exp: '역따옴표(<code>`</code>)로 묶은 명령은 실행되어 그 출력으로 바뀐다. 작은따옴표 · 큰따옴표로 묶으면 식이 글자 그대로 저장된다.' },
  { id: 'f-mul', tab: 'fill', t: 'calc', src: '7장 p.8', file: 'mul.sh', q: '두 수의 <b>곱</b>을 구하는 연산자를 쓰세요.',
    code: shpS('read a', 'read b', 'e=`expr $a ___ $b`', 'echo "$a * $b = $e"'), ans: ['\\*'], alt: [['"*"'], ["'*'"]], bad: [['*'], ['x'], ['+']],
    cases: [{ in: '6\n7\n', out: '6 * 7 = 42' }, { in: '2\n2\n', out: '2 * 2 = 4' }, { in: '5\n3\n', out: '5 * 3 = 15' }], hint: '* 는 쉘에서 특별한 뜻(모든 파일 이름)이 있다', exp: '<code>*</code> 를 그냥 쓰면 쉘이 파일 이름 목록으로 바꾸어 버린다. <code>\\*</code> 처럼 특별한 뜻을 없애고 넘긴다.' },
  { id: 'f-mod', tab: 'fill', t: 'calc', src: '7장 p.8', file: 'mod.sh', q: '3으로 나눈 <b>나머지</b>를 구하세요.',
    code: shpS('read n', 'r=`expr $n ___ 3`', 'echo "나머지: $r"'), ans: ['%'], alt: [['"%"']], bad: [['/'], ['\\*']],
    cases: [{ in: '10\n', out: '나머지: 1' }, { in: '9\n', out: '나머지: 0' }, { in: '8\n', out: '나머지: 2' }], hint: '퍼센트 기호', exp: '<code>expr</code> 연산자: <code>+</code> <code>-</code> <code>\\*</code> <code>/</code>(몫) <code>%</code>(나머지). 연산자와 숫자 사이는 띄어 쓴다.' },
  { id: 'f-bcl', tab: 'fill', t: 'calc', src: '7장 p.9', file: 'pi.sh', q: '아크탄젠트 <code>a(1)</code> 을 쓰기 위해 <b>수학 함수 라이브러리</b>를 사용하도록 하세요.',
    code: shpS('echo "scale=5; 4*a(1)" | bc ___'), ans: ['-l'], alt: [['--mathlib']], bad: [['-q'], ['-s']],
    cases: [{ out: '3.14156' }], hint: 'library', exp: '<code>bc -l</code> 로 <code>s(x) c(x) a(x) l(x) e(x)</code> 를 쓴다. 옵션이 없으면 <code>a(1)</code> 은 정의되지 않은 함수라 오류. <code>scale=5</code> 는 소수 5자리.' },

  { id: 'f-gt', tab: 'fill', t: 'cond', src: '7장 p.10', file: 'max.sh', q: '<code>A</code> 가 <code>B</code> 보다 <b>클 때만</b> 출력하세요 (같으면 출력하지 않음).',
    code: shpS('read A', 'read B', 'if [ $A ___ $B ]', '    then', '        echo "$A > $B"', 'fi', 'echo "end"'), ans: ['-gt'], alt: [], bad: [['-ge'], ['-lt'], ['>']],
    cases: [{ in: '5\n3\n', out: '5 > 3\nend' }, { in: '3\n5\n', out: 'end' }, { in: '4\n4\n', out: 'end' }], hint: 'greater than', exp: '<code>-gt</code>(&gt;) <code>-ge</code>(&gt;=) <code>-eq</code>(==) <code>-lt</code>(&lt;) <code>-le</code>(&lt;=) <code>-ne</code>(!=). <code>[ ]</code> 안의 <code>&gt;</code> 는 비교가 아니라 파일로 보내는 리다이렉션이다.' },
  { id: 'f-thenfi', tab: 'fill', t: 'cond', src: '7장 p.10', file: 'adult.sh', q: '단일 조건문의 <b>구조</b>를 완성하세요.',
    code: shpS('read AGE', 'if [ $AGE -ge 19 ]; ___', '    echo "$AGE.. adult"', '___', 'echo "bye"'), ans: ['then', 'fi'], alt: [], bad: [['do', 'done'], ['then', 'end'], ['then', 'if']],
    cases: [{ in: '25\n', out: '25.. adult\nbye' }, { in: '12\n', out: 'bye' }], hint: '끝은 if 를 거꾸로', exp: '<code>if [ 조건식 ] then … fi</code>. 한 줄에 <code>then</code> 을 이어 쓰려면 <code>;</code> 로 나눈다.' },
  { id: 'f-elif', tab: 'fill', t: 'cond', src: '7장 p.11', file: 'compare.sh', q: '<b>다중 조건문</b>을 완성하세요.',
    code: shpS('read A', 'read B', 'if [ $A -gt $B ]; then', '    echo "$A > $B"', '___ [ $A -lt $B ]; then', '    echo "$A < $B"', '___', '    echo "$A = $B"', 'fi'), ans: ['elif', 'else'], alt: [], bad: [['else if', 'else'], ['elseif', 'else'], ['else', 'elif']],
    cases: [{ in: '9\n2\n', out: '9 > 2' }, { in: '1\n2\n', out: '1 < 2' }, { in: '5\n5\n', out: '5 = 5' }], hint: 'else 와 if 를 줄인 낱말', exp: '<code>if … then … elif … then … else … fi</code>. <code>else if</code> 로 쓰면 안쪽 if 의 <code>fi</code> 가 하나 더 필요해 오류가 난다.' },
  { id: 'f-z', tab: 'fill', t: 'cond', src: '7장 p.10', file: 'empty.sh', q: '아무것도 입력하지 않아 문자열이 <b>비어 있는지</b> 검사하세요.',
    code: shpS('read name', 'if [ ___ "$name" ]; then', '    echo "이름이 없습니다"', 'else', '    echo "hello, $name"', 'fi'), ans: ['-z'], alt: [['! -n']], bad: [['-n'], ['-e']],
    cases: [{ in: '\n', out: '이름이 없습니다' }, { in: 'oss\n', out: 'hello, oss' }], hint: 'zero(길이가 0)', exp: '<code>-z 문자열</code> 은 비어 있으면(null) 참, <code>-n 문자열</code> 은 비어 있지 않으면 참.' },
  { id: 'f-file', tab: 'fill', t: 'cond', src: '7장 p.17', file: 'isfile.sh', q: '입력한 이름의 <b>일반 파일</b>이 있는지 검사하세요. (디렉터리는 해당하지 않음)', setup: 'echo hi > memo.txt; mkdir -p docs',
    code: shpS('read filename', 'if [ ___ $filename ]; then', '    echo "$filename file exists."', 'else', '    echo "$filename does not exist."', 'fi'), ans: ['-f'], alt: [], bad: [['-d'], ['-e'], ['-z']],
    cases: [{ in: 'memo.txt\n', out: 'memo.txt file exists.' }, { in: 'docs\n', out: 'docs does not exist.' }, { in: 'none.txt\n', out: 'none.txt does not exist.' }], hint: 'file', exp: '<code>[ -f 이름 ]</code> 은 일반 파일이 있으면 참. <code>-d</code> 는 디렉터리, <code>-e</code> 는 종류와 상관없이 있으면 참이다.' },

  { id: 'f-for', tab: 'fill', t: 'loop', src: '7장 p.12', file: 'count.sh', q: '값 목록을 차례로 도는 <b>for 문의 구조</b>를 완성하세요.',
    code: shpS('for n ___ 2 4 6', '___', '    echo "n=$n"', '___'), ans: ['in', 'do', 'done'], alt: [], bad: [['of', 'do', 'done'], ['in', 'then', 'fi'], ['in', 'do', 'od']],
    cases: [{ out: 'n=2\nn=4\nn=6' }], hint: '반복문의 몸통은 do 로 시작', exp: '<code>for 변수 in 값목록 do … done</code>. 목록의 개수만큼 반복한다.' },
  { id: 'f-brace', tab: 'fill', t: 'loop', src: '7장 p.12', file: 'odd.sh', q: '중괄호 표기로 <b>1부터 9까지 2씩</b> 늘어나는 목록을 쓰세요.',
    code: shpS('for v in ___; do', '    echo "value: $v"', 'done'), ans: ['{1..9..2}'], alt: [['{1..10..2}'], ['1 3 5 7 9'], ['`seq 1 2 9`']], bad: [['{1..9}'], ['{2..9..2}'], ['{1..9,2}']],
    cases: [{ out: 'value: 1\nvalue: 3\nvalue: 5\nvalue: 7\nvalue: 9' }], hint: '{시작..끝..간격}', exp: '<code>{1..5}</code> 는 1 2 3 4 5, <code>{1..9..2}</code> 는 간격 2 로 1 3 5 7 9.' },
  { id: 'f-cfor', tab: 'fill', t: 'loop', src: '7장 p.12', file: 'cfor.sh', q: 'C 언어 형식의 for 문으로 <b>0부터 4까지</b> 출력하도록 반복 조건을 쓰세요.',
    code: shpS('for ((var=0; ___; var++)); do', '    echo "var value: $var"', 'done'), ans: ['var<5'], alt: [['var <= 4'], ['var<=4'], ['var < 5'], ['$var<5']], bad: [['var<=5'], ['var<4'], ['var>5']],
    cases: [{ out: 'var value: 0\nvar value: 1\nvar value: 2\nvar value: 3\nvar value: 4' }], hint: '5보다 작은 동안', exp: '이중 괄호 <code>(( ))</code> 안에서는 C 처럼 <code>&lt;</code> <code>++</code> 를 쓰고 변수에 <code>$</code> 를 붙이지 않아도 된다.' },
  { id: 'f-while', tab: 'fill', t: 'loop', src: '7장 p.13', file: 'iter.sh', q: '입력한 횟수만큼 <b>정확히</b> 반복하도록 조건 연산자를 쓰세요.',
    code: shpS('read maxcnt', 'cnt=0', 'while [ $cnt ___ $maxcnt ]; do', '    cnt=`expr $cnt + 1`', '    echo "iteration.. $cnt"', 'done', 'echo "end"'), ans: ['-lt'], alt: [['-ne'], ['!=']], bad: [['-le'], ['-gt'], ['-eq']],
    cases: [{ in: '3\n', out: 'iteration.. 1\niteration.. 2\niteration.. 3\nend' }, { in: '1\n', out: 'iteration.. 1\nend' }, { in: '0\n', out: 'end' }], hint: 'less than', exp: '<code>while</code> 은 조건식이 <b>참인 동안</b> 반복한다. cnt 가 0 에서 시작하므로 <code>-lt</code> 면 maxcnt 번, <code>-le</code> 면 한 번 더 돈다.' },
  { id: 'f-until', tab: 'fill', t: 'loop', src: '7장 p.14', file: 'until.sh', q: '조건식이 <b>거짓인 동안</b> 반복하는 반복문을 쓰세요.',
    code: shpS('read maxcnt', 'cnt=0', '___ [ $cnt -ge $maxcnt ]; do', '    cnt=`expr $cnt + 1`', '    echo "iteration.. $cnt"', 'done'), ans: ['until'], alt: [['while !']], bad: [['while'], ['for']],
    cases: [{ in: '3\n', out: 'iteration.. 1\niteration.. 2\niteration.. 3' }, { in: '1\n', out: 'iteration.. 1' }], hint: '~할 때까지', exp: '<code>until</code> 은 조건식이 참이 될 때까지, 곧 <b>거짓인 동안</b> 반복한다. <code>while [ $cnt -lt $maxcnt ]</code> 와 같은 동작이다.' },

  { id: 'f-case', tab: 'fill', t: 'case', src: '7장 p.15', file: 'answer.sh', q: '패턴 검색 <b>case 문의 구조</b>를 완성하세요.',
    code: shpS('read answer', 'case "$answer" ___', '    y)  echo "exit.." ___', '    n)  echo "no..";;', '    *)  echo "error..";;', '___'), ans: ['in', ';;', 'esac'], alt: [], bad: [['in', ';', 'esac'], ['do', ';;', 'done'], ['in', ';;', 'end']],
    cases: [{ in: 'y\n', out: 'exit..' }, { in: 'n\n', out: 'no..' }, { in: 'k\n', out: 'error..' }], hint: '끝은 case 를 거꾸로', exp: '<code>case 변수 in 패턴) 문장;; … *) 문장;; esac</code>. <code>*)</code> 는 앞의 어느 패턴에도 맞지 않을 때.' },
  { id: 'f-select', tab: 'fill', t: 'case', src: '7장 p.16', file: 'menu.sh', q: '번호 <b>메뉴</b>를 만들어 고르게 하고, quit 을 고르면 <b>반복을 끝내도록</b> 하세요.',
    code: shpS('___ cmd in hello bye quit', 'do', '    case $cmd in', '        hello) echo "안녕하세요";;', '        bye)   echo "안녕히 가세요";;', '        quit)  ___;;', '        *)     echo "invalid..";;', '    esac', 'done', 'echo "end"'), ans: ['select', 'break'], alt: [], bad: [['for', 'break'], ['select', 'echo break'], ['while', 'break']],
    cases: [{ in: '1\n9\n3\n', want: ['1) hello', '안녕하세요', 'invalid..', 'end'] }, { in: '2\n3\n1\n', want: ['안녕히 가세요', 'end'], no: ['안녕하세요'] }], hint: '고르다 / 멈추다', exp: '<code>select 변수 in 목록</code> 은 번호 메뉴와 <code>#?</code> 프롬프트를 보여 주고 고른 항목을 변수에 넣는다. 계속 반복하므로 <code>break</code> 로 빠져나온다.' },

  { id: 'f-args', tab: 'fill', t: 'func', src: '7장 p.18', file: 'func.sh', q: '함수가 받은 <b>첫째 · 둘째 매개변수</b>를 차례로 a, b 에 저장하세요.',
    code: shpS('function sub() {', '    a=___;   b=___;', '    echo `expr $a - $b`', '}', 'sub 300 100', 'sub 7 10'), ans: ['$1', '$2'], alt: [['${1}', '${2}'], ['"$1"', '"$2"']], bad: [['$0', '$1'], ['$2', '$1'], ['1', '2']],
    cases: [{ out: '200\n-3' }], hint: '$ 뒤에 순서 번호', exp: '함수 안에서 매개변수는 순서대로 <code>$1</code> <code>$2</code> … 로 받는다. 호출할 때는 괄호 없이 <code>sub 300 100</code>.' },
  { id: 'f-ret', tab: 'fill', t: 'func', src: '7장 p.18', file: 'ret.sh', q: '함수가 <code>return</code> 으로 <b>돌려준 값</b>을 출력하세요.',
    code: shpS('function add() {', '    a=$1;   b=$2;', '    return `expr $a + $b`', '}', 'add 120 45', 'echo ___'), ans: ['$?'], alt: [['${?}'], ['"$?"']], bad: [['$1'], ['add'], ['$a']],
    cases: [{ out: '165' }], hint: '방금 끝난 명령의 종료 상태를 담은 변수', exp: '<code>return</code> 값은 <code>$?</code> 로 확인한다. <code>echo</code> 로 낸 출력은 <code>result=`add 120 45`</code> 처럼 역따옴표로 받는다.' },

  // ═══ 실행 결과 맞히기 (14) ═══
  { id: 'p-var', tab: 'pred', t: 'var', src: '7장 p.5', file: 'var.sh', run: './var.sh', q: '실행 결과를 쓰세요.',
    code: shpS('a="open source"', 'b=20', 'echo "$a ... $b"', 'b=$a', 'a=5', 'echo "$a ... $b"'), cases: [{ out: 'open source ... 20\n5 ... open source' }], bad: ['open source ... 20\n5 ... 5'],
    hint: 'b=$a 는 그때의 값을 복사한다', exp: '<code>b=$a</code> 는 그 순간의 값을 복사한다. 뒤에 <code>a</code> 를 바꿔도 <code>b</code> 는 그대로다.' },
  { id: 'p-echon', tab: 'pred', t: 'var', src: '7장 p.6', file: 'echo.sh', run: './echo.sh', q: '실행 결과를 <b>줄바꿈까지</b> 맞춰 쓰세요.',
    code: shpS('echo -n "A"', 'echo "B"', 'echo -n "C"', 'echo -n "D"', 'echo', 'echo "E"'), cases: [{ out: 'AB\nCD\nE' }], bad: ['A\nB\nC\nD\nE', 'AB\nCDE'],
    hint: '-n 이 붙은 줄 뒤에는 개행이 없다', exp: '<code>-n</code> 은 개행 없이 출력하고, 인자 없는 <code>echo</code> 는 개행만 출력한다.' },
  { id: 'p-read', tab: 'pred', t: 'var', src: '7장 p.6', file: 'two.sh', run: './two.sh', stdin: '30 ⏎  12 ⏎', q: '차례로 <code>30</code>, <code>12</code> 를 입력했을 때 <b>프로그램이 출력하는 내용</b>을 쓰세요 (직접 친 글자는 빼고).',
    code: shpS('read x', 'read y', 't=$x', 'x=$y', 'y=$t', 'echo "x=$x y=$y"'), cases: [{ in: '30\n12\n', out: 'x=12 y=30' }], bad: ['x=30 y=12'],
    hint: 't 에 x 를 잠시 옮겨 둔다', exp: '임시 변수 <code>t</code> 로 두 값을 맞바꾼다. <code>read</code> 는 부를 때마다 한 줄씩 읽는다.' },
  { id: 'p-expr', tab: 'pred', t: 'calc', src: '7장 p.8', file: 'calc.sh', run: './calc.sh', q: '실행 결과를 쓰세요.',
    code: shpS('a=17', 'b=5', 'echo `expr $a - $b`', 'echo `expr $a \\* $b`', 'echo `expr $a / $b`', 'echo `expr $a % $b`'), cases: [{ out: '12\n85\n3\n2' }], bad: ['12\n85\n3.4\n2'],
    hint: 'expr 은 정수만 계산한다', exp: '<code>expr</code> 은 정수 연산이라 <code>/</code> 는 몫(3), <code>%</code> 는 나머지(2). 소수는 <code>bc</code> 로 구한다.' },
  { id: 'p-noexpr', tab: 'pred', t: 'calc', src: '7장 p.5 · 8', file: 'plus.sh', run: './plus.sh', q: '실행 결과를 쓰세요. <code>expr</code> 이 있는 줄과 없는 줄에 주의하세요.',
    code: shpS('a=3', 'b=$a+4', 'c=`expr $a + 4`', 'echo $b', 'echo $c'), cases: [{ out: '3+4\n7' }], bad: ['7\n7'],
    hint: '변수의 값은 기본이 글자다', exp: '쉘 변수는 글자로 저장되므로 <code>b=$a+4</code> 는 <code>3+4</code> 라는 글자다. 계산하려면 <code>`expr $a + 4`</code>.' },
  { id: 'p-bc', tab: 'pred', t: 'calc', src: '7장 p.9', file: 'bc.sh', run: './bc.sh', q: '실행 결과를 쓰세요.',
    code: shpS('echo "1/4" | bc', 'echo "scale=2; 1/4" | bc', 'echo "2^5" | bc', 'echo "sqrt(81)" | bc'), cases: [{ out: '0\n.25\n32\n9' }], bad: ['0.25\n0.25\n32\n9', '0\n0.25\n32\n9'],
    hint: 'bc 는 scale 이 없으면 소수점 아래를 버린다', exp: '<code>scale</code> 기본값은 0 이라 <code>1/4</code> 은 0. <code>scale=2</code> 면 <code>.25</code>(앞의 0 은 쓰지 않음). <code>^</code> 는 거듭제곱.' },
  { id: 'p-elif', tab: 'pred', t: 'cond', src: '7장 p.11', file: 'grade.sh', run: './grade.sh', q: '실행 결과를 쓰세요.',
    code: shpS('s=80', 'if [ $s -gt 80 ]; then', '    echo "A"', 'elif [ $s -ge 70 ]; then', '    echo "B"', 'elif [ $s -ge 60 ]; then', '    echo "C"', 'else', '    echo "F"', 'fi', 'echo "end"'), cases: [{ out: 'B\nend' }], bad: ['A\nend', 'B\nC\nend', 'B'],
    hint: '처음 참이 된 곳 하나만 실행한다', exp: '80 은 <code>-gt 80</code>(초과)이 거짓이고 <code>-ge 70</code> 이 참이라 B. 참인 가지 하나만 실행하고 <code>fi</code> 뒤로 간다.' },
  { id: 'p-zn', tab: 'pred', t: 'cond', src: '7장 p.10', file: 'str.sh', run: './str.sh', q: '실행 결과를 쓰세요.',
    code: shpS('a=""', 'b="oss"', 'if [ -z "$a" ]; then echo "1"; fi', 'if [ -n "$a" ]; then echo "2"; fi', 'if [ -z "$b" ]; then echo "3"; fi', 'if [ -n "$b" ]; then echo "4"; fi'), cases: [{ out: '1\n4' }], bad: ['2\n3'],
    hint: '-z 는 비었으면, -n 은 비어 있지 않으면 참', exp: '<code>a</code> 는 비어 있어 <code>-z</code> 가 참, <code>b</code> 는 값이 있어 <code>-n</code> 이 참.' },
  { id: 'p-nested', tab: 'pred', t: 'loop', src: '7장 p.12', file: 'nest.sh', run: './nest.sh', q: '실행 결과를 쓰세요.',
    code: shpS('for i in 1 2', 'do', '    for j in 1 2 3', '    do', '        echo -n "`expr $i \\* $j` "', '    done', '    echo', 'done'), cases: [{ out: '1 2 3\n2 4 6' }], bad: ['1 2 3 2 4 6', '1 2\n2 4\n3 6'],
    hint: '안쪽 for 가 끝날 때마다 echo 로 줄을 바꾼다', exp: '바깥 i 하나마다 안쪽 j 가 1 · 2 · 3 을 모두 돈다. 줄바꿈은 안쪽 반복이 끝난 뒤의 <code>echo</code> 가 한다.' },
  { id: 'p-range', tab: 'pred', t: 'loop', src: '7장 p.12', file: 'range.sh', run: './range.sh', q: '실행 결과를 쓰세요.',
    code: shpS('for v in {1..10..4}; do', '    echo "v=$v"', 'done', 'for ((i=3; i>0; i--)); do', '    echo -n "$i "', 'done', 'echo'), cases: [{ out: 'v=1\nv=5\nv=9\n3 2 1' }], bad: ['v=1\nv=5\nv=9\n3 2 1 0', 'v=4\nv=8\n3 2 1'],
    hint: '{시작..끝..간격}', exp: '1 에서 4 씩 늘려 10 을 넘지 않는 1 · 5 · 9. 두 번째 for 는 <code>i&gt;0</code> 인 동안이라 0 은 출력하지 않는다.' },
  { id: 'p-while', tab: 'pred', t: 'loop', src: '7장 p.13', file: 'sum.sh', run: './sum.sh', q: '실행 결과를 쓰세요.',
    code: shpS('i=1', 'sum=0', 'while [ $i -le 4 ]; do', '    sum=`expr $sum + $i`', '    i=`expr $i + 1`', 'done', 'echo "i=$i sum=$sum"'), cases: [{ out: 'i=5 sum=10' }], bad: ['i=4 sum=10', 'i=5 sum=15'],
    hint: '반복이 끝난 순간의 i 는?', exp: '1+2+3+4 = 10. i 가 5 가 되어야 <code>-le 4</code> 가 거짓이 되므로 끝난 뒤 i 는 5.' },
  { id: 'p-until', tab: 'pred', t: 'loop', src: '7장 p.14', file: 'down.sh', run: './down.sh', q: '실행 결과를 쓰세요.',
    code: shpS('n=10', 'until [ $n -le 4 ]; do', '    echo $n', '    n=`expr $n - 3`', 'done', 'echo "end $n"'), cases: [{ out: '10\n7\nend 4' }], bad: ['end 10', '10\n7\n4\nend 4', '10\n7\n4\nend 1'],
    hint: '조건이 참이 되면 멈춘다', exp: '<code>until</code> 은 조건이 거짓인 동안 돈다. 10 → 7 → 4 에서 <code>4 -le 4</code> 가 참이 되어 4 는 출력하지 않고 끝난다.' },
  { id: 'p-case', tab: 'pred', t: 'case', src: '7장 p.15', file: 'svc.sh', run: './svc.sh stop', q: '아래 명령으로 실행했을 때의 결과를 쓰세요.',
    code: shpS('echo "cmd: $1"', 'case $1 in', '    start)   echo "service start..";;', '    stop)    echo "service stop..";;', '    restart) echo "service restart..";;', '    *)       echo "invalid argument..";;', 'esac', 'echo "done"'), cases: [{ args: 'stop', out: 'cmd: stop\nservice stop..\ndone' }], bad: ['cmd: stop\nservice stop..', 'cmd: stop\nservice stop..\nservice restart..\ninvalid argument..\ndone'],
    hint: '$1 은 첫 번째 인자', exp: '<code>$1</code> 에 <code>stop</code> 이 들어온다. <code>;;</code> 에서 case 를 빠져나오므로 다음 패턴은 실행하지 않는다.' },
  { id: 'p-setx', tab: 'pred', t: 'func', src: '7장 p.17', file: 'debug.sh', run: './debug.sh', q: '디버깅 출력까지 포함한 실행 결과를 쓰세요. <code>set -x</code> 구간에서는 실행할 명령이 <code>+</code> 와 함께 먼저 출력됩니다.',
    code: shpS('a=5', 'echo "start"', 'set -x', 'echo $a', 'set +x', 'echo "end"'), cases: [{ out: 'start\n+ echo 5\n5\n+ set +x\nend' }], bad: ['start\n5\nend', 'start\n+ echo $a\n5\n+ set +x\nend'],
    hint: '변수는 값으로 바뀐 모습으로 나온다. set +x 자신도 출력된다', exp: '<code>set -x</code> 부터 <code>set +x</code> 까지 실행할 명령을 <code>+</code> 를 붙여 보여 준다. 변수는 값으로 바뀐 뒤(<code>echo 5</code>)라서 값을 추적하기 좋다. 전체를 보려면 <code>bash -x 파일</code>.' },

  // ═══ 오류 고치기 (10) ═══
  { id: 'x-space', tab: 'fix', t: 'var', src: '7장 p.5', file: 'price.sh', q: '<code>price: 3000</code> 이 나와야 하는데 명령을 찾을 수 없다는 오류가 납니다. 고치세요.',
    code: shpS('price = 3000', 'echo "price: $price"'), ans: shpS('price=3000', 'echo "price: $price"'), alt: [shpS('price="3000"', 'echo "price: ${price}"')], bad: [shpS('$price=3000', 'echo "price: $price"')],
    cases: [{ out: 'price: 3000' }], hint: '대입할 때 = 양쪽', exp: '<code>=</code> 양쪽에 공백이 있으면 <code>price</code> 라는 명령에 <code>=</code>, <code>3000</code> 을 인자로 준 것으로 해석한다.' },
  { id: 'x-read', tab: 'fix', t: 'var', src: '7장 p.6', file: 'greet.sh', q: '입력한 이름으로 인사해야 하는데 이름이 비어 나옵니다. 고치세요.',
    code: shpS('read $name', 'echo "hello, $name"'), ans: shpS('read name', 'echo "hello, $name"'), alt: [shpS('read n', 'echo "hello, $n"')], bad: [shpS('read "$name"', 'echo "hello, $name"')],
    cases: [{ in: 'linus\n', out: 'hello, linus' }, { in: 'tux\n', out: 'hello, tux' }], hint: '저장할 때는 변수 이름만', exp: '<code>read</code> 뒤에는 값이 아니라 <b>변수 이름</b>을 준다. <code>$name</code> 은 빈 값이라 <code>read</code> 만 실행한 셈이 된다.' },
  { id: 'x-mul', tab: 'fix', t: 'calc', src: '7장 p.8', file: 'area.sh', q: '가로와 세로를 입력받아 넓이를 구해야 하는데 <code>expr</code> 오류가 납니다. 고치세요.',
    code: shpS('read w', 'read h', 'area=`expr $w * $h`', 'echo "넓이: $area"'), ans: shpS('read w', 'read h', 'area=`expr $w \\* $h`', 'echo "넓이: $area"'), alt: [shpS('read w', 'read h', 'area=$((w * h))', 'echo "넓이: $area"')], bad: [shpS('read w', 'read h', 'area=`expr $w x $h`', 'echo "넓이: $area"')],
    cases: [{ in: '6\n4\n', out: '넓이: 24' }, { in: '3\n5\n', out: '넓이: 15' }], hint: '* 가 파일 이름 목록으로 바뀐다', exp: '쉘이 <code>*</code> 를 현재 디렉터리의 파일 이름으로 바꾼 뒤 expr 에 넘긴다. <code>\\*</code> 로 써야 곱셈 기호가 전달된다.' },
  { id: 'x-exprsp', tab: 'fix', t: 'calc', src: '7장 p.8', file: 'next.sh', q: '입력한 수에 1을 더해야 하는데 <code>7+1</code> 처럼 식이 그대로 나옵니다. 고치세요.',
    code: shpS('read n', 'next=`expr $n+1`', 'echo "다음 수: $next"'), ans: shpS('read n', 'next=`expr $n + 1`', 'echo "다음 수: $next"'), alt: [shpS('read n', 'next=$(expr "$n" + 1)', 'echo "다음 수: $next"')], bad: [shpS('read n', 'next=`expr $n +1`', 'echo "다음 수: $next"')],
    cases: [{ in: '7\n', out: '다음 수: 8' }, { in: '99\n', out: '다음 수: 100' }], hint: '숫자와 연산자 사이', exp: '<code>expr</code> 은 숫자와 연산자를 <b>따로 떨어진 인자</b>로 받는다. 붙여 쓰면 <code>7+1</code> 이라는 글자 하나가 된다.' },
  { id: 'x-bracket', tab: 'fix', t: 'cond', src: '7장 p.10', file: 'pass.sh', q: '60 이상이면 pass, 아니면 fail 이 나와야 하는데 항상 오류와 함께 fail 이 나옵니다. 고치세요.',
    code: shpS('read score', 'if [$score -ge 60]; then', '    echo "pass"', 'else', '    echo "fail"', 'fi'), ans: shpS('read score', 'if [ $score -ge 60 ]; then', '    echo "pass"', 'else', '    echo "fail"', 'fi'), alt: [shpS('read score', 'if [ "$score" -lt 60 ]', 'then', '    echo "fail"', 'else', '    echo "pass"', 'fi')], bad: [shpS('read score', 'if [ $score -ge 60]; then', '    echo "pass"', 'else', '    echo "fail"', 'fi'), shpS('read score', 'if [ $score -gt 60 ]; then', '    echo "pass"', 'else', '    echo "fail"', 'fi')],
    cases: [{ in: '75\n', out: 'pass' }, { in: '60\n', out: 'pass' }, { in: '59\n', out: 'fail' }], hint: '대괄호 안쪽에 공백 한 칸', exp: '<code>[</code> 는 명령처럼 해석되므로 조건식과 공백으로 떨어져 있어야 한다. 붙이면 <code>[75</code> 라는 명령을 찾는다.' },
  { id: 'x-then', tab: 'fix', t: 'cond', src: '7장 p.10 · 11', file: 'sign.sh', q: '양수인지 판단해야 하는데 <b>구문 오류</b>가 납니다. 빠진 것 두 가지를 채우세요.',
    code: shpS('read n', 'if [ $n -gt 0 ]', '    echo "plus"', 'else', '    echo "not plus"'), ans: shpS('read n', 'if [ $n -gt 0 ]; then', '    echo "plus"', 'else', '    echo "not plus"', 'fi'), alt: [shpS('read n', 'if [ $n -gt 0 ]', 'then', '    echo "plus"', 'else', '    echo "not plus"', 'fi')], bad: [shpS('read n', 'if [ $n -gt 0 ]; then', '    echo "plus"', 'else', '    echo "not plus"')],
    cases: [{ in: '4\n', out: 'plus' }, { in: '0\n', out: 'not plus' }, { in: '-2\n', out: 'not plus' }], hint: '조건 뒤와 맨 끝', exp: '조건식 뒤에 <code>then</code>, 조건문 끝에 <code>fi</code> 가 있어야 한다.' },
  { id: 'x-inf', tab: 'fix', t: 'loop', src: '7장 p.13', file: 'three.sh', q: '1 · 2 · 3 을 출력하고 끝나야 하는데 <b>1만 끝없이</b> 나옵니다. 고치세요. (터미널에서 멈추기: <kbd>Ctrl</kbd>+<kbd>C</kbd>)',
    code: shpS('i=1', 'while [ $i -le 3 ]; do', '    echo $i', '    expr $i + 1 > /dev/null', 'done', 'echo "end"'), ans: shpS('i=1', 'while [ $i -le 3 ]; do', '    echo $i', '    i=`expr $i + 1`', 'done', 'echo "end"'), alt: [shpS('for i in 1 2 3; do', '    echo $i', 'done', 'echo "end"')], bad: [shpS('i=1', 'while [ $i -lt 3 ]; do', '    echo $i', '    i=`expr $i + 1`', 'done', 'echo "end"')],
    cases: [{ out: '1\n2\n3\nend' }], hint: '계산한 값이 i 에 저장되지 않는다', exp: '<code>expr</code> 은 결과를 출력할 뿐 변수를 바꾸지 않는다. <code>i=`expr $i + 1`</code> 로 다시 저장해야 조건이 언젠가 거짓이 된다.' },
  { id: 'x-until', tab: 'fix', t: 'loop', src: '7장 p.14', file: 'five.sh', q: '<code>until</code> 로 1부터 5까지 출력하려는데 <b>아무 숫자도 나오지 않습니다</b>. 고치세요.',
    code: shpS('i=1', 'until [ $i -le 5 ]; do', '    echo $i', '    i=`expr $i + 1`', 'done', 'echo "end"'), ans: shpS('i=1', 'until [ $i -gt 5 ]; do', '    echo $i', '    i=`expr $i + 1`', 'done', 'echo "end"'), alt: [shpS('i=1', 'while [ $i -le 5 ]; do', '    echo $i', '    i=`expr $i + 1`', 'done', 'echo "end"')], bad: [shpS('i=1', 'until [ $i -ge 5 ]; do', '    echo $i', '    i=`expr $i + 1`', 'done', 'echo "end"')],
    cases: [{ out: '1\n2\n3\n4\n5\nend' }], hint: 'until 에는 멈출 조건을 쓴다', exp: '<code>until</code> 의 조건은 <b>멈출 조건</b>이다. <code>1 -le 5</code> 가 처음부터 참이라 한 번도 돌지 않는다. <code>-gt 5</code> 로 쓰거나 <code>while</code> 로 바꾼다.' },
  { id: 'x-case', tab: 'fix', t: 'case', src: '7장 p.15', file: 'color.sh', q: '<b>구문 오류</b>가 나는 case 문을 고치세요. r → red, g → green, 그 밖 → unknown',
    code: shpS('read c', 'case "$c" in', '    r)  echo "red";', '    g)  echo "green";', '    *)  echo "unknown";', 'done'), ans: shpS('read c', 'case "$c" in', '    r)  echo "red";;', '    g)  echo "green";;', '    *)  echo "unknown";;', 'esac'), alt: [shpS('read c', 'case $c in', 'r) echo "red" ;;', 'g) echo "green" ;;', '*) echo "unknown"', 'esac')], bad: [shpS('read c', 'case "$c" in', '    r)  echo "red";', '    g)  echo "green";', '    *)  echo "unknown";', 'esac')],
    cases: [{ in: 'r\n', out: 'red' }, { in: 'g\n', out: 'green' }, { in: 'b\n', out: 'unknown' }], hint: '패턴의 끝과 case 의 끝', exp: '패턴마다 <code>;;</code> 로 끝내고 전체는 <code>esac</code> 으로 닫는다. <code>done</code> 은 반복문의 끝이다.' },
  { id: 'x-call', tab: 'fix', t: 'func', src: '7장 p.18', file: 'call.sh', q: 'C 언어처럼 함수를 불러 <b>구문 오류</b>가 납니다. <code>합: 300</code> 이 나오도록 고치세요.',
    code: shpS('function add() {', '    a=$1;   b=$2;', '    echo "합: `expr $a + $b`"', '}', 'add(100, 200)'), ans: shpS('function add() {', '    a=$1;   b=$2;', '    echo "합: `expr $a + $b`"', '}', 'add 100 200'), alt: [shpS('add() {', '    echo "합: $(expr $1 + $2)"', '}', 'add 100 200')], bad: [shpS('function add() {', '    a=$1;   b=$2;', '    echo "합: `expr $a + $b`"', '}', 'add 100, 200')],
    cases: [{ out: '합: 300' }], hint: '명령을 쓰듯이 이름 뒤에 공백으로 인자를 준다', exp: '쉘 함수는 명령처럼 <code>이름 인자1 인자2</code> 로 부른다. 괄호도 쉼표도 쓰지 않는다.' },

  // ═══ 직접 작성 (10) ═══
  { id: 'w-age', tab: 'write', t: 'cond', src: '7장 p.2 · 11', file: 'age.sh', q: '나이를 입력받아 성인인지 판정하는 <code>age.sh</code> 를 작성하세요.',
    spec: ['나이를 <code>read</code> 로 입력받는다', '19 이상이면 <code>결과: 성인</code>, 아니면 <code>결과: 미성년자</code> 를 출력한다'], sample: '나이: 20\n결과: 성인',
    ans: shpS('echo -n "나이: "', 'read age', 'if [ $age -ge 19 ]; then', '    echo "결과: 성인"', 'else', '    echo "결과: 미성년자"', 'fi'), alt: [shpS('read -p "age? " a', 'if (( a < 19 )); then echo "결과: 미성년자"; else echo "결과: 성인"; fi')], bad: [shpS('read age', 'if [ $age -gt 19 ]; then', '    echo "결과: 성인"', 'else', '    echo "결과: 미성년자"', 'fi'), shpS('echo "결과: 성인"')],
    cases: [{ in: '20\n', want: ['결과: 성인'], no: ['결과: 미성년자'] }, { in: '19\n', want: ['결과: 성인'], no: ['결과: 미성년자'] }, { in: '18\n', want: ['결과: 미성년자'], no: ['결과: 성인'] }], hint: 'if [ $age -ge 19 ]; then … else … fi', exp: '경계값 19 를 포함하므로 <code>-gt</code> 가 아니라 <code>-ge</code> 를 쓴다.' },
  { id: 'w-calc', tab: 'write', t: 'calc', src: '7장 p.8', file: 'calc4.sh', q: '두 정수를 입력받아 네 가지 계산을 하는 <code>calc4.sh</code> 를 작성하세요.',
    spec: ['정수 두 개를 한 줄에 하나씩 <code>read</code> 로 입력받는다', '<code>합: </code> <code>차: </code> <code>곱: </code> <code>몫: </code> 순서로 한 줄에 하나씩 출력한다 (차 = 첫째 − 둘째, 몫 = 첫째 ÷ 둘째)'], sample: '첫째 수: 20\n둘째 수: 6\n합: 26\n차: 14\n곱: 120\n몫: 3',
    ans: shpS('echo -n "첫째 수: "; read a', 'echo -n "둘째 수: "; read b', 'echo "합: `expr $a + $b`"', 'echo "차: `expr $a - $b`"', 'echo "곱: `expr $a \\* $b`"', 'echo "몫: `expr $a / $b`"'), alt: [shpS('read a', 'read b', 'echo "합: $((a+b))"', 'echo "차: $((a-b))"', 'echo "곱: $((a*b))"', 'echo "몫: $((a/b))"')], bad: [shpS('read a', 'read b', 'echo "합: `expr $a + $b`"', 'echo "차: `expr $a - $b`"', 'echo "곱: `expr $a * $b`"', 'echo "몫: `expr $a / $b`"'), shpS('read a', 'read b', 'echo "합: `expr $a + $b`"', 'echo "차: `expr $b - $a`"', 'echo "곱: `expr $a \\* $b`"', 'echo "몫: `expr $a / $b`"')],
    cases: [{ in: '20\n6\n', want: ['합: 26', '차: 14', '곱: 120', '몫: 3'] }, { in: '9\n3\n', want: ['합: 12', '차: 6', '곱: 27', '몫: 3'] }], hint: '곱셈은 \\*', exp: '연산식은 역따옴표로 묶고 연산자 양쪽을 띄운다. 곱셈만 <code>\\*</code> 로 쓴다.' },
  { id: 'w-max', tab: 'write', t: 'cond', src: '7장 p.10 · 15', file: 'max3.sh', q: '인자로 받은 세 정수 중 <b>가장 큰 수</b>를 출력하는 <code>max3.sh</code> 를 작성하세요.',
    spec: ['수는 <code>read</code> 가 아니라 명령행 인자 <code>$1 $2 $3</code> 으로 받는다', '<code>최댓값: 수</code> 형식으로 출력한다'], sample: '$ ./max3.sh 4 9 7\n최댓값: 9', args: '4 9 7',
    ans: shpS('max=$1', 'if [ $2 -gt $max ]; then max=$2; fi', 'if [ $3 -gt $max ]; then max=$3; fi', 'echo "최댓값: $max"'), alt: [shpS('m=$1', 'for n in $1 $2 $3; do', '    if [ $n -ge $m ]; then m=$n; fi', 'done', 'echo "최댓값: $m"')], bad: [shpS('echo "최댓값: $2"'), shpS('max=$1', 'if [ $2 -gt $max ]; then max=$2; elif [ $3 -gt $max ]; then max=$3; fi', 'echo "최댓값: $max"')],
    cases: [{ args: '4 9 7', want: ['최댓값: 9'] }, { args: '12 3 5', want: ['최댓값: 12'] }, { args: '1 2 30', want: ['최댓값: 30'] }], hint: '첫째를 최댓값으로 두고 나머지와 차례로 비교', exp: '두 비교는 서로 독립이라 <code>elif</code> 로 묶으면 안 된다(1 2 30 에서 30 을 놓친다).' },
  { id: 'w-sum', tab: 'write', t: 'loop', src: '7장 p.13', file: 'sumn.sh', q: '1부터 입력한 수 n 까지의 <b>합</b>을 구하는 <code>sumn.sh</code> 를 작성하세요.',
    spec: ['n 을 <code>read</code> 로 입력받는다', '반복문으로 더해 <code>합계: 수</code> 를 한 번만 출력한다'], sample: 'n: 10\n합계: 55',
    ans: shpS('echo -n "n: "; read n', 'i=1', 'sum=0', 'while [ $i -le $n ]; do', '    sum=`expr $sum + $i`', '    i=`expr $i + 1`', 'done', 'echo "합계: $sum"'), alt: [shpS('read n', 's=0', 'for ((i=1; i<=n; i++)); do s=$((s+i)); done', 'echo "합계: $s"')], bad: [shpS('read n', 'i=1', 'sum=0', 'while [ $i -lt $n ]; do', '    sum=`expr $sum + $i`', '    i=`expr $i + 1`', 'done', 'echo "합계: $sum"'), shpS('read n', 'i=1', 'sum=0', 'while [ $i -le $n ]; do', '    sum=`expr $sum + $i`', 'done', 'echo "합계: $sum"')],
    cases: [{ in: '10\n', want: ['합계: 55'] }, { in: '4\n', want: ['합계: 10'] }, { in: '1\n', want: ['합계: 1'] }], hint: 'while [ $i -le $n ] 안에서 sum 과 i 를 모두 갱신', exp: 'n 까지 포함해야 하므로 <code>-le</code>. i 를 늘리는 줄을 빠뜨리면 끝나지 않는다.' },
  { id: 'w-dan', tab: 'write', t: 'loop', src: '7장 p.12 · 13', file: 'dan.sh', q: '단을 입력받아 <b>구구단 한 단</b>을 출력하는 <code>dan.sh</code> 를 작성하세요.',
    spec: ['단을 <code>read</code> 로 입력받는다', '<code>3 x 1 = 3</code> 형식으로 1부터 9까지 한 줄에 하나씩 출력한다 (소문자 x, 양쪽 띄어쓰기)'], sample: '단: 3\n3 x 1 = 3\n3 x 2 = 6\n … \n3 x 9 = 27',
    ans: shpS('echo -n "단: "; read d', 'for i in {1..9}; do', '    result=`expr $d \\* $i`', '    echo "$d x $i = $result"', 'done'), alt: [shpS('read d', 'i=1', 'until [ $i -gt 9 ]; do', '    echo "$d x $i = $((d * i))"', '    i=$((i + 1))', 'done')], bad: [shpS('read d', 'for i in {1..8}; do', '    echo "$d x $i = `expr $d \\* $i`"', 'done'), shpS('read d', 'for i in {1..9}; do', '    echo "3 x $i = `expr 3 \\* $i`"', 'done')],
    cases: [{ in: '3\n', want: ['3 x 1 = 3', '3 x 2 = 6', '3 x 5 = 15', '3 x 9 = 27'] }, { in: '7\n', want: ['7 x 1 = 7', '7 x 4 = 28', '7 x 9 = 63'], no: ['7 x 10'] }], hint: 'for i in {1..9}', exp: '반복 변수 하나면 된다. 곱셈의 <code>\\*</code> 와 출력 문구의 <code>x</code> 는 다른 글자다.' },
  { id: 'w-file', tab: 'write', t: 'cond', src: '7장 p.17', file: 'check.sh', q: '인자로 받은 이름이 <b>일반 파일로 있는지</b> 알려 주는 <code>check.sh</code> 를 작성하세요.', setup: 'echo hi > memo.txt; mkdir -p docs',
    spec: ['이름을 명령행 인자 <code>$1</code> 로 받는다', '일반 파일이 있으면 <code>memo.txt: 있음</code>, 없으면(디렉터리 포함) <code>memo.txt: 없음</code> 형식으로 출력한다'], sample: '$ ./check.sh memo.txt\nmemo.txt: 있음', args: 'memo.txt',
    ans: shpS('if [ -f $1 ]; then', '    echo "$1: 있음"', 'else', '    echo "$1: 없음"', 'fi'), alt: [shpS('f=$1', 'if [ ! -f "$f" ]', 'then', '    echo "$f: 없음"', 'else', '    echo "$f: 있음"', 'fi')], bad: [shpS('if [ -e $1 ]; then', '    echo "$1: 있음"', 'else', '    echo "$1: 없음"', 'fi'), shpS('if [ -z $1 ]; then', '    echo "$1: 있음"', 'else', '    echo "$1: 없음"', 'fi')],
    cases: [{ args: 'memo.txt', want: ['memo.txt: 있음'] }, { args: 'docs', want: ['docs: 없음'] }, { args: 'nofile', want: ['nofile: 없음'] }], hint: '[ -f $1 ]', exp: '<code>-f</code> 는 일반 파일만 참. <code>-e</code> 를 쓰면 디렉터리 docs 도 있다고 나온다.' },
  { id: 'w-svc', tab: 'write', t: 'case', src: '7장 p.15', file: 'door.sh', q: '<b>case 문</b>으로 인자에 따라 다르게 답하는 <code>door.sh</code> 를 작성하세요.',
    spec: ['인자 <code>open</code> → <code>문을 엽니다</code>', '인자 <code>close</code> → <code>문을 닫습니다</code>', '그 밖의 인자 → <code>잘못된 명령</code>'], sample: '$ ./door.sh open\n문을 엽니다', args: 'open',
    ans: shpS('case $1 in', '    open)  echo "문을 엽니다";;', '    close) echo "문을 닫습니다";;', '    *)     echo "잘못된 명령";;', 'esac'), alt: [shpS('if [ "$1" = "open" ]; then echo "문을 엽니다"', 'elif [ "$1" = "close" ]; then echo "문을 닫습니다"', 'else echo "잘못된 명령"; fi')], bad: [shpS('case $1 in', '    *)     echo "잘못된 명령";;', '    open)  echo "문을 엽니다";;', '    close) echo "문을 닫습니다";;', 'esac'), shpS('echo "문을 엽니다"')],
    cases: [{ args: 'open', want: ['문을 엽니다'], no: ['잘못된 명령', '문을 닫습니다'] }, { args: 'close', want: ['문을 닫습니다'], no: ['잘못된 명령', '문을 엽니다'] }, { args: 'push', want: ['잘못된 명령'], no: ['문을 엽니다', '문을 닫습니다'] }], hint: 'case $1 in … esac', exp: '위에서부터 처음 맞는 패턴만 실행하므로 <code>*)</code> 는 맨 끝에 둔다.' },
  { id: 'w-menu', tab: 'write', t: 'case', src: '7장 p.16', file: 'info.sh', q: '<b>select 문</b>으로 내 정보를 보여 주는 메뉴 <code>info.sh</code> 를 작성하세요.',
    spec: ['메뉴 항목은 차례로 <code>user</code> <code>home</code> <code>quit</code> (번호 1 · 2 · 3)', '1 → <code>사용자: oss</code> (<code>whoami</code> 의 결과), 2 → <code>홈: /home/oss</code> (<code>$HOME</code>)', '3 → <code>종료</code> 를 출력하고 끝낸다. 그 밖의 번호 → <code>다시 선택</code>'], sample: '1) user\n2) home\n3) quit\n#? 1\n사용자: oss\n#? 3\n종료',
    ans: shpS('select m in user home quit', 'do', '    case $m in', '        user) echo "사용자: `whoami`";;', '        home) echo "홈: $HOME";;', '        quit) echo "종료"; break;;', '        *)    echo "다시 선택";;', '    esac', 'done'), alt: [shpS('select m in user home quit; do', '  if [ "$m" = user ]; then echo "사용자: $(whoami)"', '  elif [ "$m" = home ]; then echo "홈: $HOME"', '  elif [ "$m" = quit ]; then echo "종료"; exit 0', '  else echo "다시 선택"; fi', 'done')], bad: [shpS('select m in user home quit', 'do', '    case $m in', '        user) echo "사용자: `whoami`";;', '        home) echo "홈: $HOME";;', '        quit) echo "종료";;', '        *)    echo "다시 선택";;', '    esac', 'done'), shpS('read m', 'echo "사용자: oss"')],
    cases: [{ in: '1\n2\n3\n1\n', want: ['1) user', '2) home', '3) quit', '사용자: oss', '홈: /home/oss', '종료'], no: ['종료 #? 사용자'] }, { in: '7\n3\n', want: ['다시 선택', '종료'], no: ['사용자: oss'] }], hint: 'select 안에 case, 끝낼 때 break', exp: '<code>select</code> 는 <code>break</code>(또는 <code>exit</code>)를 만날 때까지 되풀이한다. 범위 밖 번호를 고르면 변수가 비어 <code>*)</code> 로 간다.' },
  { id: 'w-user', tab: 'write', t: 'var', src: '7장 p.7', file: 'mkmember.sh', q: '동아리 <b>그룹과 계정을 함께 만드는</b> <code>mkmember.sh</code> 를 작성하세요. (관리자 명령은 앞에 <code>sudo</code>)',
    spec: ['그룹 이름, 계정 이름을 차례로 <code>read</code> 로 입력받는다 (둘 다 아직 없는 이름)', '그룹을 만들고, 그 그룹을 <b>기본 그룹</b>으로 하는 계정을 <b>홈 디렉터리와 함께</b> 만든다', '<code>/etc/passwd</code> 에서 그 계정으로 시작하는 줄을 출력한다'], sample: '그룹: band\n계정: kim1\nkim1:x:1001:1001::/home/kim1:/bin/sh',
    ans: shpS('echo -n "그룹: "; read group', 'echo -n "계정: "; read user', 'sudo groupadd $group', 'sudo useradd -m -g $group $user', 'cat /etc/passwd | grep ^$user'), alt: [shpS('read g', 'read u', 'sudo groupadd "$g"', 'sudo useradd -g "$g" -m -s /bin/bash "$u"', 'grep "^$u:" /etc/passwd')], bad: [shpS('read group', 'read user', 'sudo groupadd $group', 'sudo useradd -g $group $user', 'grep ^$user /etc/passwd'), shpS('read group', 'read user', 'sudo groupadd $group', 'sudo useradd -m $user', 'grep ^$user /etc/passwd')],
    cases: [{ in: 'shpgrp1\nshpusr1\n', pre: 'sudo userdel -r shpusr1; sudo groupdel shpgrp1', post: 'echo "[기본 그룹 $(id -gn shpusr1)]"; [ -d /home/shpusr1 ] && echo "[홈 있음]" || echo "[홈 없음]"; sudo userdel -r shpusr1 >/dev/null 2>&1; sudo groupdel shpgrp1 >/dev/null 2>&1', want: ['shpusr1:x:', ':/home/shpusr1:', '[기본 그룹 shpgrp1]', '[홈 있음]'] }], hint: 'groupadd → useradd -m -g', exp: '<code>useradd -m</code> 홈 디렉터리 생성, <code>-g</code> 기본 그룹 지정. 그룹이 먼저 있어야 하므로 <code>groupadd</code> 를 앞에 둔다.' },
  { id: 'w-func', tab: 'write', t: 'func', src: '7장 p.18', file: 'power.sh', q: '거듭제곱을 구하는 <b>함수</b> <code>power</code> 를 만들어 쓰는 <code>power.sh</code> 를 작성하세요.',
    spec: ['밑과 지수(0 이상)를 차례로 <code>read</code> 로 입력받는다', '함수 <code>power</code> 에 두 값을 매개변수로 넘겨 계산한다', '<code>결과: 수</code> 형식으로 출력한다'], sample: '밑: 2\n지수: 10\n결과: 1024', need: ['power\\s*\\(\\s*\\)|function\\s+power', '함수 power 정의'],
    ans: shpS('function power() {', '    r=1', '    for ((i=0; i<$2; i++)); do', '        r=`expr $r \\* $1`', '    done', '    echo $r', '}', 'echo -n "밑: "; read a', 'echo -n "지수: "; read b', 'result=`power $a $b`', 'echo "결과: $result"'), alt: [shpS('power() { echo "$1^$2" | bc; }', 'read a', 'read b', 'echo "결과: $(power $a $b)"')], bad: [shpS('function power() {', '    r=1', '    for ((i=0; i<$2; i++)); do', '        r=`expr $r \\* $1`', '    done', '    return $r', '}', 'read a', 'read b', 'power $a $b', 'echo "결과: $?"'), shpS('power() { echo `expr $1 \\* $2`; }', 'read a', 'read b', 'echo "결과: `power $a $b`"')],
    cases: [{ in: '2\n10\n', want: ['결과: 1024'] }, { in: '3\n3\n', want: ['결과: 27'] }, { in: '5\n0\n', want: ['결과: 1'] }], hint: '함수 안에서는 $1 · $2, 결과는 echo 로 내보내고 역따옴표로 받는다', exp: '<code>return</code> 으로는 0~255 만 돌려줄 수 있어 1024 가 깨진다. 큰 값은 <code>echo</code> 로 내보내고 <code>result=`power $a $b`</code> 로 받는다.' },

  // ═══ 작성 절차 (2) ═══
  { id: 's-run', tab: 'step', t: 'all', src: '7장 p.3', file: 'first.sh', q: '오른쪽 터미널에서 <b>편집기로 작성 → 실행 권한 주기 → 실행</b> 순서로 직접 해 보세요.',
    show: shpS('echo "my first script"', 'date > first.log'),
    steps: [['편집기(<code>nano first.sh</code> 또는 <code>vi first.sh</code>)로 위 내용을 작성해 저장', 'head -1 first.sh | grep -q "^#! */bin/bash" && grep -q "my first script" first.sh && grep -q "first.log" first.sh'], ['실행 권한 주기 (<code>chmod</code>)', 'test -x first.sh'], ['<code>./first.sh</code> 로 실행 (<code>first.log</code> 가 생김)', 'test -s first.log']],
    ans: 'printf \'#!/bin/bash\\necho "my first script"\\ndate > first.log\\n\' > first.sh; chmod 755 first.sh; ./first.sh', alt: ['printf \'#!/bin/bash\\necho "my first script"\\ndate > first.log\\n\' > first.sh; chmod +x first.sh; ./first.sh', 'printf \'#!/bin/bash\\necho "my first script"\\ndate > first.log\\n\' > first.sh; chmod 711 first.sh; ./first.sh'],
    bad: ['printf \'#!/bin/bash\\necho "my first script"\\ndate > first.log\\n\' > first.sh; ./first.sh', 'true'],
    solve: 'nano first.sh        # 작성 후 Ctrl+O, Enter, Ctrl+X\nchmod 755 first.sh   # 711 이나 +x 도 됨\n./first.sh', hint: 'chmod 755 또는 711 또는 +x', exp: '새로 만든 파일은 <code>rw-</code> 라 실행할 수 없다. <code>chmod</code> 로 실행 권한(711 · 755)을 준 뒤 현재 디렉터리를 뜻하는 <code>./</code> 를 붙여 실행한다.' },
  { id: 's-bash', tab: 'step', t: 'all', src: '7장 p.3', file: 'who.sh', q: '이번에는 <b>실행 권한을 주지 않고</b> 쉘 명령으로 스크립트를 실행해 보세요.',
    show: shpS('echo -n "name: "', 'read name', 'echo "hello, $name" > greet.txt'),
    steps: [['편집기로 <code>who.sh</code> 를 작성해 저장', 'head -1 who.sh | grep -q "^#! */bin/bash" && grep -Eq "^ *read  *name" who.sh && grep -q "greet.txt" who.sh'], ['실행 권한이 <b>없는</b> 상태 그대로 두기', 'test -f who.sh && ! test -x who.sh'], ['<code>bash</code> 로 실행해 이름 입력 (<code>greet.txt</code> 가 생김)', 'grep -Eq "^hello, .+" greet.txt']],
    ans: 'printf \'#!/bin/bash\\necho -n "name: "\\nread name\\necho "hello, $name" > greet.txt\\n\' > who.sh; echo linus | bash who.sh', alt: [], bad: ['printf \'#!/bin/bash\\necho -n "name: "\\nread name\\necho "hello, $name" > greet.txt\\n\' > who.sh; chmod +x who.sh; echo linus | ./who.sh', 'printf \'#!/bin/bash\\necho -n "name: "\\nread name\\necho "hello, $name" > greet.txt\\n\' > who.sh; echo | bash who.sh'],
    solve: 'nano who.sh     # 또는 vi who.sh\nbash who.sh     # 이름을 입력하고 Enter', hint: 'bash 파일이름', exp: '<code>bash who.sh</code> 는 bash 가 파일을 <b>읽어서</b> 처리하므로 실행 권한이 없어도 된다. <code>./who.sh</code> 는 실행 권한이 필요하다.' },
];

const SHP_CSS = `
.shp-wrap { --shp-bg: #300A24; }
.shp-wrap.black { --shp-bg: #171421; }
.shp-top { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.shp-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
.shp-chip { border: 1px solid var(--line); background: var(--card); color: var(--sub); border-radius: 999px; padding: 5px 11px; font-size: 12.5px; cursor: pointer; font-family: var(--sans); }
.shp-chip.on { background: var(--band); color: var(--band-ink); border-color: var(--band); }
.shp-chip .n { opacity: .6; margin-left: 4px; }
.shp-grid { display: grid; grid-template-columns: minmax(300px, 420px) minmax(0, 1fr); gap: 16px; align-items: start; }
@media (max-width: 900px) { .shp-grid { grid-template-columns: minmax(0, 1fr); } }
.shp-meta { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; font-size: 12px; color: var(--sub); margin-bottom: 8px; }
.shp-tag { background: var(--wait-bg); color: var(--wait-ink); border-radius: 6px; padding: 2px 7px; font-size: 11.5px; }
.shp-tag.sudo { background: #FDE9E1; color: #B7410E; } .shp-tag.kind { background: var(--sage-bg); color: var(--ok-ink); } .shp-tag.noexec { background: #EEE8F5; color: #5B3F86; }
.shp-q { font-size: 15.5px; line-height: 1.6; margin: 4px 0 12px; color: var(--ink); }
.shp-q code, .shp-state code, .shp-exp code, .shp-res code, .shp-ref code { font-family: 'Ubuntu Mono', var(--mono); font-size: 0.95em; background: rgba(0,0,0,.05); padding: 0 4px; border-radius: 4px; }
.shp-state { background: var(--bg); border-radius: 10px; padding: 9px 11px; font-size: 12.5px; color: var(--sub); margin-bottom: 12px; line-height: 1.6; }
.shp-help { font-size: 12px; color: var(--faint); margin: 6px 2px 0; line-height: 1.5; }
.shp-hint { margin-top: 10px; background: #FFF8DC; color: #6B5A10; border-radius: 10px; padding: 9px 11px; font-size: 13px; }
.shp-res { margin-top: 12px; border-radius: 12px; padding: 12px 13px; font-size: 13.5px; line-height: 1.65; }
.shp-res.good { background: var(--ok-bg); color: var(--ok-ink); } .shp-res.bad { background: var(--bad-bg); color: var(--bad-tag); } .shp-res.wait { background: var(--wait-bg); color: var(--wait-ink); }
.shp-res h4 { margin: 0 0 4px; font-size: 14.5px; }
.shp-res .chk { font-family: 'Ubuntu Mono', var(--mono); font-size: 13px; background: rgba(255,255,255,.55); border-radius: 6px; padding: 5px 8px; margin: 6px 0; color: var(--ink); white-space: pre-wrap; word-break: break-all; }
.shp-exp { color: var(--ink); margin-top: 6px; }
.shp-term { border-radius: 12px; overflow: hidden; box-shadow: 0 8px 30px rgba(0,0,0,.22), 0 0 0 1px rgba(0,0,0,.35); background: var(--shp-bg); }
.shp-bar { height: 40px; background: #2B2B2B; display: flex; align-items: center; padding: 0 8px; position: relative; user-select: none; }
.shp-bar .ttl { position: absolute; left: 60px; right: 60px; text-align: center; color: #F2F2F2; font: 500 14px 'Ubuntu', var(--sans); pointer-events: none; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.shp-bar .ib { width: 30px; height: 28px; border-radius: 7px; color: #ddd; display: grid; place-items: center; font-size: 14px; }
.shp-bar .r { margin-left: auto; display: flex; gap: 10px; padding-right: 4px; }
.shp-bar .wb { width: 20px; height: 20px; border-radius: 50%; background: #424242; color: #eee; display: grid; place-items: center; font-size: 10px; }
.shp-bar .wb.x { background: #E95420; color: #fff; }
@media (max-width: 600px) { .shp-bar .ib { display: none; } .shp-bar .ttl { left: 12px; right: 96px; text-align: left; } }
.shp-screen { height: 440px; padding: 6px 4px 6px 10px; position: relative; }
@media (max-width: 900px) { .shp-screen { height: 340px; } }
.shp-screen .xterm-viewport { background: transparent !important; }
.shp-screen .xterm-viewport::-webkit-scrollbar { width: 10px; } .shp-screen .xterm-viewport::-webkit-scrollbar-thumb { background: rgba(255,255,255,.25); border-radius: 5px; }
.shp-over { position: absolute; inset: 0; display: grid; place-items: center; text-align: center; color: #eee; font: 14px/1.7 var(--sans); background: rgba(20,4,15,.82); padding: 20px; z-index: 5; }
.shp-over b { color: #fff; font-size: 15px; } .shp-over .pr-btn { margin-top: 10px; }
.shp-keys { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 8px; }
.shp-keys button { font: 12px 'Ubuntu Mono', var(--mono); border: 1px solid var(--line); background: var(--card); border-radius: 7px; padding: 5px 9px; cursor: pointer; color: var(--ink); }
.shp-status { display: flex; flex-wrap: wrap; gap: 6px 14px; align-items: center; font-size: 12px; color: var(--sub); margin: 8px 2px 0; }
.shp-status .dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: var(--off); margin-right: 5px; vertical-align: 1px; }
.shp-status .dot.on { background: #3E8A60; } .shp-status .dot.wait { background: #D9A400; }
.shp-status a { color: var(--sub); cursor: pointer; text-decoration: underline; }
.shp-ref { width: 100%; border-collapse: collapse; }
.shp-ref td { padding: 6px 8px; border-bottom: 1px solid var(--line); vertical-align: top; font-size: 13px; }
.shp-ref td:first-child { font-family: 'Ubuntu Mono', var(--mono); font-size: 14px; }
.shp-grid { grid-template-columns: minmax(340px, 1fr) minmax(0, 1fr); }
@media (max-width: 900px) { .shp-grid { grid-template-columns: minmax(0, 1fr); } }
.shp-ref td:last-child { color: var(--sub); font-size: 12px; } .shp-ref td { word-break: break-word; }
.shp-nums { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 12px; }
.shp-nums button { min-width: 30px; height: 28px; border: 1px solid var(--line); background: var(--card); color: var(--sub); border-radius: 7px; font: 12px var(--mono); cursor: pointer; padding: 0 5px; }
.shp-nums button.ok { background: var(--ok-bg); color: var(--ok-ink); } .shp-nums button.on { background: var(--band); color: var(--band-ink); border-color: var(--band); }
.shp-file { display: flex; justify-content: space-between; gap: 8px; align-items: center; background: #3A3640; color: #D8D4DE; font: 13px 'Ubuntu Mono', var(--mono); border-radius: 10px 10px 0 0; padding: 7px 12px; }
.shp-file a { color: #C9BFD6; cursor: pointer; text-decoration: underline; font-family: var(--sans); font-size: 12px; white-space: nowrap; }
.shp-file input { font: 14px 'Ubuntu Mono', var(--mono); background: rgba(255,255,255,.1); color: #fff; border: 0; border-radius: 5px; padding: 3px 7px; width: 16ch; min-width: 0; }
.shp-code, .shp-ed pre, .shp-ed textarea { font-family: 'Ubuntu Mono', 'D2Coding', var(--mono), monospace; font-size: 16px; line-height: 1.55; tab-size: 4; letter-spacing: 0; }
.shp-code { margin: 0; background: #26232B; color: #EEE; padding: 12px 14px; border-radius: 0 0 10px 10px; overflow-x: auto; white-space: pre; }
.shp-code.solo { border-radius: 10px; }
.shp-code .c, .shp-ed .c { color: #9A93A6; } .shp-code .s, .shp-ed .s { color: #A5D6A7; } .shp-code .v, .shp-ed .v { color: #FFCC80; } .shp-code .k, .shp-ed .k { color: #90CAF9; font-weight: 700; } .shp-code .t, .shp-ed .t { color: #F48FB1; font-weight: 700; }
.shp-code input { font: inherit; background: rgba(252,233,79,.13); color: #FCE94F; border: 0; border-bottom: 2px dashed #FCE94F; outline: none; padding: 0 4px; margin: 0 1px; width: 5ch; max-width: 60vw; border-radius: 3px 3px 0 0; height: 1.45em; }
.shp-code input:focus { background: rgba(252,233,79,.28); } .shp-code input.ok { color: #8AE234; border-bottom: 2px solid #8AE234; } .shp-code input.ng { color: #FF8A80; border-bottom: 2px solid #EF2929; }
.shp-ed { position: relative; background: #26232B; border-radius: 0 0 10px 10px; overflow: hidden; }
.shp-ed pre, .shp-ed textarea { margin: 0; border: 0; padding: 12px 14px; white-space: pre; overflow-wrap: normal; word-break: normal; box-sizing: border-box; width: 100%; }
.shp-ed pre { position: absolute; inset: 0; overflow: hidden; color: #EEE; pointer-events: none; }
.shp-ed textarea { position: relative; display: block; background: transparent; color: transparent; caret-color: #fff; resize: none; outline: none; overflow: auto hidden; }
.shp-ed textarea::selection { background: rgba(144,202,249,.35); color: transparent; }
.shp-ed:focus-within { box-shadow: inset 0 0 0 2px #7C6A93; }
.shp-ans { width: 100%; box-sizing: border-box; font: 16px/1.5 'Ubuntu Mono', var(--mono); border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; margin-top: 10px; background: var(--bg); color: var(--ink); resize: vertical; white-space: pre; }
.shp-spec { margin: 0 0 12px; padding-left: 20px; font-size: 14px; line-height: 1.65; } .shp-spec code, .shp-steps code { font-family: 'Ubuntu Mono', var(--mono); background: rgba(0,0,0,.05); padding: 0 4px; border-radius: 4px; }
.shp-sample { font: 13.5px/1.5 'Ubuntu Mono', var(--mono); background: var(--bg); border-radius: 10px; padding: 9px 12px; margin: 0 0 12px; white-space: pre-wrap; color: var(--ink); }
.shp-cmp { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 8px 0; } .shp-cmp > div { min-width: 0; } .shp-cmp b { font-size: 12px; }
.shp-cmp pre, .shp-res pre.o { margin: 3px 0 0; font: 13.5px/1.45 'Ubuntu Mono', var(--mono); background: rgba(255,255,255,.6); color: var(--ink); border-radius: 7px; padding: 7px 9px; white-space: pre-wrap; word-break: break-all; max-height: 220px; overflow: auto; }
.shp-steps { list-style: none; margin: 12px 0 0; padding: 0; font-size: 14px; line-height: 1.6; } .shp-steps li { padding: 7px 10px; border-radius: 8px; background: var(--bg); margin-bottom: 6px; display: flex; gap: 8px; } .shp-steps li.ok { background: var(--ok-bg); color: var(--ok-ink); } .shp-steps li.ng { background: var(--bad-bg); color: var(--bad-tag); }
.shp-wrap .pr-actions { flex-wrap: wrap; }
`;
const SHP_REASON = {
  runner: ['실행 서버가 꺼져 있습니다', '빈칸 · 결과 맞히기는 저장된 정답으로 채점하고, 나머지는 모범 답안을 볼 수 있습니다. 서버가 켜지면 저절로 연결됩니다.'],
  full: ['지금 자리가 다 찼습니다', '동시에 쓸 수 있는 인원이 꽉 찼어요. 잠시 뒤 다시 연결합니다.'],
  idle: ['10분 동안 터미널을 쓰지 않아 환경을 정리했습니다', '편집기에 쓴 코드는 이 브라우저에 남아 있습니다.'],
  life: ['30분이 지나 환경을 정리했습니다', '새 환경으로 다시 연결합니다. 편집기에 쓴 코드는 남아 있습니다.'],
  'other-tab': ['다른 창에서 터미널을 열었습니다', '한 사람이 터미널 하나만 쓸 수 있어 이 창의 연결은 끊겼어요.'],
  error: ['우분투 환경이 멈췄습니다', '메모리(256MB) · 프로세스(128개) 한도를 넘었거나 컨테이너를 띄우지 못했어요. 새 환경으로 다시 연결합니다.'],
};
const SHP_TABS = [['fill', '빈칸 채우기'], ['pred', '실행 결과 맞히기'], ['fix', '오류 고치기'], ['write', '직접 작성'], ['step', '작성 절차'], ['free', '자유 터미널']];
const SHP_REF = [
  ['#!/bin/bash · chmod 755 · ./f.sh · bash f.sh', '구조 · 실행 (p.3~4)'], ['a="값" · $a · b=$a', '변수, = 양쪽 공백 없음 (p.5)'], ['read v · echo -n "문구"', '입력 · 개행 없는 출력 (p.6)'],
  ['c=`expr $a + $b` · - \\* / %', '정수 연산 (p.8)'], ['echo "scale=3; 10/4" | bc · bc -l', '실수 연산 (p.9)'], ['if [ 조건 ]; then … elif … else … fi', '조건문 (p.10~11)'],
  ['-gt -ge -eq -lt -le -ne · -z -n · -f', '비교 연산자 (p.10 · 17)'], ['for n in 1 2 3; do … done', '{1..5} · {1..10..2} · ((i=0; i<5; i++)) (p.12)'], ['while [ 조건 ]; do … done', '참인 동안 (p.13)'], ['until [ 조건 ]; do … done', '거짓인 동안 (p.14)'],
  ['case $v in a) … ;; *) … ;; esac', '패턴 검색 (p.15)'], ['select v in a b; do … break … done', '번호 메뉴 (p.16)'], ['bash -x f.sh · set -x · set +x', '디버깅 (p.17)'], ['function f() { … $1 … } · f 10 · $?', '함수 (p.18)'],
];
const SHP_STORE = 'shp-code-v1';   // 편집기 코드 보관 (이 브라우저)
const SHP_MAX_CODE = 4000;         // 바이트. 서버의 검사 스크립트 한도(8KB) 안에 들도록

let SHP = null;   // 화면 상태 (mount 마다 새로)

function shpQuestions() { return SHP_Q.filter(q => q.tab === SHP.tab && (SHP.topic === 'all' || q.t === SHP.topic)); }
function shpCur() { return SHP.tab === 'free' ? null : SHP.list[SHP.i] || null; }

// ── 코드 표시 · 보관 ──
/** bash 문법 색 (화면용, 대강) — 반드시 escHtml 을 거친 글자만 내보낸다 */
function shpHl(src) {
  const re = /(^#!.*$)|((?:^|[ \t])#.*$)|("(?:[^"\\]|\\[\s\S])*"?)|('[^']*'?)|(\$\{[^}]*\}|\$\w+|\$[?#@*])|\b(if|then|elif|else|fi|for|in|do|done|while|until|case|esac|select|function|return|break)\b|(`)/gm;
  let out = '', p = 0, m;
  while ((m = re.exec(src))) {
    out += escHtml(src.slice(p, m.index));
    const c = m[1] || m[2] ? 'c' : m[3] || m[4] ? 's' : m[5] ? 'v' : m[6] ? 'k' : 't';
    out += c === 's' && m[3] ? `<span class="s">${escHtml(m[0]).replace(/\$\{[^}]*\}|\$\w+|\$[?#@*]/g, '<span class="v">$&</span>')}</span>` : `<span class="${c}">${escHtml(m[0])}</span>`;
    p = m.index + m[0].length;
  }
  return out + escHtml(src.slice(p));
}
function shpStoreRead() { try { return JSON.parse(localStorage.getItem(SHP_STORE) || '{}') || {}; } catch (e) { return {}; } }
function shpStoreSet(id, code) { SHP.codes[id] = code; try { const o = shpStoreRead(); if (code == null) delete o[id]; else o[id] = code; localStorage.setItem(SHP_STORE, JSON.stringify(o)); } catch (e) { /* 저장 공간 없음 · 막힘: 이번 화면에서만 유지 */ } }
function shpStarter(q) { return q.tab === 'fix' ? q.code : '#!/bin/bash\n'; }
function shpCode(q) { const c = SHP.codes[q.id]; return typeof c === 'string' ? c : shpStarter(q); }

// ── 채점 스크립트 만들기 · 결과 비교 (확인 도구 check-scripts.mjs 도 이 함수들을 쓴다) ──
function shpB64(s) { const u = new TextEncoder().encode(s); let b = ''; for (const c of u) b += String.fromCharCode(c); return btoa(b); }
function shpSq(s) { return "'" + String(s).replace(/'/g, "'\\''") + "'"; }
function shpFixCode(code) { return code.replace(/\r\n?/g, '\n').replace(/\n*$/, '\n'); }
function shpTooLong(code) { return new TextEncoder().encode(code).length > SHP_MAX_CODE; }
/** 경우마다 새 폴더에서 돌리고 "\n<표시>B i" … "\n<표시>E i 종료코드" 사이에 출력을 낸다 */
function shpCheckScript(q, code, mark) {
  const sec = Math.max(2, Math.floor(8 / q.cases.length));
  let s = `B=${shpSq(shpB64(shpFixCode(code)))}\n`;
  q.cases.forEach((c, i) => {
    s += `d=$(mktemp -d); cd "$d"\n`;
    if (q.setup) s += `{ ${q.setup}\n} >/dev/null 2>&1\n`;
    if (c.pre) s += `{ ${c.pre}\n} >/dev/null 2>&1\n`;
    s += `printf %s "$B" | base64 -d > ${q.file}; chmod +x ${q.file}; printf '\\n${mark}B ${i}\\n'\n`;
    s += `printf %s ${shpSq(c.in || '')} | timeout -k 1 ${sec} ./${q.file}${c.args ? ' ' + c.args : ''} 2>&1 | head -c 1500; r=\${PIPESTATUS[1]}\n`;
    if (c.post) s += `echo; ${c.post}\n`;
    s += `printf '\\n${mark}E ${i} %s\\n' "$r"\n`;
  });
  return s + 'exit 0\n';
}
function shpParse(out, mark, n) {
  const r = [];
  for (let i = 0; i < n; i++) {
    const m = new RegExp(`\\n${mark}B ${i}\\n([\\s\\S]*?)\\n${mark}E ${i} (\\d+)`).exec('\n' + out);
    r.push(m ? { out: m[1], code: +m[2] } : { out: '', code: 124 });
  }
  return r;
}
/** 줄 끝 · 이어진 공백 차이와 앞뒤 빈 줄은 무시하고, 줄바꿈은 구분한다 */
function shpNorm(s) { return String(s).replace(/\r/g, '').split('\n').map(l => l.replace(/[ \t]+/g, ' ').trim()).join('\n').replace(/^\n+|\n+$/g, ''); }
function shpCaseOk(c, r) {
  if (r.code === 124 || r.code === 137 || r.code === 141) return false;
  if (c.out != null) return shpNorm(r.out) === shpNorm(c.out);
  const flat = r.out.replace(/\s+/g, ' ');
  let p = 0;
  for (const w of c.want) {                       // 차례로 들어 있는지. 숫자로 끝나면 뒤에 숫자가 더 붙지 않아야 한다(3 ≠ 30)
    let k = flat.indexOf(w, p);
    while (k >= 0 && ((/\d$/.test(w) && /\d/.test(flat[k + w.length] || '')) || (/^\d/.test(w) && /\d/.test(flat[k - 1] || '')))) k = flat.indexOf(w, k + 1);
    if (k < 0) return false;
    p = k + w.length;
  }
  return !(c.no || []).some(w => flat.includes(w));
}
function shpCaseName(c) {
  const a = [];
  if (c.args) a.push('인자 ' + c.args);
  if (c.in) a.push('입력 ' + c.in.split('\n').slice(0, -1).map(x => x === '' ? '(빈 줄)' : x).join(' ⏎ ') + ' ⏎');
  return a.join(' · ') || '입력 없음';
}
function shpFillCode(q, vals) { const p = q.code.split('___'); return p.map((x, i) => x + (i < p.length - 1 ? vals[i] : '')).join(''); }
function shpFillTextOk(q, vals) { const n = v => v.map(x => String(x).trim().replace(/\s+/g, ' ')).join('\u0001'); return [q.ans, ...q.alt].some(a => n(a) === n(vals)); }
function shpStepScript(q, mark) { return 'cd ~\n' + q.steps.map(([, t], i) => `( ${t} ) >/dev/null 2>&1 && echo "${mark}${i} ok" || echo "${mark}${i} no"`).join('\n') + '\nexit 0\n'; }

// ── 실행 · 채점 ──
function shpMark() { return '@' + Math.random().toString(36).slice(2, 10) + '@'; }
/** 코드를 컨테이너 홈에 저장하고 터미널에서 실행한다 */
async function shpExec(file, code, args) {
  if (SHP.conn !== 'on' || SHP.busy) return false;
  if (shpTooLong(code)) { shpSay('코드가 너무 깁니다 (4,000바이트까지).'); return false; }
  const m = shpMark(), at = SHP.freshId;
  const r = await shpCheck(`cd ~ && printf %s '${shpB64(shpFixCode(code))}' | base64 -d > ${file} && chmod +x ${file} || exit 1\nt=$(pgrep -o -u oss -x bash); echo "${m} $(pgrep -P $t | wc -l) $(readlink /proc/$t/cwd)"`);
  if (!SHP || at !== SHP.freshId) return false;
  if (r.code !== 0) { shpSay('파일을 저장하지 못했습니다' + (r.err ? ` (${r.err})` : '') + '. "환경 초기화" 뒤 다시 해 보세요.'); return false; }
  const x = new RegExp(m + ' (\\d+) (.*)').exec(r.out);
  if (x && +x[1] > 0) { shpSend({ t: 'in', d: '\x03' }); await new Promise(f => setTimeout(f, 350)); if (!SHP) return false; }   // 돌고 있던 프로그램(입력 대기 · 무한 반복)을 멈춘다
  shpPredDrop();
  shpSend({ t: 'in', d: '\x15' + (x && x[2] !== '/home/oss' ? 'cd ~; ' : '') + './' + file + (args ? ' ' + args : '') + '\r' });
  if (SHP.term) { SHP.term.focus(); if (window.innerWidth <= 900) SHP.root.querySelector('.shp-term').scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  return true;
}
function shpSay(t) { const el = SHP && SHP.root.querySelector('#shp-say'); if (el) el.textContent = t || ''; }
function shpVals(q) { const v = SHP.drafts[q.id] || []; return q.ans.map((_, i) => v[i] || ''); }
function shpNowCode(q) { return q.tab === 'fill' ? shpFillCode(q, shpVals(q)) : q.tab === 'pred' ? q.code : shpCode(q); }
async function shpRun() {
  const q = shpCur(); shpSay('');
  if (!q) {
    const f = (SHP.root.querySelector('#shp-fname').value || '').trim();
    if (!/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,40}$/.test(f)) { shpSay('파일 이름은 영문 · 숫자 · _ · . · - 만 쓸 수 있습니다.'); return; }
    await shpExec(f, shpCode(SHP_FREE)); return;
  }
  await shpExec(q.file, shpNowCode(q), q.args || (q.tab === 'pred' && q.cases[0].args) || '');
}
async function shpGrade() {
  const q = shpCur(); if (!q || SHP.grading || SHP.busy) return;
  shpSay('');
  if (q.tab === 'fill' && shpVals(q).some(v => !v.trim())) { const e = [...SHP.root.querySelectorAll('.shp-code input')].find(x => !x.value.trim()); if (e) e.focus(); shpSay('빈칸을 모두 채우세요.'); return; }
  if (q.tab === 'pred') {
    const typed = SHP.drafts[q.id] || '';
    if (!typed.trim()) { shpSay('예상한 출력을 먼저 쓰세요.'); return; }
    shpDone(q, { ok: shpNorm(typed) === shpNorm(q.cases[0].out), typed });
    if (SHP.conn === 'on') shpRun();
    return;
  }
  if (SHP.conn !== 'on') {
    if (q.tab === 'fill') shpDone(q, { ok: shpFillTextOk(q, shpVals(q)), how: 'text' });
    return;
  }
  const code = q.tab === 'step' ? '' : shpNowCode(q);
  if (shpTooLong(code)) { shpSay('코드가 너무 깁니다 (4,000바이트까지).'); return; }
  const mark = shpMark();
  SHP.grading = true; SHP.done = { wait: true }; shpRenderResult(); shpSync();
  const r = await shpCheck(q.tab === 'step' ? shpStepScript(q, mark) : shpCheckScript(q, code, mark));
  if (!SHP) return;
  SHP.grading = false;
  if (shpCur() !== q) { shpSync(); return; }
  if (r.err) {
    if (q.tab === 'fill') shpDone(q, { ok: shpFillTextOk(q, shpVals(q)), how: 'text', err: r.err });
    else { SHP.done = null; shpRenderResult(); shpSync(); shpSay(`채점하지 못했습니다 (${r.err}). 잠시 뒤 다시 눌러 주세요.`); }
    return;
  }
  if (q.tab === 'step') { const st = q.steps.map((_, i) => r.out.includes(`${mark}${i} ok`)); shpDone(q, { ok: st.every(Boolean), st }); return; }
  const res = shpParse(r.out, mark, q.cases.length), oks = res.map((x, i) => shpCaseOk(q.cases[i], x));
  const need = q.need && !new RegExp(q.need[0]).test(code) ? q.need[1] : null;
  shpDone(q, { ok: oks.every(Boolean) && !need, res, oks, need });
}
function shpDone(q, d) {
  SHP.done = d; if (d.ok) SHP.solved.add(q.id);
  shpRenderResult(); shpRenderNums(); shpSync();
  const el = SHP.root.querySelector('#shp-res'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function shpReveal() { const q = shpCur(); if (!q) return; SHP.done = { reveal: true }; shpRenderResult(); shpSync(); }
function shpHint() { SHP.hint = !SHP.hint; const q = shpCur(), el = SHP.root.querySelector('#shp-hint'); if (el && q) el.innerHTML = SHP.hint ? `<div class="shp-hint">💡 ${escHtml(q.hint)}</div>` : ''; }
function shpGo(i) { if (!SHP.list.length) return; SHP.i = (i + SHP.list.length) % SHP.list.length; SHP.at[SHP.tab] = SHP.i; shpLoad(); }
function shpNext() { shpGo(SHP.i + 1); }
function shpPrev() { shpGo(SHP.i - 1); }
function shpTopic(k) { SHP.topic = k; SHP.list = shpQuestions(); SHP.i = 0; shpRenderChips(); shpLoad(); }
function shpSetTab(v) {
  const free = v === 'free';
  SHP.tab = v; SHP.topic = 'all'; SHP.list = free ? [] : shpQuestions(); SHP.i = Math.min(SHP.at[v] || 0, Math.max(0, SHP.list.length - 1));
  SHP.root.querySelectorAll('#shp-tabs button').forEach(x => x.classList.toggle('active', x.dataset.v === v));
  shpRenderChips();
  if (free) { SHP.done = null; shpRenderNums(); shpRenderLeft(); } else shpLoad();     // 자유 터미널은 쓰던 환경을 그대로 이어 쓴다
}
function shpFresh(setup) { SHP.freshId++; SHP.busy = true; shpSend({ t: 'fresh', id: SHP.freshId, setup }); }
function shpReset() { if (!SHP || SHP.conn !== 'on' || SHP.busy) return; shpFresh((shpCur() || {}).setup || ''); shpSync(); }
function shpLoad() {
  SHP.done = null; SHP.hint = false;
  const q = shpCur();
  if (q && SHP.conn === 'on') { SHP.loadedQ = q.id; shpFresh(q.setup || ''); }
  shpRenderNums(); shpRenderLeft();
}

// ── 터미널 연결 (1_리눅스_명령.js 와 같은 방식) ──
let shpXtermP = null;
function shpLoadXterm() {
  if (window.Terminal && window.FitAddon) return Promise.resolve();
  if (shpXtermP) return shpXtermP;
  const add = (tag, attrs) => new Promise((res, rej) => { const el = document.createElement(tag); Object.assign(el, attrs); el.onload = res; el.onerror = () => rej(new Error(attrs.src || attrs.href)); document.head.appendChild(el); });
  shpXtermP = Promise.all([
    add('link', { rel: 'stylesheet', href: '/vendor/xterm/xterm.css' }),
    add('link', { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Ubuntu+Mono:wght@400;700&family=Ubuntu:wght@500&display=swap' }).catch(() => {}),
    add('script', { src: '/vendor/xterm/xterm.js' }).then(() => add('script', { src: '/vendor/xterm/addon-fit.js' })),
  ]).then(() => (document.fonts ? Promise.all([document.fonts.load('16px "Ubuntu Mono"'), document.fonts.load('bold 16px "Ubuntu Mono"')]).catch(() => {}) : null));
  return shpXtermP;
}

function shpMount(root) {
  if (SHP) shpTeardown();
  if (!document.getElementById('shp-style')) { const st = document.createElement('style'); st.id = 'shp-style'; st.textContent = SHP_CSS; document.head.appendChild(st); }
  SHP = { root, tab: 'fill', topic: 'all', i: 0, at: {}, list: [], done: null, hint: false, grading: false, solved: new Set(), drafts: {}, codes: shpStoreRead(), black: false,
    ws: null, conn: 'off', reason: null, term: null, fit: null, left: 0, leftAt: 0, editAt: 0, freshId: 0, checkId: 0, pending: new Map(), loadedQ: null, timers: [], retry: null, busy: false };
  SHP.list = shpQuestions();
  root.innerHTML = `<div class="shp-wrap" id="shp-wrap">
    <div class="shp-top">
      <div class="pr-seg" id="shp-tabs">${SHP_TABS.map(([v, n]) => `<button data-v="${v}" class="${v === 'fill' ? 'active' : ''}">${n}</button>`).join('')}</div>
      <div class="pr-seg" id="shp-theme"><button data-t="p" class="active">우분투 보라</button><button data-t="b">검정</button></div>
    </div>
    <div class="shp-chips" id="shp-chips"></div>
    <div class="shp-nums" id="shp-nums"></div>
    <div class="shp-grid">
      <div id="shp-left"></div>
      <div>
        <div class="shp-term">
          <div class="shp-bar"><span class="ib">⊞</span><div class="ttl" id="shp-ttl">oss@Ubuntu: ~</div><div class="r"><span class="ib">⌕</span><span class="ib">☰</span><span class="wb">–</span><span class="wb">□</span><span class="wb x">✕</span></div></div>
          <div class="shp-screen" id="shp-screen"><div class="shp-over" id="shp-over"><div><b>터미널 준비 중…</b></div></div></div>
        </div>
        <div class="shp-keys" id="shp-keys">${[['Tab', '\t'], ['Ctrl+C', '\x03'], ['Ctrl+D', '\x04'], ['Ctrl+Z', '\x1a'], ['Esc', '\x1b'], ['↑', '\x1b[A'], ['↓', '\x1b[B'], ['q', 'q']].map(([n, s]) => `<button data-k="${encodeURIComponent(s)}">${n}</button>`).join('')}</div>
        <div class="shp-status" id="shp-status"></div>
      </div>
    </div></div>`;
  root.querySelector('#shp-left').addEventListener('input', () => { SHP.editAt = Date.now(); if (SHP.conn === 'off' && SHP.reason === 'idle') shpReconnect(); });
  root.querySelector('#shp-tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) shpSetTab(b.dataset.v); });
  root.querySelector('#shp-theme').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    SHP.black = b.dataset.t === 'b';
    root.querySelector('#shp-wrap').classList.toggle('black', SHP.black);
    root.querySelectorAll('#shp-theme button').forEach(x => x.classList.toggle('active', x === b));
    if (SHP.term) SHP.term.options.theme = shpTheme();
  });
  root.querySelector('#shp-keys').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; shpSend({ t: 'in', d: decodeURIComponent(b.dataset.k) }); if (SHP.term) SHP.term.focus(); });
  shpRenderChips(); shpRenderNums(); shpRenderLeft(); shpRenderStatus();
  // 화면에서 빠지면(다른 연습 · 페이지로 이동) 연결을 닫는다 — 실행기 쪽 컨테이너는 5분 유예
  SHP.timers.push(setInterval(() => { if (SHP && !SHP.root.isConnected) shpTeardown(); else if (SHP && SHP.conn === 'on') shpRenderStatus(); }, 1000));
  shpLoadXterm().then(() => { if (SHP && SHP.root === root) { shpInitTerm(); shpConnect(); } })
    .catch(() => { shpOver('<b>터미널 화면을 불러오지 못했습니다</b><br>빈칸 · 결과 맞히기는 저장된 정답으로 채점합니다.'); SHP.conn = 'off'; SHP.reason = 'runner'; shpRenderStatus(); shpSync(); });
}

function shpTeardown() {
  if (!SHP) return;
  SHP.timers.forEach(clearInterval); clearTimeout(SHP.retry); clearTimeout(SHP.predT);
  if (SHP.ws) { try { SHP.ws.onclose = null; SHP.ws.close(); } catch (e) { /* 무시 */ } }
  if (SHP.term) { try { SHP.term.dispose(); } catch (e) { /* 무시 */ } }
  if (SHP.ro) SHP.ro.disconnect();
  SHP = null;
}

function shpTheme() {
  return { background: SHP && SHP.black ? '#171421' : '#300A24', foreground: '#FFFFFF', cursor: '#FFFFFF', cursorAccent: '#300A24', selectionBackground: 'rgba(255,255,255,.3)',
    black: '#2E3436', red: '#CC0000', green: '#4E9A06', yellow: '#C4A000', blue: '#3465A4', magenta: '#75507B', cyan: '#06989A', white: '#D3D7CF',
    brightBlack: '#555753', brightRed: '#EF2929', brightGreen: '#8AE234', brightYellow: '#FCE94F', brightBlue: '#729FCF', brightMagenta: '#AD7FA8', brightCyan: '#34E2E2', brightWhite: '#EEEEEC' };
}
function shpInitTerm() {
  const el = SHP.root.querySelector('#shp-screen');
  const term = new window.Terminal({ fontFamily: '"Ubuntu Mono", "D2Coding", "Noto Sans Mono CJK KR", monospace', fontSize: window.innerWidth < 600 ? 14 : 16, lineHeight: 1.05,
    cursorBlink: true, scrollback: 3000, theme: shpTheme(), allowProposedApi: false, convertEol: false, drawBoldTextInBrightColors: true });
  const fit = new window.FitAddon.FitAddon();
  term.loadAddon(fit);
  term.open(el);
  SHP.term = term; SHP.fit = fit;
  try { fit.fit(); } catch (e) { /* 무시 */ }
  term.onData(d => { if (shpSend({ t: 'in', d })) shpPredict(d); });
  term.onTitleChange(t => { const x = SHP && SHP.root.querySelector('#shp-ttl'); if (x && t) x.textContent = t; });
  term.onResize(({ cols, rows }) => shpSend({ t: 'resize', cols, rows }));
  if (window.ResizeObserver) { SHP.ro = new ResizeObserver(() => { try { fit.fit(); } catch (e) { /* 무시 */ } }); SHP.ro.observe(el); }
}

function shpOver(html) {
  const el = SHP && SHP.root.querySelector('#shp-over'); if (!el) return;
  if (html == null) { el.style.display = 'none'; return; }
  el.style.display = ''; el.innerHTML = `<div>${html}</div>`;
}

// ── 연결 ──
function shpSend(m) { if (SHP && SHP.ws && SHP.ws.readyState === 1 && SHP.conn === 'on') { SHP.ws.send(JSON.stringify(m)); return true; } return false; }
async function shpConnect() {
  if (!SHP || (SHP.ws && SHP.ws.readyState <= 1)) return;
  clearTimeout(SHP.retry);
  SHP.conn = 'wait'; shpRenderStatus();
  shpOver('<b>우분투에 연결하는 중…</b>');
  // 실행 서버가 꺼져 있으면 웹소켓을 열지 않고 10초 뒤 다시 본다
  let st = null;
  try { const r = await fetch('/api/shell/status', { credentials: 'same-origin' }); st = r.ok ? await r.json() : null; } catch (e) { st = null; }
  if (!SHP || (SHP.ws && SHP.ws.readyState <= 1)) return;
  if (!st || !st.enabled || !st.online) {
    SHP.conn = 'off'; SHP.reason = 'runner'; shpRenderStatus(); shpSync();
    shpOver(`<b>${SHP_REASON.runner[0]}</b><br>${SHP_REASON.runner[1]}`);
    SHP.retry = setTimeout(shpConnect, 10000);
    return;
  }
  const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/shell/term');
  SHP.ws = ws;
  ws.onopen = () => {
    const q = shpCur();
    ws.send(JSON.stringify({ t: 'open', cols: SHP.term.cols, rows: SHP.term.rows, setup: (q && q.setup) || '' }));
    SHP.conn = 'open';
  };
  ws.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; } shpOnMsg(m); };
  ws.onclose = () => {
    if (!SHP || SHP.ws !== ws) return;
    SHP.ws = null;
    const r = SHP.reason;
    SHP.conn = 'off'; SHP.busy = false; shpRenderStatus(); shpSync();
    for (const [, f] of SHP.pending) f({ code: -1, out: '', err: '연결 끊김' });
    SHP.pending.clear();
    if (r === 'idle' && Date.now() - SHP.editAt < 120000) { shpReconnect(); return; }     // 터미널은 안 썼지만 왼쪽에서 쓰는 중
    if (r === 'other-tab' || r === 'idle') { shpOver(`<b>${SHP_REASON[r][0]}</b><br>${SHP_REASON[r][1]}<br><button class="pr-btn indigo" onclick="shpReconnect()">다시 연결</button>`); return; }
    const [h, s] = SHP_REASON[r] || ['연결이 끊겼습니다', '다시 연결합니다.'];
    shpOver(`<b>${h}</b><br>${s}`);
    SHP.retry = setTimeout(shpConnect, r === 'runner' || r === 'full' ? 10000 : 1500);
  };
}
function shpReconnect() { if (!SHP) return; SHP.reason = null; SHP.loadedQ = null; shpConnect(); }

function shpOnMsg(m) {
  switch (m.t) {
    case 'ready':
      SHP.conn = 'on'; SHP.reason = null; SHP.left = m.left || 0; SHP.leftAt = Date.now();
      shpOver(null);
      if (!m.resumed) { shpClear(); SHP.loadedQ = (shpCur() || SHP_FREE).id; shpAfterFresh(); }
      else if (shpCur() && SHP.loadedQ !== shpCur().id) { const q = shpCur(); SHP.loadedQ = q.id; shpFresh(q.setup || ''); }     // 다른 연습 · 새로고침 뒤 다시 붙음 → 지금 문제로 새 환경
      shpRenderStatus(); shpSync();
      break;
    case 'out': {
      const bin = atob(m.d), u8 = new Uint8Array(bin.length);
      for (let k = 0; k < bin.length; k++) u8[k] = bin.charCodeAt(k);
      SHP.term.write(shpPredMatch(u8));
      break;
    }
    case 'freshed': {
      if (m.id !== SHP.freshId) break;
      shpClear();
      if (!m.ok) SHP.term.write(`\x1b[31m# 준비 스크립트 오류: ${String(m.out || '').replace(/\n/g, '\r\n')}\x1b[0m\r\n`);
      shpAfterFresh();
      SHP.busy = false; shpSync();
      break;
    }
    case 'checked': { const f = SHP.pending.get(m.id); if (f) { SHP.pending.delete(m.id); f(m); } break; }
    case 'closed': SHP.reason = m.reason; break;
  }
}
/** 화면 지우기 — term.reset() 은 쓰기 대기열을 건너뛰어 화면 갱신이 꼬일 수 있어 RIS 이스케이프로 순서대로 */
function shpClear() { shpPredDrop(); SHP.term.write('\x1bc'); }

/* ── 입력 글자 미리 보여주기 (mosh 방식) — 시안 ~/.local/share/quiz-tools/mockups/linux-echo-2026-12-11
   친 글자를 서버 답(왕복 약 0.1초)을 기다리지 않고 먼저 그리고, 서버 출력이 그 글자로 시작하면 그만큼 떼고 쓴다.
   - 한 글자 영문 · 숫자 · 기호(0x20~0x7e)만, 일반 화면일 때만(vi · less · man · top 같은 전체 화면은 끔), 줄 끝 두 칸 전까지만
   - 서버 출력이 다르게 오면 미리 그린 칸만큼 되돌려 지우고 서버 출력을 쓴다(줄 가운데 끼워 넣기는 서버가 그 칸을 다시 그림)
   - 1초 남짓 안에 돌아오지 않으면(passwd 같은 숨김 입력) 지운다 */
function shpPredict(d) {
  const t = SHP.term, b = t && t.buffer.active;
  if (!b || SHP.busy || d.length !== 1 || d < ' ' || d > '~' || b.type !== 'normal' || b.cursorX >= t.cols - 2) return;
  t.write(d); SHP.pred = (SHP.pred || '') + d;
  clearTimeout(SHP.predT); SHP.predT = setTimeout(shpPredUndo, 1200);
}
function shpPredUndo() { const n = (SHP && SHP.pred || '').length; if (n) SHP.term.write(`\x1b[${n}D\x1b[${n}X`); shpPredDrop(); }
function shpPredDrop() { if (!SHP) return; SHP.pred = ''; clearTimeout(SHP.predT); }
function shpPredMatch(u8) {
  const p = SHP.pred; if (!p) return u8;
  let i = 0; while (i < p.length && i < u8.length && u8[i] === p.charCodeAt(i)) i++;
  SHP.pred = p.slice(i); u8 = u8.subarray(i);
  if (SHP.pred && u8.length) shpPredUndo(); else if (!SHP.pred) clearTimeout(SHP.predT);
  return u8;
}
/** 새 환경이 준비된 뒤 안내 한 줄 */
function shpAfterFresh() { SHP.term.write(`\x1b[2m# ${shpCur() ? SHP.i + 1 + '번 문제용 ' : ''}새 환경 (홈 디렉터리 ~)\x1b[0m\r\n`); }
function shpCheck(cmd) {
  return new Promise(res => {
    const id = ++SHP.checkId;
    SHP.pending.set(id, res);
    if (!shpSend({ t: 'check', id, cmd })) { SHP.pending.delete(id); res({ code: -1, out: '', err: '연결 안 됨' }); }
    setTimeout(() => { if (SHP && SHP.pending.has(id)) { SHP.pending.delete(id); res({ code: -1, out: '', err: '시간 초과' }); } }, 20000);
  });
}

// ── 화면 ──
const SHP_FREE = { id: '__free', tab: 'free', file: 'free.sh' };
function shpRenderChips() {
  const el = SHP.root.querySelector('#shp-chips'), all = SHP_Q.filter(q => q.tab === SHP.tab);
  el.innerHTML = all.length < 5 ? '' : SHP_TOPICS.map(([k, nm]) => { const n = k === 'all' ? all.length : all.filter(q => q.t === k).length; return n ? `<button class="shp-chip ${SHP.topic === k ? 'on' : ''}" onclick="shpTopic('${k}')">${nm}<span class="n">${n}</span></button>` : ''; }).join('');
}
function shpRenderNums() {
  SHP.root.querySelector('#shp-nums').innerHTML = SHP.list.map((q, i) => `<button class="${SHP.solved.has(q.id) ? 'ok' : ''} ${i === SHP.i ? 'on' : ''}" onclick="shpGo(${i})" aria-label="${i + 1}번 문제${SHP.solved.has(q.id) ? ' (맞힘)' : ''}">${i + 1}${SHP.solved.has(q.id) ? '✓' : ''}</button>`).join('');
}
function shpRenderStatus() {
  const el = SHP && SHP.root.querySelector('#shp-status'); if (!el) return;
  const c = SHP.conn, mm = Math.max(0, SHP.left - (Date.now() - SHP.leftAt));
  const txt = c === 'on' ? '연결됨 · Ubuntu 24.04 LTS · 격리 컨테이너 (네트워크 없음)' : c === 'off' ? (SHP.reason === 'runner' ? '실행 서버 꺼짐' : '연결 끊김') : '연결하는 중';
  el.innerHTML = `<span><span class="dot ${c === 'on' ? 'on' : c === 'off' ? '' : 'wait'}"></span>${txt}</span>` + (c === 'on' ? `<span>남은 시간 <b>${String(Math.floor(mm / 60000)).padStart(2, '0')}:${String(Math.floor(mm / 1000) % 60).padStart(2, '0')}</b></span><a onclick="shpReset()">환경 초기화</a>` : '');
}
/** 연결 · 준비 상태가 바뀔 때 단추와 안내만 고친다(입력 중인 칸을 다시 그리지 않는다) */
function shpSync() {
  if (!SHP) return;
  const q = shpCur(), on = SHP.conn === 'on', R = SHP.root, g = R.querySelector('#shp-grade'), r = R.querySelector('#shp-run'), h = R.querySelector('#shp-help');
  const canOff = q && (q.tab === 'fill' || q.tab === 'pred');
  if (g) g.disabled = SHP.grading || SHP.busy || !(on || canOff);
  if (r) r.disabled = !on || SHP.busy || SHP.grading || !!(q && q.tab === 'pred' && !SHP.done);
  if (h) h.textContent = SHP.busy ? '새 환경 준비 중…' : !q ? (on ? '' : '실행 서버에 연결되면 실행할 수 있습니다.')
    : !on ? (q.tab === 'fill' ? '실행 서버에 연결되지 않아 글자 비교로 채점합니다.' : q.tab === 'pred' ? '실행 서버에 연결되지 않아도 채점할 수 있습니다.' : '실행 서버에 연결되지 않아 지금은 모범 답안만 볼 수 있습니다.')
      : q.tab === 'fill' ? 'Enter = 채점. 값을 바꿔 여러 번 돌린 출력으로 판단하므로 다르게 써도 결과가 같으면 정답입니다.'
        : q.tab === 'pred' ? '채점하면 오른쪽 터미널에서 실제로 실행합니다. 빈칸 수와 줄 끝 공백은 무시합니다.' + (q.stdin ? ' 터미널에서는 값을 직접 입력하세요.' : '')
          : q.tab === 'step' ? '터미널에서 다 한 뒤 [확인]을 누르세요.' : '[터미널에서 실행]으로 직접 입력하며 확인하고, [채점]은 값을 바꿔 여러 번 돌려 비교합니다.';
}
function shpCodeHead(name, extra) { return `<div class="shp-file"><span>${escHtml(name)}</span>${extra || ''}</div>`; }
function shpEditorHtml(name, extra) { return (name ? shpCodeHead(name, extra) : extra) + `<div class="shp-ed"><pre aria-hidden="true"></pre><textarea id="shp-src" aria-label="스크립트 편집기" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" wrap="off"></textarea></div>`; }
function shpEditorInit(item) {
  const ta = SHP.root.querySelector('#shp-src'); if (!ta) return;
  const pre = ta.previousElementSibling;
  const draw = () => { pre.innerHTML = shpHl(ta.value) + '\n'; ta.rows = Math.max(item.tab === 'fix' ? 6 : 12, ta.value.split('\n').length + 1); pre.scrollLeft = ta.scrollLeft; };
  ta.value = shpCode(item); draw();
  ta.addEventListener('input', () => { shpStoreSet(item.id, ta.value); draw(); });
  ta.addEventListener('scroll', () => { pre.scrollLeft = ta.scrollLeft; pre.scrollTop = ta.scrollTop; });
  ta.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.isComposing) return;
    const ins = t => { e.preventDefault(); if (!document.execCommand('insertText', false, t)) { ta.setRangeText(t, ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); } };
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (item.tab === 'free') shpRun(); else shpGrade(); }
    else if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey) ins('    ');
    else if (e.key === 'Enter' && !e.shiftKey) ins('\n' + /^[ \t]*/.exec(ta.value.slice(ta.value.lastIndexOf('\n', ta.selectionStart - 1) + 1, ta.selectionStart))[0]);
  });
}
function shpRestore() { const q = shpCur() || SHP_FREE; if (shpCode(q) !== shpStarter(q) && !window.confirm('지금 쓴 코드를 지우고 처음 코드로 되돌릴까요?')) return; shpStoreSet(q.id, null); SHP.done = null; shpRenderLeft(); }

function shpRenderLeft() {
  const L = SHP.root.querySelector('#shp-left'), q = shpCur();
  if (!q) {
    L.innerHTML = `<div class="pr-card"><div class="pr-h">자유 터미널</div>
      <div class="shp-state">아래 편집기에 써서 실행하거나, 오른쪽 터미널에서 <code>nano</code> · <code>vi</code> 로 직접 만들어 <code>chmod +x</code> 뒤 돌려 보세요. <code>bc</code> · <code>bash -x</code> · <code>sudo</code> 도 됩니다. 터미널에서 만든 파일은 10분 동안 입력이 없거나 30분이 지나면, 또는 문제를 열면 지워지고, 이 편집기의 코드는 브라우저에 남습니다.</div>
      ${shpEditorHtml('', `<div class="shp-file"><input id="shp-fname" value="free.sh" aria-label="파일 이름" spellcheck="false" autocapitalize="off"><a onclick="shpRestore()">비우기</a></div>`)}
      <div class="pr-actions" style="margin-top:12px"><button class="pr-btn indigo" id="shp-run" onclick="shpRun()">터미널에서 실행</button></div>
      <div class="shp-help" id="shp-help"></div><div class="shp-help" id="shp-say" role="status"></div></div>
      <div class="pr-card"><div class="pr-h">쉘 스크립트 문법 (강의 7장)</div><table class="shp-ref">${SHP_REF.map(r => `<tr><td>${escHtml(r[0])}</td><td>${escHtml(r[1])}</td></tr>`).join('')}</table></div>`;
    shpEditorInit(SHP_FREE); shpSync(); return;
  }
  const back = '<a onclick="shpRestore()">처음 코드로</a>';
  let body = '';
  if (q.tab === 'fill') {
    let n = 0;
    body = shpCodeHead(q.file) + `<div class="shp-code">${q.code.split('___').map((p, i, a) => shpHl(p) + (i < a.length - 1 ? `<input data-n="${n++}" aria-label="빈칸 ${i + 1}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">` : '')).join('')}</div>`;
  } else if (q.tab === 'pred') {
    body = `<div class="shp-state">실행: <code>${escHtml(q.run)}</code>${q.stdin ? ` · 입력: <code>${escHtml(q.stdin)}</code>` : ''}</div>` + shpCodeHead(q.file) + `<div class="shp-code">${shpHl(q.code)}</div>
      <textarea class="shp-ans" id="shp-ans" rows="${Math.max(3, q.cases[0].out.split('\n').length + 1)}" placeholder="예상 출력 (여러 줄이면 줄을 바꿔서)" aria-label="예상 출력" spellcheck="false" autocapitalize="off" autocorrect="off"></textarea>`;
  } else if (q.tab === 'fix') body = shpEditorHtml(q.file, back);
  else if (q.tab === 'write') body = `<ul class="shp-spec">${q.spec.map(s => `<li>${s}</li>`).join('')}</ul><div class="shp-sample"><b>실행 예</b>\n${escHtml(q.sample)}</div>` + shpEditorHtml(q.file, back) + '<div class="shp-help">입력 안내 문구는 자유롭게 써도 됩니다. 위에서 정한 출력 문구만 맞추세요.</div>';
  else body = `<div class="shp-state">만들 파일 <code>${q.file}</code> 의 내용</div><div class="shp-code solo">${shpHl(q.show)}</div><ol class="shp-steps" id="shp-steps"></ol>`;
  L.innerHTML = `<div class="pr-card">
    <div class="shp-meta"><span>문제 ${SHP.i + 1} / ${SHP.list.length}</span><span class="shp-tag">${q.src}</span>${q.t !== 'all' ? `<span class="shp-tag kind">${SHP_TOPICS.find(t => t[0] === q.t)[1]}</span>` : ''}</div>
    <div class="shp-q">${q.q}</div>
    ${q.setup ? `<div class="shp-state">준비된 파일: ${q.setup.includes('users.txt') ? '<code>users.txt</code> (<code>cat users.txt</code> 로 볼 수 있음)' : '<code>memo.txt</code>(일반 파일) · <code>docs</code>(디렉터리)'}</div>` : ''}
    ${body}
    <div class="shp-help" id="shp-help"></div><div id="shp-hint"></div>
    <div class="pr-actions" style="margin-top:12px">
      <button class="pr-btn indigo" id="shp-grade" onclick="shpGrade()">${q.tab === 'step' ? '확인' : '채점'}</button>
      ${q.tab === 'step' ? '' : '<button class="pr-btn ghost" id="shp-run" onclick="shpRun()">터미널에서 실행</button>'}
      <button class="pr-btn ghost" onclick="shpHint()">힌트</button><button class="pr-btn ghost" onclick="shpReveal()">정답 보기</button>
      <span style="flex:1"></span><button class="pr-btn ghost" onclick="shpPrev()" aria-label="이전 문제">←</button><button class="pr-btn ghost" onclick="shpNext()" aria-label="다음 문제">→</button>
    </div>
    <div class="shp-help" id="shp-say" role="status"></div><div id="shp-res"></div></div>`;
  if (q.tab === 'fill') {
    const ins = [...L.querySelectorAll('.shp-code input')], v = SHP.drafts[q.id] || (SHP.drafts[q.id] = []);
    ins.forEach((el, i) => {
      const fit = () => { el.style.width = Math.max(5, el.value.length + 1) + 'ch'; };
      el.value = v[i] || ''; fit();
      el.addEventListener('input', () => { v[i] = el.value; fit(); ins.forEach(x => x.classList.remove('ok', 'ng')); if (SHP.done) { SHP.done = null; shpRenderResult(); shpSync(); } });
      el.addEventListener('keydown', e => {
        if (e.key !== 'Enter' || e.isComposing) return;
        e.preventDefault(); e.stopPropagation();
        if (SHP.done && SHP.done.ok) shpNext(); else if (i < ins.length - 1 && !ins[i + 1].value) ins[i + 1].focus(); else shpGrade();
      });
    });
    if (window.innerWidth > 900 && ins[0]) ins[0].focus({ preventScroll: true });
  } else if (q.tab === 'pred') {
    const ta = L.querySelector('#shp-ans'); ta.value = SHP.drafts[q.id] || '';
    ta.addEventListener('input', () => { SHP.drafts[q.id] = ta.value; });
    ta.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); shpGrade(); } });
  } else if (q.tab !== 'step') shpEditorInit(q);
  shpRenderResult(); shpSync();
}
function shpRenderResult() {
  const el = SHP.root.querySelector('#shp-res'), q = shpCur(), d = SHP.done; if (!el || !q) return;
  if (q.tab === 'step') SHP.root.querySelector('#shp-steps').innerHTML = q.steps.map(([nm], i) => { const s = d && d.st ? (d.st[i] ? 'ok' : 'ng') : ''; return `<li class="${s}"><span>${s === 'ok' ? '✔' : s === 'ng' ? '✘' : i + 1 + '.'}</span><span>${nm}</span></li>`; }).join('');
  if (q.tab === 'fill') SHP.root.querySelectorAll('.shp-code input').forEach(x => { x.classList.remove('ok', 'ng'); if (d && !d.wait && !d.reveal) x.classList.add(d.ok ? 'ok' : 'ng'); });
  if (!d) { el.innerHTML = ''; return; }
  if (d.wait) { el.innerHTML = '<div class="shp-res wait"><h4>값을 바꿔 가며 실행해 보는 중…</h4></div>'; return; }
  const model = () => {
    if (q.tab === 'fill') return `<div>정답: ${q.ans.map(a => `<code>${escHtml(a)}</code>`).join(' , ')}</div>` + (q.alt.length ? `<div>다른 표기: ${q.alt.map(a => a.map(x => `<code>${escHtml(x)}</code>`).join(' , ')).join(' · ')}</div>` : '');
    if (q.tab === 'pred') return `<div>실행 결과</div><pre class="o">${escHtml(q.cases[0].out)}</pre>`;
    return `<div style="margin-bottom:4px">${q.tab === 'step' ? '절차' : '모범 답안 (같은 결과를 내면 다르게 써도 정답)'}</div><div class="shp-code solo">${shpHl(q.tab === 'step' ? q.solve : q.ans)}</div>`;
  };
  let h = '';
  if (d.reveal) h = `<h4>정답</h4>${model()}<div class="shp-exp">${q.exp}</div>`;
  else if (d.ok) {
    h = `<h4>✔ 정답${d.oks ? ` — ${d.oks.length}가지 경우를 모두 통과` : ''}</h4>${d.how === 'text' ? '<div>글자 비교로 채점했습니다.</div>' : ''}`;
    if (q.tab === 'pred') h += model(); else if (q.tab !== 'step') h += `<details><summary style="cursor:pointer">모범 답안</summary>${model()}</details>`;
    h += `<div class="shp-exp">${q.exp}</div><button class="pr-btn indigo" style="margin-top:10px" onclick="shpNext()">다음 문제</button>`;
  } else if (q.tab === 'pred') h = `<h4>✘ 다릅니다</h4><div class="shp-cmp"><div><b>내 답</b><pre>${escHtml(d.typed)}</pre></div><div><b>실제 출력</b><pre>${escHtml(q.cases[0].out)}</pre></div></div><div class="shp-exp">${q.exp}</div>`;
  else if (q.tab === 'step') h = '<h4>✘ 아직 남은 단계가 있습니다</h4><div>위에서 ✘ 표시된 단계를 확인하세요.</div>';
  else if (d.how === 'text') h = '<h4>✘ 아직 아닙니다</h4><div>글자 비교로 채점했습니다. 힌트나 정답을 볼 수 있습니다.</div>';
  else {
    const i = d.oks.indexOf(false);
    if (i < 0) h = `<h4>✘ 조건이 빠졌습니다</h4><div>출력은 맞지만 ${escHtml(d.need)}가 없습니다.</div>`;
    else {
      const c = q.cases[i], r = d.res[i], stop = r.code === 124 || r.code === 137 ? '제한 시간 안에 끝나지 않았습니다. 반복 조건을 확인하세요.' : r.code === 141 ? '출력이 너무 많아 멈췄습니다. 끝나지 않는 반복인지 확인하세요.' : '';
      const want = c.out != null ? c.out : c.want.join('\n');
      const bad = !c.want ? null : (c.no || []).find(w => r.out.replace(/\s+/g, ' ').includes(w));
      h = `<h4>✘ 아직 아닙니다 — ${d.oks.length}가지 중 ${d.oks.filter(Boolean).length}가지 통과</h4><div>처음 달랐던 경우: <b>${escHtml(shpCaseName(c))}</b></div>${stop ? `<div>${stop}</div>` : ''}
        <div class="shp-cmp"><div><b>${c.out != null ? '기대한 출력' : '차례로 들어 있어야 할 내용'}</b><pre>${escHtml(want)}</pre></div><div><b>내 출력</b><pre>${escHtml(shpNorm(r.out).slice(0, 700)) || '(출력 없음)'}</pre></div></div>${bad && !stop ? `<div>나오면 안 되는 내용: <code>${escHtml(bad)}</code></div>` : ''}`;
    }
  }
  el.innerHTML = `<div class="shp-res ${d.ok || d.reveal ? 'good' : 'bad'}">${h}</div>`;
}

registerPractice({
  id: 'shellscript', subject: '오픈소스소프트웨어', exams: ['기말고사'], icon: '📜', title: '쉘 스크립트 작성 · 실행',
  desc: '빈칸 채우기 · 실행 결과 맞히기 · 오류 고치기 · 직접 작성까지, 쓴 스크립트를 진짜 우분투(사람마다 따로인 격리 컨테이너)에서 실행하고 값을 바꿔 가며 채점합니다 (강의 7장, 자유 터미널 포함)',
  mount: shpMount,
  onEnter(e) { if (SHP && SHP.done && SHP.done.ok) { e.preventDefault(); shpNext(); } },
});
