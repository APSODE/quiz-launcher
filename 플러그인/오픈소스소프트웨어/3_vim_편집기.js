// 3_vim_편집기.js — quiz_launcher 플러그인: vi(vim) 편집기 연습 (오픈소스소프트웨어 6장 p.21~36)
// 실행기가 일반 <script>로 실행한다. 실행기 공통 함수(escHtml, registerPractice)를 전역으로 쓴다. 최상위 이름은 모두 vim / VIM 접두어.
//
// 터미널은 1_리눅스_명령.js · 2_쉘_스크립트.js 와 같은 서버 · 실행기(웹소켓 /api/shell/term, tools/shell-runner)를 쓴다 — 사람마다 컨테이너 하나.
//   키 맞히기 · 실행 모드 [채점]: 같은 컨테이너의 새 임시 폴더에서 진짜 vim 에 키를 넣어 돌리고 결과 파일을 목표와 비교한다(다른 키라도 결과가 같으면 정답).
//     vim -N -u NONE -i NONE -n -c 'call cursor(행,열)' -c 'call feedkeys(키 파일, "t")' 파일 — script 명령이 만든 가상 터미널(TERM=dumb, 24x80) 안에서.
//     feedkeys 의 "t"(직접 친 것처럼) 라서 u 의 취소 단위가 사람이 칠 때와 같고, TERM=dumb 라서 Esc 바로 뒤 글자가 화살표 키 등으로 묶이지 않는다.
//     사용자 키 뒤에 Esc Esc :w! .res Enter :qa! Enter 를 붙인다 → .res 가 있으면 vim 이 아직 열려 있던 것(그때의 내용), 없으면 사용자가 종료한 것(파일 내용).
//     이동 문제(mode 'mark')는 끝에 i▮ 를 넣어 커서 자리를 표시하고, 설정 문제(mode 'opt')는 옵션 값을 적어 비교한다.
//   직접 편집 미션 [채점]: 터미널에서 직접 고친 ~/파일 을 목표와 비교해 다른 줄을 보여 준다.
//   설정 · 파일: 단계마다 컨테이너 상태를 bash 로 검사한다.
//   실행 서버가 꺼져 있으면 키 맞히기 · 실행 모드는 글자 비교(정답 · 다른 정답), 미션 · 설정은 모범 답만.
//
// 문항 기준: 강의 OpenSW_06_LINUX개발환경(1).pptx p.21~36 (출처 쪽 = 슬라이드 번호). 강의에 없는 기능(비주얼 모드 · 레지스터 · 매크로 등)은 내지 않는다.
// 문항을 고치면 tools/shell-runner/check-vim.mjs 로 정답 · 다른 정답 · 틀린 답을 실제 컨테이너 vim 에서 확인한다.
//
// 공통 필드: id, tab(key | ex | edit | set), t(분야), src, q(HTML), hint, exp(HTML), setup(준비 bash — 홈과 채점 폴더에서 돈다)
//   key · ex: file, start(처음 내용, ▮ = 커서 — 바로 뒤 글자 위), pre(문제 전에 이미 친 키), now(pre 뒤 화면 — 보여 주기용, 확인 도구가 검사),
//     mode('buf' 기본 | 'mark' 커서 자리 | 'file' 종료 뒤 파일 | 'opt' 옵션 값), opts(mode opt: 옵션 이름들), want(목표), ans · alt · bad(키 표기)
//   키 표기: ⎋ 또는 <Esc> = Esc, ⏎ 또는 <Enter> = Enter, 줄바꿈은 구분용 — 줄(또는 그 줄의 마지막 ⎋ · ⏎ 다음)이 ':' '/' '?' 로 시작하면 줄 끝에 Enter 가 자동으로 붙는다.
//   edit: file, start, want, solve(모범 키), setup(추가 파일)
//   set: st(준비 상태 HTML), steps: [[설명, 검사 bash]], solve(보여 줄 절차), ans(확인 도구용 bash — vk 파일 '키' 로 vim 을 돌릴 수 있음), bad: [bash]

const VIM_TOPICS = [['all', '전체'], ['move', '커서 이동'], ['ins', '입력 모드'], ['edit', '수정 · 삭제'], ['copy', '복사 · 붙이기'], ['undo', '취소 · 반복'], ['quit', '저장 · 종료'],
  ['range', '범위 · 행 명령'], ['search', '검색'], ['sub', '바꾸기'], ['file', '파일 · 쉘 명령'], ['set', '설정']];
const vimL = (...a) => a.join('\n') + '\n';
const VIM_LOG22 = Array.from({ length: 22 }, (_, i) => `log ${String(i + 1).padStart(2, '0')}`);
const VIM_LINE20 = Array.from({ length: 20 }, (_, i) => `line ${String(i + 1).padStart(2, '0')}`);
const VIM_RUNNING = "pgrep -u oss -x 'vim?(\\.basic)?|vi' >/dev/null";

