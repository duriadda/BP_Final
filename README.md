# 학생회 예산 관리

> 2026-2 초급프로젝트 Term Project · Vue 3 + Firebase + JCloud

학생회 임원이 **예산 항목별 배정액을 정하고, 수입·지출 거래를 기록·정산하며, 항목별 집행률을 확인**하는 웹 서비스입니다.
학생회마다 계정을 따로 쓰고, 각 계정은 자기 학생회의 데이터만 읽고 쓸 수 있습니다.

- **배포 주소: http://s.jedutools.io:20059**
- 시연 계정 정보(이메일·비밀번호)는 저장소에 넣지 않고 **LMS 제출란**에 적었습니다. 회원가입으로 새 계정을 만들어 써도 됩니다.

## 주요 기능

| 화면 | 경로 | 기능 |
|---|---|---|
| 로그인 | `/login` | 이메일/비밀번호 로그인·회원가입. 로그인이 필요한 화면에 바로 들어오면 로그인 후 원래 화면으로 돌아감 |
| 예산 항목 | `/categories` | 수입·지출 항목 추가·수정, 보관·복원, 기본 항목 한 번에 만들기 |
| 거래 내역 | `/transactions` | 거래 기록·수정·정산·취소, 상태별 필터, 수입·지출·잔액 합계 |
| 예산 현황 | `/report` | 항목별 집행률(정상·주의·초과), 월별·학기별·학년도별 집계 |

**거래 상태 규칙**

```
정산 대기 ──정산──▶ 정산 완료 ──취소──▶ 취소됨
    └──────────────취소──────────────────┘
```

| 상태 | 수정 | 정산 | 취소 | 합계 포함 |
|---|:-:|:-:|:-:|:-:|
| 정산 대기 | O | O | O | O |
| 정산 완료 | X | - | O | O |
| 취소됨 | X | X | - | X |

- 회계 기록이므로 거래는 **삭제하지 않고 취소로 남깁니다.** 거래가 참조하는 예산 항목도 삭제 대신 **보관**합니다.
- 집행률: 80% 미만은 정상, 80~100%는 주의, 100% 초과(또는 예산 0원인데 지출 있음)는 초과로 표시합니다.
- 학기·학년도: 1학기는 3~8월, 2학기는 9~2월이고, 학년도는 3월에 시작합니다.
- 되돌리기: 항목 수정·보관·복원과 정산 대기 거래의 수정은 직후 안내 막대에서 되돌릴 수 있습니다. 정산·취소는 상태 규칙상 되돌릴 수 없습니다.
- 다른 탭에서 로그인·로그아웃하면 열려 있는 탭도 상태에 맞는 화면으로 이동합니다.

## 채점·확인 안내

### 시연 데이터

| 계정 | 표시 이름 | 데이터 |
|---|---|---|
| A | 총학생회 | 예산 항목 10개(보관 1개 포함), 거래 24건(정산 완료 19 · 대기 4 · 취소 1) |
| B | 학과 학생회 | 예산 항목 3개, 거래 3건 |

- A 합계: 수입 6,100,000원 / 지출 4,238,000원 / 잔액 1,862,000원
- A 집행률: 행사비 97%·간식·다과비 93%는 **주의**, 홍보·인쇄비 113%는 **초과**
- 거래는 삭제할 수 없어 시연 데이터를 바꾸면 되돌릴 수 없습니다. **데이터를 바꾸는 확인은 회원가입한 새 계정에서** 해주시면 시연 데이터가 유지됩니다.

### 기능 확인 순서

