export interface User {
  id: string;
  name: string;
  email: string;
  photoURL?: string;
  createdAt?: string;
}

export type SplitType = "equal" | "unequal" | "percentage" | "shares";

export interface Split {
  userId: string;
  amount: number; // Absolute cash amount owed
  percentage?: number; // Needed if percentage split
  shares?: number; // Needed if share/ratio split
}

export interface Expense {
  id: string;
  groupId: string;
  description: string;
  amount: number; // Total cost
  paidBy: string; // User ID who paid
  splitType: SplitType;
  splits: Split[];
  createdBy: string;
  createdAt: string;
}

export interface Chat {
  id: string;
  expenseId: string;
  groupId: string;
  userId: string;
  userName: string;
  text: string;
  createdAt: string;
}

export interface Settlement {
  id: string;
  groupId: string;
  fromUserId: string; // Debtor paying money
  toUserId: string; // Creditor receiving money
  amount: number;
  recordedBy: string;
  createdAt: string;
}

export interface Group {
  id: string;
  name: string;
  description?: string;
  createdBy: string;
  createdAt: string;
  members: string[]; // Array of User IDs
}

// Balance summary structures
export interface MemberBalance {
  userId: string;
  spent: number; // Sum of what they paid
  owed: number;  // Sum of what credit splits they are responsible for
  net: number;   // spent - owed. Positive means they are owed money; negative means they owe money.
}

export interface NetDebt {
  fromUserId: string;
  toUserId: string;
  amount: number;
}
