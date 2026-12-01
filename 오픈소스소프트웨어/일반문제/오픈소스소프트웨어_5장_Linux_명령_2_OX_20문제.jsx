// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"5장","title":"5장 Linux 명령 2 OX 20문제","topic":"Linux 명령 2","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx42lpbiq38s","category":"사용자 계정과 그룹","question":"로그인 ID가 다르면 UID가 같더라도 리눅스는 서로 다른 사용자로 인식한다.","answer":false,"explanation":"리눅스 시스템은 로그인 ID가 다르더라도 UID가 같으면 같은 사용자로 판단한다. [p.3]","source":"5장 p.3","difficulty":"기초"},
  {"id":"umx42lpbjyj9l","category":"사용자 계정과 그룹","question":"/etc/gshadow 파일은 유닉스와 리눅스 모든 시스템에 공통으로 존재한다.","answer":false,"explanation":"그룹 암호가 저장되는 /etc/gshadow 파일은 리눅스에만 존재한다. [p.2]","source":"5장 p.2","difficulty":"표준"},
  {"id":"umx42lpbk6d5p","category":"사용자 계정과 그룹","question":"/etc/shadow의 암호 필드가 !로 시작하면 관리자 계정임을 뜻한다.","answer":false,"explanation":"/etc/shadow 파일에서 암호 필드가 !로 시작하면 해당 계정의 암호가 잠긴 상태를 의미한다. [p.4]","source":"5장 p.4","difficulty":"표준"},
  {"id":"umx42lpblqv3w","category":"사용자·그룹 관리 명령","question":"su와 su -는 계정 전환 후 현재 작업 디렉터리가 동일하게 유지된다.","answer":false,"explanation":"su는 기존 작업 디렉터리를 유지하지만, su -는 대상 사용자의 환경과 홈 디렉터리로 셸을 실행한다. [p.9]","source":"5장 p.9","difficulty":"표준"},
  {"id":"umx42lpbm3ccl","category":"사용자·그룹 관리 명령","question":"useradd -D 설정에서 INACTIVE 값이 -1이면 암호 만료와 동시에 계정이 잠긴다.","answer":false,"explanation":"INACTIVE 값이 -1이면 계정 잠금이 비활성화되며, 0일 때 암호 만료와 동시에 계정이 잠긴다. [p.11]","source":"5장 p.11","difficulty":"심화"},
  {"id":"umx42lpbn588w","category":"사용자·그룹 관리 명령","question":"userdel 명령을 옵션 없이 실행하면 해당 사용자의 홈 디렉터리도 자동으로 함께 삭제된다.","answer":false,"explanation":"userdel로 사용자의 홈 디렉터리까지 함께 삭제하려면 -r 옵션을 지정해야 한다. [p.16]","source":"5장 p.16","difficulty":"기초"},
  {"id":"umx42lpbo2vc7","category":"파일 시스템","question":"iso9660은 CD-ROM과 DVD에서 읽기와 쓰기를 모두 지원하는 표준 파일 시스템이다.","answer":false,"explanation":"iso9660은 CD-ROM과 DVD의 표준 파일 시스템이지만 읽기 전용으로만 사용한다. [p.25]","source":"5장 p.25","difficulty":"표준"},
  {"id":"umx42lpbpqai7","category":"파일 시스템","question":"저널링(Journaling) 기능은 ext2 파일 시스템에서 처음 도입되었다.","answer":false,"explanation":"복구 기능을 강화하는 저널링 기능은 ext3 파일 시스템부터 처음 도입되었다. [p.26]","source":"5장 p.26","difficulty":"표준"},
  {"id":"umx42lpbqvxop","category":"파일 시스템","question":"tmpfs에 저장된 임시 파일은 시스템을 재시작해도 유지된다.","answer":false,"explanation":"tmpfs는 메모리에 임시 파일을 저장하므로 시스템이 재시작될 때마다 기존 내용이 소멸된다. [p.28]","source":"5장 p.28","difficulty":"기초"},
  {"id":"umx42lpbrs0gi","category":"디스크·마운트 관리","question":"df 명령은 디렉터리별 디스크 사용량을 확인하는 데 사용한다.","answer":false,"explanation":"df는 파일 시스템별 디스크 사용량을 확인하며, 디렉터리나 사용자별 디스크 사용량은 du 명령으로 확인한다. [p.32]","source":"5장 p.32","difficulty":"표준"},
  {"id":"umx42lpbshszy","category":"사용자 계정과 그룹","question":"/etc/passwd 파일은 사용자 계정의 기본 정보를 7개 필드로 저장한다.","answer":true,"explanation":"/etc/passwd는 로그인 ID, x, UID, GID, 설명, 홈 디렉터리, 로그인 셸의 7개 필드로 구성된다. [p.3]","source":"5장 p.3","difficulty":"기초"},
  {"id":"umx42lpbt0vm9","category":"사용자 계정과 그룹","question":"리눅스에서 일반 사용자의 UID는 1000번부터 할당된다.","answer":true,"explanation":"UID 0~999와 65534번은 시스템 사용자용이며, 일반 사용자는 1000번부터 할당된다. [p.3]","source":"5장 p.3","difficulty":"기초"},
  {"id":"umx42lpbu1stn","category":"사용자 계정과 그룹","question":"/etc/shadow 파일은 암호화된 사용자 비밀번호와 만료 정책을 9개 필드로 저장한다.","answer":true,"explanation":"/etc/shadow는 로그인 ID, 암호, 최종 변경일, MIN, MAX, WARNING, INACTIVE, EXPIRE, Flag의 9개 필드로 구성된다. [p.4]","source":"5장 p.4","difficulty":"표준"},
  {"id":"umx42lpbvuhbs","category":"사용자·그룹 관리 명령","question":"useradd 명령에서 -m 옵션은 새 사용자의 홈 디렉터리를 생성한다.","answer":true,"explanation":"useradd 명령의 -m 옵션은 계정을 만들 때 홈 디렉터리를 함께 생성하는 역할을 한다. [p.10]","source":"5장 p.10","difficulty":"표준"},
  {"id":"umx42lpbwinya","category":"사용자·그룹 관리 명령","question":"useradd -D로 확인하는 계정 생성 기본 설정값은 /etc/default/useradd 파일에 저장된다.","answer":true,"explanation":"useradd -D는 /etc/default/useradd 파일에 저장된 사용자 계정 생성 기본값을 출력한다. [p.11]","source":"5장 p.11","difficulty":"심화"},
  {"id":"umx42lpbxqv0w","category":"사용자·그룹 관리 명령","question":"who -b 명령은 시스템의 마지막 부팅 날짜와 시간을 출력한다.","answer":true,"explanation":"who 명령에 -b 옵션을 사용하면 시스템이 마지막으로 부팅된 날짜와 시간을 확인할 수 있다. [p.21]","source":"5장 p.21","difficulty":"표준"},
  {"id":"umx42lpby4ade","category":"파일 시스템","question":"ext4 파일 시스템은 ext2 및 ext3 파일 시스템과 호환된다.","answer":true,"explanation":"ext4는 기존 ext2 및 ext3와 호환되며 최대 1EB 이상의 볼륨과 16TB 이상의 파일을 지원한다. [p.27]","source":"5장 p.27","difficulty":"심화"},
  {"id":"umx42lpbzieed","category":"파일 시스템","question":"XFS는 최대 16EB를 지원하는 64비트 고성능 저널링 파일 시스템이다.","answer":true,"explanation":"XFS는 실리콘그래픽스가 개발하고 리눅스에 이식된 64비트 고성능 저널링 파일 시스템으로 최대 16EB를 지원한다. [p.27]","source":"5장 p.27","difficulty":"심화"},
  {"id":"umx42lpc0t6a6","category":"디스크·마운트 관리","question":"e2fsck는 ext2, ext3, ext4 파일 시스템을 전용으로 점검하는 명령어이다.","answer":true,"explanation":"e2fsck는 리눅스 확장 파일 시스템인 ext2, ext3, ext4를 전용으로 점검하는 명령이다. [p.33]","source":"5장 p.33","difficulty":"표준"},
  {"id":"umx42lpc19fu3","category":"부팅과 데몬","question":"리눅스 런 레벨 1은 응급복구용 단일 사용자 모드를 의미한다.","answer":true,"explanation":"런 레벨은 0부터 6까지 7단계로 구분되며, 1(또는 S)은 응급복구 및 단일 사용자 모드이다. [p.38]","source":"5장 p.38","difficulty":"심화"},
];
