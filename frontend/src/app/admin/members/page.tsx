"use client";

import React, { useState } from "react";
import {
  Users2,
  Search,
  Filter,
  Award,
  Coffee,
  Plus,
  Mail,
  Calendar,
  Clock,
  Sparkles,
  Smartphone,
  CheckCircle,
} from "lucide-react";
import { useHospitalia } from "@/context/HospitaliaContext";
import { GuestMember } from "@/types";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Drawer } from "@/components/ui/Drawer";
import { WalletPassPreview } from "@/components/loyalty/WalletPassPreview";
import { formatDate } from "@/lib/utils";

export default function MembersPage() {
  const {
    activeVenue,
    activeVenueMembers,
    addStampToMember,
    updateMember,
  } = useHospitalia();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedMember, setSelectedMember] = useState<GuestMember | null>(null);

  const filteredMembers = activeVenueMembers.filter((m) => {
    const matchesSearch =
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.email ?? "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.phone ?? "").includes(searchQuery.trim());
    const matchesStatus =
      statusFilter === "all" || m.status.toLowerCase() === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              Guest Members & Stamp Cards
            </h1>
            <Badge variant="emerald">{activeVenue.name}</Badge>
          </div>
          <p className="text-sm text-zinc-500 mt-0.5">
            Registered loyalty guests, visit histories, stamp progressions, and Apple Wallet passes.
          </p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-zinc-200/80 shadow-card">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, mobile or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end text-xs">
          <div className="flex bg-zinc-100 p-1 rounded-xl">
            {["all", "VIP", "Active"].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-2.5 py-1 rounded-lg font-medium capitalize transition-all ${
                  statusFilter === s
                    ? "bg-white text-zinc-900 shadow-sm"
                    : "text-zinc-500 hover:text-zinc-800"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Members Table */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 font-semibold">
              <tr>
                <th className="p-4">Guest Member</th>
                <th className="p-4">Stamp Progress</th>
                <th className="p-4">Rewards Claimed</th>
                <th className="p-4">Status</th>
                <th className="p-4">Enrolled Date</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filteredMembers.map((member) => (
                <tr
                  key={member.id}
                  className="hover:bg-zinc-50/60 transition-colors cursor-pointer"
                  onClick={() => setSelectedMember(member)}
                >
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-emerald-50 text-[#064E3B] font-bold flex items-center justify-center border border-emerald-200 shrink-0">
                        {member.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-bold text-zinc-900">{member.name}</p>
                        <p className="text-[11px] text-zinc-400">
                          {member.phone || member.email}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="p-4">
                    <div className="flex flex-col gap-1 w-36">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-zinc-800">
                          {member.currentStamps} of {member.targetStamps}
                        </span>
                        <span className="text-zinc-400">
                          {member.targetStamps - member.currentStamps} to go
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-zinc-100 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-600 to-amber-500 rounded-full"
                          style={{
                            width: `${(member.currentStamps / member.targetStamps) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  </td>

                  <td className="p-4">
                    <span className="font-bold text-zinc-800">
                      {member.rewardsRedeemed} free perks
                    </span>
                  </td>

                  <td className="p-4">
                    <Badge
                      variant={member.status === "VIP" ? "amber" : "emerald"}
                    >
                      {member.status}
                    </Badge>
                  </td>

                  <td className="p-4 text-zinc-500">
                    {formatDate(member.registeredAt)}
                  </td>

                  <td className="p-4 text-right" onClick={(e) => e.stopPropagation()}>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => addStampToMember(member.id)}
                      className="text-xs h-8"
                    >
                      <Plus className="w-3.5 h-3.5 mr-1 text-[#064E3B]" />
                      <span>Award Stamp</span>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Member Details Drawer */}
      {selectedMember && (
        <Drawer
          isOpen={!!selectedMember}
          onClose={() => setSelectedMember(null)}
          title={selectedMember.name}
          description={`Loyalty Member ID: HSP-${selectedMember.id.toUpperCase()}`}
          width="md"
        >
          <div className="space-y-6 text-xs">
            {/* Live Wallet Pass Card */}
            <WalletPassPreview
              venue={activeVenue}
              member={selectedMember}
              stampsCount={selectedMember.currentStamps}
            />

            {/* Quick Actions */}
            <div className="p-4 bg-zinc-50 rounded-2xl border border-zinc-200/80 space-y-3">
              <h4 className="font-bold text-zinc-900">Barista / Staff Actions</h4>
              <div className="flex items-center gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    addStampToMember(selectedMember.id);
                    // update local drawer state
                    setSelectedMember({
                      ...selectedMember,
                      currentStamps:
                        selectedMember.currentStamps + 1 >=
                        selectedMember.targetStamps
                          ? 0
                          : selectedMember.currentStamps + 1,
                      rewardsRedeemed:
                        selectedMember.currentStamps + 1 >=
                        selectedMember.targetStamps
                          ? selectedMember.rewardsRedeemed + 1
                          : selectedMember.rewardsRedeemed,
                    });
                  }}
                  className="flex-1 text-xs"
                >
                  <Plus className="w-3.5 h-3.5 mr-1" />
                  <span>Award +1 Stamp</span>
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    updateMember(selectedMember.id, {
                      status: selectedMember.status === "VIP" ? "Active" : "VIP",
                    });
                    setSelectedMember({
                      ...selectedMember,
                      status: selectedMember.status === "VIP" ? "Active" : "VIP",
                    });
                  }}
                  className="text-xs"
                >
                  Toggle VIP
                </Button>
              </div>
            </div>

            {/* Member Details */}
            <div className="space-y-2.5">
              <h4 className="font-bold text-zinc-900 border-b border-zinc-100 pb-2">
                Member Information
              </h4>
              <div className="flex justify-between py-1">
                <span className="text-zinc-500">Mobile:</span>
                <span className="font-semibold text-zinc-800">
                  {selectedMember.phone || "—"}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-zinc-500">Email Address:</span>
                <span className="font-semibold text-zinc-800">
                  {selectedMember.email || "—"}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-zinc-500">Enrolled Since:</span>
                <span className="font-semibold text-zinc-800">
                  {formatDate(selectedMember.registeredAt)}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-zinc-500">Last Venue Visit:</span>
                <span className="font-semibold text-zinc-800">
                  {formatDate(selectedMember.lastVisitAt)}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-zinc-500">Apple Wallet Added:</span>
                <Badge variant={selectedMember.appleWalletAdded ? "emerald" : "outline"}>
                  {selectedMember.appleWalletAdded ? "Synced" : "Pending Sync"}
                </Badge>
              </div>
            </div>
          </div>
        </Drawer>
      )}
    </div>
  );
}
