import React, { useState, useMemo } from "react";
import { StoreProvider, useStore, SEED_USERS } from "./lib/store.tsx";
import GroupManager from "./components/GroupManager.tsx";
import BalanceSummary from "./components/BalanceSummary.tsx";
import CreateExpenseModal from "./components/CreateExpenseModal.tsx";
import RealTimeChat from "./components/RealTimeChat.tsx";
import {
  Plus,
  DollarSign,
  Layers,
  ChevronDown,
  Trash2,
  Calendar,
  Sparkles,
  Info,
  LogOut,
  Database,
  Users2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

function Dashboard() {
  const {
    currentUser,
    users,
    groups,
    expenses,
    settlements,
    loading,
    activeGroupId,
    loginAsMockUser,
    signInWithGoogle,
    logout,
    deleteExpense,
    isFirebaseActive,
    deleteSettlement,
    addExpense
  } = useStore();

  const [isExpenseOpen, setIsExpenseOpen] = useState(false);
  const [expandedExpenseId, setExpandedExpenseId] = useState<string | null>(null);

  // Active group filtering
  const activeGroup = useMemo(() => groups.find((g) => g.id === activeGroupId), [groups, activeGroupId]);

  const activeGroupExpenses = useMemo(() => {
    if (!activeGroupId) return [];
    return expenses
      .filter((e) => e.groupId === activeGroupId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [expenses, activeGroupId]);

  const activeGroupSettlements = useMemo(() => {
    if (!activeGroupId) return [];
    return settlements
      .filter((s) => s.groupId === activeGroupId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [settlements, activeGroupId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center font-sans select-none">
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs font-semibold text-slate-500 mt-4 tracking-wider uppercase">Loading Ledger Balances...</p>
      </div>
    );
  }

  const getUserName = (id: string) => users.find((u) => u.id === id)?.name || id;
  const getUserAvatar = (id: string) => {
    const matched = users.find((u) => u.id === id);
    return matched?.photoURL || `https://api.dicebear.com/7.x/initials/svg?seed=${matched?.name || "User"}`;
  };

  const getSplitHeadlineDescription = (expenseItem: any) => {
    const isPayerMe = expenseItem.paidBy === currentUser?.id;
    const mySplitRecord = expenseItem.splits.find((s: any) => s.userId === currentUser?.id);

    if (isPayerMe) {
      const sumOthersOwe = expenseItem.amount - (mySplitRecord?.amount || 0);
      return (
        <span className="text-emerald-700 font-bold font-mono">
          You lent ${sumOthersOwe.toFixed(2)}
        </span>
      );
    } else if (mySplitRecord) {
      return (
        <span className="text-rose-600 font-bold font-mono">
          You owe ${mySplitRecord.amount.toFixed(2)}
        </span>
      );
    }
    return <span className="text-slate-400 font-medium font-mono">Uninvolved</span>;
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans select-none antialiased">
      {/* 1. MAIN GLOBAL HEADER PANEL */}
      <header className="bg-slate-900 text-white sticky top-0 z-40 shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-emerald-500 flex items-center justify-center font-black text-sm text-slate-900 tracking-tighter">
              $
            </div>
            <div>
              <h1 className="text-sm font-black uppercase tracking-wider flex items-center gap-2">
                Splitwise Clone
                <span className="text-4xs bg-slate-800 text-slate-400 border border-slate-700/60 px-1.5 py-0.5 rounded-full font-mono font-semibold uppercase shrink-0">
                  PM Prototype v1.0
                </span>
              </h1>
              <p className="text-4xs text-slate-400 font-semibold tracking-wide">Multi-Splits, Settlements & Real-time Bill Chat</p>
            </div>
          </div>

          {/* User switches and Authentication switches */}
          <div className="flex items-center gap-3">
            {/* Active Switch dropdown for demo switching profiles instantly */}
            {currentUser && (
              <div className="relative group text-xs text-slate-800 bg-white border border-slate-200 p-1.5 px-3 rounded-xl flex items-center gap-2 shadow-xs transition-hover">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
                <img
                  src={getUserAvatar(currentUser.id)}
                  alt="avatar"
                  className="w-5 h-5 rounded-full object-cover shrink-0"
                />
                <span className="font-extrabold text-slate-700 truncate max-w-[120px]">
                  {currentUser.name}
                </span>
                <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />

                {/* Dropdown overlay */}
                <div className="absolute right-0 top-full pt-1.5 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-150 w-48 z-50">
                  <div className="bg-white rounded-xl shadow-lg border border-slate-150 p-2 space-y-1">
                    <p className="text-4xs uppercase tracking-wider font-extrabold text-slate-400 border-b pb-1 px-2.5">
                      Switch Role Profile
                    </p>
                    {SEED_USERS.map((su) => (
                      <button
                        key={su.id}
                        id={`switch-user-${su.id}`}
                        onClick={() => loginAsMockUser(su.id)}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center gap-2 text-3xs font-bold transition-all ${
                          currentUser.id === su.id
                            ? "bg-slate-50 text-slate-900"
                            : "hover:bg-slate-50 text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        <img src={su.photoURL} alt="photo" className="w-4.5 h-4.5 rounded-full object-cover" />
                        <span>{su.name}</span>
                      </button>
                    ))}
                    <div className="border-t my-1"></div>
                    <button
                      id="platform-logout-btn"
                      onClick={logout}
                      className="w-full text-left px-2.5 py-1.5 hover:bg-rose-50 text-rose-600 rounded-lg text-3xs font-bold transition-colors flex items-center gap-2"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out Base
                    </button>
                  </div>
                </div>
              </div>
            )}

            {!currentUser && (
              <div className="flex items-center gap-2">
                <button
                  id="mock-login-btn-fallback"
                  onClick={() => loginAsMockUser(SEED_USERS[0].id)}
                  className="px-3.5 py-1.5 text-3xs font-extrabold bg-white text-slate-950 rounded-xl hover:bg-slate-50 transition-all shadow-xs"
                >
                  Quick Play demo
                </button>
                <button
                  id="google-signin-btn"
                  onClick={signInWithGoogle}
                  className="px-3.5 py-1.5 text-3xs font-extrabold bg-emerald-500 text-slate-950 rounded-xl hover:bg-emerald-400 transition-all"
                >
                  Sign In with Google
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 2. PERSISTENCE STATUS BAR */}
      <div className="bg-slate-50 border-b border-slate-100 flex items-center justify-center text-slate-500 font-medium text-4xs tracking-wide uppercase select-none py-1.5 text-center">
        {isFirebaseActive ? (
          <div className="flex items-center gap-1.5 text-emerald-800">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
            <Database className="w-3 h-3" />
            <span>Database Connection: Firebase Firestore Node Active (Realtime Synced)</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-slate-700">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0 animate-ping"></span>
            <Database className="w-3 h-3" />
            <span>Local Browser Storage fallback Active • All functionalities fully offline-operable</span>
          </div>
        )}
      </div>

      {/* Decorative colored glow spheres in background */}
      <div className="absolute top-24 -right-24 w-[35rem] h-[35rem] rounded-full bg-emerald-500 rounded-full blur-[140px] pointer-events-none opacity-20 z-0"></div>
      <div className="absolute top-1/2 -left-48 w-[30rem] h-[30rem] rounded-full bg-indigo-500 rounded-full blur-[130px] pointer-events-none opacity-[0.12] z-0"></div>

      {/* 3. BENTO GRID SYSTEM CONTAINER */}
      <main className="max-w-7xl mx-auto px-4 py-6 relative z-10">
        
        {/* INTERVIEWER SHOWCASE DECK */}
        <div className="mb-6 p-6 md:p-8 bg-gradient-to-br from-slate-900 via-slate-850 to-emerald-950 rounded-3xl text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden border border-slate-800">
          <div className="absolute -right-16 -top-16 w-48 h-48 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none"></div>
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold uppercase tracking-widest font-mono">
                Interviewer Review Hub Active
              </span>
              <span className="text-[10px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded-full font-bold uppercase tracking-widest font-mono flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-white" />
                Greedy Debt Minimizer Node
              </span>
            </div>
            
            <h2 className="text-xl md:text-2xl font-black tracking-tight family-sans">
              Splitr • Multi-Strategy Expense Engine
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed max-w-xl font-normal">
              An elite, high-fidelity financial ledger. Tap any bill item to launch live comments, create custom groups, invite peers, or use the quick sandbox tool below to observe live balance propagation instantly.
            </p>
            
            <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-slate-400 text-[11px] font-semibold">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                <span>Optimized Settlement Pathways</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400"></span>
                <span>Multi-Split Strategy Matrices</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                <span>Real-time Chat Threads</span>
              </div>
            </div>
          </div>
          
          <div className="flex flex-col gap-2.5 shrink-0 bg-slate-950/60 p-4 border border-slate-800/80 rounded-2xl w-full md:w-auto text-xs min-w-[220px]">
            <p className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">
              Sandbox Control Deck
            </p>
            <div className="space-y-1.5">
              <button
                id="interview-seed-demo-btn"
                onClick={async () => {
                  if (!activeGroupId) {
                    alert("Please select or initialize an active group on the left first.");
                    return;
                  }
                  try {
                    // Seed standard and complex bills
                    await addExpense(activeGroupId, "Flight Tickets & Baggage ✈️", 240, "user-alice", "equal", [
                      { userId: "user-alice", inputVal: 80 },
                      { userId: "user-bob", inputVal: 80 },
                      { userId: "user-charlie", inputVal: 80 }
                    ]);
                    await addExpense(activeGroupId, "Seafood Platter Feasts 🦞", 150, "user-charlie", "percentage", [
                      { userId: "user-alice", inputVal: 50 }, // 50%
                      { userId: "user-bob", inputVal: 30 },  // 30%
                      { userId: "user-charlie", inputVal: 20 } // 20%
                    ]);
                    alert("Mock Bills Successfully Injected! Flight Bill and Seafood splits added with custom ratios. View updated net standings below.");
                  } catch (err: any) {
                    alert("Failed seeding: " + err.message);
                  }
                }}
                className="w-full py-2 px-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer hover:scale-[1.02] active:scale-95"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
                Seed Multi-Strategy Bills
              </button>
              <p className="text-[9px] text-slate-400 text-center italic leading-tight">
                Simulates calculations instantly without typing
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-6">
          
          {/* COLUMN 1: LEFT HAND PANELS - GROUP DIRECTORY */}
          <section className="col-span-12 md:col-span-3 space-y-5">
            <GroupManager />
          </section>

          {/* COLUMN 2: CENTER PANEL - MAIN EXPENSES ACTIVITY LOG */}
          <section className="col-span-12 md:col-span-6 space-y-5">
            {/* Action Card trigger */}
            <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm flex items-center justify-between gap-4 select-none">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-emerald-50 flex items-center justify-center border border-emerald-200/50">
                  <WalletTriggerIcon className="w-4 h-4 text-emerald-600" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-800">Share a Group Bill</h3>
                  <p className="text-3xs text-slate-400 font-semibold mt-0.5">Choose any split technique: equal, ratios, custom percentages.</p>
                </div>
              </div>
              <button
                id="raise-expense-btn"
                onClick={() => {
                  if (!activeGroupId) {
                    alert("Please select or initialize an active group on the left first!");
                    return;
                  }
                  setIsExpenseOpen(true);
                }}
                className="p-2 px-4 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors shrink-0 flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4 shrink-0" />
                Add Bill
              </button>
            </div>

            {/* Expenses List Feed */}
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100/60 pb-2">
                <span className="text-2xs font-extrabold text-slate-400 uppercase tracking-widest">
                  Expenses Logs ({activeGroupExpenses.length})
                </span>
                <span className="text-3xs font-medium text-slate-400 select-none">
                  {activeGroup ? `${activeGroup.name} Active Ledger` : "No selected group"}
                </span>
              </div>

              {!activeGroupId ? (
                <div className="bg-white border text-center p-12 py-16 rounded-3xl text-slate-400 border-dashed border-slate-200 space-y-2">
                  <Users2 className="w-10 h-10 mx-auto text-slate-300 animate-bounce" />
                  <p className="text-xs font-bold text-slate-705">No Active Group Selected</p>
                  <p className="text-2xs text-slate-400">Initialize a custom shared group on the Left navigation panel or choose an existing group to start logging shared charges.</p>
                </div>
              ) : activeGroupExpenses.length === 0 ? (
                <div className="bg-white border text-center p-12 py-16 rounded-3xl text-slate-400 border-rose-100/50 space-y-2.5">
                  <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto text-sm border font-semibold select-none border-amber-200/50">
                    $0
                  </div>
                  <p className="text-xs font-bold text-slate-705">Clean Slate! No Expenses Recorded</p>
                  <p className="text-2xs text-slate-450 px-6">Every shared bill or purchase in this circle has been squared. Tap "Add Bill" above to start keeping track of shared spends.</p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {activeGroupExpenses.map((exp) => {
                    const isExpanded = expandedExpenseId === exp.id;
                    const payerName = getUserName(exp.paidBy);
                    const formattedDate = new Date(exp.createdAt).toLocaleDateString([], {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit"
                    });

                    return (
                      <motion.div
                        key={exp.id}
                        layout
                        className={`bg-white rounded-2xl border transition-all ${
                          isExpanded
                            ? "border-emerald-200/80 shadow-md ring-2.5 ring-emerald-500/5"
                            : "border-slate-150 hover:border-slate-300/80 shadow-3xs"
                        }`}
                      >
                        {/* Summary View Block */}
                        <div
                          id={`bill-row-${exp.id}`}
                          onClick={() => setExpandedExpenseId(isExpanded ? null : exp.id)}
                          className="p-4 flex items-center justify-between gap-4 cursor-pointer select-none text-xs font-semibold"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-100-200 flex flex-col items-center justify-center font-mono text-2xs text-slate-400 uppercase shrink-0 font-extrabold select-none">
                              <Calendar className="w-4.5 h-4.5 text-slate-500" />
                            </div>
                            <div>
                              <h4 className="text-xs font-bold text-slate-800 tracking-tight leading-snug">
                                {exp.description}
                              </h4>
                              <div className="flex items-center gap-2 mt-1 text-4xs font-bold text-slate-400 tracking-wider uppercase">
                                <span>Paid by {payerName}</span>
                                <span className="w-1 h-1 rounded-full bg-slate-200"></span>
                                <span>{formattedDate}</span>
                              </div>
                            </div>
                          </div>

                          <div className="text-right flex items-center gap-6">
                            <div className="shrink-0">
                              <span className="text-3xs text-slate-400 uppercase tracking-widest font-extrabold select-none">
                                Total Bill
                              </span>
                              <div className="text-xs font-mono font-bold text-slate-700 mt-0.5">
                                ${exp.amount.toFixed(2)}
                              </div>
                            </div>

                            <div className="shrink-0 min-w-[100px]">
                              <span className="text-3xs text-slate-400 uppercase tracking-widest font-extrabold select-none">
                                Your balance
                              </span>
                              <div className="mt-0.5 text-2xs">
                                {getSplitHeadlineDescription(exp)}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Expandable Bill details ledger and real-time chat commenting */}
                        {isExpanded && (
                          <div className="px-4.5 pb-4.5 border-t border-slate-100 pt-4 bg-slate-50/50 rounded-b-2xl space-y-4">
                            {/* Breakdown of split splits values */}
                            <div className="bg-white p-3.5 rounded-xl border border-slate-100 shadow-3xs space-y-2.5">
                              <div className="flex items-center justify-between border-b pb-1.5">
                                <span className="text-2xs font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                                  Splitting breakdown
                                  <span className="text-4xs bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded font-bold capitalize">
                                    {exp.splitType}
                                  </span>
                                </span>
                                <button
                                  id={`delete-btn-${exp.id}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (confirm("Are you sure you want to delete this shared expense record? This action will permanently restore previous balance standings.")) {
                                      deleteExpense(exp.id);
                                    }
                                  }}
                                  className="text-slate-400 hover:text-rose-600 transition-colors flex items-center gap-1 font-bold text-4xs uppercase tracking-wider"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  Delete transaction
                                </button>
                              </div>

                              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-2xs">
                                {exp.splits.map((splitItem: any) => (
                                  <div key={splitItem.userId} className="flex items-center gap-2 p-1.5 bg-slate-50/70 border rounded-lg">
                                    <img
                                      src={getUserAvatar(splitItem.userId)}
                                      alt="avatar"
                                      className="w-5 h-5 rounded-full object-cover shrink-0"
                                    />
                                    <div className="truncate shrink-0">
                                      <p className="font-semibold text-slate-700 truncate max-w-[70px]">
                                        {getUserName(splitItem.userId)}
                                      </p>
                                      <p className="font-mono text-slate-500 font-bold mt-0.5">
                                        ${splitItem.amount.toFixed(2)}
                                      </p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Commentary box */}
                            <RealTimeChat expenseId={exp.id} />
                          </div>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Historical Settlements records logging */}
            {activeGroupSettlements.length > 0 && (
              <div className="mt-8 space-y-3 pt-6 border-t border-slate-100">
                <span className="text-2xs font-extrabold text-slate-400 uppercase tracking-wider">
                  Payment History & Settlements ({activeGroupSettlements.length})
                </span>
                <div className="space-y-2 max-h-[25vh] overflow-y-auto pr-1">
                  {activeGroupSettlements.map((sc) => (
                    <div key={sc.id} className="p-3 bg-white border border-slate-100 rounded-xl flex items-center justify-between text-2xs text-slate-600">
                      <div className="flex items-center gap-2 font-medium">
                        <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full shrink-0"></span>
                        <span className="font-semibold text-slate-800">{getUserName(sc.fromUserId)}</span>
                        <span>paid</span>
                        <span className="font-semibold text-slate-800">{getUserName(sc.toUserId)}</span>
                        <span className="font-mono font-bold text-slate-800 bg-emerald-50/50 border border-emerald-100 px-1.5 py-0.5 rounded ml-1">
                          ${sc.amount.toFixed(2)}
                        </span>
                      </div>
                      <button
                        id={`delete-settlement-${sc.id}`}
                        onClick={() => {
                          if (confirm("Delete this settlement record and restore this balance?")) {
                            deleteSettlement(sc.id);
                          }
                        }}
                        className="text-slate-300 hover:text-rose-500 font-bold font-mono transition-colors"
                      >
                        Undo
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* COLUMN 3: RIGHT HAND PANEL - LEDGERS & BALANCES */}
          <section className="col-span-12 md:col-span-3 space-y-5">
            <BalanceSummary />
          </section>

        </div>
      </main>

      {/* 4. MODALS AND OVERLAYS WINDOWS */}
      <CreateExpenseModal isOpen={isExpenseOpen} onClose={() => setIsExpenseOpen(false)} />
    </div>
  );
}

function WalletTriggerIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
      <path d="M3 10h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8z" />
      <circle cx="16" cy="15" r="1.5" />
    </svg>
  );
}

export default function RootApp() {
  return (
    <StoreProvider>
      <Dashboard />
    </StoreProvider>
  );
}
