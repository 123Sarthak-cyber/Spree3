import { useState } from "react";
import { useStore } from "../lib/store.tsx";
import { DollarSign, Check, ChevronRight, UserMinus, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function BalanceSummary() {
  const {
    currentUser,
    users,
    groups,
    activeGroupId,
    getGroupBalances,
    getGroupNetDebts,
    recordSettlement,
    removeMemberFromGroup
  } = useStore();

  const [settlingPair, setSettlingPair] = useState<{ from: string; to: string; amount: number } | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!activeGroupId) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl bg-white/50">
        <Sparkles className="w-8 h-8 mb-3 text-slate-300 animate-pulse" />
        <p className="text-sm">Select or create an expense group to inspect balances</p>
      </div>
    );
  }

  const activeGroup = groups.find((g) => g.id === activeGroupId);
  if (!activeGroup) return null;

  const balances = getGroupBalances(activeGroupId);
  const netDebts = getGroupNetDebts(activeGroupId);

  const getUserName = (id: string) => users.find((u) => u.id === id)?.name || id;
  const getUserAvatar = (id: string) => {
    const matched = users.find((u) => u.id === id);
    return matched?.photoURL || `https://api.dicebear.com/7.x/initials/svg?seed=${matched?.name || "User"}`;
  };

  const handleSettleSubmit = async () => {
    if (!settlingPair) return;
    try {
      await recordSettlement(activeGroupId, settlingPair.from, settlingPair.to, settlingPair.amount);
      setSuccessMsg(`Logged a settlement of $${settlingPair.amount.toFixed(2)} from ${getUserName(settlingPair.from)} to ${getUserName(settlingPair.to)}!`);
      setSettlingPair(null);
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (e: any) {
      alert(e.message || "Settlement failed");
    }
  };

  // Find current user's personal net standing
  const myBalance = balances.find((b) => b.userId === currentUser?.id);

  return (
    <div className="space-y-6">
      {/* 1. Header Banner of Personal Net Standings */}
      {currentUser && myBalance && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`p-5 rounded-2xl border transition-all ${
            myBalance.net > 0.01
              ? "bg-slate-50 border-emerald-100/80 text-emerald-950 shadow-xs"
              : myBalance.net < -0.01
              ? "bg-slate-50 border-rose-100/80 text-rose-950 shadow-xs"
              : "bg-slate-50 border-slate-100 text-slate-800"
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Your Group Standing</span>
              <h3 className="text-2xl font-semibold tracking-tight mt-0.5">
                {myBalance.net > 0.01 ? (
                  <span className="text-emerald-700">You are owed ${myBalance.net.toFixed(2)}</span>
                ) : myBalance.net < -0.01 ? (
                  <span className="text-rose-600">You owe ${Math.abs(myBalance.net).toFixed(2)}</span>
                ) : (
                  <span className="text-slate-600">You are fully settled up!</span>
                )}
              </h3>
            </div>
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg ${
                myBalance.net > 0.01
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200/50"
                  : myBalance.net < -0.01
                  ? "bg-rose-50 text-rose-600 border border-rose-200/50"
                  : "bg-slate-100 text-slate-500 border border-slate-200/50"
              }`}
            >
              $
            </div>
          </div>
        </motion.div>
      )}

      {/* Success Notification Alert */}
      <AnimatePresence>
        {successMsg && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2.5 font-medium shadow-sm"
          >
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. Simplified Settle Pathways (Greedy Minimizer Engine) */}
      <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
            Simplified Debt Settlement
            <span className="text-2xs bg-emerald-50 text-emerald-700 border border-emerald-200/60 px-1.5 py-0.5 rounded-full font-mono uppercase tracking-wider font-semibold">
              Netting
            </span>
          </h4>
          <span className="text-2xs text-slate-400 font-medium">Smart Optimizer</span>
        </div>

        {netDebts.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-400">
            ☀️ Excellent! No balances are outstanding. All group members are fully settled!
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {netDebts.map((debt, idx) => {
              const isCurrentUserDebtor = currentUser?.id === debt.fromUserId;
              const isCurrentUserCreditor = currentUser?.id === debt.toUserId;

              return (
                <div key={idx} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={getUserAvatar(debt.fromUserId)}
                      alt="avatar"
                      className="w-7 h-7 rounded-full border border-slate-100 shrink-0 object-cover"
                    />
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-slate-700">
                        {debt.fromUserId === currentUser?.id ? "You" : getUserName(debt.fromUserId)}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                      <span className="font-medium text-slate-600">
                        {debt.toUserId === currentUser?.id ? "You" : getUserName(debt.toUserId)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-mono font-semibold text-slate-800 bg-slate-50 px-2 py-1 rounded border border-slate-100">
                      ${debt.amount.toFixed(2)}
                    </span>
                    <button
                      id={`settle-btn-${idx}`}
                      onClick={() => setSettlingPair({ from: debt.fromUserId, to: debt.toUserId, amount: debt.amount })}
                      className="px-2.5 py-1 text-2xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs transition-colors cursor-pointer"
                    >
                      Settle
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Detailed Group Member Ledger Balances */}
      <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs">
        <h4 className="text-sm font-semibold text-slate-800 mb-4">Detailed Roster & Ledgers</h4>
        <div className="space-y-3.5">
          {balances.map((mb) => {
            const isMe = mb.userId === currentUser?.id;
            return (
              <div key={mb.userId} className="flex items-start justify-between gap-3 p-3 bg-slate-50/50 rounded-xl border border-slate-100">
                <div className="flex items-center gap-3">
                  <img
                    src={getUserAvatar(mb.userId)}
                    alt="avatar"
                    className="w-10 h-10 rounded-full border border-slate-200 shrink-0 object-cover"
                  />
                  <div>
                    <h5 className="text-xs font-semibold text-slate-800">
                      {getUserName(mb.userId)} {isMe && <span className="text-2xs bg-slate-200 text-slate-600 px-1 rounded-sm ml-1">You</span>}
                    </h5>
                    <div className="flex items-center gap-x-2.5 gap-y-0.5 flex-wrap mt-1 text-2xs text-slate-400 font-medium">
                      <span>Paid: <span className="font-mono text-slate-600">${mb.spent.toFixed(2)}</span></span>
                      <span>Owed: <span className="font-mono text-slate-600">${mb.owed.toFixed(2)}</span></span>
                    </div>
                  </div>
                </div>

                <div className="text-right flex flex-col items-end justify-center select-none">
                  <span className={`text-xs font-mono font-bold ${mb.net > 0.01 ? "text-emerald-600" : mb.net < -0.01 ? "text-rose-600" : "text-slate-500"}`}>
                    {mb.net > 0.01 ? `+ $${mb.net.toFixed(2)}` : mb.net < -0.01 ? `- $${Math.abs(mb.net).toFixed(2)}` : "$0.00"}
                  </span>
                  <span className="text-2xs text-slate-400 mt-0.5">
                    {mb.net > 0.01 ? "gets back" : mb.net < -0.01 ? "owes total" : "settled"}
                  </span>
                  {activeGroup.members.length > 2 && !isMe && activeGroup.createdBy === currentUser?.id && (
                    <button
                      id={`remove-member-${mb.userId}`}
                      onClick={() => removeMemberFromGroup(activeGroupId, mb.userId)}
                      title="Remove member from group"
                      className="text-slate-300 hover:text-rose-500 transition-colors mt-2"
                    >
                      <UserMinus className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Mini Record Settlement Modal Overlay */}
      <AnimatePresence>
        {settlingPair && (
          <div className="fixed inset-0 bg-slate-800/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden border border-slate-100"
            >
              <div className="p-5 border-b border-slate-100 bg-slate-50/50">
                <h3 className="text-sm font-bold text-slate-850">Record Settlement Payment</h3>
                <p className="text-2xs text-slate-400 mt-1">Conclude balances on the group accounting sheets.</p>
              </div>

              <div className="p-5 space-y-4">
                <div className="flex items-center gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200/50 justify-center text-xs">
                  <div className="text-center font-medium text-slate-600">
                    <img src={getUserAvatar(settlingPair.from)} alt="from" className="w-9 h-9 rounded-full mx-auto mb-1 border" />
                    {getUserName(settlingPair.from)}
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
                  <div className="text-center font-medium text-slate-800">
                    <img src={getUserAvatar(settlingPair.to)} alt="to" className="w-9 h-9 rounded-full mx-auto mb-1 border" />
                    {getUserName(settlingPair.to)}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-2xs font-bold text-slate-400 uppercase tracking-wide">Paying Amount ($)</label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      id="settle-amount-input"
                      type="number"
                      step="0.01"
                      className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs font-mono font-semibold focus:outline-hidden focus:border-emerald-500"
                      value={settlingPair.amount}
                      onChange={(e) => setSettlingPair({ ...settlingPair, amount: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>
              </div>

              <div className="p-5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2 text-xs font-semibold">
                <button
                  id="cancel-settle"
                  onClick={() => setSettlingPair(null)}
                  className="px-4 py-2 rounded-xl text-slate-500 hover:bg-slate-150 transition-colors"
                >
                  Cancel
                </button>
                <button
                  id="confirm-settle"
                  onClick={handleSettleSubmit}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
                >
                  Confirm Settle
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