1. 배포 주소에 접속하면 로그인 화면으로 이동합니다.
2. **계정 A로 로그인** → 예산 현황에서 합계·집행률(주의·초과 표시)과 월별·학기별·학년도별 집계를 확인합니다.
3. 거래 내역에서 상태 필터를 바꿔보고, 정산 완료 거래에는 수정·정산 버튼이 없는 것을 확인합니다.
4. 예산 항목에서 보관된 항목(동아리 지원비)을 확인합니다.
5. `/transactions` 화면에서 새로고침해도 404 없이 그대로 열리는지 확인합니다.
6. 로그아웃 → **계정 B로 로그인** → A의 데이터가 보이지 않고 B의 데이터(항목 3개, 거래 3건)만 보이는지 확인합니다.
7. 로그아웃 → **회원가입**으로 새 계정을 만들고 아래 흐름을 확인합니다.
   - 기본 항목 만들기 또는 항목 추가 → 거래 기록 → 정산 → 취소 → 합계 변화
   - 대표 예외: 빈 이름·중복 이름·음수 예산, 금액 0원, 미래 날짜, 빈 내용은 저장되지 않고 안내 문구가 나옵니다.
8. 로그아웃한 상태로 `/report`에 바로 접속하면 로그인 화면으로 이동하고, 로그인하면 `/report`로 돌아옵니다.

## Firebase 설정

### 인증

Firebase Authentication의 **이메일/비밀번호** 방식만 사용합니다. 로그인 상태는 Pinia 스토어(`src/stores/auth.ts`)가 관리하고, 라우터 가드가 Firebase의 첫 상태 확인을 기다린 뒤 화면 접근을 판단합니다.

### 데이터 구조

모든 데이터는 사용자별 하위 컬렉션에 저장합니다. 경로의 `{uid}`가 로그인한 사용자와 같을 때만 접근할 수 있습니다.

```
users/{uid}/categories/{categoryId}       예산 항목
users/{uid}/transactions/{transactionId}  거래 내역
```

**`categories`**

| 필드 | 타입 | 설명 |
|---|---|---|
| `name` | string | 항목 이름, 1~20자 |
| `type` | string | `income`(수입) / `expense`(지출). 만든 뒤 바꿀 수 없음 |
| `budget` | int | 배정 예산(원), 0~10억 |
| `archived` | bool | 보관 여부 |
| `createdAt`, `updatedAt` | timestamp | 서버 시각 |

**`transactions`**

| 필드 | 타입 | 설명 |
|---|---|---|
| `categoryId` | string | 예산 항목 ID (본인 소유·같은 구분·보관되지 않은 항목) |
| `type` | string | `income` / `expense`. 항목의 구분과 같아야 하며 바꿀 수 없음 |
| `amount` | int | 금액(원), 1~10억 |
| `date` | string | 거래일 `YYYY-MM-DD` (시간대 문제를 피하려고 문자열로 저장) |
| `memo` | string | 내용, 1~50자 |
| `status` | string | `pending`(정산 대기) / `settled`(정산 완료) / `canceled`(취소됨) |
| `createdAt`, `updatedAt` | timestamp | 서버 시각 |

### 접근 권한

| 작업 | 본인 | 다른 로그인 사용자 | 비로그인 |
|---|:-:|:-:|:-:|
| 예산 항목 읽기 | O | X | X |
| 예산 항목 생성·수정 | O (검증 통과 시) | X | X |
| 예산 항목 삭제 | X (보관으로 대체) | X | X |
| 거래 읽기 | O | X | X |
| 거래 생성 | O (정산 대기로만) | X | X |
| 거래 수정 | O (상태 규칙에 맞을 때) | X | X |
| 거래 삭제 | X (취소로 대체) | X | X |
| 그 외 모든 경로 | X | X | X |

### Security Rules (`firestore.rules`)

화면의 검증과 별개로, 화면을 거치지 않고 Firestore에 직접 요청해도 같은 규칙이 적용되도록 서버 규칙에서 다시 검사합니다.

