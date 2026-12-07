// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"5장","title":"5장 Linux 명령 2 OX 20문제","topic":"Linux 명령 2","scopeRev":4,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb3dsvcpo5","category":"UID 범위","question":"UID가 999인 계정은 시스템이 일반 사용자에게 할당한 계정이다.","answer":false,"explanation":"UID 0~999와 65534번은 시스템 사용자용이고 일반 사용자는 1000번부터 할당되므로 999는 시스템 사용자 범위의 마지막 번호다. [p.3]","source":"5장 [p.3]","difficulty":"심화"},
  {"id":"umxdb3dswo1qb","category":"UID 범위","question":"리눅스에서 UID 65534번은 시스템 사용자용으로 쓰인다.","answer":true,"explanation":"UID 0~999와 65534번은 시스템 사용자용으로 쓰인다. [p.3]","source":"5장 [p.3]","difficulty":"기초"},
  {"id":"umxdb3dsxmjtj","category":"passwd 해석","question":"/etc/passwd에 `test:x:1003:100:Tester:/home/test:/bin/sh` 줄이 있을 때, test 계정의 GID는 1003이다.","answer":false,"explanation":"/etc/passwd는 `로그인 ID:x:UID:GID:설명:홈 디렉터리:로그인 셸` 순서이므로 1003은 UID이고 GID는 네 번째 필드인 100이다. [p.3]","source":"5장 [p.3]","difficulty":"표준"},
  {"id":"umxdb3dsy0hyt","category":"shadow 필드","question":"/etc/shadow의 마지막 필드인 Flag는 향후 사용을 위해 비워 두는 항목이다.","answer":true,"explanation":"/etc/shadow의 9번째 필드 Flag는 향후 사용 목적의 빈 항목이다. [p.4]","source":"5장 [p.4]","difficulty":"기초"},
  {"id":"umxdb3dszla8s","category":"useradd 기본값","question":"useradd -D로 출력되는 기본값에서 SHELL은 우분투의 기본 로그인 셸과 같은 /bin/bash이다.","answer":false,"explanation":"우분투의 기본 로그인 셸은 /bin/bash이지만, useradd -D 기본값의 SHELL은 /bin/sh이다. [p.3, p.11]","source":"5장 [p.11]","difficulty":"심화"},
  {"id":"umxdb3dt02uca","category":"chage 옵션","question":"chage 명령의 소문자 -m 옵션은 암호의 최대 사용 기간(MAX)을 설정한다.","answer":false,"explanation":"chage에서 소문자 -m은 최소 사용 기간(MIN), 대문자 -M이 최대 사용 기간(MAX)을 설정한다. [p.15]","source":"5장 [p.15]","difficulty":"심화"},
  {"id":"umxdb3dt1qtlq","category":"chage 옵션","question":"chage 명령의 -E 옵션은 계정 만료일(EXPIRE)을 설정한다.","answer":true,"explanation":"chage는 -E 옵션으로 /etc/shadow의 EXPIRE(계정 만료일) 값을 설정한다. [p.15]","source":"5장 [p.15]","difficulty":"기초"},
  {"id":"umxdb3dt2jywv","category":"계정 삭제","question":"사용자 계정을 삭제한 뒤 홈 디렉터리 밖에 남은 그 사용자 소유 파일은 find 명령으로 검색해 모두 삭제하는 것이 바람직하다.","answer":true,"explanation":"계정 삭제 후 홈 디렉터리 외의 위치에 남은 소유 파일은 `find / -user <UID> -exec rm -r {} \\;` 등으로 찾아 삭제하는 것이 바람직하다. [p.16]","source":"5장 [p.16]","difficulty":"표준"},
  {"id":"umxdb3dt3mq7a","category":"그룹 암호","question":"gpasswd 명령의 -r 옵션은 그룹 암호를 제거한다.","answer":true,"explanation":"gpasswd는 옵션 없이 쓰면 그룹 암호를 설정하고, -r 옵션으로 그룹 암호를 제거한다. [p.19]","source":"5장 [p.19]","difficulty":"기초"},
  {"id":"umxdb3dt4klu2","category":"그룹 암호","question":"`gpasswd 그룹명`처럼 옵션 없이 실행하면 해당 그룹의 멤버 목록이 출력된다.","answer":false,"explanation":"gpasswd를 옵션 없이 실행하면 그룹 암호를 설정한다. [p.19]","source":"5장 [p.19]","difficulty":"표준"},
  {"id":"umxdb3dt57ty6","category":"비밀번호 관리","question":"우분투에서 `sudo passwd` 명령은 root 계정의 초기 비밀번호를 설정하는 데 사용된다.","answer":true,"explanation":"우분투에서 root 초기 비밀번호는 `sudo passwd`로 설정한다. [p.14]","source":"5장 [p.14]","difficulty":"기초"},
  {"id":"umxdb3dt66ipq","category":"ext4","question":"ext4 파일 시스템은 4KB 블록 그룹 단위로 관리된다.","answer":true,"explanation":"ext4는 4KB 블록 그룹으로 관리하며 1EB 이상의 볼륨을 지원한다. [p.27]","source":"5장 [p.27]","difficulty":"기초"},
  {"id":"umxdb3dt7nzcf","category":"XFS","question":"XFS는 저널링 기능을 지원하지 않는 파일 시스템이다.","answer":false,"explanation":"XFS는 64bit 고성능 저널링 파일 시스템이다. [p.27]","source":"5장 [p.27]","difficulty":"기초"},
  {"id":"umxdb3dt8vhe1","category":"파일 시스템 점검","question":"fsck 명령의 -f 옵션은 디스크의 배드 블록을 검사한다.","answer":false,"explanation":"fsck -f는 파일 시스템 강제 검사이고, 배드 블록 검사는 별도 명령인 badblocks가 담당한다. [p.33]","source":"5장 [p.33]","difficulty":"표준"},
  {"id":"umxdb3dt9cu65","category":"파티션","question":"새 디스크를 추가하지 않고 fdisk로 기존 파티션을 변경하면 시스템 오류가 발생한다.","answer":true,"explanation":"fdisk로 새 디스크 추가 없이 기존 파티션을 변경하면 시스템 오류가 발생한다. [p.31]","source":"5장 [p.31]","difficulty":"표준"},
  {"id":"umxdb3dtasq3z","category":"런 레벨","question":"리눅스 런 레벨 3은 다중 사용자 모드에 해당한다.","answer":true,"explanation":"런 레벨 2·3·4는 다중 사용자 모드, 5는 그래피컬 다중 사용자 모드이다. [p.38]","source":"5장 [p.38]","difficulty":"기초"},
  {"id":"umxdb3dtb72hn","category":"시스템 종료","question":"`sudo init 6`을 실행하면 시스템 전원이 꺼진다(시스템 종료).","answer":false,"explanation":"init은 런 레벨을 전환하며, 런 레벨 6은 재시작이고 시스템 종료는 런 레벨 0이다. [p.38, p.39]","source":"5장 [p.39]","difficulty":"표준"},
  {"id":"umxdb3dtcmmr9","category":"부팅 과정","question":"리눅스 커널(/boot/vmlinuz-버전명)을 메모리에 로딩하는 일은 ROM-BIOS 단계에서 수행된다.","answer":false,"explanation":"ROM-BIOS는 하드웨어 검사, 부팅 장치 선택, MBR과 부트 로더 적재까지 하고, 커널 로딩은 Boot Loader 단계에서 한다. [p.34, p.35]","source":"5장 [p.35]","difficulty":"표준"},
  {"id":"umxdb3dtdig50","category":"그룹 파일 비교","question":"/etc/gshadow에는 /etc/group에 없는 그룹 관리자 정보가 저장된다.","answer":true,"explanation":"/etc/group은 `그룹 이름:x:GID:그룹 멤버`, /etc/gshadow는 `그룹 이름:그룹 암호:관리자:그룹 멤버`로 구성되어 관리자 정보는 gshadow에만 있다. [p.5, p.6]","source":"5장 [p.6]","difficulty":"표준"},
  {"id":"umxdb3dteavu0","category":"원격 접속 데몬","question":"in.telnetd는 원격 보안 접속 서비스를 제공하는 데몬이다.","answer":false,"explanation":"원격 보안 접속은 sshd가 제공하고, in.telnetd는 원격 접속 서비스를 제공한다. [p.40]","source":"5장 [p.40]","difficulty":"표준"},
];
