// 업로드: 건보(apsode) · 2026-12-01
const META = {"group":"웹프로그래밍","exam":"기말고사","unit":"10장","title":"10장 컴포넌트 OX 20문제","topic":"컴포넌트","scopeRev":2,"uploader":"apsode"};

const QUESTIONS = [
  {"id":"umx42jcztj90p","category":"Props와 State","question":"Props는 자식 컴포넌트 내부에서 자유롭게 값을 변경할 수 있다.","answer":false,"explanation":"Props는 읽기 전용(read-only) 객체이며, 변경 가능한 데이터는 State이다. [p.5]","source":"10장 p.5","difficulty":"기초"},
  {"id":"umx42jczu0v56","category":"Props와 State","question":"State는 부모 컴포넌트에서 자식 컴포넌트로 데이터를 교환할 때 사용하는 값이다.","answer":false,"explanation":"State는 컴포넌트 내부에서만 사용하며, 컴포넌트 간 데이터 교환에는 Props를 사용한다. [p.5]","source":"10장 p.5","difficulty":"기초"},
  {"id":"umx42jczv1ktz","category":"Props와 State","question":"리액트에서 데이터를 관리하는 대표적인 두 가지 방법은 Props와 State이다.","answer":true,"explanation":"리액트 컴포넌트의 데이터 관리는 주로 읽기 전용인 Props와 변경 가능한 State로 이루어진다. [p.5]","source":"10장 p.5","difficulty":"기초"},
  {"id":"umx42jczwuynz","category":"Props와 State","question":"Props는 부모 컴포넌트에서 자식 컴포넌트로 데이터를 전달한다.","answer":true,"explanation":"Props는 컴포넌트 사이에서 데이터를 교환하기 위해 부모가 자식에게 전달하는 객체이다. [p.5]","source":"10장 p.5","difficulty":"기초"},
  {"id":"umx42jczxs1ss","category":"Props와 State","question":"State는 컴포넌트 내부에서만 사용한다.","answer":true,"explanation":"State는 컴포넌트 내부에서만 사용하는 변경 가능한 데이터이다. [p.5]","source":"10장 p.5","difficulty":"기초"},
  {"id":"umx42jczylsh4","category":"Props 전달과 활용","question":"자식 컴포넌트에서 전달받은 데이터를 받는 매개변수 이름은 반드시 props여야 한다.","answer":false,"explanation":"자식 컴포넌트에서 props를 받는 매개변수의 이름은 반드시 props일 필요가 없다. [p.7]","source":"10장 p.7","difficulty":"표준"},
  {"id":"umx42jczz79yu","category":"Props 전달과 활용","question":"자바스크립트의 다양한 타입의 데이터를 여러 개의 속성으로 props에 담아 전달할 수 있다.","answer":true,"explanation":"props 객체에는 문자열, 숫자 등 자바스크립트의 다양한 타입 데이터를 여러 속성으로 담아 전달할 수 있다. [p.8]","source":"10장 p.8","difficulty":"기초"},
  {"id":"umx42jd00zye0","category":"Props와 State","question":"사용자와 상호작용하는 동적 앱을 만들기 위해서는 Props와 State를 함께 사용해야 한다.","answer":true,"explanation":"Props는 읽기 전용이므로 동적인 상호작용을 구현하려면 변경 가능한 State와 함께 사용해야 한다. [p.9]","source":"10장 p.9","difficulty":"표준"},
  {"id":"umx42jd01g3nc","category":"Props 전달과 활용","question":"함수형 컴포넌트는 여러 개의 파라미터를 개별적으로 전달받을 수 있다.","answer":false,"explanation":"함수형 컴포넌트의 파라미터는 없거나 한 개뿐이며, 한 개일 때는 props 객체이다. [p.10]","source":"10장 p.10","difficulty":"표준"},
  {"id":"umx42jd027ksy","category":"Props 전달과 활용","question":"함수형 컴포넌트에서 여러 속성을 꺼낼 때 매개변수 자리에서도 바로 변수로 받을 수 있다.","answer":true,"explanation":"여러 props를 받을 때 함수 내부뿐만 아니라 매개변수 자리에서도 속성을 꺼내 변수로 바로 받을 수 있다. [p.10]","source":"10장 p.10","difficulty":"표준"},
  {"id":"umx42jd0368r7","category":"defaultProps와 propTypes","question":"defaultProps를 설정할 때는 속성명의 철자를 정확히 작성해야 한다.","answer":true,"explanation":"defaultProps는 정해진 속성명이므로 오타 없이 정확하게 작성해야 정상 동작한다. [p.12]","source":"10장 p.12","difficulty":"표준"},
  {"id":"umx42jd04ehu7","category":"defaultProps와 propTypes","question":"propTypes로 지정한 타입과 다른 값이 전달되면 화면에 아무것도 출력되지 않는다.","answer":false,"explanation":"지정한 타입과 다른 값이 전달되어도 화면에 값은 출력되며, 콘솔에 경고 메시지가 나타난다. [p.13]","source":"10장 p.13","difficulty":"표준"},
  {"id":"umx42jd05q2wr","category":"defaultProps와 propTypes","question":"defaultProps와 propTypes는 리액트 컴포넌트 작성 시 반드시 정의해야 하는 필수 설정이다.","answer":false,"explanation":"두 설정은 필수 사항이 아니며, 협업과 개발 능률 향상을 위해 권장되는 기능이다. [p.14]","source":"10장 p.14","difficulty":"기초"},
  {"id":"umx42jd06sjgz","category":"defaultProps와 propTypes","question":"대규모 프로젝트나 협업 시 개발 능률 향상을 위해 defaultProps와 propTypes의 사용이 권장된다.","answer":true,"explanation":"필수는 아니지만 필요한 props를 쉽게 파악하고 개발 능률을 높이기 위해 대규모 프로젝트나 협업 시 권장된다. [p.14]","source":"10장 p.14","difficulty":"표준"},
  {"id":"umx42jd07bc0v","category":"children과 컴포넌트 분리","question":"여는 태그와 닫는 태그 사이의 내용은 일반 속성과 구분 없이 동일하게 취급한다.","answer":false,"explanation":"여는 태그와 닫는 태그 사이의 내용은 props.children으로 전달되므로 일반 props와 구분해야 한다. [p.15]","source":"10장 p.15","difficulty":"심화"},
  {"id":"umx42jd08ksnj","category":"children과 컴포넌트 분리","question":"컴포넌트는 반복적인 HTML이나 시스템에서 재사용되는 요소를 기준으로 분리한다.","answer":true,"explanation":"table, form, button처럼 반복되거나 재사용되는 요소를 기준으로 컴포넌트를 분리한다. [p.17]","source":"10장 p.17","difficulty":"기초"},
  {"id":"umx42jd09tzxw","category":"children과 컴포넌트 분리","question":"컴포넌트는 작을수록 무조건 좋으므로 최대한 잘게 쪼개야 한다.","answer":false,"explanation":"컴포넌트를 너무 잘게 쪼개면 코드 가독성이 떨어지고 props 관리가 힘들어지므로 적절하게 나누어야 한다. [p.17]","source":"10장 p.17","difficulty":"기초"},
  {"id":"umx42jd0avd6g","category":"children과 컴포넌트 분리","question":"컴포넌트를 너무 잘게 쪼개면 코드 가독성이 떨어진다.","answer":true,"explanation":"과도하게 세분화된 컴포넌트는 코드 흐름을 파악하기 어렵게 만들어 가독성을 떨어뜨린다. [p.17]","source":"10장 p.17","difficulty":"표준"},
  {"id":"umx42jd0bypge","category":"children과 컴포넌트 분리","question":"컴포넌트를 잘게 쪼갤수록 데이터 전달을 위한 속성 관리가 쉬워진다.","answer":false,"explanation":"컴포넌트를 너무 잘게 쪼개면 오히려 props 관리가 힘들어진다. [p.17]","source":"10장 p.17","difficulty":"심화"},
  {"id":"umx42jd0cpp5o","category":"Props 전달과 활용","question":"리액트는 부모 컴포넌트의 데이터를 객체 형태로 담아 자식 컴포넌트에 전달한다.","answer":true,"explanation":"리액트는 Props라는 객체에 부모 컴포넌트의 데이터를 담아 자식 컴포넌트에 전달한다. [p.7]","source":"10장 p.7","difficulty":"심화"},
];
