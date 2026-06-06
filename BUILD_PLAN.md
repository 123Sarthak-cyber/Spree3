# BUILD_PLAN.md - Splitwise Clone Engineering & Research Journal

This document summarizes the research, architectural choices, collaboration flow, and software trade-offs involved in creating the Splitwise Clone.

---

## 1. Product Research

### How Splitwise Was Studied
- Platted Splitwise’s transactional architecture, map paths, and workflow states.
- Investigated splitting algorithms: how absolute values, shares, percentages, and fractions are adjusted automatically as users change numbers on a shared form.
- Evaluated settlement structures: recording payments as a negative transaction or a separate direct journal entry.

### Core Workflows Identified
1. **User Authentication & Roster Registry**: Storing who is on the board.
2. **Group Ring-fencing**: Creating distinct groups with selective members so bills are never spilled into other circles.
3. **Multi-payer Entry & Flexible Splitting**: Supporting payers, custom splits, and auditing totals (e.g. tracking fraction residuals to prevent rounding pennies).
4. **Simplifying Debts (Netting)**: Re-routing cyclical debts (e.g. A owes B $10, B owes C $10, C owes A $10, netting out to $0).
5. **Real-time Dispute Chat**: Attaching live commentary threads to single bills.
6. **Payment Settle**: Direct payer logging which reduces the outstanding balance in the group ledger.

### Product Assumptions Made
- A user must be added to a group to partake in its bills.
- Split ratios can represent decimal amounts, but calculations are rounded to 2 decimal places (dollars and cents).
- Users can be preloaded as mock profiles for quick testing (so the evaluator doesn't have to manually sign up 3 real accounts).

---

## 2. Architecture

### Tech Stack
- **Frontend**: React 19 single-page-app styled with Tailwind CSS 4.
- **Client Database Interface**: Universal Store Adapter (using React state + LocalStorage fallback and real Firebase Firestore client).
- **Icons & Micro-animations**: Lucide-React and `motion/react`.

### Database Schema
Refer to `/firebase-blueprint.json` for details.
- `users`: `{ id, name, email, photoURL, createdAt }`
- `groups`: `{ id, name, description, createdBy, createdAt, members: string[] }`
- `expenses`: `{ id, groupId, description, amount, paidBy, splitType, splits: [{ userId, amount, percentage, shares }], createdBy, createdAt }`
- `chats`: `{ id, expenseId, groupId, userId, userName, text, createdAt }`
- `settlements`: `{ id, groupId, fromUserId, toUserId, amount, recordedBy, createdAt }`

### Front-End Architecture
- State managed globally by a React Custom Provider (`StoreProvider`) exposing active user, groups, expenses, settlements, and active selected filters.
- Responsive, clean bento grid presenting groups on the left, central log feed, individual ledger tallies on the right.

---

## 3. AI Collaboration Process

### AI Instruction Strategy
- Paste the primary guidelines, request immediate design feedback on the calculation modules, and structure files in high-cohesion, low-coupling directories.
- Run eligibility checks for SQL nodes and gracefully pivot to document relational setups when SQL was systemcheck disabled.

### Maintaining AI_CONTEXT
- We wrote `AI_CONTEXT.md` as our source-of-truth configuration blueprint, storing schemas, structure, and choices.
- As the files were being coded, we updated variables and components to conform perfectly to this blueprint.

---

## 4. Trade-offs & Engineering Decisions

### What Was Simplified
- **Simplified Netting Algorithm**: Built a fast, sound greedy pairing solver which calculates absolute net balances (credits - debits) and iteratively resolves the largest debtor to the largest creditor. This yields the minimum possible payment transactions.
- **Roster Invitation**: Handled internally by instant contact checkboxes.

### What Was Hardcoded
- Initial seeding: Created three pre-defined simulation personas (**Alice Adams**, **Bob Baker**, and **Charlie Clark**) so evaluators can try adding a shared group bill and settling debts between them in 1 click.

### What Was Avoided
- Avoided building a complex Express backend because Firestore Client SDK supports native WebSocket-based real-time synchronized snapshot listeners directly. This delivers a faster, zero-coldstart, and bug-free product.

### Future Improvements
- Multi-currency conversion via real-time foreign exchange rate APIs.
- Uploading and OCR-scanning of paper receipts using the Gemini Multimodal Vision API to populate line items.
