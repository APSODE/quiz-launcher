// 업로드: 이건보(apsode) · 2026-12-08
const META = {"group":"C++프로그래밍","exam":"기말고사","unit":"2장","title":"2장 배열 OX 13문제","topic":"배열","scopeRev":7,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umxeui6d6pi7w","category":"인덱스 범위","question":"C++ 배열의 첫 번째 요소는 인덱스 1로 접근한다.","answer":false,"explanation":"배열의 인덱스는 항상 0부터 size - 1까지이므로 첫 번째 요소의 인덱스는 0이다. [p.3, p.5]","source":"2장 [p.3]","difficulty":"기초"},
  {"id":"umxeui6d73liw","category":"배열의 정의","question":"하나의 배열 안에 int형 요소와 double형 요소를 섞어 저장할 수 있다.","answer":false,"explanation":"배열은 같은 유형의 데이터 집합이다. [p.3]","source":"2장 [p.3]","difficulty":"기초"},
  {"id":"umxeui6d86zka","category":"범위 초과","question":"배열 인덱스 범위를 벗어난 위치에 값을 쓰면 인접한 다른 변수의 메모리가 침범될 수 있다.","answer":true,"explanation":"컴파일러가 범위 초과를 탐지하지 않으므로 경고 없이 인접 메모리를 침범하는 치명적인 결과가 생길 수 있다. [p.5, p.7]","source":"2장 [p.5]","difficulty":"표준"},
  {"id":"umxeui6d9fdh2","category":"인덱싱 원리","question":"배열 요소의 주소는 인덱스 0인 요소의 시작 주소에 (요소 크기 × 인덱스)를 더해 계산한다.","answer":true,"explanation":"배열은 연속된 주소에 순차 할당되므로 인덱싱은 시작 주소에서 요소 크기만큼 덧셈하여 계산한다. [p.7]","source":"2장 [p.7]","difficulty":"표준"},
  {"id":"umxeui6daz2hu","category":"배열 전달","question":"const가 붙지 않은 배열 매개변수로 배열 자체를 전달받은 함수는 호출한 쪽의 원본 배열 원소를 수정할 수 있다.","answer":true,"explanation":"배열 자체를 넘기면 시작 주소가 전달되어 참조에 의한 호출과 유사하게 동작하므로 원본을 수정할 수 있다. [p.9, p.13]","source":"2장 [p.9]","difficulty":"표준"},
  {"id":"umxeui6db63vn","category":"배열 전달","question":"배열 자체를 함수 인자로 넘기면 배열의 크기 정보도 함께 전달되므로 크기를 별도 매개변수로 넘길 필요가 없다.","answer":false,"explanation":"배열 자체를 넘기면 시작 주소만 전달되고 C++에는 크기 속성도 없으므로, 인덱스 범위 관리를 위해 배열 크기를 함께 매개변수로 넘겨야 한다. [p.5, p.9~10]","source":"2장 [p.9~10]","difficulty":"심화"},
  {"id":"umxeui6dcbbc0","category":"부분적으로 채워진 배열","question":"부분적으로 채워진 배열에서 채워진 원소를 사용(출력 등)만 하는 함수는 배열을 const 매개변수로 전달받는다.","answer":true,"explanation":"채우는 함수는 개수를 참조로 받고, 사용하는 함수는 배열을 const로 받으며 채워진 개수를 인자로 받는다. [p.12]","source":"2장 [p.12]","difficulty":"표준"},
  {"id":"umxeui6ddz72b","category":"부분적으로 채워진 배열","question":"부분적으로 채워진 배열은 원소가 늘어날 때마다 실행 중에 정적 배열의 크기를 늘려 가는 방식이다.","answer":false,"explanation":"정적 배열은 크기를 바꿀 수 없으므로 처음부터 최대 크기로 선언하고 실제 저장된 개수를 별도 변수로 추적한다. [p.3, p.11]","source":"2장 [p.11]","difficulty":"표준"},
  {"id":"umxeui6demtm6","category":"다차원 배열","question":"다차원 배열은 \"배열의 배열\" 구조이다.","answer":true,"explanation":"다차원 배열은 1개 이상의 인덱스를 가지는 배열로, 예: `char page[30][100];`처럼 배열의 배열 구조이다. [p.14]","source":"2장 [p.14]","difficulty":"기초"},
  {"id":"umxeui6dff00x","category":"총 원소 수","question":"n차원 배열 a[u1][u2]…[un]의 총 원소 수는 각 차원 크기 u1, u2, …, un의 합이다.","answer":false,"explanation":"총 원소 수는 각 차원 크기의 곱(∏ui)이다. [p.15]","source":"2장 [p.15]","difficulty":"기초"},
  {"id":"umxeui6dgs9e4","category":"3차원 주소","question":"행 우선 순서로 저장된 3차원 배열 a[u1][u2][u3]의 원소 a[i][j][k] 주소식에는 첫 번째 차원 크기 u1이 쓰이지 않는다.","answer":true,"explanation":"주소는 α + i·u2·u3 + j·u3 + k로, u2와 u3만 쓰이고 u1은 필요 없다. [p.18]","source":"2장 [p.18]","difficulty":"심화"},
  {"id":"umxeui6dhn8ce","category":"배열 크기 구하기","question":"배열 크기를 `sizeof x / sizeof x[0]`으로 계산하는 방식은 크기를 const 상수로 정의하는 방식에 비해 불필요한 연산을 유발한다.","answer":true,"explanation":"sizeof 계산식은 불필요한 연산으로 속도 저하를 유발하지만 const 상수 정의는 불필요한 연산이 없다. [p.23]","source":"2장 [p.23]","difficulty":"표준"},
  {"id":"umxeui6diqthi","category":"배열 크기 구하기","question":"배열 크기를 const 상수로 정의해 쓰는 방식은 포인터 기반 동적 배열에는 적용할 수 없다.","answer":false,"explanation":"const 상수 크기 정의는 포인터 기반 동적 배열에도 적용 가능하며, 틀린 결과를 내는 것은 `sizeof x / sizeof x[0]` 계산이다. [p.23]","source":"2장 [p.23]","difficulty":"표준"},
];
