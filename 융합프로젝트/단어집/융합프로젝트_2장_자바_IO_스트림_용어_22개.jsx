// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"2장","title":"2장 자바 IO 스트림 용어 22개","topic":"자바 IO 스트림","uploader":"apsode"};

const TERMS = [
  {"terms":["스트림","Stream"],"group":"2장","desc":"순서가 있는 일련의 데이터 흐름을 의미하는 추상적 개념으로, 운영체제가 생성하는 가상의 연결 고리이자 중간 매개자"},
  {"terms":["입력 스트림","입력스트림","Input Stream"],"group":"2장","desc":"입력 장치(Data Source)에서 자바 프로그램으로 데이터를 읽어들이는(수신) 흐름"},
  {"terms":["출력 스트림","출력스트림","Output Stream"],"group":"2장","desc":"자바 프로그램에서 출력 장치(Data Sink)로 데이터를 출력하는(전송) 흐름"},
  {"terms":["바이트 스트림","바이트스트림","Byte Stream","ByteStream"],"group":"2장","desc":"단순 2진 데이터 단위로 바이너리 파일(음악, 그림, 동영상, 실행 파일 등)을 처리하는 스트림"},
  {"terms":["문자 스트림","문자스트림","Character Stream","CharacterStream"],"group":"2장","desc":"16비트 유니코드(알파벳, 한글 등)를 처리하며 바이너리 데이터는 처리하지 못하는 스트림"},
  {"terms":["기반 스트림","기반스트림"],"group":"2장","desc":"입·출력 대상에 직접 연결되어 데이터를 직접 읽고 쓸 수 있어 단독 사용이 가능한 스트림"},
  {"terms":["보조 스트림","보조스트림"],"group":"2장","desc":"자체 입출력이 불가해 기반 스트림 등 다른 스트림에 연결하여 문자 변환·성능 향상·기본형/객체 입출력 기능을 제공하는 스트림"},
  {"terms":["표준 입출력","표준입출력","표준 입출력 스트림","표준입출력스트림"],"group":"2장","desc":"자바가 키보드 입력 및 화면 출력을 위해 미리 정의하여 프로그램 시작 시 자동 생성되는 스트림(System.in, System.out, System.error)"},
  {"terms":["InputStream"],"group":"2장","desc":"모든 바이트 입력 스트림의 최상위 부모 클래스"},
  {"terms":["OutputStream"],"group":"2장","desc":"모든 바이트 출력 스트림의 최상위 부모 클래스"},
  {"terms":["Reader"],"group":"2장","desc":"모든 문자 입력 스트림의 최상위 부모 클래스"},
  {"terms":["Writer"],"group":"2장","desc":"모든 문자 출력 스트림의 최상위 부모 클래스"},
  {"terms":["BufferedInputStream"],"group":"2장","desc":"기본 바이트 입력 스트림에 내부 버퍼를 추가해 OS API 호출 횟수를 줄여 읽기 속도를 높이는 보조 스트림"},
  {"terms":["BufferedOutputStream"],"group":"2장","desc":"기본 바이트 출력 스트림에 내부 버퍼를 추가해 OS API 호출 횟수를 줄여 전송 속도를 높이는 보조 스트림"},
  {"terms":["DataInputStream"],"group":"2장","desc":"자바의 기본 자료형(int, float, char 등)에 맞게 데이터를 직접 읽는 바이트 보조 스트림"},
  {"terms":["DataOutputStream"],"group":"2장","desc":"자바의 기본 자료형(int, float, char 등)에 맞게 데이터를 직접 쓰는 바이트 보조 스트림"},
  {"terms":["ObjectInputStream"],"group":"2장","desc":"데이터를 수신하여 객체를 역직렬화하는 바이트 스트림"},
  {"terms":["ObjectOutputStream"],"group":"2장","desc":"객체를 직렬화하여 전송하는 바이트 스트림"},
  {"terms":["InputStreamReader"],"group":"2장","desc":"InputStream 객체를 인수로 받아 지정된 인코딩 방식에 따라 바이트 스트림을 문자 입력 스트림으로 변환하는 보조 스트림"},
  {"terms":["OutputStreamWriter"],"group":"2장","desc":"OutputStream 객체를 인수로 받아 지정된 인코딩 방식에 따라 문자 출력 스트림을 바이트 스트림으로 변환하는 보조 스트림"},
  {"terms":["BufferedReader"],"group":"2장","desc":"문자 입력 스트림에 버퍼를 추가해 읽기 속도를 높이며 줄 단위 입력(readLine())을 지원하는 보조 스트림"},
  {"terms":["BufferedWriter"],"group":"2장","desc":"문자 출력 스트림에 버퍼를 추가해 출력 속도를 높이며 줄 바꿈(newLine())을 지원하는 보조 스트림"},
];