const VIM_Q = [
  // ═══ 키 맞히기 (명령 모드 · 입력 모드) ═══
  { id: 'k-G', tab: 'key', t: 'move', src: '6장 p.24', file: 'fruit.txt', mode: 'mark', q: '커서를 파일의 <b>마지막 행</b>으로 옮기세요.',
    start: vimL('apple', '▮banana', 'cherry', 'grape', 'lemon'), want: vimL('apple', 'banana', 'cherry', 'grape', '▮lemon'),
    ans: 'G', alt: [':$', '5G', ':5'], bad: ['gg', 'j', '$'], hint: '대문자 한 글자', exp: '<code>G</code> 는 제일 끝 행, <code>gg</code> 는 제일 첫 행, <code>nG</code> 는 n번째 행으로 간다. 실행 모드의 <code>:$</code> · <code>:5</code> 도 같은 자리.' },
  { id: 'k-nG', tab: 'key', t: 'move', src: '6장 p.24', file: 'config.txt', mode: 'mark', q: '명령 모드에서 <b>6번째 행</b>으로 한 번에 이동하세요.',
    start: vimL('▮[server]', 'host = localhost', 'port = 8080', '', '[database]', 'name = quiz', 'user = oss', 'pass = 1234'), want: vimL('[server]', 'host = localhost', 'port = 8080', '', '[database]', '▮name = quiz', 'user = oss', 'pass = 1234'),
    ans: '6G', alt: ['6gg', ':6'], bad: ['6j', 'G', '6l'], hint: 'n 다음에 G', exp: '<code>6G</code> 는 6번째 행. <code>6j</code> 는 지금 행에서 6행 아래(7행)로 가므로 다르다. 실행 모드에서는 <code>:6</code> + Enter.' },
  { id: 'k-caret', tab: 'key', t: 'move', src: '6장 p.24', file: 'main.c', mode: 'mark', q: '커서를 이 행의 <b>공백이 아닌 첫 글자</b>(<code>r</code>)로 옮기세요.',
    start: vimL('int main(void)', '{', '    return 0▮;', '}'), want: vimL('int main(void)', '{', '    ▮return 0;', '}'),
    ans: '^', alt: ['0w'], bad: ['0', 'b', 'h'], hint: '정규 표현식에서 행의 시작을 뜻하는 기호', exp: '<code>^</code> 는 줄의 첫 문자(들여쓰기 공백 다음), <code>0</code> 은 첫 번째 열(공백 포함)로 간다. <code>$</code> 는 줄의 맨 끝.' },
  { id: 'k-w', tab: 'key', t: 'move', src: '6장 p.24', file: 'fox.txt', mode: 'mark', q: '커서를 <b>두 단어 뒤</b> 단어(<code>fox</code>)의 처음으로 옮기세요.',
    start: vimL('the ▮quick brown fox jumps'), want: vimL('the quick brown ▮fox jumps'),
    ans: 'ww', alt: ['2w'], bad: ['w', '3w', 'e'], hint: '다음 단어의 처음으로 가는 키를 두 번', exp: '<code>w</code> 는 다음 단어의 처음으로 간다. 횟수를 앞에 붙여 <code>2w</code> 로 써도 된다.' },
  { id: 'k-M', tab: 'key', t: 'move', src: '6장 p.24', file: 'week.txt', mode: 'mark', q: '파일이 짧아 7행이 모두 화면에 보입니다. 커서를 <b>화면 중간</b> 행으로 옮기세요.',
    start: vimL('▮Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'), want: vimL('Mon', 'Tue', 'Wed', '▮Thu', 'Fri', 'Sat', 'Sun'),
    ans: 'M', alt: ['4G', ':4', '3j'], bad: ['L', 'H', 'G'], hint: 'Middle', exp: '<code>H</code>(화면 첫 줄) · <code>M</code>(화면 중간) · <code>L</code>(화면 끝 줄). 파일이 화면보다 짧으면 보이는 행들의 가운데 · 마지막 행이다.' },

  { id: 'k-A', tab: 'key', t: 'ins', src: '6장 p.23', file: 'main.c', q: '커서가 있는 행의 <b>맨 끝</b>에 빠진 <code>;</code> 를 붙이고 명령 모드로 돌아오세요.',
    start: vimL('int main(void)', '{', '    in▮t x = 10', '    printf("%d\\n", x);', '}'), want: vimL('int main(void)', '{', '    int x = 10;', '    printf("%d\\n", x);', '}'),
    ans: 'A;⎋', alt: ['$a;⎋', 'A;'], bad: ['a;⎋', 'i;⎋', 'o;⎋'], hint: 'Append 의 대문자', exp: '<code>A</code> 는 행 끝에서, <code>a</code> 는 커서 다음에서, <code>i</code> 는 커서 앞에서, <code>I</code> 는 행의 첫 문자 앞에서 입력을 시작한다. 입력이 끝나면 <kbd>Esc</kbd>.' },
  { id: 'k-O', tab: 'key', t: 'ins', src: '6장 p.23', file: 'hello.c', q: '현재 행 <b>위에</b> 새 행을 열고 <code>#include &lt;stdio.h&gt;</code> 를 입력하세요.',
    start: vimL('int ▮main(void)', '{', '    return 0;', '}'), want: vimL('#include <stdio.h>', 'int main(void)', '{', '    return 0;', '}'),
    ans: 'O#include <stdio.h>⎋', alt: ['ggO#include <stdio.h>⎋'], bad: ['o#include <stdio.h>⎋', 'i#include <stdio.h>⎋'], hint: 'o 는 아래, 대문자는?', exp: '<code>o</code> 는 현재 행 <b>아래</b>에, <code>O</code> 는 <b>위</b>에 새 행을 열고 입력 모드가 된다.' },
  { id: 'k-I', tab: 'key', t: 'ins', src: '6장 p.23', file: 'debug.c', q: '이 행을 주석으로 만들도록, 들여쓰기는 그대로 두고 <b>공백이 아닌 첫 글자 앞</b>에 <code>//</code> 를 넣으세요.',
    start: vimL('int main(void)', '{', '    printf("debug▮\\n");', '    return 0;', '}'), want: vimL('int main(void)', '{', '    //printf("debug\\n");', '    return 0;', '}'),
    ans: 'I//⎋', alt: ['^i//⎋'], bad: ['0i//⎋', 'i//⎋', 'A//⎋'], hint: 'Insert 의 대문자', exp: '<code>I</code> 는 행의 첫 문자(공백이 아닌 글자) 앞에서 입력을 시작한다. <code>0i</code> 는 들여쓰기 공백보다 앞에 넣는다.' },

  { id: 'k-x', tab: 'key', t: 'edit', src: '6장 p.26', file: 'hello.txt', q: '커서 위치부터 <b>세 글자</b>(<code>XXX</code>)를 지우세요.',
    start: vimL('Hello, ▮XXXworld!'), want: vimL('Hello, world!'),
    ans: '3x', alt: ['xxx', 'x..'], bad: ['x', '2x', 'dw'], hint: '#x', exp: '<code>x</code> 는 커서 위치의 글자 하나, <code>3x</code> 는 세 글자를 지운다. <code>dw</code> 는 단어(<code>XXXworld</code>) 전체를 지운다.' },
  { id: 'k-dw', tab: 'key', t: 'edit', src: '6장 p.26', file: 'memo.txt', q: '커서 위치의 <b>단어 두 개</b>(<code>really very </code>)를 지우세요.',
    start: vimL('this is ▮really very important'), want: vimL('this is important'),
    ans: '2dw', alt: ['dwdw', 'dw.', 'd2w'], bad: ['dw', 'D', '2x'], hint: '#dw', exp: '<code>dw</code> 는 커서 위치의 단어(뒤 공백 포함), <code>2dw</code> 는 두 단어를 지운다. <code>D</code> 는 행 끝까지 지운다.' },
  { id: 'k-D', tab: 'key', t: 'edit', src: '6장 p.26', file: 'app.conf', q: '커서 위치부터 <b>행의 끝까지</b> 지우세요 (주석 지우기).',
    start: vimL('name = oss', 'mode = test▮ # temp value', 'port = 80'), want: vimL('name = oss', 'mode = test', 'port = 80'),
    ans: 'D', alt: ['d$'], bad: ['dd', 'dw', 'x'], hint: 'Delete 의 대문자', exp: '<code>D</code> 는 커서부터 행 끝까지 지운다. <code>dd</code> 는 행 전체를 지운다(잘라 둔다).' },
  { id: 'k-r', tab: 'key', t: 'edit', src: '6장 p.25', file: 'sum.txt', q: '커서가 있는 글자 <code>2</code> <b>한 글자만</b> <code>8</code> 로 바꾸세요.',
    start: vimL('total = 1▮2 + 7'), want: vimL('total = 18 + 7'),
    ans: 'r8', alt: ['s8⎋', 'xi8⎋'], bad: ['i8⎋', 'a8⎋', 'r9'], hint: 'replace', exp: '<code>r</code> 다음에 친 글자 하나로 커서 위치의 글자를 바꾸고 바로 명령 모드로 남는다(Esc 필요 없음).' },
  { id: 'k-cw', tab: 'key', t: 'edit', src: '6장 p.25', file: 'count.c', q: '커서가 있는 단어 <code>int</code> 를 <code>long</code> 으로 고쳐 쓰세요.',
    start: vimL('▮int count = 0;'), want: vimL('long count = 0;'),
    ans: 'cwlong⎋', alt: ['dwilong ⎋', 'cwlong'], bad: ['Clong⎋', 'ilong⎋', 'rlong⎋'], hint: 'change word', exp: '<code>cw</code> 는 커서 위치부터 현재 단어의 끝까지 지우고 입력 모드가 된다. <code>2cw</code> 는 두 단어. <code>C</code> 는 행 끝까지 고친다.' },
  { id: 'k-C', tab: 'key', t: 'edit', src: '6장 p.25', file: 'say.c', q: '커서(공백)부터 <b>행의 끝까지</b>를 <code>");</code> 로 고쳐 써서 <code>printf("hello");</code> 가 되게 하세요.',
    start: vimL('printf("hello▮ world");'), want: vimL('printf("hello");'),
    ans: 'C");⎋', alt: ['c$");⎋', 'Da");⎋'], bad: ['cw");⎋', 'i");⎋', 'cc");⎋'], hint: 'Change 의 대문자', exp: '<code>C</code> 는 커서부터 행 끝까지 지우고 입력 모드가 된다. <code>cc</code> 는 행 전체를 고친다.' },
  { id: 'k-s', tab: 'key', t: 'edit', src: '6장 p.25', file: 'score.txt', q: '커서 위치부터 <b>네 글자</b>(<code>null</code>)를 <code>100</code> 으로 고쳐 쓰세요 — 강의의 #s 명령으로.',
    start: vimL('score: ▮null points'), want: vimL('score: 100 points'),
    ans: '4s100⎋', alt: ['4xi100⎋', 'cw100⎋'], bad: ['s100⎋', 'r1', 'C100⎋'], hint: '#s (ex. 4s 는 네 글자)', exp: '<code>s</code> 는 커서 글자를 지우고 입력 모드, <code>4s</code> 는 네 글자를 지우고 입력 모드가 된다. 그냥 <code>s</code> 면 한 글자만 바뀐다.' },

  { id: 'k-ddp', tab: 'key', t: 'copy', src: '6장 p.28', file: 'ramen.txt', q: '커서가 있는 행과 그 <b>아래 행의 순서를 바꾸세요</b> (잘라 두기 · 붙이기).',
    start: vimL('1. boil water', '▮3. add noodles', '2. add soup', '4. wait 3 min'), want: vimL('1. boil water', '2. add soup', '3. add noodles', '4. wait 3 min'),
    ans: 'ddp', alt: ['jddkP'], bad: ['ddP', 'yyp', 'ddkp'], hint: 'dd 는 지우면서 잘라 둔다', exp: '<code>dd</code> 는 행을 삭제하면서 버퍼에 <b>잘라 둔다</b>. 커서가 아래 행으로 올라오므로 <code>p</code>(아래에 붙이기)를 하면 두 행이 바뀐다.' },
  { id: 'k-yy', tab: 'key', t: 'copy', src: '6장 p.28', file: 'app.ini', q: '커서가 있는 행부터 <b>두 행</b>을 복사해 <b>파일 맨 끝</b>에 붙이세요.',
    start: vimL('[header]', '▮name=quiz', 'ver=1', '[footer]', 'end'), want: vimL('[header]', 'name=quiz', 'ver=1', '[footer]', 'end', 'name=quiz', 'ver=1'),
    ans: '2yyGp', alt: ['2yy\n:$pu'], bad: ['2yyp', '2yyGP', 'yyGp'], hint: '#yy 로 복사, 끝 행으로 이동, 아래에 붙이기', exp: '<code>2yy</code> 는 두 행 복사, <code>G</code> 로 끝 행에 간 뒤 <code>p</code> 는 커서 행 <b>아래</b>, <code>P</code> 는 <b>위</b>에 붙인다.' },

  { id: 'k-u', tab: 'key', t: 'undo', src: '6장 p.27', file: 'undo.txt', pre: 'xdw', now: vimL('world'), q: '방금 <code>x</code> 다음 <code>dw</code> 를 쳤습니다. <b>마지막 명령 하나만</b> 취소하세요.',
    start: vimL('▮Xhello world'), want: vimL('hello world'),
    ans: 'u', alt: [], bad: ['U', 'uu', ':e!'], hint: 'undo', exp: '<code>u</code> 는 직전 명령 하나를 취소한다. <code>U</code> 는 그 행에서 한 명령을 <b>모두</b> 취소하고, <code>:e!</code> 는 마지막 저장 상태로 되돌린다.' },
  { id: 'k-U', tab: 'key', t: 'undo', src: '6장 p.27', file: 'undo.txt', pre: 'xdw', now: vimL('first line', 'world', 'last line'), q: '이 행에서 방금 <code>x</code> 와 <code>dw</code> 를 쳤습니다. 이 <b>행에서 한 명령을 모두</b> 한 번에 취소하세요.',
    start: vimL('first line', '▮Xhello world', 'last line'), want: vimL('first line', 'Xhello world', 'last line'),
    ans: 'U', alt: ['uu'], bad: ['u', 'dd'], hint: 'u 의 대문자', exp: '<code>U</code> 는 커서가 있는 행에서 한 명령을 모두 취소한다. <code>u</code> 는 직전 명령(<code>dw</code>) 하나만 취소한다.' },
  { id: 'k-dot', tab: 'key', t: 'undo', src: '6장 p.29', file: 'vars.c', q: '세 행의 끝에 모두 <code>;</code> 를 붙이세요. 첫 행에서 한 명령을 <b>반복</b>하는 키를 써 보세요.',
    start: vimL('▮int a = 1', 'int b = 2', 'int c = 3', '}'), want: vimL('int a = 1;', 'int b = 2;', 'int c = 3;', '}'),
    ans: 'A;⎋j.j.', alt: ['A;⎋jA;⎋jA;⎋', 'A;⎋j$.j$.'], bad: ['A;⎋jj.', 'A;⎋j.'], hint: '마침표', exp: '<code>.</code> 은 바로 직전에 했던 명령(여기서는 <code>A;</code> Esc)을 그대로 반복한다.' },
  { id: 'k-J', tab: 'key', t: 'edit', src: '6장 p.29', file: 'linux.txt', q: '현재 행과 <b>아래 행을 연결</b>해 한 행으로 만드세요.',
    start: vimL('Linux is a free', '▮and open source', 'operating system.'), want: vimL('Linux is a free', 'and open source operating system.'),
    ans: 'J', alt: [], bad: ['j', 'kJ', 'dd'], hint: 'Shift + j', exp: '<code>Shift+j</code>(<code>J</code>)는 현재 행과 아래 행을 공백 하나로 이어 한 행으로 묶는다. 소문자 <code>j</code> 는 아래로 이동.' },

  { id: 'k-ZZ', tab: 'key', t: 'quit', src: '6장 p.23', file: 'save.txt', mode: 'file', pre: 'dd', now: vimL('keep 1', 'keep 2'), q: '첫 행을 지운 지금 상태를 <b>저장하고 vi 를 끝내세요</b>.',
    start: vimL('▮tmp line', 'keep 1', 'keep 2'), want: vimL('keep 1', 'keep 2'),
    ans: 'ZZ', alt: [':wq', ':x', ':wq!'], bad: [':q!', ':q', ':w'], hint: '명령 모드의 대문자 두 글자, 또는 실행 모드', exp: '명령 모드의 <code>ZZ</code> 와 실행 모드의 <code>:wq</code> 는 저장하고 끝낸다. <code>:w</code> 는 저장만, <code>:q!</code> 는 저장하지 않고 끝낸다.' },
  { id: 'k-q', tab: 'key', t: 'quit', src: '6장 p.23', file: 'save.txt', mode: 'file', pre: 'dd', now: vimL('keep 1', 'keep 2'), q: '실수로 첫 행을 지웠습니다. <b>저장하지 않고</b> vi 를 끝내세요.',
    start: vimL('▮tmp line', 'keep 1', 'keep 2'), want: vimL('tmp line', 'keep 1', 'keep 2'),
    ans: ':q!', alt: [], bad: [':q', 'ZZ', ':wq'], hint: '느낌표', exp: '바꾼 내용이 있으면 <code>:q</code> 는 "마지막으로 저장한 뒤 바뀌었다"며 끝나지 않는다. <code>:q!</code> 는 저장하지 않고 강제로 끝낸다.' },

  // ═══ 실행 모드 · 치환 ═══
  { id: 'e-sall', tab: 'ex', t: 'sub', src: '6장 p.32', file: 'style.css', q: '파일 <b>전체</b>의 <b>모든</b> <code>color</code> 를 <code>colour</code> 로 바꾸세요.',
    start: vimL('▮color: red;', 'background-color: blue; border-color: red;', 'color: green;'), want: vimL('colour: red;', 'background-colour: blue; border-colour: red;', 'colour: green;'),
    ans: ':%s/color/colour/g', alt: [':1,$s/color/colour/g'], bad: [':%s/color/colour/', ':s/color/colour/g', ':%s/colour/color/g'], hint: ':%s/문자열1/문자열2/g', exp: '<code>%</code> 는 파일 전체, 끝의 <code>g</code> 는 한 행 안의 모든 것을 바꾼다. <code>g</code> 가 없으면 행마다 첫 번째만 바뀌어 2행의 <code>border-color</code> 가 남는다.' },
  { id: 'e-s', tab: 'ex', t: 'sub', src: '6장 p.32', file: 'calc.txt', q: '커서가 있는 행에서 <b>첫 번째</b> <code>10</code> <b>만</b> <code>20</code> 으로 바꾸세요.',
    start: vimL('x = 10', '▮y = 10 + 10', 'z = 10'), want: vimL('x = 10', 'y = 20 + 10', 'z = 10'),
    ans: ':s/10/20/', alt: [':s/10/20', ':.s/10/20/'], bad: [':s/10/20/g', ':%s/10/20/', ':%s/10/20/g'], hint: '범위 없이 :s', exp: '범위 없는 <code>:s/문자열1/문자열2/</code> 는 커서가 있는 행에서 <b>첫 번째</b>로 나오는 것만 바꾼다.' },
  { id: 'e-range', tab: 'ex', t: 'sub', src: '6장 p.30 · 32', file: 'team.csv', q: '<b>3행부터 5행까지</b>만 <code>dev</code> 를 <code>ops</code> 로 바꾸세요.',
    start: vimL('▮id,name,dept', '1,kim,dev', '2,lee,dev', '3,park,dev', '4,choi,dev', '5,jung,dev'), want: vimL('id,name,dept', '1,kim,dev', '2,lee,ops', '3,park,ops', '4,choi,ops', '5,jung,dev'),
    ans: ':3,5s/dev/ops/g', alt: [':3,5s/dev/ops/', ':3,5s/dev/ops'], bad: [':%s/dev/ops/g', ':2,4s/dev/ops/g', ':3,5s/ops/dev/g'], hint: ':<범위>s/…/…/', exp: '<code>:3,5s/dev/ops/g</code> — 범위 <code>3,5</code> 는 3행부터 5행. 행마다 하나뿐이라 <code>g</code> 가 없어도 결과가 같다.' },
  { id: 'e-d', tab: 'ex', t: 'range', src: '6장 p.30', file: 'app.log', q: '<b>10행부터 20행까지</b>를 한 번에 삭제하세요.',
    start: vimL('▮' + VIM_LOG22[0], ...VIM_LOG22.slice(1)), want: vimL(...VIM_LOG22.slice(0, 9), ...VIM_LOG22.slice(20)),
    ans: ':10,20d', alt: ['10G11dd', ':10\n11dd'], bad: [':10,20y', ':10d', ':10,21d'], hint: ':<범위>d', exp: '<code>:10,20d</code> 는 10~20행(11행)을 삭제한다. 명령 모드로는 <code>10G</code> 뒤 <code>11dd</code>.' },
  { id: 'e-dend', tab: 'ex', t: 'range', src: '6장 p.30', file: 'memo.txt', q: '<b>커서가 있는 행부터 마지막 행까지</b> 삭제하세요.',
    start: vimL('# memo', 'buy milk', 'call mom', 'study vim', '▮--- old ---', 'old 1', 'old 2', 'old 3'), want: vimL('# memo', 'buy milk', 'call mom', 'study vim'),
    ans: ':.,$d', alt: [':5,$d', ':5,8d', '5G4dd'], bad: [':1,.d', ':.d', ':.,$y'], hint: '. 은 현재 행, $ 는 마지막 행', exp: '범위에서 <code>.</code> 은 커서가 있는 행, <code>$</code> 는 마지막 행이다. <code>1,.</code> 은 1행부터 현재 행까지.' },
  { id: 'e-ypu', tab: 'ex', t: 'range', src: '6장 p.30', file: 'abc.txt', q: '실행 모드 명령으로 <b>3행을 복사</b>해 <b>6행 다음에</b> 붙이세요.',
    start: vimL('▮A', 'B', 'C (copy me)', 'D', 'E', 'F (after me)', 'G'), want: vimL('A', 'B', 'C (copy me)', 'D', 'E', 'F (after me)', 'C (copy me)', 'G'),
    ans: ':3y\n:6pu', alt: [':3y⏎:6pu', '3Gyy6Gp'], bad: [':3y\n:pu', ':3d\n:6pu', ':6y\n:3pu'], hint: ':#y 와 :#pu', exp: '<code>:3y</code> 는 3행을 버퍼로 복사, <code>:6pu</code> 는 6행 다음에 붙인다. 행 번호 없이 <code>:pu</code> 만 쓰면 현재 행(1행) 다음에 붙는다.' },
  { id: 'e-yend', tab: 'ex', t: 'range', src: '6장 p.30', file: 'order.txt', q: '<b>현재 행부터 끝까지</b> 복사해 <b>1행 다음에</b> 붙이세요.',
    start: vimL('first', 'second', 'third', '▮fourth', 'fifth'), want: vimL('first', 'fourth', 'fifth', 'second', 'third', 'fourth', 'fifth'),
    ans: ':.,$y\n:1pu', alt: [':4,$y\n:1pu', ':4,5y\n:1pu'], bad: [':.,$y\n:pu', ':1,.y\n:1pu', ':.,$d\n:1pu'], hint: '.,$ 로 복사, :#pu 로 붙이기', exp: '<code>:.,$y</code> 는 현재 행~마지막 행 복사. 복사해도 커서는 그대로(4행)라 <code>:pu</code> 만 쓰면 4행 다음에 붙는다.' },
  { id: 'e-prev3', tab: 'ex', t: 'range', src: '6장 p.30', file: 'abc.txt', q: '<b>현재 행과 그 앞의 세 행</b>(모두 네 행)을 실행 모드 명령으로 삭제하세요.',
    start: vimL('a', 'b', 'c', 'd', 'e', '▮f', 'g'), want: vimL('a', 'b', 'g'),
    ans: ':-3,.d', alt: [':.-3,.d', ':3,6d', ':.,-3d\ny', '3k4dd'], bad: [':.,+3d', ':-3d', ':.-4,.d'], hint: '-3 은 현재 행에서 세 행 위', exp: '범위의 <code>-3</code> 은 현재 행보다 세 행 위. 강의 표기처럼 <code>:.,-3d</code> 로 쓰면 vim 이 "거꾸로 된 범위, 바꿀까요(y/n)?" 하고 물어 <code>y</code> 를 눌러야 한다.' },

  { id: 'e-find', tab: 'ex', t: 'search', src: '6장 p.31', file: 'run.log', q: '커서 <b>아래쪽으로</b> 처음 나오는 <code>ERROR</code> 행을 찾아가 그 행을 삭제(<code>dd</code>)하세요.',
    start: vimL('INFO start', 'ERROR disk full', '▮INFO step 1', 'INFO step 2', 'ERROR timeout', 'INFO done'), want: vimL('INFO start', 'ERROR disk full', 'INFO step 1', 'INFO step 2', 'INFO done'),
    ans: '/ERROR\ndd', alt: ['/ERROR⏎dd'], bad: ['?ERROR\ndd', '/ERROR\nndd', 'dd'], hint: '/문자열 은 아래 방향', exp: '<code>/문자열</code> 은 아래 방향, <code>?문자열</code> 은 위 방향으로 찾는다. 찾은 뒤 명령 모드라서 바로 <code>dd</code> 를 칠 수 있다.' },
  { id: 'e-n', tab: 'ex', t: 'search', src: '6장 p.31', file: 'todo.txt', mode: 'mark', q: '<code>/TODO</code> 로 아래 방향 검색을 시작해, 커서 아래의 <b>두 번째</b> TODO 로 가세요.',
    start: vimL('▮TODO: a', 'done b', 'TODO: c', 'done d', 'TODO: e', 'TODO: f'), want: vimL('TODO: a', 'done b', 'TODO: c', 'done d', '▮TODO: e', 'TODO: f'),
    ans: '/TODO\nn', alt: ['/TODO⏎n'], bad: ['/TODO\nN', '/TODO'], hint: '같은 방향으로 다음 것', exp: '<code>n</code> 은 원래 찾던 방향으로 다음 것, <code>N</code> 은 반대 방향으로 다음 것을 찾는다.' },
  { id: 'e-up', tab: 'ex', t: 'search', src: '6장 p.31', file: 'io.py', q: '<b>위 방향</b>으로 가장 가까운 <code>return</code> 행을 찾아 삭제(<code>dd</code>)하세요.',
    start: vimL('def load():', '    return 1', 'def save():', '    return 2', '▮# end'), want: vimL('def load():', '    return 1', 'def save():', '# end'),
    ans: '?return\ndd', alt: ['?return⏎dd'], bad: ['/return\ndd', '?return\nNdd'], hint: '물음표', exp: '<code>?문자열</code> 은 위 방향으로 찾는다. <code>/return</code> 은 아래로 찾다가 파일 끝에서 처음으로 돌아가 1번째 <code>return</code> 을 찾는다.' },
  { id: 'e-gc', tab: 'ex', t: 'sub', src: '6장 p.32', file: 'pets.txt', q: '파일 전체에서 <b>하나씩 물어보며</b> 바꾸는 명령으로, <b>1번째와 3번째</b> <code>cat</code> 만 <code>dog</code> 로 바꾸세요. (물어보면 y / n 으로 답)',
    start: vimL('▮cat one', 'cat two', 'cat three', 'cat four'), want: vimL('dog one', 'cat two', 'dog three', 'cat four'),
    ans: ':%s/cat/dog/gc\nynyn', alt: [':%s/cat/dog/gc\nynyq', ':%s/cat/dog/gc\nyny⎋', ':1,$s/cat/dog/gc\nynyn'], bad: [':%s/cat/dog/g', ':%s/cat/dog/gc\nyyyy', ':%s/cat/dog/gc\nnyny'], hint: '끝에 gc', exp: '<code>gc</code> 의 <code>c</code> 는 바꿀 때마다 "바꿀까요 (y/n/a/q…)?" 하고 묻는다. <code>y</code> 는 바꾸기, <code>n</code> 은 건너뛰기.' },

  { id: 'e-r', tab: 'ex', t: 'file', src: '6장 p.33', file: 'mail.txt', setup: "printf -- '--\\nKim Oss\\noss@example.com\\n' > sign.txt", q: '같은 디렉터리의 <code>sign.txt</code> 파일을 읽어 <b>현재 행 아래</b>에 넣으세요.',
    st: '<code>sign.txt</code> 내용: <code>--</code> / <code>Kim Oss</code> / <code>oss@example.com</code>',
    start: vimL('Hello,', '▮Thanks.', 'P.S. see you'), want: vimL('Hello,', 'Thanks.', '--', 'Kim Oss', 'oss@example.com', 'P.S. see you'),
    ans: ':r sign.txt', alt: [':r ./sign.txt'], bad: [':e sign.txt', ':w sign.txt', ':r'], hint: ':r 파일명', exp: '<code>:r 파일명</code> 은 지정한 파일을 읽어 현재 커서 위치(행 아래)에 넣는다. <code>:e 파일명</code> 은 그 파일로 <b>전환</b>한다.' },
  { id: 'e-bang', tab: 'ex', t: 'file', src: '6장 p.34', file: 'who.txt', q: '현재 행(<code>NAME</code>)을 쉘 명령 <code>whoami</code> 의 <b>실행 결과로</b> 바꾸세요.',
    start: vimL('user:', '▮NAME', 'end'), want: vimL('user:', 'oss', 'end'),
    ans: ':.!whoami', alt: [':.! whoami'], bad: [':!whoami', ':r !whoami'], hint: ':.! 쉘명령', exp: '<code>:.! 쉘명령</code> 은 명령을 수행하고 그 결과를 현재 위치(현재 행 자리)에 넣는다. <code>:! 쉘명령</code> 은 실행해서 보여 주기만 하고(Enter 로 돌아옴) 파일은 그대로다.' },
  { id: 'e-reload', tab: 'ex', t: 'undo', src: '6장 p.27', file: 'notes.txt', pre: 'ddx', now: vimL('ine 2', 'line 3'), q: '저장한 뒤 이것저것 고쳤습니다. 마지막으로 <b>저장한 뒤의 변경을 모두 버리고</b> 다시 불러오세요.',
    start: vimL('▮line 1', 'line 2', 'line 3'), want: vimL('line 1', 'line 2', 'line 3'),
    ans: ':e!', alt: ['uu'], bad: ['u', ':e'], hint: '실행 모드, 느낌표', exp: '<code>:e!</code> 는 마지막으로 저장한 내용 이후의 것을 버리고 새로 작업한다. 느낌표 없는 <code>:e</code> 는 바뀐 내용이 있어 거절된다.' },
  { id: 'e-nu', tab: 'ex', t: 'set', src: '6장 p.35', file: 'list.txt', mode: 'opt', opts: 'number', goal: '행 번호가 보이는 상태 (<code>number</code> 켜짐)',
    q: '편집 중인 문서의 <b>행 번호가 보이도록</b> 설정하세요.', start: vimL('▮alpha', 'beta', 'gamma'), want: 'number=1',
    ans: ':set nu', alt: [':set number'], bad: [':set nonu', ':set nu?', ':set list'], hint: ':set number 의 줄임', exp: '<code>:set number</code> = <code>:set nu</code>, 끄기는 <code>:set nonu</code>. 끝에 <code>?</code> 를 붙이면 현재 값을 보여 주기만 한다.' },
  { id: 'e-ts', tab: 'ex', t: 'set', src: '6장 p.35', file: 'code.c', mode: 'opt', opts: 'tabstop autoindent', goal: '탭 = 공백 4칸 (<code>tabstop=4</code>) · 자동 들여쓰기 켜짐 (<code>autoindent</code>)',
    q: '탭 문자를 <b>공백 4칸</b>으로 보이게 하고 <b>자동 들여쓰기</b>를 켜세요.', start: vimL('▮int main(void)', '{', '\treturn 0;', '}'), want: 'tabstop=4\nautoindent=1',
    ans: ':set tabstop=4\n:set autoindent', alt: [':set ts=4\n:set ai', ':set ts=4 ai'], bad: [':set tabstop\n:set ai', ':set ts=4', ':set ts=4\n:set noai'], hint: ':set tabstop=<값> · :set ai', exp: '<code>:set tabstop</code> 은 현재 값을 확인만 하고, <code>:set tabstop=4</code> 처럼 값을 줘야 바뀐다. 자동 들여쓰기는 <code>:set autoindent</code>(<code>:set ai</code>).' },

  // ═══ 직접 편집 미션 (터미널에서 vim 으로 고치고 :wq) ═══
  { id: 'm-hello', tab: 'edit', t: 'edit', src: '6장 p.23 · 25', file: 'hello.c', q: '오타 세 군데를 고치세요: 1행 끝 <code>&gt;</code>, 4행 끝 <code>;</code>, 5행 <code>retrn</code> → <code>return</code>.',
    start: vimL('#include <stdio.h', 'int main(void)', '{', '    printf("Hello, World\\n")', '    retrn 0;', '}'), want: vimL('#include <stdio.h>', 'int main(void)', '{', '    printf("Hello, World\\n");', '    return 0;', '}'),
    solve: 'A>⎋\n4GA;⎋\n5G^3liu⎋\n:wq', hint: 'A 로 행 끝에 붙이고, nG 로 행 이동', exp: '<code>A</code> 는 행 끝에서 입력, <code>5G</code> 로 5행에 가서 <code>i</code> 로 빠진 글자를 넣는다. 저장하고 끝내기는 <code>:wq</code>.' },
  { id: 'm-todo', tab: 'edit', t: 'copy', src: '6장 p.26 · 28', file: 'todo.txt', q: '끝낸 일(<code>[x]</code>) 두 행을 지우고, <code>call mom</code> 행을 <b>맨 위로</b> 옮기세요.',
    start: vimL('[ ] buy milk', '[x] pay bills', '[ ] study vim', '[x] clean room', '[ ] call mom'), want: vimL('[ ] call mom', '[ ] buy milk', '[ ] study vim'),
    solve: '2Gdd\n3Gdd\nGddggP\n:wq', hint: 'dd 로 잘라 두고 gg 로 맨 위에 가서 P', exp: '<code>dd</code> 는 삭제이면서 잘라 두기라, 마지막 행을 <code>dd</code> 한 뒤 <code>gg</code> 로 첫 행에 가서 <code>P</code>(위에 붙이기)하면 맨 위로 옮겨진다.' },
  { id: 'm-conf', tab: 'edit', t: 'sub', src: '6장 p.26 · 32', file: 'server.conf', q: '포트 <code>8080</code> 을 <b>모두</b> <code>9090</code> 으로 바꾸고, <code>debug</code> 행의 맨 앞 <code>#</code> 을 지워 주석을 푸세요.',
    start: vimL('# server settings', '#debug = true', 'port = 8080', 'admin_port = 8080', 'host = 0.0.0.0'), want: vimL('# server settings', 'debug = true', 'port = 9090', 'admin_port = 9090', 'host = 0.0.0.0'),
    solve: ':%s/8080/9090/g\n2G0x\n:wq', hint: ':%s/…/…/g 와 x', exp: '파일 전체 바꾸기는 <code>:%s/8080/9090/g</code>, 글자 하나 지우기는 <code>x</code>.' },
  { id: 'm-readme', tab: 'edit', t: 'ins', src: '6장 p.23', file: 'readme.txt', q: '1행과 4행 맨 앞에 <code>#&nbsp;</code>(샵과 공백)을 넣고, 파일 맨 끝에 <code>License: MIT</code> 행을 추가하세요.',
    start: vimL('Quiz Launcher', 'A study quiz app.', '', 'Usage', 'run ./start.sh'), want: vimL('# Quiz Launcher', 'A study quiz app.', '', '# Usage', 'run ./start.sh', 'License: MIT'),
    solve: 'I# ⎋\n4G.\nGoLicense: MIT⎋\n:wq', hint: 'I · . · G 다음 o', exp: '<code>I</code> 로 행 앞에 넣고, 4행에서는 <code>.</code> 으로 같은 입력을 반복한다. 끝 행에 가서(<code>G</code>) <code>o</code> 로 아래에 새 행.' },
  { id: 'm-order', tab: 'edit', t: 'copy', src: '6장 p.28', file: 'steps.txt', q: '행 순서를 <code>step 1</code> → <code>step 4</code> 차례가 되도록 바로잡으세요.',
    start: vimL('step 3', 'step 1', 'step 4', 'step 2'), want: vimL('step 1', 'step 2', 'step 3', 'step 4'),
    solve: 'ddp\nGdd\n1Gp\n:wq', hint: 'dd 로 잘라 두고 p · P 로 붙이기', exp: '<code>ddp</code> 는 아래 행과 순서 바꾸기. 마지막 행을 <code>dd</code> 로 잘라 두고 1행에서 <code>p</code> 하면 1행 다음에 들어간다.' },
  { id: 'm-csv', tab: 'edit', t: 'copy', src: '6장 p.28 · 32', file: 'users.csv', q: '2행을 복사해 아래에 붙인 뒤 <code>2,lee,user</code> 로 고치세요.',
    start: vimL('id,name,role', '1,kim,admin'), want: vimL('id,name,role', '1,kim,admin', '2,lee,user'),
    solve: '2Gyyp\nr2\n:s/kim/lee/\n:s/admin/user/\n:wq', hint: 'yyp 로 복사, r · cw · :s 로 고치기', exp: '<code>yy</code> 로 복사 후 <code>p</code>, 글자 하나는 <code>r</code>, 단어는 <code>cw</code> 나 현재 행 바꾸기 <code>:s/…/…/</code>.' },
  { id: 'm-join', tab: 'edit', t: 'edit', src: '6장 p.29', file: 'poem.txt', q: '네 행으로 끊긴 문장을 <b>한 행</b>으로 이으세요.',
    start: vimL('Linux is', 'a free and', 'open source', 'operating system.'), want: vimL('Linux is a free and open source operating system.'),
    solve: 'JJJ\n:wq', hint: 'Shift+j 를 여러 번', exp: '<code>J</code> 는 현재 행과 아래 행을 공백 하나로 잇는다. 세 번 하면 네 행이 한 행이 된다(<code>.</code> 으로 반복해도 된다).' },
  { id: 'm-log', tab: 'edit', t: 'range', src: '6장 p.30', file: 'log.txt', q: '<b>5행부터 15행까지</b> 지우고, 파일 맨 끝에 <code>END</code> 행을 추가하세요.',
    start: vimL(...VIM_LINE20), want: vimL(...VIM_LINE20.slice(0, 4), ...VIM_LINE20.slice(15), 'END'),
    solve: ':5,15d\nGoEND⎋\n:wq', hint: ':<범위>d', exp: '<code>:5,15d</code> 로 범위 삭제, <code>G</code> 로 끝 행에 가서 <code>o</code> 로 새 행.' },
  { id: 'm-grade', tab: 'edit', t: 'sub', src: '6장 p.32', file: 'grades.txt', q: '<b>2행부터 4행까지</b>만 점수 <code>B</code> 를 <code>A</code> 로 바꾸세요.',
    start: vimL('kim B', 'lee B', 'park B', 'choi B', 'jung B'), want: vimL('kim B', 'lee A', 'park A', 'choi A', 'jung B'),
    solve: ':2,4s/B/A/\n:wq', hint: ':2,4s/…/…/', exp: '범위를 준 <code>:2,4s/B/A/</code> 는 2~4행에서만 바꾼다.' },
  { id: 'm-sign', tab: 'edit', t: 'file', src: '6장 p.33', file: 'letter.txt', setup: "printf 'Thanks for reading.\\n-- oss\\n' > footer.txt", q: '같은 디렉터리의 <code>footer.txt</code> 내용을 읽어 파일 <b>맨 끝</b>에 넣으세요.',
    st: '준비된 파일: <code>footer.txt</code> (<code>Thanks for reading.</code> / <code>-- oss</code>)',
    start: vimL('Title', 'body text'), want: vimL('Title', 'body text', 'Thanks for reading.', '-- oss'),
    solve: 'G\n:r footer.txt\n:wq', hint: '끝 행으로 간 뒤 :r 파일명', exp: '<code>:r 파일명</code> 은 현재 행 아래에 파일 내용을 넣으므로 먼저 <code>G</code> 로 끝 행에 간다.' },
  { id: 'm-typo', tab: 'edit', t: 'edit', src: '6장 p.25', file: 'fox.txt', q: '오타 <code>quik</code> → <code>quick</code>, <code>jumpd</code> → <code>jumped</code> 를 고치세요.',
    start: vimL('The quik brown fox jumpd over the lazy dog'), want: vimL('The quick brown fox jumped over the lazy dog'),
    solve: 'wcwquick⎋\n3wcwjumped⎋\n:wq', hint: 'w 로 단어 이동, cw 로 단어 고쳐 쓰기', exp: '<code>w</code> 로 다음 단어로 가서 <code>cw</code> 로 단어 끝까지 고쳐 쓴다.' },
  { id: 'm-menu', tab: 'edit', t: 'undo', src: '6장 p.29', file: 'menu.txt', q: '다섯 행 모두 맨 앞에 <code>-&nbsp;</code>(빼기와 공백)를 붙이세요. 반복 명령을 써 보세요.',
    start: vimL('coffee', 'tea', 'juice', 'water', 'milk'), want: vimL('- coffee', '- tea', '- juice', '- water', '- milk'),
    solve: 'I- ⎋j.j.j.j.\n:wq', hint: '한 번 하고 . 으로 반복', exp: '첫 행에서 <code>I- </code> Esc 를 한 뒤, <code>j</code> 로 내려가 <code>.</code> 을 치면 같은 입력이 반복된다.' },
  { id: 'm-very', tab: 'edit', t: 'edit', src: '6장 p.26 · 32', file: 'test.txt', q: '문장에서 <code>very&nbsp;</code> 를 <b>모두</b> 지우세요.',
    start: vimL('This is a very very simple and very short test.'), want: vimL('This is a simple and short test.'),
    solve: ':s/very //g\n:wq', hint: 'dw 또는 :s/…//g', exp: '바꿀 문자열을 비워 <code>:s/very //g</code> 로 쓰면 지우기가 된다. 명령 모드로는 단어 위에서 <code>dw</code> 와 <code>.</code>.' },
  { id: 'm-main', tab: 'edit', t: 'copy', src: '6장 p.28', file: 'main.c', q: '<code>return 0;</code> 이 너무 일찍 나옵니다. <code>printf</code> 행 <b>다음</b>으로 옮기세요.',
    start: vimL('int main(void)', '{', '    return 0;', '    int x = 1;', '    printf("%d\\n", x);', '}'), want: vimL('int main(void)', '{', '    int x = 1;', '    printf("%d\\n", x);', '    return 0;', '}'),
    solve: '3Gdd\njp\n:wq', hint: 'dd 로 잘라 두고 아래로 가서 p', exp: '<code>3Gdd</code> 로 잘라 두면 커서가 다음 행(<code>int x</code>)에 온다. <code>j</code> 로 printf 행에 가서 <code>p</code>.' },

  // ═══ 설정 · 파일 (터미널에서 직접, 단계마다 검사) ═══
  { id: 's-exrc', tab: 'set', t: 'set', src: '6장 p.35~36', q: '<code>~/.exrc</code> 를 만들어 vi 를 열 때마다 <b>행 번호</b>와 <b>자동 들여쓰기</b>가 켜지게 하세요. 첫 행에는 설명 <b>주석</b>을 다세요.',
    st: '홈 디렉터리 <code>~</code> (설정 파일 없음)',
    steps: [['<code>~/.exrc</code> 에 행 번호 설정(<code>set nu</code> 또는 <code>set number</code>)', "grep -Eq '^[[:space:]]*set([[:space:]].*)?[[:space:]](nu|number)([[:space:]]|$)' ~/.exrc"],
      ['자동 들여쓰기 설정(<code>set ai</code> 또는 <code>set autoindent</code>)', "grep -Eq '^[[:space:]]*set([[:space:]].*)?[[:space:]](ai|autoindent)([[:space:]]|$)' ~/.exrc"],
      ['주석 행이 있고, 올바른 주석 기호로 시작', "grep -q '^\"' ~/.exrc && ! grep -Eq '^[[:space:]]*#' ~/.exrc"],
      ['vi 가 오류 없이 이 설정을 읽어 행 번호 · 자동 들여쓰기가 켜짐', "t=$(mktemp); TERM=dumb timeout 5 script -qec \"vim -i NONE -n -c 'redir! > $t' -c 'set nu? ai?' -c 'echo \\\"ERR[\\\" . v:errmsg . \\\"]\\\"' -c 'redir END' -c 'qa!'\" /dev/null </dev/null >/dev/null 2>&1; grep -q '^ *number' $t && grep -q '^ *autoindent' $t && grep -q 'ERR\\[\\]' $t"]],
    solve: 'vi ~/.exrc\n   i 를 누르고 아래 세 행 입력 → Esc → :wq\n" vi 설정 (주석은 큰따옴표)\nset nu\nset ai\n\nvi memo.txt     # 열어 보면 행 번호가 보인다',
    ans: "printf '\" my vi settings\\nset nu\\nset ai\\n' > ~/.exrc", bad: ["printf '# my vi settings\\nset nu\\nset ai\\n' > ~/.exrc", "printf 'set nu\\n' > ~/.exrc", 'true'],
    hint: '주석 기호는 # 이 아니다', exp: '<code>.exrc</code> 에는 <code>set</code> 명령과 옵션만 쓸 수 있고, 행을 주석으로 하려면 첫 글자에 <b>큰따옴표(<code>"</code>)</b>를 쓴다. <code>#</code> 으로 쓰면 vi 를 열 때 오류가 난다.' },
  { id: 's-exinit', tab: 'set', t: 'set', src: '6장 p.36', setup: "printf 'hello\\nvim\\n' > memo.txt", q: '<b>EXINIT 환경 변수</b>로 행 번호 · 자동 들여쓰기 · 모드 표시(<code>showmode</code>)를 설정해 export 한 뒤, 같은 터미널에서 <code>vi memo.txt</code> 를 <b>열어 둔 채로</b> [확인]을 누르세요.',
    st: '준비된 파일: <code>memo.txt</code>',
    steps: [['<code>vi memo.txt</code> 가 열려 있음', VIM_RUNNING],
      ['EXINIT 가 export 되어 vi 에 전달됨', "for p in $(pgrep -u oss -x 'vim?(\\.basic)?|vi'); do tr '\\0' '\\n' < /proc/$p/environ | grep -q '^EXINIT=' && exit 0; done; exit 1"],
      ['EXINIT 에 <code>nu</code> · <code>ai</code> · <code>showmode</code> 가 모두 들어 있음', "for p in $(pgrep -u oss -x 'vim?(\\.basic)?|vi'); do e=$(tr '\\0' '\\n' < /proc/$p/environ | grep '^EXINIT='); echo \"$e\" | grep -Eq '[ =](nu|number)( |$)' && echo \"$e\" | grep -Eq '[ =](ai|autoindent)( |$)' && echo \"$e\" | grep -Eq '[ =](showmode|smd)( |$)' && exit 0; done; exit 1"]],
    solve: "EXINIT='set nu ai showmode'\nexport EXINIT\nvi memo.txt        # 열어 둔 채로 [확인]",
    ans: "export EXINIT='set nu ai showmode'; (sleep 20 | setsid script -qec 'vim memo.txt' /dev/null >/dev/null 2>&1 &); sleep 1.5",
    bad: ["EXINIT='set nu ai showmode'; (sleep 20 | setsid script -qec 'vim memo.txt' /dev/null >/dev/null 2>&1 &); sleep 1.5", "export EXINIT='set nu'; (sleep 20 | setsid script -qec 'vim memo.txt' /dev/null >/dev/null 2>&1 &); sleep 1.5", "export EXINIT='set nu ai showmode'"],
    hint: '변수에 넣은 뒤 export 해야 vi(자식 프로세스)가 받는다', exp: '<code>EXINIT=\'set nu ai showmode\'</code> 로 값을 넣고 <code>export EXINIT</code> 해야 그 쉘에서 실행한 vi 가 값을 받는다. export 하지 않은 쉘 변수는 자식 프로세스에 전달되지 않는다.' },
  { id: 's-wnew', tab: 'set', t: 'file', src: '6장 p.33', setup: "printf 'hello\\nworld\\n' > draft.txt", q: '<code>vi draft.txt</code> 로 열어 맨 끝에 <code>bye</code> 행을 추가하고, 원본 <code>draft.txt</code> 는 그대로 둔 채 <b>final.txt 라는 새 이름</b>으로 저장하세요.',
    st: '준비된 파일: <code>draft.txt</code> (<code>hello</code> / <code>world</code>)',
    steps: [['<code>final.txt</code> 가 생기고 끝에 <code>bye</code> 가 있음', "diff <(sed 's/[ \\t]*$//' final.txt) <(printf 'hello\\nworld\\nbye\\n') >/dev/null"],
      ['원본 <code>draft.txt</code> 는 바뀌지 않음', "diff <(sed 's/[ \\t]*$//' draft.txt) <(printf 'hello\\nworld\\n') >/dev/null"]],
    solve: 'vi draft.txt\nG  o  bye  Esc        # 끝 행 아래에 bye\n:w final.txt          # 새 이름으로 저장\n:q!                   # 원본은 저장하지 않고 끝내기',
    ans: String.raw`vk draft.txt 'Gobye\x1b:w final.txt\r:q!\r'`, bad: [String.raw`vk draft.txt 'Gobye\x1b:wq\r'`, String.raw`vk draft.txt 'Gobye\x1b:w final.txt\r:wq\r'`, 'true'],
    hint: ':w 파일명', exp: '<code>:w 파일명</code> 은 지금 내용을 지정한 파일로 저장한다. 그 뒤 <code>:wq</code> 를 하면 원본까지 바뀌므로 <code>:q!</code> 로 끝낸다.' },
  { id: 's-wforce', tab: 'set', t: 'file', src: '6장 p.33', setup: "printf 'v2 content\\nnew line\\n' > note.txt; printf 'v1 old\\n' > backup.txt", q: '<code>vi note.txt</code> 로 열어 지금 내용을 <b>이미 있는</b> <code>backup.txt</code> 에 <b>덮어써서</b> 저장하세요. 먼저 <code>:w backup.txt</code> 를 쳐 보고 왜 안 되는지도 확인해 보세요.',
    st: '준비된 파일: <code>note.txt</code> (<code>v2 content</code> / <code>new line</code>) · <code>backup.txt</code> (<code>v1 old</code>)',
    steps: [['<code>backup.txt</code> 가 <code>note.txt</code> 와 같은 내용', 'cmp -s note.txt backup.txt'], ['<code>note.txt</code> 는 그대로', "diff <(sed 's/[ \\t]*$//' note.txt) <(printf 'v2 content\\nnew line\\n') >/dev/null"]],
    solve: 'vi note.txt\n:w backup.txt      # E13: 파일이 있음 — 덮어쓰지 않는다\n:w! backup.txt     # 강제 저장(덮어쓰기)\n:q',
    ans: String.raw`vk note.txt ':w! backup.txt\r:q\r'`, bad: [String.raw`vk note.txt ':w backup.txt\r:q\r'`, 'true'],
    hint: '강제 저장은 느낌표', exp: '<code>:w 파일명</code> 은 같은 이름의 파일이 있으면 덮어쓰지 않는다(E13). <code>:w! 파일명</code> 은 강제로 저장(덮어쓰기)한다.' },
  { id: 's-date', tab: 'set', t: 'file', src: '6장 p.34', setup: "printf '== log ==\\nDATE\\nstarted\\n' > log.txt", q: '<code>vi log.txt</code> 로 열어 2행(<code>DATE</code>)을 쉘 명령 <code>date</code> 의 <b>실행 결과로 바꾸고</b> 저장 · 종료하세요.',
    st: '준비된 파일: <code>log.txt</code> (<code>== log ==</code> / <code>DATE</code> / <code>started</code>)',
    steps: [['2행이 <code>date</code> 출력(연도 · <code>KST</code>)으로 바뀜', "sed -n 2p log.txt | grep -Eq '20[0-9]{2}.*KST'"], ['1 · 3행은 그대로이고 모두 3행', "[ \"$(sed -n 1p log.txt)\" = '== log ==' ] && [ \"$(sed -n 3p log.txt)\" = 'started' ] && [ $(wc -l < log.txt) -eq 3 ]"]],
    solve: 'vi log.txt\n2G                 # 2행으로\n:.!date            # 현재 행을 date 결과로\n:wq',
    ans: String.raw`vk log.txt '2G:.!date\r:wq\r'`, bad: [String.raw`vk log.txt '2G:!date\r\x1b:wq\r'`, String.raw`vk log.txt '2G:r !date\r:wq\r'`],
    hint: ':.! 쉘명령', exp: '<code>:.! 쉘명령</code> 은 명령의 결과를 현재 위치(현재 행 자리)에 넣는다. <code>:! 쉘명령</code> 은 결과를 보여 주기만 한다.' },
  { id: 's-next', tab: 'set', t: 'file', src: '6장 p.33', setup: "printf 'apple\\n' > a.txt; printf 'banana\\n' > b.txt", q: '<code>vi a.txt b.txt</code> 로 두 파일을 한 번에 열고, <b>각 파일 끝</b>에 <code>END</code> 행을 추가해 <b>둘 다 저장</b>하세요. 다음 파일로는 <code>:n</code> 으로 넘어갑니다.',
    st: '준비된 파일: <code>a.txt</code> (<code>apple</code>) · <code>b.txt</code> (<code>banana</code>)',
    steps: [['<code>a.txt</code> 끝에 <code>END</code>', "diff <(sed 's/[ \\t]*$//' a.txt) <(printf 'apple\\nEND\\n') >/dev/null"], ['<code>b.txt</code> 끝에 <code>END</code>', "diff <(sed 's/[ \\t]*$//' b.txt) <(printf 'banana\\nEND\\n') >/dev/null"]],
    solve: 'vi a.txt b.txt\nGo END Esc   →   :w      # a.txt 저장 (안 하면 :n 이 거절된다)\n:n                       # 다음 파일 b.txt\nGo END Esc   →   :wq',
    ans: String.raw`vk 'a.txt b.txt' 'GoEND\x1b:w\r:n\rGoEND\x1b:wq\r'`, bad: [String.raw`vk 'a.txt b.txt' 'GoEND\x1b:wq\r'`, String.raw`vk 'a.txt b.txt' 'GoEND\x1b:n\rGoEND\x1b:wq\r:q!\r'`],
    hint: '저장한 뒤 :n', exp: '<code>:n</code> 은 vi 를 시작할 때 여러 파일을 지정했을 때 다음 파일로 옮겨 간다. 지금 파일을 저장하지 않으면 "마지막으로 저장한 뒤 바뀌었다"며 넘어가지 않으므로 먼저 <code>:w</code>.' },
];

