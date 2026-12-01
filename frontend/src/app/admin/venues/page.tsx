"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Building2,
  Plus,
  Search,
  Filter,
  LayoutGrid,
  List,
  MapPin,
  QrCode,
  Users,
  ExternalLink,
  ChevronRight,
  Check,
  Store,
} from "lucide-react";
import { useHospitalia } from "@/context/HospitaliaContext";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Venue } from "@/types";

export default function VenuesPage() {
  const { venues, activeVenueId, setActiveVenueId, addVenue } = useHospitalia();
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Multi-step form state
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: "",
    tagline: "",
    venueType: "Authentic Indian Canteen",
    city: "Pune",
    location: "",
    postcode: "",
    phone: "+91 ",
    email: "",
    heroImage:
      "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1200&q=80",
    logo: "https://images.unsplash.com/photo-1509785307050-d4066910ec1e?auto=format&fit=crop&w=300&q=80",
    loyaltyName: "Hospitality Collective",
    targetStamps: 9,
    wifiSsid: "GuestWiFi_HighSpeed",
    wifiPassword: "WelcomeGuest2026",
  });

  const filteredVenues = venues.filter(
    (v) =>
      v.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.venueType.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCreateVenue = () => {
    const slug = formData.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const newVenue: Venue = {
      id: `venue-${Date.now()}`,
      slug,
      name: formData.name,
      tagline: formData.tagline || "Speciality hospitality experience",
      venueType: formData.venueType,
      city: formData.city,
      location: formData.location || "Pune, Maharashtra",
      postcode: formData.postcode || "411001",
      phone: formData.phone,
      email: formData.email || `hello@${slug}.co.uk`,
      heroImage: formData.heroImage,
      logo: formData.logo,
      status: "Active",
      rating: 5.0,
      reviewCount: 1,
      googleReviewUrl: `https://g.page/r/${slug}/review`,
      currency: "₹",
      wifi: {
        ssid: formData.wifiSsid,
        password: formData.wifiPassword,
        security: "WPA2/WPA3",
        isEnabled: true,
      },
      socialLinks: {
        instagram: `${slug}_uk`,
      },
      loyaltyProgram: {
        name: formData.loyaltyName,
        targetStamps: formData.targetStamps,
        rewardText: "Complimentary Drink or Artisan Treat",
        rewardDescription: `Collect ${formData.targetStamps} stamps on any regular item.`,
        expiryDays: 180,
        welcomeMessage: "Welcome! Your digital loyalty card is ready.",
        appleWalletEnabled: true,
        googleWalletEnabled: true,
      },
      gamesConfig: {
        sudokuEnabled: true,
        defaultDifficulty: "easy",
      },
    };

    addVenue(newVenue);
    setIsAddModalOpen(false);
    setStep(1);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            My Venues
          </h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            Manage your multi-venue hospitality portfolio, plaques and digital brand configurations.
          </p>
        </div>

        <Button onClick={() => setIsAddModalOpen(true)}>
          <Plus className="w-4 h-4 mr-1.5" />
          <span>Add New Venue</span>
        </Button>
      </div>

      {/* Toolbar: Search, Filters & View Toggle */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-zinc-200/80 shadow-card">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search venues by name or city..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <div className="flex bg-zinc-100 p-1 rounded-xl">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-1.5 rounded-lg text-zinc-600 transition-colors ${
                viewMode === "grid" ? "bg-white text-zinc-900 shadow-sm" : ""
              }`}
              title="Grid view"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`p-1.5 rounded-lg text-zinc-600 transition-colors ${
                viewMode === "list" ? "bg-white text-zinc-900 shadow-sm" : ""
              }`}
              title="List view"
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Venues View */}
      {viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredVenues.map((v) => {
            const isActive = v.id === activeVenueId;

            return (
              <div
                key={v.id}
                className={`bg-white rounded-2xl border transition-all duration-200 overflow-hidden flex flex-col justify-between shadow-card hover:shadow-elevated ${
                  isActive
                    ? "border-[#064E3B] ring-2 ring-[#064E3B]/20"
                    : "border-zinc-200/80"
                }`}
              >
                {/* Image & Badges */}
                <div className="relative h-44 w-full overflow-hidden bg-zinc-100">
                  <img
                    src={v.heroImage}
                    alt={v.name}
                    className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <Badge variant="emerald">{v.status}</Badge>
                    {isActive && (
                      <span className="bg-[#064E3B] text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow">
                        Active Selection
                      </span>
                    )}
                  </div>
                  <div className="absolute bottom-3 left-3 flex items-center gap-2">
                    <div className="w-10 h-10 rounded-xl overflow-hidden border-2 border-white shadow bg-white">
                      <img
                        src={v.logo}
                        alt={v.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                </div>

                {/* Body Details */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-zinc-900 leading-tight">
                          {v.name}
                        </h3>
                        <p className="text-xs text-zinc-500 mt-0.5">{v.tagline}</p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center gap-1.5 text-xs text-zinc-500">
                      <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      <span className="truncate">
                        {v.location}, {v.city} ({v.postcode})
                      </span>
                    </div>

                    {/* Venue Stats */}
                    <div className="mt-4 grid grid-cols-2 gap-2 pt-3 border-t border-zinc-100 text-xs">
                      <div className="bg-zinc-50 p-2.5 rounded-xl">
                        <span className="text-[10px] text-zinc-400 block font-medium">
                          Google Rating
                        </span>
                        <span className="text-xs font-bold text-zinc-800">
                          ★ {v.rating}{" "}
                          <span className="text-[10px] text-zinc-400 font-normal">
                            ({v.reviewCount})
                          </span>
                        </span>
                      </div>
                      <div className="bg-zinc-50 p-2.5 rounded-xl">
                        <span className="text-[10px] text-zinc-400 block font-medium">
                          Venue Type
                        </span>
                        <span className="text-xs font-bold text-zinc-800 truncate block">
                          {v.venueType}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-5 pt-3 border-t border-zinc-100 flex items-center justify-between gap-2">
                    <Button
                      variant={isActive ? "secondary" : "outline"}
                      size="sm"
                      onClick={() => setActiveVenueId(v.id)}
                      className="text-xs flex-1"
                    >
                      {isActive ? "Currently Active" : "Switch to Venue"}
                    </Button>

                    <a
                      href={`/v/${v.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2 rounded-xl text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 border border-zinc-200"
                      title="Open guest-facing QR hub"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List View */
        <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-card overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 font-semibold">
              <tr>
                <th className="p-4">Venue</th>
                <th className="p-4">Location</th>
                <th className="p-4">Type</th>
                <th className="p-4">Status</th>
                <th className="p-4">Rating</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filteredVenues.map((v) => (
                <tr key={v.id} className="hover:bg-zinc-50/60 transition-colors">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={v.logo}
                        alt={v.name}
                        className="w-8 h-8 rounded-xl object-cover border border-zinc-200"
                      />
                      <div>
                        <p className="font-bold text-zinc-900">{v.name}</p>
                        <span className="text-[10px] text-zinc-400">
                          {v.email}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-zinc-600">{v.city}, India</td>
                  <td className="p-4 text-zinc-600">{v.venueType}</td>
                  <td className="p-4">
                    <Badge variant="emerald">{v.status}</Badge>
                  </td>
                  <td className="p-4 font-semibold text-zinc-800">
                    ★ {v.rating} ({v.reviewCount})
                  </td>
                  <td className="p-4 text-right">
                    <Button
                      variant={v.id === activeVenueId ? "secondary" : "outline"}
                      size="sm"
                      onClick={() => setActiveVenueId(v.id)}
                    >
                      {v.id === activeVenueId ? "Selected" : "Select"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Multi-Step Add Venue Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setStep(1);
        }}
        title="Add New Hospitality Venue"
        description={`Step ${step} of 4: ${
          step === 1
            ? "Basic Information"
            : step === 2
            ? "Address & Contact"
            : step === 3
            ? "Branding Assets"
            : "Guest Experience Presets"
        }`}
        maxWidth="xl"
      >
        <div className="space-y-4">
          {/* Step Progress Bar */}
          <div className="flex items-center gap-2 mb-4">
            {[1, 2, 3, 4].map((s) => (
              <div
                key={s}
                className={`flex-1 h-1.5 rounded-full transition-colors ${
                  s <= step ? "bg-[#064E3B]" : "bg-zinc-200"
                }`}
              />
            ))}
          </div>

          {/* Step 1: Basic Information */}
          {step === 1 && (
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Venue Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. The Sussex Kitchen"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 text-xs"
                />
              </div>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Tagline / Descriptor
                </label>
                <input
                  type="text"
                  placeholder="e.g. Organic Farmhouse Bakery & Kitchen"
                  value={formData.tagline}
                  onChange={(e) =>
                    setFormData({ ...formData, tagline: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 text-xs"
                />
              </div>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Venue Category
                </label>
                <select
                  value={formData.venueType}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      venueType: e.target.value as Venue["venueType"],
                    })
                  }
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 text-xs"
                >
                  <option value="Authentic Indian Canteen">Authentic Indian Canteen</option>
                  <option value="Restaurant">Restaurant</option>
                  <option value="Café & Bakery">Café & Bakery</option>
                  <option value="Dhaba & Highway Eatery">Dhaba & Highway Eatery</option>
                  <option value="Cloud Kitchen">Cloud Kitchen</option>
                  <option value="Sweet Shop & Snacks">Sweet Shop & Snacks</option>
                  <option value="Hotel Dining">Hotel Dining</option>
                </select>
              </div>
            </div>
          )}

          {/* Step 2: Address and Contact */}
          {step === 2 && (
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Street Address
                </label>
                <input
                  type="text"
                  placeholder="e.g. 15 High Street"
                  value={formData.location}
                  onChange={(e) =>
                    setFormData({ ...formData, location: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">
                    City / Town
                  </label>
                  <input
                    type="text"
                    placeholder="Pune, Mumbai, Nashik..."
                    value={formData.city}
                    onChange={(e) =>
                      setFormData({ ...formData, city: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">
                    PIN code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. EC1V 9AB"
                    value={formData.postcode}
                    onChange={(e) =>
                      setFormData({ ...formData, postcode: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">
                    Contact Phone
                  </label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">
                    Official Email
                  </label>
                  <input
                    type="email"
                    placeholder="enquiries@venue.co.uk"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Branding */}
          {step === 3 && (
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Hero Cover Image URL
                </label>
                <input
                  type="text"
                  value={formData.heroImage}
                  onChange={(e) =>
                    setFormData({ ...formData, heroImage: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Circular Logo Avatar URL
                </label>
                <input
                  type="text"
                  value={formData.logo}
                  onChange={(e) =>
                    setFormData({ ...formData, logo: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs"
                />
              </div>

              <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-200 flex items-center gap-3">
                <img
                  src={formData.logo}
                  alt="Logo preview"
                  className="w-12 h-12 rounded-full object-cover border border-zinc-300"
                />
                <div>
                  <p className="font-bold text-zinc-800">
                    {formData.name || "Preview Venue"}
                  </p>
                  <p className="text-[11px] text-zinc-400">
                    {formData.city} • Brand preview active
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Guest Experience Settings */}
          {step === 4 && (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">
                    Loyalty Scheme Title
                  </label>
                  <input
                    type="text"
                    value={formData.loyaltyName}
                    onChange={(e) =>
                      setFormData({ ...formData, loyaltyName: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">
                    Required Stamps
                  </label>
                  <input
                    type="number"
                    min="4"
                    max="12"
                    value={formData.targetStamps}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        targetStamps: parseInt(e.target.value) || 9,
                      })
                    }
                    className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">
                    Guest Wi-Fi Network Name
                  </label>
                  <input
                    type="text"
                    value={formData.wifiSsid}
                    onChange={(e) =>
                      setFormData({ ...formData, wifiSsid: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">
                    Guest Wi-Fi Password
                  </label>
                  <input
                    type="text"
                    value={formData.wifiPassword}
                    onChange={(e) =>
                      setFormData({ ...formData, wifiPassword: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Modal Navigation Buttons */}
          <div className="flex items-center justify-between pt-4 border-t border-zinc-100">
            {step > 1 ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setStep(step - 1)}
              >
                Back
              </Button>
            ) : (
              <div />
            )}

            {step < 4 ? (
              <Button
                variant="primary"
                size="sm"
                disabled={step === 1 && !formData.name.trim()}
                onClick={() => setStep(step + 1)}
              >
                Continue
              </Button>
            ) : (
              <Button variant="primary" size="sm" onClick={handleCreateVenue}>
                Create Venue & Activate
              </Button>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
