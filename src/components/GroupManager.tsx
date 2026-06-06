import React, { useState } from "react";
import { useStore } from "../lib/store.tsx";
import { Plus, Users, UserPlus, Trash, Sparkles } from "lucide-react";

export default function GroupManager() {
  const {
    currentUser,
    users,
    groups,
    activeGroupId,
    setActiveGroupId,
    createGroup,
    addMemberToGroup
  } = useStore();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupDesc, setNewGroupDesc] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");

  const activeGroup = groups.find((g) => g.id === activeGroupId);

  const handleGroupCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;

    try {
      // By default, seed with the current logged-on user as creator and member
      await createGroup(newGroupName.trim(), newGroupDesc.trim(), []);
      setNewGroupName("");
      setNewGroupDesc("");
      setShowCreateForm(false);
    } catch (err: any) {
      alert("Failed creating group: " + err.message);
    }
  };

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim() || !activeGroupId) return;

    try {
      await addMemberToGroup(activeGroupId, inviteEmail.trim().toLowerCase());
      setInviteEmail("");
    } catch (err: any) {
      alert(err.message || "Invitation failed.");
    }
  };

  const getUserName = (id: string) => users.find((u) => u.id === id)?.name || id;

  return (
    <div className="space-y-5 text-xs text-slate-700">
      {/* 1. Create a New Group Block */}
      <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-3xs select-none">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-slate-800 flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-600" />
            Your Share Groups
          </h4>
          <button
            id="toggle-create-group"
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="p-1 px-2.5 rounded-lg text-emerald-700 bg-emerald-50 hover:bg-emerald-100/85 text-3xs font-bold tracking-wide transition-colors flex items-center gap-1 cursor-pointer"
          >
            {showCreateForm ? "Cancel" : "New Group"}
          </button>
        </div>

        {showCreateForm && (
          <form onSubmit={handleGroupCreate} className="mt-4 space-y-3.5 border-t border-slate-50 pt-4.5">
            <div className="space-y-1">
              <label className="text-3xs font-extrabold text-slate-400 uppercase tracking-wider">Group Name</label>
              <input
                id="group-name-input"
                type="text"
                required
                placeholder="e.g. Ski Retreat 🏂, Flatmates Rent"
                className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-emerald-500 font-semibold"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-3xs font-extrabold text-slate-400 uppercase tracking-wider">Short description (optional)</label>
              <input
                id="group-desc-input"
                type="text"
                placeholder="e.g. Sharing cabin expense, food splits"
                className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-emerald-500 font-medium text-slate-600"
                value={newGroupDesc}
                onChange={(e) => setNewGroupDesc(e.target.value)}
              />
            </div>
            <button
              id="submit-group-btn"
              type="submit"
              className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              Initialize Group
            </button>
          </form>
        )}
      </div>

      {/* 2. List of Groups */}
      <div className="space-y-1.5 max-h-[40vh] overflow-y-auto pr-1">
        {groups.map((g) => {
          const isActive = g.id === activeGroupId;
          return (
            <div
              key={g.id}
              onClick={() => setActiveGroupId(g.id)}
              className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                isActive
                  ? "bg-emerald-50/50 border-emerald-100 shadow-3xs"
                  : "bg-white border-slate-10/70 hover:bg-slate-50/50 border-slate-100"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`font-bold ${isActive ? "text-slate-900" : "text-slate-700 hover:text-slate-900"}`}>
                  {g.name}
                </span>
                <span className="text-3xs font-bold px-1.5 py-0.5 rounded-full font-mono bg-slate-100 border border-slate-200 text-slate-500">
                  {g.members.length} members
                </span>
              </div>
              {g.description && <p className="text-3xs text-slate-400 mt-1 line-clamp-1 font-medium">{g.description}</p>}
            </div>
          );
        })}
      </div>

      {/* 3. Manage/Invite Members inside Selected Group */}
      {activeGroup && (
        <div className="bg-white border border-slate-100 rounded-2xl p-4.5 shadow-3xs">
          <h5 className="text-2xs font-extrabold text-slate-400 uppercase tracking-wider mb-3">Invite Member To Group</h5>
          <form onSubmit={handleInviteSubmit} className="flex gap-2.5">
            <input
              id="invite-email-input"
              type="email"
              required
              placeholder="friend@example.com"
              className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-emerald-500 font-medium font-mono text-xs"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
            />
            <button
              id="submit-invite-btn"
              type="submit"
              className="bg-slate-900 hover:bg-slate-800 text-white font-bold p-1.5 px-3.5 rounded-xl text-3xs tracking-wider uppercase transition-colors shrink-0 flex items-center gap-1 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Invite
            </button>
          </form>

          {/* Roster lists for visual inspection */}
          <div className="mt-4 flex flex-wrap gap-1.5 pt-4 border-t border-slate-50/60 select-none">
            {activeGroup.members.map((mid) => (
              <span
                key={mid}
                className="px-2 py-0.5 bg-slate-100 text-slate-600 border border-slate-200/50 rounded-md font-semibold text-3xs"
              >
                {getUserName(mid)}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