const VIM_CSS = `
.vim-wrap { --vim-bg: #300A24; }
.vim-wrap.black { --vim-bg: #171421; }
.vim-top { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.vim-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
.vim-chip { border: 1px solid var(--line); background: var(--card); color: var(--sub); border-radius: 999px; padding: 5px 11px; font-size: 12.5px; cursor: pointer; font-family: var(--sans); }
.vim-chip.on { background: var(--band); color: var(--band-ink); border-color: var(--band); }
.vim-chip .n { opacity: .6; margin-left: 4px; }
.vim-nums { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 12px; }
.vim-nums button { min-width: 30px; height: 28px; border: 1px solid var(--line); background: var(--card); color: var(--sub); border-radius: 7px; font: 12px var(--mono); cursor: pointer; padding: 0 5px; }
.vim-nums button.ok { background: var(--ok-bg); color: var(--ok-ink); } .vim-nums button.on { background: var(--band); color: var(--band-ink); border-color: var(--band); }
.vim-grid { display: grid; grid-template-columns: minmax(340px, 1fr) minmax(0, 1fr); gap: 16px; align-items: start; }
@media (max-width: 900px) { .vim-grid { grid-template-columns: minmax(0, 1fr); } }
.vim-meta { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; font-size: 12px; color: var(--sub); margin-bottom: 8px; }
.vim-tag { background: var(--wait-bg); color: var(--wait-ink); border-radius: 6px; padding: 2px 7px; font-size: 11.5px; }
.vim-tag.kind { background: var(--sage-bg); color: var(--ok-ink); }
.vim-q { font-size: 15.5px; line-height: 1.6; margin: 4px 0 12px; color: var(--ink); }
.vim-q code, .vim-state code, .vim-exp code, .vim-res code, .vim-ref code, .vim-steps code, .vim-help code { font-family: 'Ubuntu Mono', var(--mono); font-size: 0.95em; background: rgba(0,0,0,.05); padding: 0 4px; border-radius: 4px; }
.vim-state { background: var(--bg); border-radius: 10px; padding: 9px 11px; font-size: 12.5px; color: var(--sub); margin-bottom: 12px; line-height: 1.6; }
.vim-help { font-size: 12px; color: var(--faint); margin: 6px 2px 0; line-height: 1.5; }
.vim-hint { margin-top: 10px; background: #FFF8DC; color: #6B5A10; border-radius: 10px; padding: 9px 11px; font-size: 13px; }
.vim-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 10px; } .vim-pair > div { min-width: 0; }
@media (max-width: 600px) { .vim-pair { grid-template-columns: minmax(0, 1fr); } }
.vim-lbl { font-size: 12px; color: var(--sub); margin: 0 0 3px 2px; } .vim-lbl b { color: var(--ink); }
.vim-file { margin: 0; background: #26232B; color: #EEE; border-radius: 10px; padding: 8px 10px 8px 0; overflow-x: auto; font: 14.5px/1.5 'Ubuntu Mono', 'D2Coding', var(--mono), monospace; white-space: pre; counter-reset: vl; }
.vim-file .l { display: block; min-height: 1.5em; } .vim-file .l::before { counter-increment: vl; content: counter(vl); display: inline-block; width: 2.6em; padding-right: .7em; text-align: right; color: #8A8296; user-select: none; }
.vim-file .cur { background: #EEE; color: #26232B; border-radius: 2px; } .vim-file .tab { color: #6E6878; }
.vim-file .hd { display: block; color: #C9BFD6; font-size: 12px; padding: 0 0 4px 12px; font-family: var(--sans); }
.vim-file.goal { background: #1F2A22; } .vim-file.goal .l::before { color: #7C9A82; }
.vim-file.mine { background: #2E2226; }
.vim-ans { width: 100%; box-sizing: border-box; font: 17px/1.5 'Ubuntu Mono', var(--mono); border: 1px solid var(--line); border-radius: 10px; padding: 9px 12px; background: var(--bg); color: var(--ink); resize: vertical; white-space: pre; }
.vim-keys2 { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 6px; }
.vim-keys2 button, .vim-keys button { font: 12px 'Ubuntu Mono', var(--mono); border: 1px solid var(--line); background: var(--card); border-radius: 7px; padding: 5px 9px; cursor: pointer; color: var(--ink); }
.vim-res { margin-top: 12px; border-radius: 12px; padding: 12px 13px; font-size: 13.5px; line-height: 1.65; }
.vim-res.good { background: var(--ok-bg); color: var(--ok-ink); } .vim-res.bad { background: var(--bad-bg); color: var(--bad-tag); } .vim-res.wait { background: var(--wait-bg); color: var(--wait-ink); }
.vim-res h4 { margin: 0 0 4px; font-size: 14.5px; }
.vim-res .vim-file { margin-top: 4px; }
.vim-exp { color: var(--ink); margin-top: 6px; }
.vim-kseq { font: 15px/1.6 'Ubuntu Mono', var(--mono); background: rgba(255,255,255,.6); color: var(--ink); border-radius: 7px; padding: 6px 9px; margin: 4px 0; white-space: pre-wrap; word-break: break-all; }
.vim-kseq .k { display: inline-block; background: #3A3640; color: #fff; border-radius: 4px; padding: 0 4px; margin: 0 1px; font-size: 12px; line-height: 1.5; }
.vim-diff { margin: 6px 0; font: 13.5px/1.5 'Ubuntu Mono', var(--mono); background: rgba(255,255,255,.6); color: var(--ink); border-radius: 7px; padding: 6px 0; max-height: 260px; overflow: auto; }
.vim-diff div { padding: 0 9px; white-space: pre; } .vim-diff .m { background: #FDE2E1; } .vim-diff .p { background: #DDF3E2; } .vim-diff .n { color: #888; display: inline-block; width: 4.5em; }
.vim-steps { list-style: none; margin: 12px 0 0; padding: 0; font-size: 14px; line-height: 1.6; } .vim-steps li { padding: 7px 10px; border-radius: 8px; background: var(--bg); margin-bottom: 6px; display: flex; gap: 8px; } .vim-steps li.ok { background: var(--ok-bg); color: var(--ok-ink); } .vim-steps li.ng { background: var(--bad-bg); color: var(--bad-tag); }
.vim-solve { margin: 4px 0 0; background: #26232B; color: #EEE; border-radius: 10px; padding: 10px 12px; font: 14px/1.55 'Ubuntu Mono', var(--mono); white-space: pre-wrap; }
.vim-term { border-radius: 12px; overflow: hidden; box-shadow: 0 8px 30px rgba(0,0,0,.22), 0 0 0 1px rgba(0,0,0,.35); background: var(--vim-bg); }
.vim-bar { height: 40px; background: #2B2B2B; display: flex; align-items: center; padding: 0 8px; position: relative; user-select: none; }
.vim-bar .ttl { position: absolute; left: 60px; right: 60px; text-align: center; color: #F2F2F2; font: 500 14px 'Ubuntu', var(--sans); pointer-events: none; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.vim-bar .ib { width: 30px; height: 28px; border-radius: 7px; color: #ddd; display: grid; place-items: center; font-size: 14px; }
.vim-bar .r { margin-left: auto; display: flex; gap: 10px; padding-right: 4px; }
.vim-bar .wb { width: 20px; height: 20px; border-radius: 50%; background: #424242; color: #eee; display: grid; place-items: center; font-size: 10px; }
.vim-bar .wb.x { background: #E95420; color: #fff; }
@media (max-width: 600px) { .vim-bar .ib { display: none; } .vim-bar .ttl { left: 12px; right: 96px; text-align: left; } }
.vim-screen { height: 460px; padding: 6px 4px 6px 10px; position: relative; }
@media (max-width: 900px) { .vim-screen { height: 360px; } }
.vim-screen .xterm-viewport { background: transparent !important; }
.vim-screen .xterm-viewport::-webkit-scrollbar { width: 10px; } .vim-screen .xterm-viewport::-webkit-scrollbar-thumb { background: rgba(255,255,255,.25); border-radius: 5px; }
.vim-over { position: absolute; inset: 0; display: grid; place-items: center; text-align: center; color: #eee; font: 14px/1.7 var(--sans); background: rgba(20,4,15,.82); padding: 20px; z-index: 5; }
.vim-over b { color: #fff; font-size: 15px; } .vim-over .pr-btn { margin-top: 10px; }
.vim-keys { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 8px; }
.vim-status { display: flex; flex-wrap: wrap; gap: 6px 14px; align-items: center; font-size: 12px; color: var(--sub); margin: 8px 2px 0; }
.vim-status .dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: var(--off); margin-right: 5px; vertical-align: 1px; }
.vim-status .dot.on { background: #3E8A60; } .vim-status .dot.wait { background: #D9A400; }
.vim-status a { color: var(--sub); cursor: pointer; text-decoration: underline; }
.vim-ref { width: 100%; border-collapse: collapse; }
.vim-ref td { padding: 5px 8px; border-bottom: 1px solid var(--line); vertical-align: top; font-size: 13px; word-break: break-word; }
.vim-ref td:first-child { font-family: 'Ubuntu Mono', var(--mono); font-size: 14px; white-space: nowrap; } .vim-ref td:last-child { color: var(--sub); font-size: 12px; }
.vim-ref tr.h td { font-family: var(--sans); font-weight: 700; color: var(--ink); background: var(--bg); font-size: 12.5px; }
.vim-wrap .pr-actions { flex-wrap: wrap; }
`;
const VIM_REASON = {
  runner: ['실행 서버가 꺼져 있습니다', '키 맞히기 · 실행 모드는 저장된 정답과 글자로 비교하고, 미션 · 설정은 모범 답을 볼 수 있습니다. 서버가 켜지면 저절로 연결됩니다.'],
  full: ['지금 자리가 다 찼습니다', '동시에 쓸 수 있는 인원이 꽉 찼어요. 잠시 뒤 다시 연결합니다.'],
  idle: ['10분 동안 터미널을 쓰지 않아 환경을 정리했습니다', '다시 연결하면 지금 문제의 새 파일로 시작합니다.'],
  life: ['30분이 지나 환경을 정리했습니다', '새 환경으로 다시 연결합니다.'],
  'other-tab': ['다른 창에서 터미널을 열었습니다', '한 사람이 터미널 하나만 쓸 수 있어 이 창의 연결은 끊겼어요.'],
  error: ['우분투 환경이 멈췄습니다', '메모리(256MB) · 프로세스(128개) 한도를 넘었거나 컨테이너를 띄우지 못했어요. 새 환경으로 다시 연결합니다.'],
};
const VIM_TABS = [['key', '키 맞히기'], ['ex', '실행 모드 · 치환'], ['edit', '직접 편집 미션'], ['set', '설정 · 파일'], ['free', '자유 터미널']];
const VIM_REF = [
  ['모드 (p.23)'], ['i I a A o O', '명령 → 입력 모드, Esc 로 복귀'], [': / ?', '명령 → 실행 모드, Enter · Esc 로 복귀'], ['ZZ · :wq · :q · :q!', '저장 후 종료 · 종료 · 저장 없이 종료'],
  ['커서 이동 (p.24)'], ['h j k l · w', '← ↓ ↑ → · 다음 단어 처음'], ['^ · $ · 0', '줄의 첫 문자 · 줄 끝 · 첫 번째 열'], ['gg · G · nG · :n', '첫 행 · 끝 행 · n번째 행'], ['H · M · L', '화면 첫 줄 · 중간 · 끝 줄'], ['Ctrl+b · Ctrl+f · Ctrl+d', '이전 화면 · 다음 화면 · 반 화면'],
  ['수정 · 삭제 (p.25~26)'], ['r · cw · #cw · s · #s', '한 글자 · 단어 끝까지 · # 단어 · Esc 까지 · # 글자'], ['cc · C', '행 전체 · 커서부터 행 끝까지 수정'], ['x · #x · dw · #dw', '글자 · 단어 삭제'], ['dd · #dd · D', '행 삭제(잘라 두기) · 행 끝까지 삭제'],
  ['취소 · 복사 · 기타 (p.27~29)'], ['u · U · :e!', '직전 취소 · 그 행 전부 취소 · 마지막 저장 상태로'], ['yy · #yy · p · P', '행 복사 · 아래에 · 위에 붙이기'], ['. · J · Ctrl+l · Ctrl+g', '직전 명령 반복 · 아래 행 연결 · 다시 그리기 · 행 번호'],
  ['실행 모드 (p.30~34)'], [':#y · :<범위>y · :#d · :<범위>d · :pu · :#pu', '복사 · 삭제 · 붙이기'], ['1,$ · 1,. · .,$ · ,-3 · 10,20', '범위 (. 현재 행 · $ 마지막 행)'],
  ['/문자열 · ?문자열 · n · N', '아래 · 위로 검색 · 같은 방향 · 반대 방향'], [':s/a/b/ · :%s/a/b/g · :<범위>s/a/b/gc', '현재 행 첫 번째 · 전체 · 범위 확인하며'],
  [':r 파일 · :w 파일 · :w! 파일 · :e 파일 · :n', '읽어 넣기 · 다른 이름 저장 · 강제 저장 · 전환 · 다음 파일'], [':! 명령 · :.! 명령 · :sh', '쉘 명령 실행 · 결과를 현재 위치에 · 쉘로 (exit 로 복귀)'],
  ['설정 (p.35~36)'], [':set nu · nonu · ts=4 · list · ai', '행 번호 · 탭 칸 수 · 특수문자 표시 · 자동 들여쓰기'], ['~/.exrc · EXINIT', 'set 명령만, 주석은 " · export EXINIT'],
];
const VIM_FREE = { id: '__free', tab: 'free', file: 'memo.txt' };
const VIM_FREE_SETUP = "printf 'Hello vim!\\nThis is a practice file.\\nTry dd, yy, p, u and :wq.\\n' > memo.txt\n"
  + "printf '#include <stdio.h>\\n\\nint main(void)\\n{\\n    printf(\"hello\\\\n\");\\n    return 0;\\n}\\n' > hello.c\n"
  + "seq -f 'line %g' 1 100 > lines.txt\nprintf -- '--\\nOSS\\n' > sign.txt";
