# Team Finder Feature

Tính năng tìm kiếm đội tuyển sau khi đăng ký waiting list tournament.

## Tổng quan

TeamFinder là một hệ thống modal cho phép người chơi tìm kiếm và tham gia các đội tuyển tournament sau khi họ đã đăng ký vào waiting list. Hệ thống bao gồm:

- **Team Browser**: Xem danh sách các đội đang tuyển thành viên
- **Profile Management**: Quản lý thông tin cá nhân và trạng thái tìm đội
- **Request System**: Gửi yêu cầu tham gia và quản lý lời mời

## Cấu trúc thư mục

```
teamFinder/
├── components/
│   ├── TeamFinderModal.tsx     # Modal chính
│   ├── TeamCard.tsx           # Card hiển thị thông tin đội
│   ├── ProfileEditor.tsx      # Form chỉnh sửa profile
│   └── RequestsInvitesTab.tsx # Tab quản lý requests/invites
├── types/
│   └── teamFinder.types.ts    # TypeScript type definitions
├── services/
│   └── mockData.ts           # Mock data và service functions
├── pages/
│   └── TeamFinderDemo.tsx    # Demo page
└── index.ts                  # Export tập trung
```

## Types chính

### UserProfile
```typescript
interface UserProfile {
  userId: string;
  mainPosition: Position;
  subPosition?: Position;
  isSeekingTeam: boolean;
  description?: string;
  rank: string;
  gameId: string;
  avatar?: string;
}
```

### RecruitingTeam
```typescript
interface RecruitingTeam {
  id: number;
  name: string;
  logoUrl?: string;
  members: number;
  totalSlots: number;
  recruitingRoles: string[];
  description: string;
  captain: TeamMember;
  averageRank: string;
}
```

## Components

### TeamFinderModal
Modal chính với 3 tabs:
- **Đội Tuyển**: Danh sách các đội đang tuyển thành viên với filter theo vị trí
- **Yêu Cầu & Lời Mời**: Quản lý requests đã gửi và invites nhận được
- **Hồ Sơ Cá Nhân**: Chỉnh sửa thông tin profile

### TeamCard
Hiển thị thông tin đội bao gồm:
- Logo và tên đội
- Số lượng thành viên hiện tại/tối đa
- Các vị trí đang tuyển
- Thông tin captain
- Nút gửi yêu cầu tham gia

### ProfileEditor
Form cho phép user cập nhật:
- Game ID
- Vị trí chính/phụ
- Rank hiện tại
- Mô tả bản thân
- Trạng thái tìm kiếm đội

## Cách sử dụng

### 1. Import components
```typescript
import { TeamFinderModal } from '../features/teamFinder';
```

### 2. Sử dụng trong component
```typescript
const [isModalOpen, setIsModalOpen] = useState(false);

return (
  <>
    <button onClick={() => setIsModalOpen(true)}>
      Tìm Đội Tuyển
    </button>

    <TeamFinderModal
      isOpen={isModalOpen}
      onClose={() => setIsModalOpen(false)}
      userId={currentUserId}
      tournamentId={currentTournamentId}
    />
  </>
);
```

### 3. Integration với PersonalRegistrationConfirm
Thêm vào component confirm registration:
```typescript
// Sau khi registration thành công
const handleRegistrationSuccess = () => {
  setShowTeamFinder(true);
};
```

## Mock Data

Hiện tại sử dụng mock data trong `services/mockData.ts`:
- 5 đội mẫu với thông tin đầy đủ
- Profile mẫu với các vị trí khác nhau
- Requests/invites mẫu
- Service functions mô phỏng API calls

## Features chính

### 1. Team Browsing
- Filter đội theo vị trí cần tuyển
- Highlight đội phù hợp với vị trí user
- Hiển thị trạng thái "đủ slot" vs "còn slot"

### 2. Position Matching
- So sánh vị trí user với vị trí đội cần tuyển
- Highlight các đội phù hợp
- Badge "Phù hợp" cho đội match

### 3. Status Management
- Toggle trạng thái "Đang tìm đội"
- Badge Online/Offline
- Real-time update status

### 4. Request System
- Gửi yêu cầu tham gia đội
- Xem lịch sử requests đã gửi
- Nhận và xử lý team invites

## TODO - Tích hợp Backend

```typescript
// Thay thế mock services bằng real API calls
const teamFinderAPI = {
  getUserProfile: (userId: string) =>
    api.get(`/users/${userId}/profile`),

  getRecruitingTeams: (tournamentId: string) =>
    api.get(`/tournaments/${tournamentId}/recruiting-teams`),

  sendJoinRequest: (userId: string, teamId: number) =>
    api.post(`/teams/${teamId}/requests`, { userId }),

  // ... other API endpoints
};
```

## Styling

Sử dụng Tailwind CSS classes cho:
- Responsive design
- Hover effects
- Status colors
- Animation (loading spinners)

### Color Scheme
- Blue: Primary actions
- Green: Success/Online status
- Red: Danger/Reject actions
- Gray: Neutral/Disabled states
- Yellow: Warning/Pending status

## Performance

- Lazy loading components
- Debounced search/filters
- Memoized calculations
- Async data loading với loading states

Hệ thống này cung cấp một trải nghiệm người dùng hoàn chỉnh cho việc tìm kiếm và tham gia đội tuyển tournament.