- **본인 확인**: `request.auth.uid`가 경로의 `{uid}`와 같아야 합니다.
- **필드 검증**: 허용된 필드만 저장하고 타입·길이·범위를 검사합니다. 금액과 예산은 정수만 허용합니다.
- **바꿀 수 없는 값**: 항목·거래의 구분(`type`)과 생성 시각은 수정할 수 없습니다.
- **거래 생성**: 정산 대기 상태로만 만들 수 있고, 가리키는 항목이 본인 것으로 존재하며 구분이 같고 보관되지 않았어야 합니다.
- **거래 상태 전이**: 정산 대기는 수정·정산·취소할 수 있고, 정산 완료는 상태를 취소로 바꾸는 것만 허용하며, 취소된 거래는 바꿀 수 없습니다.
- **삭제 금지**: 항목과 거래 모두 삭제를 막고 보관·취소로 기록을 남깁니다.
- **기본 거절**: 위에서 허용하지 않은 모든 경로는 읽기·쓰기를 거절합니다.

**검증 결과**: 화면을 우회한 직접 요청으로 아래 경우가 모두 `permission-denied`로 거절되는 것을 확인했습니다.

- 상태 규칙 우회: 정산 완료 거래의 금액 변경·구분 변경, 취소된 거래를 대기로 되돌림, 처음부터 정산 완료 상태로 생성, 지출 항목에 수입 거래 생성, 금액 1.5원으로 생성, 없는 항목 ID로 생성, 거래 삭제
- 다른 계정 접근 7건: A로 로그인한 상태에서 B의 항목·거래 읽기, B 경로에 생성·덮어쓰기·삭제
- 비로그인 4건: A의 거래 읽기, B의 항목 읽기, A 경로에 거래 생성, 최상위 `users` 컬렉션 읽기

### 재현에 필요한 설정

1. Firebase 콘솔 → Authentication → 로그인 방법에서 **이메일/비밀번호**를 사용 설정합니다.
2. Firestore Database를 생성합니다.
3. 프로젝트 설정 → 내 앱(웹)의 구성 값을 `.env.local`에 입력합니다. 항목은 `.env.example`에 있습니다.
4. 저장소의 `firestore.rules` 내용을 Firestore → 규칙 탭에 게시합니다.
5. Authentication → 설정 → **승인된 도메인**에 배포 주소의 호스트를 추가합니다. 이메일/비밀번호 로그인만 쓰므로 필수는 아닙니다.

## 기술 스택

| 구분 | 사용 기술 |
|---|---|
| 프런트엔드 | Vue 3 (Composition API), TypeScript, Vite, Vue Router, Pinia |
| 인증·데이터 | Firebase Authentication (이메일/비밀번호), Cloud Firestore |
| 테스트 | Vitest (단위 테스트 109개) |
| CI | GitHub Actions: 타입 검사 → 단위 테스트 → 빌드 (`main` 푸시와 PR마다 실행) |
| 배포 | JCloud 인스턴스 + nginx |

## 로컬 실행

요구 사항: Node.js 24 이상

```bash
npm install
cp .env.example .env.local   # Firebase 웹 앱 구성 값 입력
npm run dev                  # http://localhost:5173
```

| 명령 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 실행 |
| `npm run type-check` | TypeScript 타입 검사 |
| `npm test` | 단위 테스트 실행 |
| `npm run build` | 배포용 빌드 (`dist/`) |
| `npm run preview` | 빌드 결과 로컬 확인 |

**환경 변수** (`.env.local`, Firebase 콘솔의 웹 앱 구성 값)

| 변수 | 설명 |
|---|---|
| `VITE_FIREBASE_API_KEY` | API 키 |
| `VITE_FIREBASE_AUTH_DOMAIN` | 인증 도메인 |
| `VITE_FIREBASE_PROJECT_ID` | 프로젝트 ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | 스토리지 버킷 |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | 메시징 발신자 ID |
| `VITE_FIREBASE_APP_ID` | 앱 ID |

## 구조

화면은 서비스만 호출하고, 서비스는 저장소 인터페이스를 거쳐 Firestore에 접근합니다. 규칙과 계산은 Vue·Firebase에 의존하지 않는 `domain/`에 두어 단위 테스트로 바로 검증합니다.