const VIM_MAX_KEYS = 600;   // 글자. 검사 스크립트가 서버 한도(8KB) 안에 들도록

let VIM = null;   // 화면 상태 (mount 마다 새로)

function vimQuestions() { return VIM_Q.filter(q => q.tab === VIM.tab && (VIM.topic === 'all' || q.t === VIM.topic)); }
function vimCur() { return VIM.tab === 'free' ? null : VIM.list[VIM.i] || null; }

// ── 키 표기 · 채점 스크립트 (확인 도구 check-vim.mjs 도 이 함수들을 쓴다) ──
function vimB64(s) { const u = new TextEncoder().encode(s); let b = ''; for (const c of u) b += String.fromCharCode(c); return btoa(b); }
/** 사용자 표기 → vim 에 넣을 키. ⎋ · <Esc> = Esc, ⏎ · <Enter> · <CR> = Enter, <C-x> = Ctrl+x.
 *  줄바꿈은 구분용 — 줄의 처음(또는 그 줄의 마지막 Esc · Enter 다음)이 ':' '/' '?' 이면 줄 끝에 Enter 를 붙인다 (예: A;⎋:wq → 끝에 Enter) */
function vimRaw(s) {
  return String(s == null ? '' : s).replace(/\r/g, '').split('\n').map(line => {
    const k = line.replace(/<(esc|enter|cr|return)>|⎋|⏎|<c-([a-z])>/gi, (m, a, c) => c ? String.fromCharCode(c.toLowerCase().charCodeAt(0) - 96) : (m === '⎋' || /^esc$/i.test(a || '')) ? '\x1b' : '\r');
    const tail = k.slice(Math.max(k.lastIndexOf('\r'), k.lastIndexOf('\x1b')) + 1);     // 마지막 Enter · Esc 뒤가 명령 줄이면 Enter 를 붙인다
    return /^[:/?]/.test(tail) ? k + '\r' : k;
  }).join('');
}
/** 글자 비교(실행 서버 없을 때): 끝의 Esc 는 있든 없든 같게 */
function vimTextKey(s) { return vimRaw(s).replace(/\x1b+$/, ''); }
function vimTextOk(q, s) { const k = vimTextKey(s); return !!k && [q.ans, ...q.alt].some(a => vimTextKey(a) === k); }
/** ▮ 로 표시한 커서 자리 → { text, line, col(바이트) } */
function vimSplit(start) {
  const i = start.indexOf('▮');
  if (i < 0) return { text: start, line: 1, col: 1 };
  const ls = start.slice(0, i).split('\n');
  return { text: start.slice(0, i) + start.slice(i + 1), line: ls.length, col: new TextEncoder().encode(ls[ls.length - 1]).length + 1 };
}
function vimPost(q) {
  const w = ':w! .res\r:qa!\r';
  if (q.mode === 'mark') return '\x1b\x1bi▮\x1b' + w;
  if (q.mode === 'opt') return `\x1b\x1b:call writefile(map(split('${q.opts}'), 'v:val."=".eval("&".v:val)'), '.res')\r:qa!\r`;
  return '\x1b\x1b' + w;
}
/** 새 임시 폴더에서 진짜 vim 에 키를 넣고 결과를 "\n<표시>B 종료코드\nR|Q\n내용\n<표시>E" 로 낸다 (R = vim 이 열려 있었음, Q = 사용자가 끝냄) */
function vimRunScript(q, raw, mark) {
  const s = vimSplit(q.start), keys = vimRaw(q.pre || '') + raw + vimPost(q);
  const run = `stty rows 24 cols 80 2>/dev/null\nexec vim -N -u NONE -i NONE -n -c 'call cursor(${s.line},${s.col})' -c 'call feedkeys(join(readfile(".k","b"),"\\n"),"t")' ${q.file}\n`;
  return `d=$(mktemp -d); cd "$d"\n` + (q.setup ? `( ${q.setup}\n) >/dev/null 2>&1\n` : '')
    + `printf %s '${vimB64(s.text)}' | base64 -d > ${q.file}\nprintf %s '${vimB64(keys)}' | base64 -d > .k\nprintf %s '${vimB64(run)}' | base64 -d > .run\n`
    + `TERM=dumb timeout -k 1 6 script -qec 'sh .run' /dev/null </dev/null >/dev/null 2>&1; r=$?\n`
    + `printf '\\n${mark}B %s\\n' "$r"; if [ -f .res ]; then echo R; cat .res; else echo Q; cat ${q.file}; fi; printf '\\n${mark}E\\n'; exit 0\n`;
}
function vimParse(out, mark) {
  const m = new RegExp(`\\n${mark}B (\\d+)\\n([RQ])\\n([\\s\\S]*?)\\n${mark}E`).exec('\n' + out);
  return m ? { code: +m[1], quit: m[2] === 'Q', text: m[3] } : null;
}
/** 줄 끝 공백과 끝의 빈 줄은 무시한다 */
function vimNorm(s) { return String(s).replace(/\r/g, '').split('\n').map(l => l.replace(/[ \t]+$/, '')).join('\n').replace(/\n+$/, ''); }
function vimResOk(q, r) { return !!r && r.code !== 124 && r.code !== 137 && r.quit === (q.mode === 'file') && vimNorm(r.text) === vimNorm(q.want); }
/** 미션: 홈의 파일을 읽고, vim 이 아직 열려 있는지도 본다 */
function vimEditScript(q, mark) { return `cd ~\nprintf '\\n${mark}B\\n'; if [ -f ${q.file} ]; then echo F; cat ${q.file}; else echo N; fi; printf '\\n${mark}E\\n'; ${VIM_RUNNING} && echo '${mark}VIM'; exit 0\n`; }
function vimEditParse(out, mark) {
  const m = new RegExp(`\\n${mark}B\\n([FN])\\n([\\s\\S]*?)\\n${mark}E`).exec('\n' + out);
  return m ? { file: m[1] === 'F', text: m[2], vim: out.includes(mark + 'VIM') } : null;
}
function vimStepScript(q, mark) { return 'cd ~\n' + q.steps.map(([, t], i) => `( ${t} ) >/dev/null 2>&1 && echo "${mark}${i} ok" || echo "${mark}${i} no"`).join('\n') + '\nexit 0\n'; }
/** 준비 스크립트: 추가 파일 + (키 · 실행 · 미션) 처음 파일을 홈에 */
function vimSetupOf(q) {
  if (!q) return VIM_FREE_SETUP;
  let s = q.setup || '';
  if (q.start != null) s += `\nprintf %s '${vimB64(vimSplit(q.start).text)}' | base64 -d > ${q.file}`;
  return s;
}
/** 줄 단위 차이 (LCS) → [{ t: ' ' | '-' | '+', s, a(목표 행 번호), b(내 행 번호) }] */
function vimDiff(want, got) {
  const A = vimNorm(want).split('\n'), B = vimNorm(got).split('\n'), n = A.length, m = B.length;
  const L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && A[i] === B[j]) { out.push({ t: ' ', s: A[i], a: i + 1, b: j + 1 }); i++; j++; }
    else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) { out.push({ t: '+', s: B[j], b: j + 1 }); j++; }
    else { out.push({ t: '-', s: A[i], a: i + 1 }); i++; }
  }
  return out;
}

