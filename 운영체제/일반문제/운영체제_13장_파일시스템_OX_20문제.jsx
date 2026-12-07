// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"운영체제","exam":"기말고사","unit":"13장","title":"13장 파일시스템 OX 20문제","topic":"파일시스템","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxdb771dmgo6","category":"파일 구성","question":"파일의 헤더에는 형식·크기·구조 등 메타데이터가 저장된다.","answer":true,"explanation":"파일은 메타데이터를 담는 헤더와 실제 데이터를 담는 본문으로 구성된다. [p.5]","source":"13장 [p.5]","difficulty":"기초"},
  {"id":"umxdb771eb3nk","category":"경로","question":"상대 경로에서 `..`은 현재 디렉토리를 의미한다.","answer":false,"explanation":"상대 경로에서 `..`은 상위 디렉토리를 의미한다. [p.7]","source":"13장 [p.7]","difficulty":"표준"},
  {"id":"umxdb771fmum8","category":"디렉토리 구조","question":"하드 링크·심볼릭 링크로 하나의 파일을 여러 경로에서 참조할 수 있는 디렉토리 구조는 그래프 구조이다.","answer":true,"explanation":"그래프 구조는 하드 링크·심볼릭 링크로 다중 경로 참조를 허용하며, 트리 구조는 계층적, 평면 구조는 단일 레벨이다. [p.9]","source":"13장 [p.9]","difficulty":"표준"},
  {"id":"umxdb771gbt2a","category":"FAT","question":"FAT 계열 파일시스템은 구조가 간단해 저용량 장치에 적합하다.","answer":true,"explanation":"FAT(FAT12, FAT16, FAT32)는 구조가 간단해 저용량 장치에 적합하다. [p.14]","source":"13장 [p.14]","difficulty":"기초"},
  {"id":"umxdb771hlx3u","category":"Btrfs","question":"Btrfs는 스냅샷 기능을 지원하는 파일시스템이다.","answer":true,"explanation":"Btrfs는 리눅스 차세대 파일시스템으로 스냅샷, RAID, 데이터 무결성 및 오류 복구를 지원한다. [p.17]","source":"13장 [p.17]","difficulty":"기초"},
  {"id":"umxdb771ilwot","category":"ext 파일시스템","question":"ext2는 저널링 기능을 지원한다.","answer":false,"explanation":"ext2는 저널링을 지원하지 않으며 ext3부터 저널링을 지원한다. [p.15]","source":"13장 [p.15]","difficulty":"표준"},
  {"id":"umxdb771j39jq","category":"macOS 파일시스템","question":"최근 macOS에서는 APFS가 HFS+로 대체되었다.","answer":false,"explanation":"과거 macOS에서 쓰인 HFS+가 최근 APFS로 대체되었다(대체 방향이 반대). [p.15]","source":"13장 [p.15]","difficulty":"심화"},
  {"id":"umxdb771kzco1","category":"ZFS","question":"ZFS는 대규모 서버 환경에 적합한 파일시스템이다.","answer":true,"explanation":"ZFS는 스냅샷, 데이터 압축, 무결성 검사를 지원해 대규모 서버 환경에 적합하다. [p.17]","source":"13장 [p.17]","difficulty":"기초"},
  {"id":"umxdb771lv1n4","category":"파티션","question":"파티션은 운영체제가 개별 디스크처럼 인식하는 독립 저장 영역이다.","answer":true,"explanation":"파티션은 물리적 디스크를 논리적으로 분할한 독립 저장 영역으로 OS가 개별 디스크처럼 인식한다. [p.34]","source":"13장 [p.34]","difficulty":"기초"},
  {"id":"umxdb771moz0i","category":"UFS 부트 블록","question":"UFS의 부트 블록에는 파일시스템의 크기·상태 등 파일시스템 메타데이터가 저장된다.","answer":false,"explanation":"부트 블록은 부팅 코드를 저장하며 파일시스템 관련 데이터를 포함하지 않고, 파일시스템 메타데이터는 슈퍼블록에 저장된다. [p.29]","source":"13장 [p.29]","difficulty":"표준"},
  {"id":"umxdb771nth7j","category":"UFS","question":"유닉스 파일시스템(UFS)은 연결 할당 방식을 기반으로 한다.","answer":false,"explanation":"UFS는 인덱스 할당 방식을 기반으로 한다. [p.29, p.31]","source":"13장 [p.29, p.31]","difficulty":"표준"},
  {"id":"umxdb771o4i33","category":"i-node","question":"UFS의 i-node에는 파일의 데이터 블록 주소가 저장된다.","answer":true,"explanation":"i-node는 파일 유형, 크기, 소유자·그룹, 권한, 접근/수정 시간, 데이터 블록 주소를 저장한다. [p.29~30]","source":"13장 [p.29~30]","difficulty":"기초"},
  {"id":"umxdb771pq6mo","category":"연결 할당","question":"연결 할당 방식은 무작위 접근(Random Access) 속도가 빠르다.","answer":false,"explanation":"연결 할당은 처음 블록부터 순차 탐색해야 하므로 무작위 접근이 비효율적이다. [p.23]","source":"13장 [p.23]","difficulty":"표준"},
  {"id":"umxdb771qg7np","category":"연결 할당","question":"연결 할당에서 중간 블록의 링크가 손상되면 그 이후 블록의 데이터에 접근할 수 없다.","answer":true,"explanation":"연결 할당은 각 블록이 다음 블록 주소를 저장하므로 중간 링크가 손상되면 이후 파일 접근이 불가능하다. [p.23]","source":"13장 [p.23]","difficulty":"표준"},
  {"id":"umxdb771ror0t","category":"인덱스 할당","question":"인덱스 할당에서 디렉터리 엔트리에는 파일의 첫 번째 데이터 블록 주소가 저장된다.","answer":false,"explanation":"인덱스 할당의 디렉터리 엔트리에는 인덱스 블록 주소가 저장되며, 첫 번째 블록 주소를 저장하는 것은 연결 할당이다. [p.22, p.24]","source":"13장 [p.24]","difficulty":"심화"},
  {"id":"umxdb771swknk","category":"할당 방식 비교","question":"인덱스 할당은 연결 할당보다 무작위 접근이 빠르다.","answer":true,"explanation":"인덱스 할당은 인덱스 블록으로 데이터 블록을 직접 참조하므로 무작위 접근이 빠르다. [p.25]","source":"13장 [p.25]","difficulty":"표준"},
  {"id":"umxdb771tbpmj","category":"파티션","question":"기본 파티션(Primary Partition)은 최대 4개까지 생성할 수 있다.","answer":true,"explanation":"기본 파티션은 최대 4개까지 생성 가능하며 부팅 가능한 파티션이 포함된다. [p.35]","source":"13장 [p.35]","difficulty":"기초"},
  {"id":"umxdb771usmv1","category":"조각모음","question":"HDD에서 조각모음은 헤드 이동을 줄여 액세스 속도를 높인다.","answer":true,"explanation":"조각모음은 흩어진 파일 블록을 연속 배치해 물리적 헤드 이동을 줄이므로 HDD에서 효과가 크다. [p.37]","source":"13장 [p.37]","difficulty":"기초"},
  {"id":"umxdb771vkqd4","category":"포맷","question":"파티션을 포맷해도 그 파티션의 기존 데이터는 유지된다.","answer":false,"explanation":"포맷은 파티션에 파일시스템을 생성해 디스크 구조를 초기화하며 기존 데이터를 삭제한다. [p.36]","source":"13장 [p.36]","difficulty":"표준"},
  {"id":"umxdb771wkx21","category":"직접 파일 구조","question":"직접 파일 구조(해시 파일 구조)는 가변 크기 블록을 사용한다.","answer":false,"explanation":"직접 파일 구조는 해시 함수로 저장 주소를 직접 계산하며 고정 크기 블록을 사용한다. [p.45~46]","source":"13장 [p.45~46]","difficulty":"심화"},
];
