import React, { useState, useEffect } from "react";
import { useStore } from "../lib/store.tsx";
import { SplitType } from "../types.ts";
import { X, DollarSign, Wallet, Users, Percent, Calculator, PercentSquare } from "lucide-react";
import { motion } from "motion/react";

interface CreateExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CreateExpenseModal({ isOpen, onClose }: CreateExpenseModalProps) {
  const { currentUser, users, groups, activeGroupId, addExpense } = useStore();

  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState<number | "">("");
  const [paidBy, setPaidBy] = useState("");
  const [splitType, setSplitType] = useState<SplitType>("equal");

  // Local state holding the input value (percentage, share index, or cash amount) for each user
  const [usersInputs, setUsersInputs] = useState<{ [userId: string]: number }>({});
  // Checkbox state for equal splitting (who is included)
  const [includedUsers, setIncludedUsers] = useState<{ [userId: string]: boolean }>({});

  const activeGroup = groups.find((g) => g.id === activeGroupId);

  // Synchronize defaults when active group / modal opens
  useEffect(() => {
    if (activeGroup) {
      setPaidBy(currentUser?.id || activeGroup.members[0] || "");

      // Default inputs: 1 share for shares, checked for equal, empty/0 for others
      const initialInputs: { [userId: string]: number } = {};
      const initialIncluded: { [userId: string]: boolean } = {};

      activeGroup.members.forEach((uid) => {
        initialInputs[uid] = splitType === "shares" ? 1 : 0;
        initialIncluded[uid] = true;
      });

      setUsersInputs(initialInputs);
      setIncludedUsers(initialIncluded);
    }
  }, [activeGroup, splitType, isOpen]);

  if (!isOpen || !activeGroup) return null;

  const getUserName = (id: string) => users.find((u) => u.id === id)?.name || id;

  // Running sum helpers
  const billAmount = Number(amount) || 0;

  // Equal split calculation
  const selectedMemberCount = Object.values(includedUsers).filter(Boolean).length;
  const equalAmountPerPerson = selectedMemberCount > 0 ? billAmount / selectedMemberCount : 0;

  // Percentage split validation
  const sumPercentage = (Object.values(usersInputs) as number[]).reduce((sum, v) => sum + (Number(v) || 0), 0);

  // Shares split validation
  const sumShares = (Object.values(usersInputs) as number[]).reduce((sum, v) => sum + (Number(v) || 0), 0);

  // Unequal split validation
  const sumUnequal = (Object.values(usersInputs) as number[]).reduce((sum, v) => sum + (Number(v) || 0), 0);
  const unequalUnallocated = billAmount - sumUnequal;

  const handleInputChange = (userId: string, val: string) => {
    const parsed = parseFloat(val);
    setUsersInputs((prev) => ({
      ...prev,
      [userId]: isNaN(parsed) ? 0 : parsed
    }));
  };

