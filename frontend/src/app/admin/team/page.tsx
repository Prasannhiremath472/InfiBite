"use client";

import React, { useState } from "react";
import {
  UserCheck,
  Plus,
  Search,
  Mail,
  Shield,
  Trash2,
  Check,
  Building2,
} from "lucide-react";
import { useHospitalia } from "@/context/HospitaliaContext";
import { TeamMember } from "@/types";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";

export default function TeamPage() {
  const { teamMembers, venues, addTeamMember, deleteTeamMember, inviteLink, clearInviteLink } = useHospitalia();
  const [linkCopied, setLinkCopied] = useState(false);

  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [formData, setFormData] = useState<{
    name: string;
    email: string;
    role: TeamMember["role"];
    venueId: string;
  }>({
    name: "",
    email: "",
    role: "Staff",
    venueId: venues[0]?.id ?? "",
  });

  const handleInvite = async () => {
    await addTeamMember({
      name: formData.name,
      email: formData.email,
      role: formData.role,
      assignedVenues: [formData.venueId],
      status: "Invited",
      avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80",
    });

    setIsInviteOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            Team Members & Role Permissions
          </h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            Manage multi-venue staff accounts, floor manager permissions, and barista scan tools.
          </p>
        </div>

        <Button onClick={() => setIsInviteOpen(true)}>
          <Plus className="w-4 h-4 mr-1.5" />
          <span>Invite Team Member</span>
        </Button>
      </div>

      {/* One-time invitation link (shown after inviting; no email provider is configured yet) */}
      {inviteLink && (
        <div role="status" className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-emerald-900">Invitation created</p>
            <p className="text-xs text-emerald-800 mt-0.5">
              Share this one-time link with the new team member. It expires in 7 days.
            </p>
            <p className="mt-2 text-[11px] font-mono text-emerald-900 bg-white/70 border border-emerald-200 rounded-lg px-2 py-1.5 break-all">
              {inviteLink}
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <Button
              size="sm"
              onClick={async () => {
                await navigator.clipboard.writeText(inviteLink);
                setLinkCopied(true);
                setTimeout(() => setLinkCopied(false), 2000);
              }}
            >
              {linkCopied ? "Copied" : "Copy link"}
            </Button>
            <Button size="sm" variant="outline" onClick={clearInviteLink}>
              Done
            </Button>
          </div>
        </div>
      )}

      {/* Team Table */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 font-semibold">
              <tr>
                <th className="p-4">Member Name</th>
                <th className="p-4">Assigned Role</th>
                <th className="p-4">Venues</th>
                <th className="p-4">Status</th>
                <th className="p-4">Last Activity</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {teamMembers.map((member) => (
                <tr key={member.id} className="hover:bg-zinc-50/60 transition-colors">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={member.avatar}
                        alt={member.name}
                        className="w-9 h-9 rounded-full object-cover border border-zinc-200"
                      />
                      <div>
                        <p className="font-bold text-zinc-900">{member.name}</p>
                        <p className="text-[11px] text-zinc-400">
                          {member.email}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="p-4">
                    <Badge
                      variant={
                        member.role === "Owner"
                          ? "purple"
                          : member.role === "Admin"
                          ? "emerald"
                          : member.role === "Manager"
                          ? "amber"
                          : "default"
                      }
                    >
                      {member.role}
                    </Badge>
                  </td>

                  <td className="p-4 text-zinc-600">
                    <div className="flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5 text-zinc-400" />
                      <span>{member.assignedVenues.length} Venue(s)</span>
                    </div>
                  </td>

                  <td className="p-4">
                    <Badge variant={member.status === "Active" ? "emerald" : "outline"}>
                      {member.status}
                    </Badge>
                  </td>

                  <td className="p-4 text-zinc-500 font-mono text-[11px]">
                    {member.lastActive}
                  </td>

                  <td className="p-4 text-right">
                    {member.role !== "Owner" && (
                      <button
                        onClick={() => deleteTeamMember(member.id)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Remove member"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invite Modal */}
      <Modal
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        title="Invite New Staff or Manager"
        description="Send an email invitation link with customized role-based access control."
        maxWidth="md"
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-zinc-700 block mb-1">
              Full Name *
            </label>
            <input
              type="text"
              placeholder="e.g. Liam Davies"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
            />
          </div>

          <div>
            <label className="font-semibold text-zinc-700 block mb-1">
              Work Email Address *
            </label>
            <input
              type="email"
              placeholder="liam@venue.co.uk"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-zinc-700 block mb-1">
                Role Permission
              </label>
              <select
                value={formData.role}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    role: e.target.value as TeamMember["role"],
                  })
                }
                className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
              >
                <option value="Staff">Floor Staff / Barista</option>
                <option value="Manager">General Manager</option>
                <option value="Admin">Administrator</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-zinc-700 block mb-1">
                Assigned Venue
              </label>
              <select
                value={formData.venueId}
                onChange={(e) =>
                  setFormData({ ...formData, venueId: e.target.value })
                }
                className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
              >
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-zinc-100">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsInviteOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!formData.name.trim() || !formData.email.trim()}
              onClick={handleInvite}
            >
              Send Invitation
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