```
화면(views, components)
  → composables · commands      실시간 목록 구독, 작업 실행·안내·되돌리기
  → services                    화면이 쓰는 기능 모음
  → repositories (인터페이스)
  → infrastructure/firestore    Firestore 구현과 문서 변환
domain/                         모델, 검증 규칙, 거래 상태, 집계 계산
```

```
src/
├── views/            # 페이지 단위 화면
├── components/       # 재사용 UI 컴포넌트
├── composables/      # 목록 구독(useCategories·useTransactions), 작업 실행(useCommandRunner)
├── commands/         # 화면 작업 Command (실행·안내·되돌리기)
├── services/         # CategoryService, TransactionService
├── repositories/     # 저장소 인터페이스
├── infrastructure/   # Firebase 초기화, Firestore 저장소 구현·변환
├── domain/           # 모델, 검증, 거래 상태, 집행률, 기간 집계
├── router/           # 라우트 정의, 로그인 판정(authGuard.ts)
├── stores/           # 로그인 상태 (Pinia)
├── utils/            # 오류 문구 변환 등
├── dev/              # 시연 데이터와 넣는 스크립트 (빈 계정에서만 동작)
└── styles/
tests/unit/           # Vitest 단위 테스트 (메모리 저장소로 서비스 검증)
firestore.rules       # Firestore Security Rules
deploy/nginx.conf     # JCloud nginx 설정
```

### 적용한 디자인 패턴

| 패턴 | 위치 | 역할 |
|---|---|---|
| Repository | `repositories/*`, `infrastructure/firestore/Firestore*Repository.ts` | 저장 방식과 서비스 분리, 테스트에서 메모리 저장소로 교체 |
| Adapter | `Firestore*Repository.ts`, `categoryMapper.ts`, `transactionMapper.ts` | Firestore SDK·문서 형식을 앱의 인터페이스·모델에 맞춤 |
| Facade | `services/CategoryService.ts`, `TransactionService.ts` | 화면은 서비스 메서드만 호출 |
| Observer | `subscribe()` → `composables/useCategories.ts`, `useTransactions.ts` | 실시간 목록 갱신, 화면을 벗어나면 구독 해제 |
| State | `domain/transactionState.ts` | 거래 상태별 수정·정산·취소 허용, 합계 포함 여부 |
| Strategy | `domain/periodStrategy.ts` | 월별·학기별·학년도별 집계 기준 교체 |
| Command | `commands/*`, `composables/useCommandRunner.ts` | 작업 실행·안내 통일, 되돌리기 |
| Singleton | `infrastructure/firebase.ts` `getFirebase()` | Firebase 인스턴스를 하나만 지연 초기화 |
| 규칙 체인 | `domain/validation.ts` `firstViolation` | 검증 규칙을 순서대로 실행해 첫 실패 반환 |

## JCloud 배포

nginx가 `dist/`를 제공하고, 없는 경로는 `index.html`로 넘겨 하위 경로에서 새로고침해도 404가 나지 않게 합니다(`deploy/nginx.conf`).

```bash
# 로컬: 빌드 후 인스턴스로 복사
npm run build
scp -P <ssh-port> -r dist/. deploy/nginx.conf <user>@<jcloud-host>:~/app_upload/

# 인스턴스: 처음 한 번
sudo apt-get install -y nginx
sudo cp ~/app_upload/nginx.conf /etc/nginx/sites-available/app
sudo ln -sf /etc/nginx/sites-available/app /etc/nginx/sites-enabled/app
sudo rm -f /etc/nginx/sites-enabled/default

# 인스턴스: 배포할 때마다
sudo mkdir -p /var/www/app
sudo rsync -a --delete --exclude nginx.conf ~/app_upload/ /var/www/app/
sudo nginx -t && sudo systemctl reload nginx
```

배포 후 확인: 외부 브라우저 접속 → 회원가입·로그인 → 데이터 저장 → 하위 경로에서 새로고침 → 로그아웃