// ── 채점 ──
function vimMark() { return '@' + Math.random().toString(36).slice(2, 10) + '@'; }
function vimSay(t) { const el = VIM && VIM.root.querySelector('#vim-say'); if (el) el.textContent = t || ''; }
async function vimGrade() {
  const q = vimCur(); if (!q || VIM.grading || VIM.busy) return;
  vimSay('');
  const on = VIM.conn === 'on';
  let raw = '';
  if (q.tab === 'key' || q.tab === 'ex') {
    const typed = VIM.drafts[q.id] || '';
    raw = vimRaw(typed);
    if (!raw.trim()) { vimSay('누를 키를 먼저 쓰세요.'); const ta = VIM.root.querySelector('#vim-ans'); if (ta) ta.focus(); return; }
    if (raw.length > VIM_MAX_KEYS) { vimSay(`키가 너무 깁니다 (${VIM_MAX_KEYS}글자까지).`); return; }
    if (!on) { vimDone(q, { ok: vimTextOk(q, typed), how: 'text', typed }); return; }
  } else if (!on) return;
  const mark = vimMark();
  VIM.grading = true; VIM.done = { wait: true }; vimRenderResult(); vimSync();
  const script = q.tab === 'set' ? vimStepScript(q, mark) : q.tab === 'edit' ? vimEditScript(q, mark) : vimRunScript(q, raw, mark);
  const r = await vimCheck(script);
  if (!VIM) return;
  VIM.grading = false;
  if (vimCur() !== q) { vimSync(); return; }
  if (r.err) {
    if (q.tab === 'key' || q.tab === 'ex') vimDone(q, { ok: vimTextOk(q, VIM.drafts[q.id] || ''), how: 'text', typed: VIM.drafts[q.id] || '', err: r.err });
    else { VIM.done = null; vimRenderResult(); vimSync(); vimSay(`채점하지 못했습니다 (${r.err}). 잠시 뒤 다시 눌러 주세요.`); }
    return;
  }
  if (q.tab === 'set') { const st = q.steps.map((_, i) => r.out.includes(`${mark}${i} ok`)); vimDone(q, { ok: st.every(Boolean), st }); return; }
  if (q.tab === 'edit') { const e = vimEditParse(r.out, mark); vimDone(q, { ok: !!e && e.file && vimNorm(e.text) === vimNorm(q.want), e }); return; }
  const res = vimParse(r.out, mark);
  vimDone(q, { ok: vimResOk(q, res), res, typed: VIM.drafts[q.id] || '' });
}
function vimDone(q, d) {
  VIM.done = d; if (d.ok) VIM.solved.add(q.id);
  vimRenderResult(); vimRenderNums(); vimSync();
  const el = VIM.root.querySelector('#vim-res'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function vimReveal() { const q = vimCur(); if (!q) return; VIM.done = { reveal: true }; vimRenderResult(); vimSync(); }
function vimHint() { VIM.hint = !VIM.hint; const q = vimCur(), el = VIM.root.querySelector('#vim-hint'); if (el && q) el.innerHTML = VIM.hint ? `<div class="vim-hint">💡 ${escHtml(q.hint)}</div>` : ''; }
function vimGo(i) { if (!VIM.list.length) return; VIM.i = (i + VIM.list.length) % VIM.list.length; VIM.at[VIM.tab] = VIM.i; vimLoad(); }
function vimNext() { vimGo(VIM.i + 1); }
function vimPrev() { vimGo(VIM.i - 1); }
function vimTopic(k) { VIM.topic = k; VIM.list = vimQuestions(); VIM.i = 0; vimRenderChips(); vimLoad(); }
function vimSetTab(v) {
  VIM.tab = v; VIM.topic = 'all'; VIM.list = v === 'free' ? [] : vimQuestions(); VIM.i = Math.min(VIM.at[v] || 0, Math.max(0, VIM.list.length - 1));
  VIM.root.querySelectorAll('#vim-tabs button').forEach(x => x.classList.toggle('active', x.dataset.v === v));
  vimRenderChips(); vimLoad();
}
function vimFresh(setup) { VIM.freshId++; VIM.busy = true; vimSend({ t: 'fresh', id: VIM.freshId, setup }); return VIM.freshId; }
function vimReset() { if (!VIM || VIM.conn !== 'on' || VIM.busy) return; VIM.openAfter = null; VIM.loadedQ = (vimCur() || VIM_FREE).id; vimFresh(vimSetupOf(vimCur())); vimSync(); }
function vimLoad() {
  VIM.done = null; VIM.hint = false; VIM.openAfter = null;
  const q = vimCur(), id = (q || VIM_FREE).id;
  if (VIM.conn === 'on' && VIM.loadedQ !== id) { VIM.loadedQ = id; vimFresh(vimSetupOf(q)); }
  vimRenderNums(); vimRenderLeft();
}
/** 터미널에서 vim 으로 연다. 키 · 실행 모드는 새 환경(처음 파일)에서 커서 자리까지 맞추고 이미 친 키(pre)도 넣는다 */
async function vimOpen(file) {
  if (!VIM || VIM.conn !== 'on' || VIM.busy) return;
  const q = vimCur();
  const focus = () => { if (VIM && VIM.term) { VIM.term.focus(); if (window.innerWidth <= 900) VIM.root.querySelector('.vim-term').scrollIntoView({ block: 'center', behavior: 'smooth' }); } };
  if (q && (q.tab === 'key' || q.tab === 'ex')) {
    const s = vimSplit(q.start);
    VIM.openAfter = { fid: vimFresh(vimSetupOf(q)), cmd: `vim -c 'call cursor(${s.line},${s.col})' ${q.file}\r`, pre: q.pre ? vimRaw(q.pre) : '' };
    vimSync(); focus(); return;
  }
  const f = file || (q && q.file);
  if (!f) return;
  const m = vimMark(), r = await vimCheck(`${VIM_RUNNING} && echo '${m}'; exit 0`);
  if (!VIM) return;
  if (r.out && r.out.includes(m)) { vimSay('터미널에 vim 이 이미 열려 있습니다. 그대로 쓰거나, 끝낸 뒤(Esc 다음 :q!) 다시 누르세요.'); focus(); return; }
  vimPredDrop(); vimSend({ t: 'in', d: '\x15cd ~; vim ' + f + '\r' }); focus();
}
function vimAfterFreshOpen(m) {
  const o = VIM.openAfter; if (!o || o.fid !== m.id) return;
  VIM.openAfter = null;
  setTimeout(() => { if (!VIM || VIM.freshId !== o.fid) return; vimSend({ t: 'in', d: o.cmd }); if (o.pre) setTimeout(() => { if (VIM && VIM.freshId === o.fid) vimSend({ t: 'in', d: o.pre }); }, 900); }, 350);
}

// ── 터미널 연결 (1_리눅스_명령.js · 2_쉘_스크립트.js 와 같은 방식) ──
let vimXtermP = null;
function vimLoadXterm() {
  if (window.Terminal && window.FitAddon) return Promise.resolve();
  if (vimXtermP) return vimXtermP;
  const add = (tag, attrs) => new Promise((res, rej) => { const el = document.createElement(tag); Object.assign(el, attrs); el.onload = res; el.onerror = () => rej(new Error(attrs.src || attrs.href)); document.head.appendChild(el); });
  vimXtermP = Promise.all([
    add('link', { rel: 'stylesheet', href: '/vendor/xterm/xterm.css' }),
    add('link', { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Ubuntu+Mono:wght@400;700&family=Ubuntu:wght@500&display=swap' }).catch(() => {}),
    add('script', { src: '/vendor/xterm/xterm.js' }).then(() => add('script', { src: '/vendor/xterm/addon-fit.js' })),
  ]).then(() => (document.fonts ? Promise.all([document.fonts.load('16px "Ubuntu Mono"'), document.fonts.load('bold 16px "Ubuntu Mono"')]).catch(() => {}) : null));
  return vimXtermP;
}

function vimMount(root) {
  if (VIM) vimTeardown();
  if (!document.getElementById('vim-style')) { const st = document.createElement('style'); st.id = 'vim-style'; st.textContent = VIM_CSS; document.head.appendChild(st); }
  VIM = { root, tab: 'key', topic: 'all', i: 0, at: {}, list: [], done: null, hint: false, grading: false, solved: new Set(), drafts: {}, black: false, openAfter: null,
    ws: null, conn: 'off', reason: null, term: null, fit: null, left: 0, leftAt: 0, editAt: 0, freshId: 0, checkId: 0, pending: new Map(), loadedQ: null, timers: [], retry: null, busy: false };
  VIM.list = vimQuestions();
  root.innerHTML = `<div class="vim-wrap" id="vim-wrap">
    <div class="vim-top">
      <div class="pr-seg" id="vim-tabs">${VIM_TABS.map(([v, n]) => `<button data-v="${v}" class="${v === 'key' ? 'active' : ''}">${n}</button>`).join('')}</div>
      <div class="pr-seg" id="vim-theme"><button data-t="p" class="active">우분투 보라</button><button data-t="b">검정</button></div>
    </div>
    <div class="vim-chips" id="vim-chips"></div>
    <div class="vim-nums" id="vim-nums"></div>
    <div class="vim-grid">
      <div id="vim-left"></div>
      <div>
        <div class="vim-term">
          <div class="vim-bar"><span class="ib">⊞</span><div class="ttl" id="vim-ttl">oss@Ubuntu: ~</div><div class="r"><span class="ib">⌕</span><span class="ib">☰</span><span class="wb">–</span><span class="wb">□</span><span class="wb x">✕</span></div></div>
          <div class="vim-screen" id="vim-screen"><div class="vim-over" id="vim-over"><div><b>터미널 준비 중…</b></div></div></div>
        </div>
        <div class="vim-keys" id="vim-keys">${[['Esc', '\x1b'], [':wq ⏎', '\x1b:wq\r'], [':q! ⏎', '\x1b:q!\r'], ['Ctrl+C', '\x03'], ['↑', '\x1b[A'], ['↓', '\x1b[B'], ['Tab', '\t']].map(([n, s]) => `<button data-k="${encodeURIComponent(s)}">${n}</button>`).join('')}</div>
        <div class="vim-status" id="vim-status"></div>
      </div>
    </div></div>`;
  root.querySelector('#vim-left').addEventListener('input', () => { VIM.editAt = Date.now(); if (VIM.conn === 'off' && VIM.reason === 'idle') vimReconnect(); });
  root.querySelector('#vim-tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) vimSetTab(b.dataset.v); });
  root.querySelector('#vim-theme').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    VIM.black = b.dataset.t === 'b';
    root.querySelector('#vim-wrap').classList.toggle('black', VIM.black);
    root.querySelectorAll('#vim-theme button').forEach(x => x.classList.toggle('active', x === b));
    if (VIM.term) VIM.term.options.theme = vimTheme();
  });
  root.querySelector('#vim-keys').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; vimPredDrop(); vimSend({ t: 'in', d: decodeURIComponent(b.dataset.k) }); if (VIM.term) VIM.term.focus(); });
  vimRenderChips(); vimRenderNums(); vimRenderLeft(); vimRenderStatus();
  // 화면에서 빠지면(다른 연습 · 페이지로 이동) 연결을 닫는다 — 실행기 쪽 컨테이너는 5분 유예
  VIM.timers.push(setInterval(() => { if (VIM && !VIM.root.isConnected) vimTeardown(); else if (VIM && VIM.conn === 'on') vimRenderStatus(); }, 1000));
  vimLoadXterm().then(() => { if (VIM && VIM.root === root) { vimInitTerm(); vimConnect(); } })
    .catch(() => { vimOver('<b>터미널 화면을 불러오지 못했습니다</b><br>키 맞히기 · 실행 모드는 저장된 정답과 글자로 비교합니다.'); VIM.conn = 'off'; VIM.reason = 'runner'; vimRenderStatus(); vimSync(); });
}

function vimTeardown() {
  if (!VIM) return;
  VIM.timers.forEach(clearInterval); clearTimeout(VIM.retry); clearTimeout(VIM.predT);
  if (VIM.ws) { try { VIM.ws.onclose = null; VIM.ws.close(); } catch (e) { /* 무시 */ } }
  if (VIM.term) { try { VIM.term.dispose(); } catch (e) { /* 무시 */ } }
  if (VIM.ro) VIM.ro.disconnect();
  VIM = null;
}

function vimTheme() {
  return { background: VIM && VIM.black ? '#171421' : '#300A24', foreground: '#FFFFFF', cursor: '#FFFFFF', cursorAccent: '#300A24', selectionBackground: 'rgba(255,255,255,.3)',
    black: '#2E3436', red: '#CC0000', green: '#4E9A06', yellow: '#C4A000', blue: '#3465A4', magenta: '#75507B', cyan: '#06989A', white: '#D3D7CF',
    brightBlack: '#555753', brightRed: '#EF2929', brightGreen: '#8AE234', brightYellow: '#FCE94F', brightBlue: '#729FCF', brightMagenta: '#AD7FA8', brightCyan: '#34E2E2', brightWhite: '#EEEEEC' };
}
function vimInitTerm() {
  const el = VIM.root.querySelector('#vim-screen');
  const term = new window.Terminal({ fontFamily: '"Ubuntu Mono", "D2Coding", "Noto Sans Mono CJK KR", monospace', fontSize: window.innerWidth < 600 ? 14 : 16, lineHeight: 1.05,
    cursorBlink: true, scrollback: 3000, theme: vimTheme(), allowProposedApi: false, convertEol: false, drawBoldTextInBrightColors: true });
  const fit = new window.FitAddon.FitAddon();
  term.loadAddon(fit);
  term.open(el);
  VIM.term = term; VIM.fit = fit;
  try { fit.fit(); } catch (e) { /* 무시 */ }
  term.onData(d => { if (vimSend({ t: 'in', d })) vimPredict(d); });
  term.onTitleChange(t => { const x = VIM && VIM.root.querySelector('#vim-ttl'); if (x && t) x.textContent = t; });
  term.onResize(({ cols, rows }) => vimSend({ t: 'resize', cols, rows }));
  if (window.ResizeObserver) { VIM.ro = new ResizeObserver(() => { try { fit.fit(); } catch (e) { /* 무시 */ } }); VIM.ro.observe(el); }
}

function vimOver(html) {
  const el = VIM && VIM.root.querySelector('#vim-over'); if (!el) return;
  if (html == null) { el.style.display = 'none'; return; }
  el.style.display = ''; el.innerHTML = `<div>${html}</div>`;
}

// ── 연결 ──
function vimSend(m) { if (VIM && VIM.ws && VIM.ws.readyState === 1 && VIM.conn === 'on') { VIM.ws.send(JSON.stringify(m)); return true; } return false; }
async function vimConnect() {
  if (!VIM || (VIM.ws && VIM.ws.readyState <= 1)) return;
  clearTimeout(VIM.retry);
  VIM.conn = 'wait'; vimRenderStatus();
  vimOver('<b>우분투에 연결하는 중…</b>');
  // 실행 서버가 꺼져 있으면 웹소켓을 열지 않고 10초 뒤 다시 본다
  let st = null;
  try { const r = await fetch('/api/shell/status', { credentials: 'same-origin' }); st = r.ok ? await r.json() : null; } catch (e) { st = null; }
  if (!VIM || (VIM.ws && VIM.ws.readyState <= 1)) return;
  if (!st || !st.enabled || !st.online) {
    VIM.conn = 'off'; VIM.reason = 'runner'; vimRenderStatus(); vimSync();
    vimOver(`<b>${VIM_REASON.runner[0]}</b><br>${VIM_REASON.runner[1]}`);
    VIM.retry = setTimeout(vimConnect, 10000);
    return;
  }
  const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/shell/term');
  VIM.ws = ws;
  ws.onopen = () => { ws.send(JSON.stringify({ t: 'open', cols: VIM.term.cols, rows: VIM.term.rows, setup: vimSetupOf(vimCur()) })); VIM.conn = 'open'; };
  ws.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; } vimOnMsg(m); };
  ws.onclose = () => {
    if (!VIM || VIM.ws !== ws) return;
    VIM.ws = null;
    const r = VIM.reason;
    VIM.conn = 'off'; VIM.busy = false; VIM.openAfter = null; vimRenderStatus(); vimSync();
    for (const [, f] of VIM.pending) f({ code: -1, out: '', err: '연결 끊김' });
    VIM.pending.clear();
    if (r === 'idle' && Date.now() - VIM.editAt < 120000) { vimReconnect(); return; }     // 터미널은 안 썼지만 왼쪽에서 쓰는 중
    if (r === 'other-tab' || r === 'idle') { vimOver(`<b>${VIM_REASON[r][0]}</b><br>${VIM_REASON[r][1]}<br><button class="pr-btn indigo" onclick="vimReconnect()">다시 연결</button>`); return; }
    const [h, s] = VIM_REASON[r] || ['연결이 끊겼습니다', '다시 연결합니다.'];
    vimOver(`<b>${h}</b><br>${s}`);
    VIM.retry = setTimeout(vimConnect, r === 'runner' || r === 'full' ? 10000 : 1500);
  };
}
function vimReconnect() { if (!VIM) return; VIM.reason = null; VIM.loadedQ = null; vimConnect(); }

