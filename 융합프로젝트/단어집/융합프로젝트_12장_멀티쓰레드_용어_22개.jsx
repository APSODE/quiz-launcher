// 업로드: 이건보(apsode) · 2026-12-07
const META = {"group":"융합프로젝트","exam":"기말고사","unit":"12장","title":"12장 멀티쓰레드 용어 22개","topic":"멀티쓰레드","scopeRev":1,"uploader":"apsode"};

const TERMS = [
  {"terms":["동시성 기술","동시성기술"],"group":"12장_12_일반추가","desc":"소켓 프로그래밍에서 블로킹 I/O로 인한 전체 정지를 막고 여러 클라이언트를 동시에 처리하기 위한 기술"},
  {"terms":["블로킹 I/O","블로킹I/O","블로킹 IO","블로킹IO","Blocking I/O","Blocking IO"],"group":"12장_12_일반추가","desc":"recv(), send(), accept() 등 입출력 함수 호출 시 작업이 완료될 때까지 실행을 멈추고 대기하는 방식"},
  {"terms":["멀티프로세스","멀티 프로세스","Multi-Process","Multi Process","MultiProcess"],"group":"12장_12_일반추가","desc":"독립적으로 처리할 작업(연결) 수만큼 별도의 메모리 공간을 가진 새 프로세스를 생성해 처리하는 동시성 기술"},
  {"terms":["멀티쓰레드","멀티 쓰레드","멀티스레드","멀티 스레드","Multi-Thread","Multi Thread","MultiThread"],"group":"12장_12_일반추가","desc":"단일 프로세스 내에서 독립적으로 실행되는 작업 단위를 여러 개 생성해 처리하는 동시성 기술"},
  {"terms":["논블로킹 I/O","논블로킹I/O","논블로킹 IO","논블로킹IO","Non-blocking I/O","Non-blocking IO","Nonblocking I/O","Nonblocking IO"],"group":"12장_12_일반추가","desc":"read/write 호출 시 기다리지 않고 즉시 반환(미준비 시 0 또는 null 반환)하며 응용 프로그램이 반복 확인하는 입출력 방식"},
  {"terms":["I/O 다중화","I/O다중화","IO 다중화","IO다중화","I/O Multiplexing","IO Multiplexing"],"group":"12장_12_일반추가","desc":"select, poll, epoll 등을 이용해 단일 쓰레드로 여러 소켓을 감시하고 이벤트 발생 시 콜백이나 핸들러를 실행하는 기법"},
  {"terms":["비동기 I/O","비동기I/O","비동기 IO","비동기IO","Asynchronous I/O","Asynchronous IO","AIO"],"group":"12장_12_일반추가","desc":"입출력 요청을 OS 커널에 맡기고 스레드는 대기하지 않으며, 작업 완료 시 OS가 콜백이나 이벤트 큐로 통지하는 방식"},
  {"terms":["Java NIO","JavaNIO","자바 NIO","자바NIO"],"group":"12장_12_일반추가","desc":"select 기반 이벤트 루프와 SocketChannel, Selector를 사용해 사용자가 직접 폴링하며 이벤트를 처리하는 자바 논블로킹 I/O API"},
  {"terms":["Java NIO.2","JavaNIO.2","자바 NIO.2","자바NIO.2"],"group":"12장_12_일반추가","desc":"OS에 I/O를 위임하고 완료 시 콜백을 발생시키며(Windows IOCP 활용) AsynchronousSocketChannel, CompletionHandler, Future를 사용하는 자바 비동기 I/O API"},
  {"terms":["자바 쓰레드","자바쓰레드","자바 스레드","자바스레드","Java Thread","JavaThread"],"group":"12장_12_일반추가","desc":"JVM에 의해 스케줄링되고 생명주기가 관리되는 실행 단위의 코드 블록"},
  {"terms":["Runtime Data Area","RuntimeDataArea","런타임 데이터 영역","런타임데이터영역"],"group":"12장_12_일반추가","desc":"JVM 실행 시 OS로부터 할당받아 Method, Heap, Stack, Native Method Stack, PC Register의 5개 영역으로 나누어 관리하는 메모리 공간"},
  {"terms":["Method Area","MethodArea","메소드 영역","메소드영역","메서드 영역","메서드영역","Class Area","Static Area"],"group":"12장_12_일반추가","desc":"JVM 메모리 중 클래스 바이트 코드, 런타임 상수 풀, 멤버 변수(필드), static 변수, 생성자와 메소드를 저장하며 모든 쓰레드가 공유하는 영역"},
  {"terms":["Heap Area","HeapArea","힙 영역","힙영역"],"group":"12장_12_일반추가","desc":"JVM 메모리 중 런타임 시 new 연산자로 동적 생성된 객체(인스턴스)를 저장하며, 가비지 컬렉터 삭제 또는 JVM 종료 시까지 유지되고 모든 쓰레드가 공유하는 영역"},
  {"terms":["Stack Area","StackArea","스택 영역","스택영역"],"group":"12장_12_일반추가","desc":"JVM 메모리 중 각 쓰레드 시작 시 쓰레드마다 개별 할당되어 메소드 정보, 지역변수, 매개변수를 저장하는 비공유 영역"},
  {"terms":["Native Method Stack Area","NativeMethodStackArea","Native Method Stack","네이티브 메소드 스택 영역","네이티브메소드스택영역","네이티브 메서드 스택 영역"],"group":"12장_12_일반추가","desc":"JVM 메모리 중 JNI(Java Native Interface)를 통해 호출되는 C/C++ 등 네이티브 코드의 매개변수와 지역변수를 저장하는 쓰레드별 개별 영역"},
  {"terms":["PC Register","PCRegister","PC 레지스터","PC레지스터"],"group":"12장_12_일반추가","desc":"JVM 메모리 중 각 쓰레드별로 생성되어 현재 수행 중인 JVM 명령 주소를 저장하는 영역"},
  {"terms":["쓰레드 코드","쓰레드코드","스레드 코드","스레드코드","run()","run"],"group":"12장_12_일반추가","desc":"쓰레드가 실제로 실행할 작업을 기술하는 메소드로, Thread 상속 시 오버라이딩하고 Runnable 구현 시 정의해야 하는 메소드"},
  {"terms":["Main 쓰레드","Main쓰레드","메인 쓰레드","메인쓰레드","Main 스레드","메인 스레드","Main Thread","MainThread"],"group":"12장_12_일반추가","desc":"자바 응용프로그램 실행 시 JVM이 자동 생성하여 프로그램의 시작 메소드를 실행하는 기본 쓰레드"},
  {"terms":["임계 영역","임계영역","Critical Section","CriticalSection"],"group":"12장_12_일반추가","desc":"둘 이상의 쓰레드가 동시에 실행하면 데이터 불일치 등의 문제를 일으키는 코드 구간"},
  {"terms":["동기화 문제","동기화문제"],"group":"12장_12_일반추가","desc":"여러 쓰레드가 공유 데이터(Method 및 Heap 영역)에 동시에 접근할 때 공유 데이터의 값을 정확히 예측할 수 없는 현상"},
  {"terms":["synchronized"],"group":"12장_12_일반추가","desc":"한 쓰레드가 독점적으로 실행해야 하는 동기화 코드(임계 영역)를 지정하여 다른 쓰레드의 동시 진입을 막는 자바 키워드"},
  {"terms":["모니터","Monitor"],"group":"12장_12_일반추가","desc":"synchronized 블록이나 메소드에 먼저 진입한 쓰레드가 획득하는 해당 객체의 독점적 사용 권한"},
];
