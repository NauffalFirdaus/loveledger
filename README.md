# Wedding Planner Web App

Phase 1 foundation for a personal wedding planning dashboard.

## Included modules

- Firebase client setup
- Email/password login
- Email/password registration
- Protected dashboard
- Mobile-first app shell navigation
- Checklist MVP using Firestore
- Placeholder pages for Budget, Notes, Files, Onboarding, and Settings

## Setup

1. Install dependencies:

```bash
npm install
```

2. Make sure `.env.local` contains your Firebase web app config. Use `.env.local.example` as the template.

3. Enable Email/Password sign-in in Firebase Authentication.

4. Create a Firestore database.

5. Start the app:

```bash
npm run dev
```

6. Open:

```text
http://localhost:3000
```

## Firestore collections used now

```text
users/{userId}
tasks/{taskId}
```

Task document shape:

```ts
{
  userId: string;
  title: string;
  category: string;
  priority: "Low" | "Medium" | "High";
  dueDate: string;
  completed: boolean;
  createdAt: Timestamp;
}
```