function vimOnMsg(m) {
  switch (m.t) {
    case 'ready': {
      VIM.conn = 'on'; VIM.reason = null; VIM.left = m.left || 0; VIM.leftAt = Date.now();
      vimOver(null);
      const id = (vimCur() || VIM_FREE).id;
      if (!m.resumed) { vimClear(); VIM.loadedQ = id; vimAfterFresh(); }
      else if (VIM.loadedQ !== id) { VIM.loadedQ = id; vimFresh(vimSetupOf(vimCur())); }     // 다른 연습 · 새로고침 뒤 다시 붙음 → 지금 문제로 새 환경
      vimRenderStatus(); vimSync();
      break;
    }
    case 'out': {
      const bin = atob(m.d), u8 = new Uint8Array(bin.length);
      for (let k = 0; k < bin.length; k++) u8[k] = bin.charCodeAt(k);
      VIM.term.write(vimPredMatch(u8));
      break;
    }
    case 'freshed': {
      if (m.id !== VIM.freshId) break;
      vimClear();
      if (!m.ok) VIM.term.write(`\x1b[31m# 준비 스크립트 오류: ${String(m.out || '').replace(/\n/g, '\r\n')}\x1b[0m\r\n`);
      vimAfterFresh();
      VIM.busy = false; vimSync();
      vimAfterFreshOpen(m);
      break;
    }
    case 'checked': { const f = VIM.pending.get(m.id); if (f) { VIM.pending.delete(m.id); f(m); } break; }
    case 'closed': VIM.reason = m.reason; break;
  }
}
/** 화면 지우기 — term.reset() 은 쓰기 대기열을 건너뛰어 화면 갱신이 꼬일 수 있어 RIS 이스케이프로 순서대로 */
function vimClear() { vimPredDrop(); VIM.term.write('\x1bc'); }

