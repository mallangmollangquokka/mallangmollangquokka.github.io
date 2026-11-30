---
title: "JSON AST 파싱과 C 코드 복원"
date: 2026-06-28
category: dev
tags: [c, ast, pycparser, static-analysis]
summary: ast.json을 C로 파싱해 함수 정보를 뽑고 원본 함수 36개를 복원했다.
repo: https://github.com/mallangmollangquokka/AST
links:
  - label: "네이버 블로그: Json AST 1 (메타데이터 추출)"
    href: https://blog.naver.com/suj050611/224329871159
  - label: "네이버 블로그: Json AST 2 (함수 범용 복원기 제작)"
    href: https://blog.naver.com/suj050611/224329922109
---

작은 셀프 호스팅 C 컴파일러의 소스를 pycparser로 AST로 바꾸고 노드 구조를 JSON으로 저장한 `ast.json`을 C로 파싱했다. 할 일은 두 가지였다.

1. 트리만으로 함수 메타데이터(개수, 리턴 타입, 이름, 파라미터, 조건문 수) 추출
2. 트리에서 원본 C 코드 복원

## 1. json_c.c 파악

먼저 같이 받은 JSON 라이브러리 `json_c.c`를 읽었다.

- `json_read` 본체가 없어서 파일 읽는 함수는 따로 구현해야 했다.
- `#define JSON_MAX_INDEX 100`이라 배열이 100개를 넘으면 덮어쓰거나 깨질 수 있는데, 최상위 `ext`는 55개라 괜찮았다.
- `json_get`은 없는 키를 찾으면 stderr에 에러를 찍는다. 노드 종류마다 키가 달라서 `_nodetype`을 먼저 보고 접근해야 했다.

## 2. 메타데이터 추출

`ext` 55개 중에는 헤더에서 딸려 온 `Decl`(exit, malloc, putchar 같은 선언)이 섞여 있어서, `FuncDef`만 세니 36개였다.

필요한 값은 아래 경로를 따라 내려가며 꺼냈다.

```
FuncDef
├── decl
│   ├── name                  ← 함수 이름
│   └── type (FuncDecl)
│       ├── args (ParamList)  ← 파라미터 배열
│       └── type (TypeDecl / PtrDecl ...)
│           └── type (IdentifierType)
│               └── names: ["int"]   ← 리턴 타입
└── body                      ← if를 셀 곳
```

리턴 타입은 `TypeDecl`이 나올 때까지 `type`을 따라 내려가다가, 중간에 `PtrDecl`을 만나면 `*`을 붙이게 했다. 파라미터 타입도 구조가 같아서 같은 함수(`get_type_string`)로 처리했다. `args`가 null이면 `void`로 출력하고, `void` 파라미터는 `name`이 없으니 문자열인지 확인한 뒤 꺼냈다.

if는 재귀로 셌다. 객체면 `_nodetype`이 `If`인지 보고 자식을 모두 검사하고, 배열이면 원소마다 검사하는 식으로 세니 전체 62개였다.

## 3. 복원기

어떤 노드를 처리해야 하는지 알아야 해서, 먼저 트리 전체에서 `_nodetype`별 개수를 셌다.

| 종류 | 노드(개수) |
|---|---|
| 표현식 | ID(672), Constant(370), BinaryOp(240), FuncCall(238), ExprList(162), Assignment(102), ArrayRef(65) |
| 문장 | Compound(97), If(54), While(30), Return(19) |

복원은 `_nodetype`을 보고 분기해서 C 코드 문자열을 이어 붙이는 재귀 함수 `gen(노드)` 하나로 했다. `if (a < b)`를 만들려면 `a < b`(BinaryOp)가 있어야 해서 표현식을 먼저 만들고 문장을 나중에 만들었다.

```c
if (strcmp(t, "BinaryOp") == 0) {
    gen(json_get(node, "left"), out);
    strcat(out, " ");
    strcat(out, json_to_string(json_get(node, "op")));
    strcat(out, " ");
    gen(json_get(node, "right"), out);
    return;
}
```

`sym_lookup` 함수로 먼저 시험해 봤을 때는 이렇게 나왔다.

```
=== sym_lookup ===
<Decl>
<Decl>
<While>
return current_symbol;
```

아직 처리하지 않은 노드는 `<타입>`으로 찍히게 해 둬서 다음에 만들 게 바로 보였다. `json_print`로 `Decl`과 `While` 노드를 찍어 키 이름(`init`, `cond`, `stmt`)을 확인하고 처리 코드를 추가한 뒤, 함수 3개, 36개 전체 순으로 늘렸다.

![복원된 restored.c](/images/posts/ast-restored-all.png)
*AST에서 복원한 restored.c의 앞부분*

트리에는 괄호가 없어서 마지막에 괄호가 빠지는 문제가 있었다. 연산자 우선순위를 돌려주는 `op_priority()`를 만들어 자식 쪽 우선순위가 더 낮을 때만 괄호를 씌웠다.

## 한계

`restored.c`는 단독으로 컴파일되지 않는다. `FuncDef`만 복원해서 전역 변수 선언(`token`, `code` 등)이 빠져 있기 때문이다.
