import React, { useState, useEffect, createContext, useContext } from "react";
import { User, Group, Expense, Chat, Settlement, Split, SplitType, MemberBalance, NetDebt } from "../types.ts";
import { db, auth, useFirebaseSimulator, isFirebaseActive } from "./firebase.ts";
import {
  collection,
  doc,
  setDoc,
  addDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  updateDoc,
  getDocs,
  arrayUnion,
  arrayRemove
} from "firebase/firestore";
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut } from "firebase/auth";

// Pre-seeded local users for testing and switching profiles inside the sandbox UI
export const SEED_USERS: User[] = [
  {
    id: "user-alice",
    name: "Alice Adams",
    email: "alice@example.com",
    photoURL: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=128&h=128&fit=crop&crop=face"
  },
  {
    id: "user-bob",
    name: "Bob Baker",
    email: "bob@example.com",
    photoURL: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=128&h=128&fit=crop&crop=face"
  },
  {
    id: "user-charlie",
    name: "Charlie Clark",
    email: "charlie@example.com",
    photoURL: "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=128&h=128&fit=crop&crop=face"
  }
];

// Pre-seeded local group for quick playability on load
const DEFAULT_SEED_GROUP: Group = {
  id: "group-seed",
  name: "Summer Trip 🌲",
  description: "Roadtrip to Yosemites, sharing fuel, meals, cabin rents.",
  createdBy: "user-alice",
  createdAt: new Date().toISOString(),
  members: ["user-alice", "user-bob", "user-charlie"]
};

const DEFAULT_SEED_EXPENSES: Expense[] = [
  {
    id: "expense-fuel",
    groupId: "group-seed",
    description: "Gas station fuel filling",
    amount: 90,
    paidBy: "user-alice",
    splitType: "equal",
    splits: [
      { userId: "user-alice", amount: 30 },
      { userId: "user-bob", amount: 30 },
      { userId: "user-charlie", amount: 30 }
    ],
    createdBy: "user-alice",
    createdAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString() // 1 day ago
  },
  {
    id: "expense-cabin",
    groupId: "group-seed",
    description: "Woodland cabin rental",
    amount: 300,
    paidBy: "user-bob",
    splitType: "shares",
    splits: [
      { userId: "user-alice", amount: 150, shares: 2 },
      { userId: "user-bob", amount: 75, shares: 1 },
      { userId: "user-charlie", amount: 75, shares: 1 }
    ],
    createdBy: "user-bob",
    createdAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString() // 12 hrs ago
  }
];

const DEFAULT_SEED_CHATS: Chat[] = [
  {
    id: "chat-1",
    expenseId: "expense-fuel",
    groupId: "group-seed",
    userId: "user-bob",
    userName: "Bob Baker",
    text: "Thanks Alice for filling it up, super convenient",
    createdAt: new Date(Date.now() - 23 * 3600 * 1000).toISOString()
  },
  {
    id: "chat-2",
    expenseId: "expense-fuel",
    groupId: "group-seed",
    userId: "user-alice",
    userName: "Alice Adams",
    text: "Yup! Keep gas bills tracked here.",
    createdAt: new Date(Date.now() - 22 * 3600 * 1000).toISOString()
  }
];

interface StoreContextType {
  currentUser: User | null;
  users: User[];
  groups: Group[];
  expenses: Expense[];
  chats: Chat[];
  settlements: Settlement[];
  loading: boolean;
  activeGroupId: string | null;
  setActiveGroupId: (id: string | null) => void;
  // Actions
  loginAsMockUser: (userId: string) => void;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  createGroup: (name: string, description: string, memberIds: string[]) => Promise<string>;
  addMemberToGroup: (groupId: string, email: string) => Promise<void>;
  removeMemberFromGroup: (groupId: string, userId: string) => Promise<void>;
  addExpense: (
    groupId: string,
    description: string,
    amount: number,
    paidBy: string,
    splitType: SplitType,
    splits: { userId: string; inputVal: number }[]
  ) => Promise<void>;
  deleteExpense: (expenseId: string) => Promise<void>;
  addChatMessage: (expenseId: string, text: string) => Promise<void>;
  recordSettlement: (groupId: string, fromUserId: string, toUserId: string, amount: number) => Promise<void>;
  deleteSettlement: (settlementId: string) => Promise<void>;
  // Calculations helpers
  getGroupBalances: (groupId: string) => MemberBalance[];
  getGroupNetDebts: (groupId: string) => NetDebt[];
  isFirebaseActive: boolean;
}