/* ── 입력 글자 미리 보여주기 (mosh 방식, 2_쉘_스크립트.js 와 같음) — 일반 화면일 때만(vim 같은 전체 화면에서는 끔) ── */
function vimPredict(d) {
  const t = VIM.term, b = t && t.buffer.active;
  if (!b || VIM.busy || d.length !== 1 || d < ' ' || d > '~' || b.type !== 'normal' || b.cursorX >= t.cols - 2) return;
  t.write(d); VIM.pred = (VIM.pred || '') + d;
  clearTimeout(VIM.predT); VIM.predT = setTimeout(vimPredUndo, 1200);
}
function vimPredUndo() { const n = (VIM && VIM.pred || '').length; if (n) VIM.term.write(`\x1b[${n}D\x1b[${n}X`); vimPredDrop(); }
function vimPredDrop() { if (!VIM) return; VIM.pred = ''; clearTimeout(VIM.predT); }
function vimPredMatch(u8) {
  const p = VIM.pred; if (!p) return u8;
  let i = 0; while (i < p.length && i < u8.length && u8[i] === p.charCodeAt(i)) i++;
  VIM.pred = p.slice(i); u8 = u8.subarray(i);
  if (VIM.pred && u8.length) vimPredUndo(); else if (!VIM.pred) clearTimeout(VIM.predT);
  return u8;
}
/** 새 환경이 준비된 뒤 안내 한 줄 */
function vimAfterFresh() {
  const q = vimCur();
  VIM.term.write(`\x1b[2m# ${q ? VIM.i + 1 + '번 문제용 새 환경' + (q.file ? ` — ~/${q.file}` : '') : '자유 연습 — memo.txt · hello.c · lines.txt · sign.txt'}\x1b[0m\r\n`);
}
function vimCheck(cmd) {
  return new Promise(res => {
    const id = ++VIM.checkId;
    VIM.pending.set(id, res);
    if (!vimSend({ t: 'check', id, cmd })) { VIM.pending.delete(id); res({ code: -1, out: '', err: '연결 안 됨' }); }
    setTimeout(() => { if (VIM && VIM.pending.has(id)) { VIM.pending.delete(id); res({ code: -1, out: '', err: '시간 초과' }); } }, 20000);
  });
}

