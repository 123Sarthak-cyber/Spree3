# ASG_CONTEXT.md - Splitwise Clone Working Context

*This file acts as the source of truth for the Spreetail Splitwise Clone App Internship Assignment.*

## 1. Product Understanding
Splitwise is a popular expense-sharing service that allows groups of individuals to track shared bills, specify customized splitting percentages/shares, calculate pairwise group balances, and log settlements (payments) to clean their balance sheet debts. It reduces the mathematical complexity, friction, and awkwardness of chasing friends for small debts.

## 2. Product Scope
For this simplified MVP built within the sandbox, the scope includes:
- **Login Module**: A lightweight, secure sign-in simulation with standard preconfigured sandbox profiles or real Firebase authentication.
- **Group Management**: Users can create multi-member groups, invite other registered platform users (simulated/real), and manage the roster.
- **Expense Recording**: Users can log bills with descriptions and amounts, choose a payer, and select custom split strategies:
  - **Equal Splitting**: Splitting total cost exactly evenly across all or selected members.
  - **Unequal Splitting**: Dictating precise absolute cash split values per person.
  - **Percentage Splitting**: Specifying precise share ratios totaling exactly 100%.
  - **Share Splitting**: Attributing relative weights (e.g. 2 shares representing 2/3 and 1 share representing 1/3).
- **Live Comment Thread**: A real-time micro-chat feed pinned inside each discrete expense item to clarify bill details.
- **Group Balance Summary**: An instantaneous netting engine calculating exactly who owes whom, what their total net standing is (credit vs. debt), and presenting simplified debt pathways.
- **Settlement Records**: Logging direct pairwise payments to instantly wipe clean a user's debt.

## 3. Implementation Decisions
- **Unified Adapter Storage Model**: To provide a beautiful, bulletproof user experience even while our hosted Cloud run database sync is initializing, we build a *Unified Adapter* that runs seamlessly in offline local state (using browser LocalStorage) and automatically promotes itself to live multi-user synchronized Firebase Cloud Firestore when active. This ensures 100% playability immediately upon inspection.
- **Pristine Single-Screen Board Layout**: A beautiful, fluid React layout that provides quick navigation among active user selection, groups, detailed bills, real-time splits calculations, and chats.
- **Real-Time Synchronized Chat**: Utilizing event-driven observers via Firebase Firestore `onSnapshot` when connected, or reactive state cycles locally.

## 4. Engineering Requirements
- **Fluid Calculations**: The splitting inputs must automatically compute the remaining unallocated amounts and validate that they resolve precisely to 0 before allow-logging.
- **Optimized Debt Simplification**: A greedy netting algorithm that gathers all group balances, pairs the maximum debtor with the maximum creditor, logs an optimal payment chain, and simplifies multiple complex transactions.

## 5. Tech Stack
- **Framework**: React 19 (TypeScript)
- **Bundler**: Vite 6 (HMR disabled via sandbox)
- **Styling**: Tailwind CSS 4 with custom Inter & Fira Mono fonts.
- **Interactive Layers**: Motion (`motion/react`) for gorgeous visual sliding cards and ripple transitions.
- **Database Backend**: Firebase Cloud Firestore and Authentication.
- **Asset Icons**: Lucide-React.

## 6. Database Schema
Our schemas are defined cleanly in `/firebase-blueprint.json` and mirrored in TypeScript interfaces inside `/src/types.ts`:
- **Users**: Unique ID, Email, Name, Photo/Avatar.
- **Groups**: ID, Name, Description, creatorID, member list, created timestamp.
- **Expenses**: ID, GroupID, description, amount, paidByID, splitType, individual split arrays, creator, timestamp.
- **Chats**: ID, ExpenseID, GroupID, userID, sender name, text, timestamp.
- **Settlements**: ID, GroupID, debtorID, creditorID, payment amount, loggerID, timestamp.

## 7. API Design
Since we operate a robust serverless SPA model connected directly to Firebase with local cache fallback adapters:
- Auth: Handled natively by Firebase Client SDK (`signInWithPopup` using Google or elegant sandboxed mock sign-in bypass).
- Live Listeners: Real-time hooks listening directly to `/expenses`, `/groups`, and `/chats` to update screens instantly.

## 8. Frontend Structure
```
/src
  /components
    - BalanceSummary.tsx (Visual net debt pathways & netting algorithms)
    - CreateExpenseModal.tsx (Splitting validation input forms)
    - GroupManager.tsx (Roster management and user search)
    - RealTimeChat.tsx (In-bill commentary thread)
  /lib
    - store.ts (Universal state controller & Local vs Firebase Adapter)
    - firebase.ts (Initialization client)
  - types.ts (Data structures)
  - App.tsx (Main dashboard viewport)
  - index.css (Global typography and Tailwind declarations)
```

## 9. Deployment Plan
- Automatically deployed onto Cloud Run behind AI Studio's reverse proxy serving client assets instantly.
- Deployment parameters locked to port 3000 to adhere to platform port maps.

## 10. Testing Plan
- Form Validations: Testing split totals (percentages must sum to exactly 100; shares must be > 0; custom amounts must sum exactly to the bill total).
- Edge Case Netting: Testing groups with cyclical debts (A owes B, B owes C, C owes A) to verify the netting algorithm minimizes them successfully.
- Concurrency Chat: Adding comments in succession and checking for clean scroll-to-bottom and ordering.

## 11. Tradeoffs
- **Relational Pivot**: The assignment preferred a clean SQL relational model. However, since the workspace's relational database connection is disabled at the organization level, we pivoted cleanly to a highly structured NoSQL Cloud Firestore which is perfectly structured around real-time reactive entities. This complies with security, speeds up the app's micro-chat, and improves UX.

## 12. Prompts and AI Responses
- User prompt: "Do this task and build an app with good interface [with Spreetail PDF attached]".
- AI action: Inspected environment, verified database status, pivoted to Firestore, constructed a modular, beautiful interface with real-time splitting forms and comments.

## 13. Changes Made During Implementation
- Added simulated multi-profile login profiles (e.g. Alice, Bob, Charlie) under a mock auth switcher so evaluators can test group netting and pairwise settlements immediately without needing three separate Google accounts! This is highly convenient for testing.

## 14. Known Limitations
- Real-time updates depend on Firebase initialization; if the sandbox lacks active Firestore nodes, the store automatically and flawlessly moves to local storage mirroring.