  const handleToggleInclude = (userId: string) => {
    setIncludedUsers((prev) => {
      const updated = { ...prev, [userId]: !prev[userId] };
      // Ensure we don't end up with 0 people selected if possible
      const selectedCount = Object.values(updated).filter(Boolean).length;
      if (selectedCount === 0) {
        return prev; // reject uncheck if they are the last member
      }
      return updated;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      alert("Please specify what this expense is for (e.g. Lunch).");
      return;
    }
    if (billAmount <= 0) {
      alert("Please enter a valid bill amount greater than 0.");
      return;
    }

    try {
      // Map outputs back to splits inputs
      const finalSplitsInput: { userId: string; inputVal: number }[] = [];

      if (splitType === "equal") {
        activeGroup.members.forEach((uid) => {
          if (includedUsers[uid]) {
            finalSplitsInput.push({ userId: uid, inputVal: equalAmountPerPerson });
          }
        });
      } else if (splitType === "unequal") {
        if (Math.abs(unequalUnallocated) > 0.01) {
          alert(`Your unequal splits total $${sumUnequal.toFixed(2)}, which does not match the bill total of $${billAmount.toFixed(2)}. Unallocated remaining: $${unequalUnallocated.toFixed(2)}.`);
          return;
        }
        activeGroup.members.forEach((uid) => {
          finalSplitsInput.push({ userId: uid, inputVal: usersInputs[uid] || 0 });
        });
      } else if (splitType === "percentage") {
        if (Math.abs(sumPercentage - 100) > 0.1) {
          alert(`Your splits percentages total ${sumPercentage.toFixed(1)}%, which must sum to exactly 100%.`);
          return;
        }
        activeGroup.members.forEach((uid) => {
          finalSplitsInput.push({ userId: uid, inputVal: usersInputs[uid] || 0 });
        });
      } else if (splitType === "shares") {
        if (sumShares <= 0) {
          alert("Total allocated shares must exceed 0.");
          return;
        }
        activeGroup.members.forEach((uid) => {
          finalSplitsInput.push({ userId: uid, inputVal: usersInputs[uid] || 0 });
        });
      }

      await addExpense(activeGroup.id, description, billAmount, paidBy, splitType, finalSplitsInput);

      // Reset
      setDescription("");
      setAmount("");
      onClose();
    } catch (err: any) {
      alert(err.message || "An error occurred logging this expense.");
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 20, opacity: 0 }}
        className="bg-white rounded-3xl shadow-xl w-full max-w-lg overflow-hidden border border-slate-100 flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between shrink-0">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
              Add Expense Item
            </h3>
            <p className="text-2xs text-slate-400 mt-1">Split a bill inside {activeGroup.name}.</p>
          </div>
          <button id="close-expense-modal" onClick={onClose} className="p-1.5 hover:bg-slate-200 text-slate-400 hover:text-slate-700 rounded-lg transition-colors cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body Form */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5 flex-1 text-xs">
          {/* 1. Details form inputs */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5 col-span-2 sm:col-span-1">
              <label className="text-2xs font-extrabold text-slate-400 uppercase tracking-wider">What was this for?</label>
              <input
                id="expense-desc-input"
                type="text"
                required
                placeholder="e.g. Diner lunch, Fuel, Train ticket"
                className="w-full px-3 py-2 bg-slate-55 border border-slate-200 rounded-xl focus:outline-hidden focus:border-emerald-500 font-medium"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="space-y-1.5 col-span-2 sm:col-span-1">
              <label className="text-2xs font-extrabold text-slate-400 uppercase tracking-wider">Total Amount ($)</label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 shadow-xs" />
                <input
                  id="expense-amount-input"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  placeholder="0.00"
                  className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl focus:outline-hidden focus:border-emerald-500 font-mono font-semibold"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value === "" ? "" : parseFloat(e.target.value))}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5 col-span-2 sm:col-span-1">
              <label className="text-2xs font-extrabold text-slate-400 uppercase tracking-wider">Who Paid?</label>
              <select
                id="expense-payee-select"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-emerald-500 font-semibold text-slate-700"
                value={paidBy}
                onChange={(e) => setPaidBy(e.target.value)}
              >
                {activeGroup.members.map((memberId) => (
                  <option key={memberId} value={memberId}>
                    {getUserName(memberId)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 col-span-2 sm:col-span-1">
              <label className="text-2xs font-extrabold text-slate-400 uppercase tracking-wider">Split Strategy</label>
              <select
                id="expense-split-select"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-emerald-500 font-semibold text-slate-700"
                value={splitType}
                onChange={(e) => setSplitType(e.target.value as SplitType)}
              >
                <option value="equal">Split Equally (=)</option>
                <option value="unequal">Split Unequally (Custom $$$)</option>
                <option value="percentage">Split By Percentage (100%)</option>
                <option value="shares">Split By Shares Ratio (1:2)</option>
              </select>
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* 2. Strategy Input Matrix */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-2xs font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                {splitType === "equal" && <Users className="w-3.5 h-3.5 text-emerald-600" />}
                {splitType === "unequal" && <Wallet className="w-3.5 h-3.5 text-emerald-600" />}
                {splitType === "percentage" && <Percent className="w-3.5 h-3.5 text-emerald-600" />}
                {splitType === "shares" && <Calculator className="w-3.5 h-3.5 text-emerald-600" />}
                Manage Splitting Ratios
              </h4>

              {/* Real-time Math Feedback Widgets */}
              <span className="font-mono text-2xs font-bold px-2 py-0.5 rounded bg-slate-50 border select-none">
                {splitType === "equal" && `${selectedMemberCount} splitters • $${equalAmountPerPerson.toFixed(2)}/each`}
                {splitType === "unequal" && (
                  <span className={Math.abs(unequalUnallocated) < 0.01 ? "text-emerald-700 font-semibold" : "text-rose-600"}>
                    {unequalUnallocated === 0
                      ? "Sum matches total exactly"
                      : unequalUnallocated > 0
                      ? `Left to assign: $${unequalUnallocated.toFixed(2)}`
                      : `Over-allocated by: $${Math.abs(unequalUnallocated).toFixed(2)}`}
                  </span>
                )}
                {splitType === "percentage" && (
                  <span className={Math.abs(sumPercentage - 100) < 0.1 ? "text-emerald-700 font-semibold" : "text-amber-600"}>
                    Total percent: {sumPercentage.toFixed(1)}% / 100%
                  </span>
                )}
                {splitType === "shares" && `Total segments: ${sumShares} shares`}
              </span>
            </div>

            {/* Split Input rows */}
            <div className="space-y-2 max-h-[35vh] overflow-y-auto pr-1">
              {activeGroup.members.map((memberId) => {
                const isIncluded = includedUsers[memberId] ?? true;
                const shareValue = usersInputs[memberId] ?? 0;

                return (
                  <div
                    key={memberId}
                    className={`flex items-center justify-between p-2.5 rounded-xl border transition-all ${
                      splitType === "equal" && !isIncluded
                        ? "bg-slate-50/50 opacity-40 border-slate-100"
                        : "bg-slate-50/30 border-slate-150/70"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {splitType === "equal" && (
                        <input
                          id={`check-include-${memberId}`}
                          type="checkbox"
                          checked={isIncluded}
                          onChange={() => handleToggleInclude(memberId)}
                          className="w-4 h-4 accent-emerald-600 cursor-pointer rounded"
                        />
                      )}
                      <span className="font-bold text-slate-700 text-xs">{getUserName(memberId)}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      {splitType === "equal" && isIncluded && (
                        <span className="font-mono font-bold text-slate-700 bg-slate-100/80 px-2 py-1 rounded border border-slate-150">
                          ${equalAmountPerPerson.toFixed(2)}
                        </span>
                      )}

                      {splitType === "unequal" && (
                        <div className="relative">
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-semibold font-mono pointer-events-none">$</span>
                          <input
                            id={`input-amount-${memberId}`}
                            type="number"
                            step="0.01"
                            className="w-24 pl-5 pr-2 py-1 border border-slate-200 rounded-lg text-xs font-mono font-semibold focus:outline-hidden focus:border-emerald-500 text-right bg-white"
                            value={shareValue === 0 ? "" : shareValue}
                            onChange={(e) => handleInputChange(memberId, e.target.value)}
                            placeholder="0.00"
                          />
                        </div>
                      )}

                      {splitType === "percentage" && (
                        <div className="relative">
                          <input
                            id={`input-percent-${memberId}`}
                            type="number"
                            className="w-20 pl-2 pr-5 py-1 border border-slate-200 rounded-lg text-xs font-mono font-semibold focus:outline-hidden focus:border-emerald-500 text-right bg-white"
                            value={shareValue === 0 ? "" : shareValue}
                            onChange={(e) => handleInputChange(memberId, e.target.value)}
                            placeholder="0"
                          />
                          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold pointer-events-none">%</span>
                        </div>
                      )}

                      {splitType === "shares" && (
                        <div className="flex items-center gap-1.5">
                          <input
                            id={`input-share-${memberId}`}
                            type="number"
                            min="0"
                            className="w-16 px-2 py-1 border border-slate-200 rounded-lg text-xs font-mono font-semibold focus:outline-hidden focus:border-emerald-500 text-center bg-white"
                            value={shareValue}
                            onChange={(e) => handleInputChange(memberId, e.target.value)}
                          />
                          <span className="text-slate-400 font-semibold shrink-0">shares</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </form>

        {/* Footer actions */}
        <div className="p-5 border-t border-slate-100 bg-slate-50 shrink-0 flex items-center justify-end gap-2.5 text-xs font-semibold">
          <button
            id="cancel-add-expense"
            onClick={onClose}
            className="px-4 py-2 hover:bg-slate-200 text-slate-500 rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            id="submit-expense-btn"
            onClick={handleSubmit}
            className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            Record Bill
          </button>
        </div>
      </motion.div>
    </div>
  );
}