// ── 화면 ──
function vimRenderChips() {
  const el = VIM.root.querySelector('#vim-chips'), all = VIM_Q.filter(q => q.tab === VIM.tab);
  el.innerHTML = all.length < 8 ? '' : VIM_TOPICS.map(([k, nm]) => { const n = k === 'all' ? all.length : all.filter(q => q.t === k).length; return n ? `<button class="vim-chip ${VIM.topic === k ? 'on' : ''}" onclick="vimTopic('${k}')">${nm}<span class="n">${n}</span></button>` : ''; }).join('');
}
function vimRenderNums() {
  VIM.root.querySelector('#vim-nums').innerHTML = VIM.list.map((q, i) => `<button class="${VIM.solved.has(q.id) ? 'ok' : ''} ${i === VIM.i ? 'on' : ''}" onclick="vimGo(${i})" aria-label="${i + 1}번 문제${VIM.solved.has(q.id) ? ' (맞힘)' : ''}">${i + 1}${VIM.solved.has(q.id) ? '✓' : ''}</button>`).join('');
}
function vimRenderStatus() {
  const el = VIM && VIM.root.querySelector('#vim-status'); if (!el) return;
  const c = VIM.conn, mm = Math.max(0, VIM.left - (Date.now() - VIM.leftAt));
  const txt = c === 'on' ? '연결됨 · Ubuntu 24.04 LTS · vim 9.1 · 격리 컨테이너 (네트워크 없음)' : c === 'off' ? (VIM.reason === 'runner' ? '실행 서버 꺼짐' : '연결 끊김') : '연결하는 중';
  el.innerHTML = `<span><span class="dot ${c === 'on' ? 'on' : c === 'off' ? '' : 'wait'}"></span>${txt}</span>` + (c === 'on' ? `<span>남은 시간 <b>${String(Math.floor(mm / 60000)).padStart(2, '0')}:${String(Math.floor(mm / 1000) % 60).padStart(2, '0')}</b></span><a onclick="vimReset()">환경 초기화</a>` : '');
}
/** 연결 · 준비 상태가 바뀔 때 단추와 안내만 고친다(입력 중인 칸을 다시 그리지 않는다) */
function vimSync() {
  if (!VIM) return;
  const q = vimCur(), on = VIM.conn === 'on', R = VIM.root, g = R.querySelector('#vim-grade'), h = R.querySelector('#vim-help');
  const canOff = q && (q.tab === 'key' || q.tab === 'ex');
  if (g) g.disabled = VIM.grading || VIM.busy || !(on || canOff);
  R.querySelectorAll('.vim-open').forEach(b => { b.disabled = !on || VIM.busy || VIM.grading; });
  if (h) h.innerHTML = VIM.busy ? '새 환경 준비 중…' : !q ? (on ? '' : '실행 서버에 연결되면 터미널에서 vim 을 쓸 수 있습니다.')
    : !on ? (canOff ? '실행 서버에 연결되지 않아 정답 · 다른 정답과 글자로 비교합니다.' : '실행 서버에 연결되지 않아 지금은 모범 답만 볼 수 있습니다.')
      : canOff ? 'Enter = 채점 · Shift+Enter = 다음 명령을 새 줄에. <code>:</code> <code>/</code> <code>?</code> 명령은 줄 끝에 Enter 가 저절로 들어갑니다(뒤에 다른 키를 이어 쓰려면 ⏎). 진짜 vim 에 넣어 본 <b>결과</b>로 채점하므로 다른 키라도 결과가 같으면 정답.'
        : q.tab === 'edit' ? `[터미널에서 vim 열기] → 고친 뒤 <code>:wq</code> 로 저장 · 종료 → [채점]. 처음부터 다시 하려면 아래 "환경 초기화".` : '터미널에서 다 한 뒤 [확인]을 누르세요.';
}
/** 파일 내용 화면 (행 번호, ▮ = 커서 — 바로 뒤 글자를 반전) */
function vimFileHtml(text, cls, head) {
  const lines = vimNorm(text).split('\n');
  const body = lines.map(l => {
    const i = l.indexOf('▮'), e = s => escHtml(s).replace(/\t/g, '<span class="tab">→   </span>');
    const inner = i < 0 ? e(l) : e(l.slice(0, i)) + `<span class="cur">${l[i + 1] ? e(l[i + 1]) : ' '}</span>` + e(l.slice(i + 2));
    return `<span class="l">${inner || ''}</span>`;
  }).join('');
  return `<pre class="vim-file ${cls || ''}">${head ? `<span class="hd">${head}</span>` : ''}${body}</pre>`;
}
/** 키 표기를 화면용으로: Esc · Enter · Ctrl 은 작은 단추 모양 */
function vimKeysHtml(s) {
  return `<div class="vim-kseq">${String(s == null ? '' : s).replace(/\r/g, '').split('\n').map(line => {     // 줄마다 따로(줄 구분이 뜻을 가진다)
    let out = '';
    for (const ch of vimRaw(line)) {
      if (ch === '\x1b') out += '<span class="k">Esc</span>';
      else if (ch === '\r') out += '<span class="k">Enter</span>';
      else if (ch < ' ') out += `<span class="k">Ctrl+${String.fromCharCode(ch.charCodeAt(0) + 96)}</span>`;
      else out += ch === ' ' ? '␣' : escHtml(ch);
    }
    return out;
  }).join('<br>')}</div>`;
}
function vimGoalHtml(q) {
  if (q.mode === 'opt') return `<div class="vim-lbl"><b>목표</b></div><div class="vim-state" style="margin:0">${q.goal}</div>`;
  const lbl = q.mode === 'mark' ? '목표 — 커서 자리' : q.mode === 'file' ? '목표 — vi 를 끝낸 뒤 파일 내용' : '목표';
  return `<div class="vim-lbl"><b>${lbl}</b></div>` + vimFileHtml(q.want, 'goal');
}
function vimInsertKey(t) {
  const ta = VIM.root.querySelector('#vim-ans'); if (!ta) return;
  ta.focus();
  if (!document.execCommand('insertText', false, t)) { ta.setRangeText(t, ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); }
}

function vimRenderLeft() {
  const L = VIM.root.querySelector('#vim-left'), q = vimCur();
  if (!q) {
    L.innerHTML = `<div class="pr-card"><div class="pr-h">자유 터미널</div>
      <div class="vim-state">홈 디렉터리에 연습 파일이 있습니다: <code>memo.txt</code> · <code>hello.c</code> · <code>lines.txt</code>(100행 — 화면 이동 · 범위 명령 연습) · <code>sign.txt</code>. 오른쪽 터미널을 눌러 <code>vi 파일이름</code> 으로 열어 보세요. 10분 동안 입력이 없거나 30분이 지나면, 또는 문제를 열면 환경이 새로 만들어집니다.</div>
      <div class="pr-actions">${['memo.txt', 'hello.c', 'lines.txt'].map(f => `<button class="pr-btn ghost vim-open" onclick="vimOpen('${f}')">vim ${f}</button>`).join('')}</div>
      <div class="vim-help" id="vim-help"></div><div class="vim-help" id="vim-say" role="status"></div></div>
      <div class="pr-card"><div class="pr-h">vi 명령 정리 (강의 6장 p.23~36)</div><table class="vim-ref">${VIM_REF.map(r => r.length === 1 ? `<tr class="h"><td colspan="2">${escHtml(r[0])}</td></tr>` : `<tr><td>${escHtml(r[0])}</td><td>${escHtml(r[1])}</td></tr>`).join('')}</table></div>`;
    vimSync(); return;
  }
  let body = '', acts = '';
  if (q.tab === 'key' || q.tab === 'ex') {
    const now = q.pre ? `<div class="vim-state" style="margin-bottom:8px">이미 친 키: ${vimKeysHtml(q.pre).replace('vim-kseq', 'vim-kseq" style="display:inline-block;margin:0 4px;background:#fff')} → 지금 내용</div>${vimFileHtml(q.now, '', `~/${q.file} (지금)`)}<div style="height:10px"></div>` : '';
    body = now + `<div class="vim-pair"><div><div class="vim-lbl"><b>${q.pre ? '처음 연 상태' : '지금'}</b> — 반전된 글자가 커서</div>${vimFileHtml(q.start, '', '~/' + q.file)}</div><div>${vimGoalHtml(q)}</div></div>
      <textarea class="vim-ans" id="vim-ans" rows="2" placeholder="누를 키 (예: dd  ·  A;⎋  ·  :%s/a/b/g)" aria-label="누를 키" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off"></textarea>
      <div class="vim-keys2"><button data-ins="⎋">Esc ⎋</button><button data-ins="⏎">Enter ⏎</button><span class="vim-help" style="margin:4px 0 0">키보드의 Esc 를 눌러도 ⎋ 가 들어갑니다.</span></div>`;
    acts = '<button class="pr-btn indigo" id="vim-grade" onclick="vimGrade()">채점</button><button class="pr-btn ghost vim-open" onclick="vimOpen()">터미널에서 열어 보기</button>';
  } else if (q.tab === 'edit') {
    body = `<div class="vim-pair"><div><div class="vim-lbl"><b>준비된 파일</b></div>${vimFileHtml(q.start, '', '~/' + q.file)}</div><div><div class="vim-lbl"><b>목표</b></div>${vimFileHtml(q.want, 'goal', '~/' + q.file)}</div></div>`;
    acts = `<button class="pr-btn indigo vim-open" onclick="vimOpen()">터미널에서 vim 열기</button><button class="pr-btn ghost" id="vim-grade" onclick="vimGrade()">채점</button>`;
  } else {
    body = '<ol class="vim-steps" id="vim-steps"></ol>';
    acts = '<button class="pr-btn indigo" id="vim-grade" onclick="vimGrade()">확인</button>';
  }
  L.innerHTML = `<div class="pr-card">
    <div class="vim-meta"><span>문제 ${VIM.i + 1} / ${VIM.list.length}</span><span class="vim-tag">${q.src}</span><span class="vim-tag kind">${VIM_TOPICS.find(t => t[0] === q.t)[1]}</span></div>
    <div class="vim-q">${q.q}</div>
    ${q.st ? `<div class="vim-state">${q.st}</div>` : ''}
    ${body}
    <div class="vim-help" id="vim-help"></div><div id="vim-hint"></div>
    <div class="pr-actions" style="margin-top:12px">${acts}
      <button class="pr-btn ghost" onclick="vimHint()">힌트</button><button class="pr-btn ghost" onclick="vimReveal()">정답 보기</button>
      <span style="flex:1"></span><button class="pr-btn ghost" onclick="vimPrev()" aria-label="이전 문제">←</button><button class="pr-btn ghost" onclick="vimNext()" aria-label="다음 문제">→</button>
    </div>
    <div class="vim-help" id="vim-say" role="status"></div><div id="vim-res"></div></div>`;
  const ta = L.querySelector('#vim-ans');
  if (ta) {
    ta.value = VIM.drafts[q.id] || '';
    ta.addEventListener('input', () => { VIM.drafts[q.id] = ta.value; if (VIM.done) { VIM.done = null; vimRenderResult(); vimSync(); } });
    ta.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.isComposing) return;
      if (e.key === 'Escape') { e.preventDefault(); vimInsertKey('⎋'); }
      else if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (VIM.done && VIM.done.ok) vimNext(); else vimGrade(); }
    });
    L.querySelectorAll('[data-ins]').forEach(b => b.addEventListener('click', () => vimInsertKey(b.dataset.ins)));
    if (window.innerWidth > 900) ta.focus({ preventScroll: true });
  }
  vimRenderResult(); vimSync();
}
function vimRenderResult() {
  const el = VIM.root.querySelector('#vim-res'), q = vimCur(), d = VIM.done; if (!el || !q) return;
  if (q.tab === 'set') VIM.root.querySelector('#vim-steps').innerHTML = q.steps.map(([nm], i) => { const s = d && d.st ? (d.st[i] ? 'ok' : 'ng') : ''; return `<li class="${s}"><span>${s === 'ok' ? '✔' : s === 'ng' ? '✘' : i + 1 + '.'}</span><span>${nm}</span></li>`; }).join('');
  if (!d) { el.innerHTML = ''; return; }
  if (d.wait) { el.innerHTML = `<div class="vim-res wait"><h4>${q.tab === 'key' || q.tab === 'ex' ? '진짜 vim 에 키를 넣어 보는 중…' : '확인하는 중…'}</h4></div>`; return; }
  const model = () => {
    if (q.tab === 'key' || q.tab === 'ex') return `<div>정답 키</div>${vimKeysHtml(q.ans)}` + (q.alt.length ? `<div>다른 정답 (결과가 같으면 모두 정답)</div>${q.alt.map(vimKeysHtml).join('')}` : '');
    if (q.tab === 'edit') return `<div>모범 키 순서 (<code>vim ${escHtml(q.file)}</code> 로 연 뒤)</div>${vimKeysHtml(q.solve)}`;
    return `<div>절차</div><div class="vim-solve">${escHtml(q.solve)}</div>`;
  };
  let h = '';
  if (d.reveal) h = `<h4>정답</h4>${model()}<div class="vim-exp">${q.exp}</div>`;
  else if (d.ok) {
    h = `<h4>✔ 정답</h4>${d.how === 'text' ? '<div>실행 서버 없이 글자 비교로 채점했습니다.</div>' : q.tab === 'key' || q.tab === 'ex' ? '<div>진짜 vim 에 넣어 본 결과가 목표와 같습니다.</div>' : ''}`;
    if (q.tab !== 'set') h += `<details><summary style="cursor:pointer">${q.tab === 'edit' ? '모범 키 순서' : '정답 키'}</summary>${model()}</details>`;
    h += `<div class="vim-exp">${q.exp}</div><button class="pr-btn indigo" style="margin-top:10px" onclick="vimNext()">다음 문제</button>`;
  } else if (q.tab === 'set') h = '<h4>✘ 아직 남은 단계가 있습니다</h4><div>위에서 ✘ 표시된 단계를 확인하세요.</div>';
  else if (q.tab === 'edit') {
    const e = d.e;
    if (!e || !e.file) h = `<h4>✘ 파일이 없습니다</h4><div><code>~/${escHtml(q.file)}</code> 를 찾지 못했습니다. 지웠거나 이름을 바꿨다면 "환경 초기화" 뒤 다시 해 보세요.</div>`;
    else {
      const df = vimDiff(q.want, e.text), bad = df.filter(x => x.t !== ' ').length;
      h = `<h4>✘ 아직 목표와 다릅니다</h4>${e.vim ? '<div>터미널에 vim 이 아직 열려 있습니다 — <code>:wq</code> 로 <b>저장</b>했는지 확인하세요.</div>' : ''}
        <div>다른 줄 ${bad}곳 (<span style="background:#FDE2E1">− 목표에 있는데 없는 줄</span> · <span style="background:#DDF3E2">+ 목표에 없는 줄</span>)</div>
        <div class="vim-diff">${df.map(x => `<div class="${x.t === '-' ? 'm' : x.t === '+' ? 'p' : ''}"><span class="n">${x.t === '-' ? '− 목표 ' + x.a : x.t === '+' ? '+ 내 ' + x.b : '  ' + x.b}</span>${escHtml(x.s) || ' '}</div>`).join('')}</div>`;
    }
  } else if (d.how === 'text') h = '<h4>✘ 아직 아닙니다</h4><div>실행 서버 없이 정답 · 다른 정답과 글자로 비교했습니다. 힌트나 정답을 볼 수 있습니다.</div>';
  else {
    const r = d.res;
    let why = '';
    if (!r) why = '결과를 읽지 못했습니다. 다시 눌러 보세요.';
    else if (r.code === 124 || r.code === 137) why = 'vim 이 제한 시간 안에 끝나지 않았습니다 (쉘 명령이 입력을 기다리는 등).';
    else if (q.mode === 'file' && !r.quit) why = 'vim 이 아직 <b>열려 있습니다</b>. 이 문제는 vi 를 끝내는 것까지 해야 합니다.';
    else if (q.mode !== 'file' && r.quit) why = '키를 넣는 도중에 vim 이 <b>끝나 버렸습니다</b> (<code>ZZ</code> · <code>:q</code> 등). 끝내지 않고 편집만 하세요.';
    h = `<h4>✘ 아직 아닙니다</h4><div>입력한 키를 이렇게 넣었습니다:</div>${vimKeysHtml(d.typed)}${why ? `<div>${why}</div>` : ''}`;
    if (r && !why) {
      const mine = q.mode === 'opt' ? `<div class="vim-lbl"><b>내 결과</b></div><div class="vim-state" style="margin:0">${escHtml(vimNorm(r.text)).replace(/\n/g, ' · ') || '(없음)'}</div>`
        : `<div class="vim-lbl"><b>내 결과${q.mode === 'mark' ? ' — 커서 자리' : ''}</b></div>${vimFileHtml(r.text, 'mine')}`;
      h += `<div class="vim-pair" style="margin-top:8px"><div>${mine}</div><div>${q.mode === 'opt' ? `<div class="vim-lbl"><b>목표</b></div><div class="vim-state" style="margin:0">${escHtml(q.want).replace(/\n/g, ' · ')}</div>` : vimGoalHtml(q)}</div></div>`;
    }
  }
  el.innerHTML = `<div class="vim-res ${d.ok || d.reveal ? 'good' : 'bad'}">${h}</div>`;
}

registerPractice({
  id: 'vimeditor', subject: '오픈소스소프트웨어', exams: ['기말고사'], icon: '📝', title: 'vi(vim) 편집기',
  desc: '키 맞히기 · 실행 모드 · 직접 편집 미션 · 설정 파일까지, 진짜 우분투(사람마다 따로인 격리 컨테이너)의 vim 에 키를 넣어 본 결과로 채점합니다 (강의 6장 p.21~36, 자유 터미널 포함)',
  mount: vimMount,
  onEnter(e) { if (VIM && VIM.done && VIM.done.ok) { e.preventDefault(); vimNext(); } },
});
