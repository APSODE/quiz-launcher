// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"13장","title":"13장 유용한 Hook 용어 11개","topic":"유용한 Hook","uploader":"apsode"};

const TERMS = [
  {"terms":["useEffect"],"group":"13장","desc":"컴포넌트 렌더링 이후 Effect 함수를 실행하는 Hook"},
  {"terms":["의존성 배열","의존성배열","dependency array"],"group":"13장","desc":"Effect나 메모이제이션의 재실행·재계산 조건을 지정하는 두 번째 파라미터"},
  {"terms":["정리 함수","정리함수","cleanup","cleanup 함수","cleanup함수"],"group":"13장","desc":"언마운트 시 실행되도록 Effect 함수가 반환(return)하는 함수"},
  {"terms":["메모이제이션","memoization"],"group":"13장","desc":"기존 연산 결과를 저장했다가 동일한 입력이 들어오면 재활용하는 성능 최적화 기법"},
  {"terms":["useMemo"],"group":"13장","desc":"비용이 큰 연산의 결과값을 메모이제이션하여 의존성이 같으면 이전 결과를 재사용하는 Hook"},
  {"terms":["useCallback"],"group":"13장","desc":"의존성이 변경되지 않으면 이전 함수 참조를 재사용하는 Hook"},
  {"terms":["React.memo"],"group":"13장","desc":"전달받은 props가 이전과 동일하면 자식 컴포넌트의 리렌더링을 생략하는 고차 컴포넌트"},
  {"terms":["Styled Components","StyledComponents","styled-components","스타일드 컴포넌트","스타일드컴포넌트"],"group":"13장","desc":"styled.tagName 문법으로 컴포넌트에 CSS를 작성하는 스타일링 도구"},
  {"terms":["as 속성","as속성","as"],"group":"13장","desc":"하나의 styled 컴포넌트를 다른 HTML 태그나 컴포넌트로 교체하여 렌더링하는 속성"},
  {"terms":["keyframes"],"group":"13장","desc":"Styled Components에서 단계별 CSS 애니메이션을 정의하기 위해 import하는 헬퍼"},
  {"terms":["& 선택자","&선택자"],"group":"13장","desc":"Styled Components에서 현재 스타일 블록이 적용되는 선택자 자신을 가리키는 기호"},
];
