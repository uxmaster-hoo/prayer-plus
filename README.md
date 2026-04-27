# 기도 더하기 🙏

셀 가족과 함께 기도 제목을 나누는 모바일 웹 앱입니다.

## 기술 스택

- **Frontend**: React 18 + Vite
- **Backend**: Supabase (Auth, PostgreSQL, Storage)
- **Routing**: React Router v6
- **스타일**: Inline styles (Toss 디자인 시스템 영감)

## 시작하기

### 1. 저장소 클론 & 의존성 설치

```bash
git clone <repo-url>
cd prayer-plus
npm install
```

### 2. 환경변수 설정

```bash
cp .env.example .env
```

`.env` 파일에 Supabase 프로젝트 정보를 입력합니다:

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### 3. 개발 서버 실행

```bash
npm run dev
```

---

## Supabase 설정 방법

### 1. 프로젝트 생성

1. [supabase.com](https://supabase.com)에서 새 프로젝트 생성
2. **Settings → API** 에서 `Project URL`과 `anon public` 키 복사 → `.env`에 입력

### 2. 데이터베이스 스키마 적용

1. Supabase 대시보드 → **SQL Editor** 메뉴 클릭
2. `supabase/schema.sql` 파일 내용 전체 복사 후 붙여넣기
3. **Run** 클릭 (약 1~2초 소요)

> 스토리지 버킷(`avatars`)이 이미 존재하면 `insert into storage.buckets` 줄에서 에러가 날 수 있습니다. 해당 줄은 주석 처리 후 실행하세요.

### 3. 이메일 인증 설정 (선택)

- **Authentication → Settings** 에서 이메일 확인(Confirm email) 비활성화하면 가입 즉시 로그인 가능
- 프로덕션에서는 이메일 확인 활성화 권장

### 4. 셀 & 초대 코드 생성

SQL Editor에서 직접 셀을 만들어줍니다:

```sql
-- 셀 생성
insert into public.cells (name, invite_code)
values ('1청년부', 'ABC123');

-- 확인
select * from public.cells;
```

### 5. 첫 번째 슈퍼관리자 계정 만들기

1. 앱에서 초대 코드로 회원가입
2. SQL Editor에서 역할 변경:

```sql
update public.profiles
set role = 'superadmin'
where email = 'your-email@example.com';
```

### 6. 셀장 계정 만들기

```sql
update public.profiles
set role = 'celleader'
where email = 'leader@example.com';
```

---

## Vercel 배포 방법

### 1. Vercel 프로젝트 생성

```bash
# Vercel CLI 설치 (선택)
npm i -g vercel

# 배포
vercel
```

또는 GitHub 저장소를 Vercel에 연결합니다.

### 2. 환경변수 설정

Vercel 대시보드 → **Settings → Environment Variables**:

| 키 | 값 |
|---|---|
| `VITE_SUPABASE_URL` | `https://xxx.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `eyJ...` |

### 3. Build & Output 설정

| 항목 | 값 |
|---|---|
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Install Command | `npm install` |

### 4. SPA 라우팅 설정

프로젝트 루트에 `vercel.json`이 없다면 생성 (React Router history mode):

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

---

## 앱 구조

```
src/
├── context/
│   └── AuthContext.jsx     # 전역 인증 + 셀 상태
├── lib/
│   ├── supabase.js         # Supabase 클라이언트
│   └── tokens.js           # 디자인 토큰 + 유틸
├── components/
│   ├── Avatar.jsx          # 사용자 아바타
│   ├── Header.jsx          # 상단 헤더
│   ├── TabBar.jsx          # 하단 탭바
│   ├── Layout.jsx          # 공통 레이아웃
│   ├── Sheet.jsx           # 바텀 시트
│   ├── PostCard.jsx        # 기도제목 카드
│   ├── CommentSheet.jsx    # 댓글 시트
│   └── NewPostSheet.jsx    # 기도제목 작성 시트
└── pages/
    ├── auth/
    │   ├── LoginPage.jsx
    │   ├── SignupPage.jsx      # 2단계: 초대코드 → 계정
    │   └── ForgotPasswordPage.jsx
    ├── PrayerFeedPage.jsx      # 중보기도 피드
    ├── BibleReadingPage.jsx    # 말씀읽기 통계
    ├── CellMembersPage.jsx     # 셀 가족 목록
    ├── CellManagePage.jsx      # 셀 관리 (셀장+)
    └── ProfilePage.jsx         # 프로필 편집
```

## 권한 체계

| 역할 | 접근 가능한 탭 |
|---|---|
| `member` | 중보기도, 말씀읽기, 셀가족 |
| `celleader` | 위 + **셀관리** |
| `superadmin` | 모든 탭 + 모든 셀 |

## 주요 기능

- **🙏 중보기도**: 기도 제목 피드, 기도 버튼 토글, 댓글, 기도응답 표시
- **📖 말씀읽기**: 주간/월간/연간 셀 말씀 통계 + TOP 랭킹
- **👥 셀가족**: 셀 멤버 목록, 셀장 뱃지
- **⚙️ 셀관리**: 셀 이름 수정, 초대코드 복사
- **프로필**: 사진 업로드, 이름 수정, 로그아웃