const StoreContext = createContext<StoreContextType | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);

  // Fallback storage key helper
  const getLocalStorage = (key: string, orDefault: any) => {
    const saved = localStorage.getItem(`splitwise_clone_${key}`);
    return saved ? JSON.parse(saved) : orDefault;
  };

  const setLocalStorage = (key: string, value: any) => {
    localStorage.setItem(`splitwise_clone_${key}`, JSON.stringify(value));
  };

  // 1. Initial State Load (Local or Firebase Sync)
  useEffect(() => {
    if (useFirebaseSimulator) {
      // IN-MEMORY / LOCAL STORAGE MODE
      const storedUsers = getLocalStorage("users", SEED_USERS);
      const storedGroups = getLocalStorage("groups", [DEFAULT_SEED_GROUP]);
      const storedExpenses = getLocalStorage("expenses", DEFAULT_SEED_EXPENSES);
      const storedChats = getLocalStorage("chats", DEFAULT_SEED_CHATS);
      const storedSettlements = getLocalStorage("settlements", []);

      setUsers(storedUsers);
      setGroups(storedGroups);
      setExpenses(storedExpenses);
      setChats(storedChats);
      setSettlements(storedSettlements);

      // Default logon user as Alice Adams for instantly playing
      const storedCurrentUser = getLocalStorage("currentUser", SEED_USERS[0]);
      setCurrentUser(storedCurrentUser);
      setActiveGroupId("group-seed");
      setLoading(false);
    } else {
      // REAL FIREBASE FIRESTORE SYNC
      setLoading(true);

      // Listen to registered users roster
      const unsubscribeUsers = onSnapshot(collection(db, "users"), (snapshot) => {
        const loadedUsers: User[] = [];
        snapshot.forEach((doc) => {
          loadedUsers.push({ id: doc.id, ...(doc.data() as any) });
        });
        // Seed users if empty
        if (loadedUsers.length === 0) {
          SEED_USERS.forEach((su) => {
            setDoc(doc(db, "users", su.id), {
              name: su.name,
              email: su.email,
              photoURL: su.photoURL,
              createdAt: new Date().toISOString()
            });
          });
        } else {
          setUsers(loadedUsers);
        }
      });

      // Listen to groups
      const unsubscribeGroups = onSnapshot(collection(db, "groups"), (snapshot) => {
        const loadedGroups: Group[] = [];
        snapshot.forEach((doc) => {
          loadedGroups.push({ id: doc.id, ...(doc.data() as any) });
        });
        setGroups(loadedGroups);
        if (loadedGroups.length > 0 && !activeGroupId) {
          setActiveGroupId(loadedGroups[0].id);
        }
      });

      // Listen to expenses
      const unsubscribeExpenses = onSnapshot(collection(db, "expenses"), (snapshot) => {
        const loadedExpenses: Expense[] = [];
        snapshot.forEach((doc) => {
          loadedExpenses.push({ id: doc.id, ...(doc.data() as any) });
        });
        setExpenses(loadedExpenses);
      });

      // Listen to settlements
      const unsubscribeSettlements = onSnapshot(collection(db, "settlements"), (snapshot) => {
        const loadedSettlements: Settlement[] = [];
        snapshot.forEach((doc) => {
          loadedSettlements.push({ id: doc.id, ...(doc.data() as any) });
        });
        setSettlements(loadedSettlements);
      });

      // Listen to chats
      const unsubscribeChats = onSnapshot(collection(db, "chats"), (snapshot) => {
        const loadedChats: Chat[] = [];
        snapshot.forEach((doc) => {
          loadedChats.push({ id: doc.id, ...(doc.data() as any) });
        });
        setChats(loadedChats);
      });

      // Listen to auth state
      const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
        if (firebaseUser) {
          const profileUser: User = {
            id: firebaseUser.uid,
            name: firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "Authenticated User",
            email: firebaseUser.email || "",
            photoURL: firebaseUser.photoURL || `https://api.dicebear.com/7.x/initials/svg?seed=${firebaseUser.email}`
          };
          // Write to users registry
          setDoc(doc(db, "users", firebaseUser.uid), {
            name: profileUser.name,
            email: profileUser.email,
            photoURL: profileUser.photoURL,
            createdAt: new Date().toISOString()
          }, { merge: true });

          setCurrentUser(profileUser);
        } else {
          // If logged out from Google auth, standard fallback to Alice for demo play
          setCurrentUser(null);
        }
        setLoading(false);
      });

      return () => {
        unsubscribeUsers();
        unsubscribeGroups();
        unsubscribeExpenses();
        unsubscribeSettlements();
        unsubscribeChats();
        unsubscribeAuth();
      };
    }
  }, []);

  // Sync state back to local storage if running in mock simulator mode
  useEffect(() => {
    if (useFirebaseSimulator) {
      setLocalStorage("users", users);
      setLocalStorage("groups", groups);
      setLocalStorage("expenses", expenses);
      setLocalStorage("chats", chats);
      setLocalStorage("settlements", settlements);
      if (currentUser) {
        setLocalStorage("currentUser", currentUser);
      }
    }
  }, [users, groups, expenses, chats, settlements, currentUser]);

  // Actions
  const loginAsMockUser = (userId: string) => {
    const matched = users.find((u) => u.id === userId) || SEED_USERS.find((u) => u.id === userId);
    if (matched) {
      setCurrentUser(matched);
      if (useFirebaseSimulator) {
        setLocalStorage("currentUser", matched);
      }
      console.log(`Mock logged in as ${matched.name}`);
    }
  };

  const signInWithGoogle = async () => {
    if (useFirebaseSimulator) {
      alert("Sign-in with Google is simulated because you are in Fallback Mock Mode. Click 'Switch Profile' instead to easily cycle users!");
      return;
    }
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (e) {
      console.error("Popup Sign-in failed. If inside an iframe, login popup may be blocked. Use 'Switch Active Profile' as a fallback strategy inside sandboxes.", e);
    }
  };

  const logout = async () => {
    if (useFirebaseSimulator) {
      setCurrentUser(null);
      localStorage.removeItem("splitwise_clone_currentUser");
      return;
    }
    try {
      await signOut(auth);
      setCurrentUser(null);
    } catch (e) {
      console.error("Signout fail", e);
    }
  };

  const createGroup = async (name: string, description: string, memberIds: string[]) => {
    if (!currentUser) throw new Error("Anonymous group creation denied");
    const newId = useFirebaseSimulator ? `group-${Date.now()}` : doc(collection(db, "groups")).id;
    const allMembers = Array.from(new Set([currentUser.id, ...memberIds]));

    const payload: Group = {
      id: newId,
      name,
      description,
      createdBy: currentUser.id,
      createdAt: new Date().toISOString(),
      members: allMembers
    };

    if (useFirebaseSimulator) {
      setGroups((prev) => [payload, ...prev]);
      setActiveGroupId(newId);
    } else {
      await setDoc(doc(db, "groups", newId), payload);
      setActiveGroupId(newId);
    }
    return newId;
  };

  const addMemberToGroup = async (groupId: string, email: string) => {
    // 1. Find if user exists
    let existingUser = users.find((u) => u.email.toLowerCase() === email.toLowerCase());

    if (!existingUser) {
      // Create user
      const newMockId = `user-${Date.now()}`;
      const slugName = email.split("@")[0];
      const capitalized = slugName.charAt(0).toUpperCase() + slugName.slice(1);
      existingUser = {
        id: newMockId,
        name: capitalized,
        email: email,
        photoURL: `https://api.dicebear.com/7.x/initials/svg?seed=${slugName}`
      };

      if (useFirebaseSimulator) {
        setUsers((prev) => [...prev, existingUser!]);
      } else {
        await setDoc(doc(db, "users", newMockId), {
          name: existingUser.name,
          email: existingUser.email,
          photoURL: existingUser.photoURL,
          createdAt: new Date().toISOString()
        });
      }
    }

    const currentGroup = groups.find((g) => g.id === groupId);
    if (!currentGroup) throw new Error("Group not found");

    if (currentGroup.members.includes(existingUser.id)) {
      throw new Error("User already in group roster!");
    }

    // Append member
    const updatedMembers = [...currentGroup.members, existingUser.id];
    if (useFirebaseSimulator) {
      setGroups((prev) =>
        prev.map((g) => (g.id === groupId ? { ...g, members: updatedMembers } : g))
      );
    } else {
      await updateDoc(doc(db, "groups", groupId), {
        members: arrayUnion(existingUser.id)
      });
    }
  };

  const removeMemberFromGroup = async (groupId: string, userId: string) => {
    const currentGroup = groups.find((g) => g.id === groupId);
    if (!currentGroup) throw new Error("Group not found");

    const updatedMembers = currentGroup.members.filter((id) => id !== userId);
    if (useFirebaseSimulator) {
      setGroups((prev) =>
        prev.map((g) => (g.id === groupId ? { ...g, members: updatedMembers } : g))
      );
    } else {
      await updateDoc(doc(db, "groups", groupId), {
        members: arrayRemove(userId)
      });
    }
  };

  const addExpense = async (
    groupId: string,
    description: string,
    amount: number,
    paidBy: string,
    splitType: SplitType,
    splitsInput: { userId: string; inputVal: number }[]
  ) => {
    if (!currentUser) throw new Error("Must be logged in to enter expenses");

    // Math validation & formulation of raw splits
    // compute final split amounts
    let finalSplits: Split[] = [];

    if (splitType === "equal") {
      const splitUserIds = splitsInput.map((s) => s.userId);
      const parts = splitUserIds.length;
      if (parts === 0) throw new Error("Cannot split amongst 0 members");
      // Calculate even split, distribute decimals carefully
      const baseOwe = Math.floor((amount / parts) * 100) / 100;
      let remainder = Math.round((amount - baseOwe * parts) * 100) / 100;

      finalSplits = splitUserIds.map((uid, index) => {
        // distribute remainder of pennies evenly
        const extra = index < Math.round(remainder * 100) ? 0.01 : 0;
        return {
          userId: uid,
          amount: Math.round((baseOwe + extra) * 100) / 100
        };
      });
    } else if (splitType === "unequal") {
      const totalAllocated = splitsInput.reduce((acc, current) => acc + current.inputVal, 0);
      if (Math.abs(totalAllocated - amount) > 0.01) {
        throw new Error(`Splits must sum exactly to Total (${amount}). Currently: ${totalAllocated}`);
      }
      finalSplits = splitsInput.map((input) => ({
        userId: input.userId,
        amount: Math.round(input.inputVal * 100) / 100
      }));
    } else if (splitType === "percentage") {
      const totalPercent = splitsInput.reduce((acc, current) => acc + current.inputVal, 0);
      if (Math.abs(totalPercent - 100) > 0.1) {
        throw new Error(`Percentages must sum exactly to 100%. Currently: ${totalPercent}%`);
      }
      finalSplits = splitsInput.map((input) => ({
        userId: input.userId,
        amount: Math.round(((input.inputVal / 100) * amount) * 100) / 100,
        percentage: input.inputVal
      }));
    } else if (splitType === "shares") {
      const totalShares = splitsInput.reduce((acc, current) => acc + current.inputVal, 0);
      if (totalShares <= 0) throw new Error("Total shares must exceed 0");

      let currentAllocated = 0;
      finalSplits = splitsInput.map((input, index) => {
        const itemAmount = index === splitsInput.length - 1
          ? Math.round((amount - currentAllocated) * 100) / 100
          : Math.round(((input.inputVal / totalShares) * amount) * 100) / 100;

        currentAllocated += itemAmount;
        return {
          userId: input.userId,
          amount: itemAmount,
          shares: input.inputVal
        };
      });
    }

    const newExpenseId = useFirebaseSimulator ? `expense-${Date.now()}` : doc(collection(db, "expenses")).id;
    const payload: Expense = {
      id: newExpenseId,
      groupId,
      description,
      amount: Math.round(amount * 100) / 100,
      paidBy,
      splitType,
      splits: finalSplits,
      createdBy: currentUser.id,
      createdAt: new Date().toISOString()
    };

    if (useFirebaseSimulator) {
      setExpenses((prev) => [payload, ...prev]);
    } else {
      await setDoc(doc(db, "expenses", newExpenseId), payload);
    }
  };

  const deleteExpense = async (expenseId: string) => {
    if (useFirebaseSimulator) {
      setExpenses((prev) => prev.filter((e) => e.id !== expenseId));
      setChats((prev) => prev.filter((c) => c.expenseId !== expenseId));
    } else {
      await deleteDoc(doc(db, "expenses", expenseId));
      // Delete corresponding chats
      const chatsToDelete = chats.filter((c) => c.expenseId === expenseId);
      for (const chat of chatsToDelete) {
        await deleteDoc(doc(db, "chats", chat.id));
      }
    }
  };

  const addChatMessage = async (expenseId: string, text: string) => {
    if (!currentUser) throw new Error("Must be logged in to comment");
    const activeGroup = expenses.find((e) => e.id === expenseId)?.groupId || "";

    const newChatId = useFirebaseSimulator ? `chat-${Date.now()}` : doc(collection(db, "chats")).id;

    const payload: Chat = {
      id: newChatId,
      expenseId,
      groupId: activeGroup,
      userId: currentUser.id,
      userName: currentUser.name,
      text,
      createdAt: new Date().toISOString()
    };

    if (useFirebaseSimulator) {
      setChats((prev) => [...prev, payload]);
    } else {
      await setDoc(doc(db, "chats", newChatId), payload);
    }
  };

  const recordSettlement = async (groupId: string, fromUserId: string, toUserId: string, amount: number) => {
    if (!currentUser) throw new Error("Must be logged in to settle debts");
    const settlementId = useFirebaseSimulator ? `settle-${Date.now()}` : doc(collection(db, "settlements")).id;

    const payload: Settlement = {
      id: settlementId,
      groupId,
      fromUserId,
      toUserId,
      amount: Math.round(amount * 100) / 100,
      recordedBy: currentUser.id,
      createdAt: new Date().toISOString()
    };

    if (useFirebaseSimulator) {
      setSettlements((prev) => [payload, ...prev]);
    } else {
      await setDoc(doc(db, "settlements", settlementId), payload);
    }
  };

  const deleteSettlement = async (settlementId: string) => {
    if (useFirebaseSimulator) {
      setSettlements((prev) => prev.filter((s) => s.id !== settlementId));
    } else {
      await deleteDoc(doc(db, "settlements", settlementId));
    }
  };

  // Group Balances Calculations
  // Total Paid - Total Owed + SettlePaid(sent) - SettleReceived(credited)
  const getGroupBalances = (groupId: string): MemberBalance[] => {
    const activeGroup = groups.find((g) => g.id === groupId);
    if (!activeGroup) return [];

    const memberIds = activeGroup.members;
    const groupExpenses = expenses.filter((e) => e.groupId === groupId);
    const groupSettlements = settlements.filter((s) => s.groupId === groupId);

    const balancesMap: { [userId: string]: { spent: number; owed: number; settlesSent: number; settlesRec: number } } = {};

    // Initialize map
    memberIds.forEach((uid) => {
      balancesMap[uid] = { spent: 0, owed: 0, settlesSent: 0, settlesRec: 0 };
    });

    // Sum paid amounts & split responsibilities
    groupExpenses.forEach((exp) => {
      if (balancesMap[exp.paidBy]) {
        balancesMap[exp.paidBy].spent += exp.amount;
      }
      exp.splits.forEach((split) => {
        if (balancesMap[split.userId]) {
          balancesMap[split.userId].owed += split.amount;
        }
      });
    });

    // Sum settlements
    groupSettlements.forEach((settle) => {
      if (balancesMap[settle.fromUserId]) {
        balancesMap[settle.fromUserId].settlesSent += settle.amount;
      }
      if (balancesMap[settle.toUserId]) {
        balancesMap[settle.toUserId].settlesRec += settle.amount;
      }
    });

    return memberIds.map((uid) => {
      const b = balancesMap[uid] || { spent: 0, owed: 0, settlesSent: 0, settlesRec: 0 };
      const net = b.spent - b.owed + b.settlesSent - b.settlesRec;
      return {
        userId: uid,
        spent: Math.round(b.spent * 100) / 100,
        owed: Math.round(b.owed * 100) / 100,
        net: Math.round(net * 100) / 100
      };
    });
  };

  // Greedy netting simplified debt paths
  const getGroupNetDebts = (groupId: string): NetDebt[] => {
    const balances = getGroupBalances(groupId);
    if (balances.length === 0) return [];

    interface Pair {
      userId: string;
      net: number;
    }

    // copy to avoid mutation
    const participants: Pair[] = balances.map((b) => ({ userId: b.userId, net: b.net }));

    const debts: NetDebt[] = [];
    const epsilon = 0.01; // ignore tiny fractions of cents

    let loopSafety = 0;
    while (loopSafety < 1000) {
      loopSafety++;
      // Find maximum debtor (lowest net value) and maximum creditor (highest net value)
      let maxDebtor: Pair | null = null;
      let maxCreditor: Pair | null = null;

      participants.forEach((p) => {
        if (p.net < -epsilon) {
          if (!maxDebtor || p.net < maxDebtor.net) {
            maxDebtor = p;
          }
        }
        if (p.net > epsilon) {
          if (!maxCreditor || p.net > maxCreditor.net) {
            maxCreditor = p;
          }
        }
      });

      if (!maxDebtor || !maxCreditor) {
        break; // Everyone is settled up!
      }

      // Compute transfer amount
      const debtorOwes = -maxDebtor.net;
      const creditorOwed = maxCreditor.net;
      const transfer = Math.min(debtorOwes, creditorOwed);

      debts.push({
        fromUserId: maxDebtor.userId,
        toUserId: maxCreditor.userId,
        amount: Math.round(transfer * 100) / 100
      });

      // Update balances
      maxDebtor.net += transfer;
      maxCreditor.net -= transfer;
    }

    return debts;
  };

  return (
    <StoreContext.Provider
      value={{
        currentUser,
        users,
        groups,
        expenses,
        chats,
        settlements,
        loading,
        activeGroupId,
        setActiveGroupId,
        loginAsMockUser,
        signInWithGoogle,
        logout,
        createGroup,
        addMemberToGroup,
        removeMemberFromGroup,
        addExpense,
        deleteExpense,
        addChatMessage,
        recordSettlement,
        deleteSettlement,
        getGroupBalances,
        getGroupNetDebts,
        isFirebaseActive
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used within StoreProvider");
  return context;
}
