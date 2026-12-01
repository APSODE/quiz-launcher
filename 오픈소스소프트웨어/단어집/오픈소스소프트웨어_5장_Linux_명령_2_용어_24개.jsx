// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"오픈소스소프트웨어","exam":"기말고사","unit":"5장","title":"5장 Linux 명령 2 용어 24개","topic":"Linux 명령 2","uploader":"apsode"};

const TERMS = [
  {"terms":["다중 사용자 시스템","다중사용자시스템","Multi-User System","Multi User System"],"group":"5장","desc":"여러 사용자가 동시에 접근·사용할 수 있어 사용자 구별과 자원 할당·접근 권한 통제가 필요한 리눅스의 시스템 특성"},
  {"terms":["/etc/passwd","etc/passwd"],"group":"5장","desc":"사용자 계정의 기본 정보(로그인 ID, UID, GID, 설명, 홈 디렉터리, 로그인 셸)를 7개 필드로 저장하는 파일"},
  {"terms":["/etc/shadow","etc/shadow"],"group":"5장","desc":"암호화된 사용자 비밀번호와 만료 정책(최종 변경일, MIN, MAX, WARNING, INACTIVE, EXPIRE, Flag)을 9개 필드로 저장하는 파일"},
  {"terms":["/etc/group","etc/group"],"group":"5장","desc":"시스템에 등록된 그룹 정보(그룹 이름, 암호 필드, GID, 그룹 멤버)를 4개 필드로 저장하는 파일"},
  {"terms":["/etc/gshadow","etc/gshadow"],"group":"5장","desc":"암호화된 그룹 암호와 그룹 관리자·멤버 정보를 저장하는 리눅스 전용 파일"},
  {"terms":["/etc/login.defs","etc/login.defs"],"group":"5장","desc":"사용자 계정 생성·암호·UID/GID 범위 등 계정 설정 관련 기본값을 정의하는 파일"},
  {"terms":["UID","User ID","UserID"],"group":"5장","desc":"시스템이 사용자를 구별하기 위해 부여하는 식별 번호이자, 사용자가 처음 로그인할 때 사용한 계정의 식별 번호"},
  {"terms":["EUID","Effective UID","EffectiveUID"],"group":"5장","desc":"현재 명령을 수행하는 주체의 사용자 식별 번호로, su로 계정 전환 시 변경되는 값"},
  {"terms":["GID","Group ID","GroupID"],"group":"5장","desc":"/etc/group에 지정되어 시스템에 등록된 그룹을 식별하는 번호"},
  {"terms":["sudo"],"group":"5장","desc":"현재 계정에서 다른 계정(주로 root)의 권한만 빌려서 명령을 실행하는 명령어"},
  {"terms":["su"],"group":"5장","desc":"로그아웃하지 않고 다른 사용자 계정으로 전환하는 명령어(- 옵션 사용 시 대상 사용자 환경으로 셸 실행)"},
  {"terms":["/etc/default/useradd","etc/default/useradd"],"group":"5장","desc":"useradd -D로 확인하는 사용자 계정 생성 기본 설정값이 저장된 파일"},
  {"terms":["/etc/skel","etc/skel"],"group":"5장","desc":"새 사용자 계정 생성 시 홈 디렉터리에 복사되는 기본 환경 파일들이 위치한 디렉터리"},
  {"terms":["파일 시스템","파일시스템","File System","FileSystem"],"group":"5장","desc":"파일과 디렉터리의 집합을 구조적으로 관리하는 체계"},
  {"terms":["저널링","Journaling"],"group":"5장","desc":"ext3부터 도입되고 XFS에서도 지원하는 기능으로, 파일 시스템의 복구 기능을 강화하는 기능"},
  {"terms":["가상 파일 시스템","가상파일시스템"],"group":"5장","desc":"swap, tmpfs, proc, ramfs, rootfs처럼 특정 목적이 정해져 있는 가상의 파일 관리 체계"},
  {"terms":["마운트","Mount"],"group":"5장","desc":"파일 시스템을 디렉터리 계층 구조의 특정 디렉터리에 연결하는 것"},
  {"terms":["마운트 포인트","마운트포인트","Mount Point","MountPoint"],"group":"5장","desc":"파일 시스템이 디렉터리 계층 구조에서 연결되는 대상 디렉터리"},
  {"terms":["/etc/fstab","etc/fstab"],"group":"5장","desc":"리눅스 부팅 시 자동으로 파일 시스템이 마운트되도록 설정하는 파일"},
  {"terms":["ROM-BIOS","ROM BIOS","BIOS","Basic Input/Output System"],"group":"5장","desc":"PC 부팅 시 하드웨어 검사, CMOS 순서에 따른 부팅 장치 선택, MBR(512B) 및 부트 로더 적재를 수행하는 단계"},
  {"terms":["부트 로더","부트로더","Boot Loader","BootLoader"],"group":"5장","desc":"다중 OS 선택 메뉴를 제공하고 리눅스 커널(/boot/vmlinuz-버전명)을 메모리에 로딩하는 프로그램(예: GRUB, LILO)"},
  {"terms":["systemd"],"group":"5장","desc":"우분투에서 기존 init 스크립트를 대체하여 시스템 서비스를 실행하는 프로세스이자 모든 데몬의 조상 중 하나"},
  {"terms":["런 레벨","런레벨","Run Level","RunLevel"],"group":"5장","desc":"시스템의 실행 단계를 7개(0, 1/S, 2, 3, 4, 5, 6)로 구분하여 단계별 셸 스크립트를 실행하는 체계"},
  {"terms":["데몬","Daemon"],"group":"5장","desc":"시스템 사용에 필요한 각종 서비스를 백그라운드에서 실행하는 프로세스"},
];
