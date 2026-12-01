"use client";

import React, { useState } from "react";
import {
  Store,
  MapPin,
  Phone,
  Mail,
  Globe,
  Camera,
  Save,
  Check,
  Star,
  Wifi,
  Award,
  Gamepad2,
  ExternalLink,
} from "lucide-react";
import { useHospitalia } from "@/context/HospitaliaContext";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export default function VenueProfilePage() {
  const { activeVenue, updateVenue } = useHospitalia();
  const [saved, setSaved] = useState(false);

  // Local state initialized with activeVenue
  const [formData, setFormData] = useState({
    name: activeVenue.name,
    tagline: activeVenue.tagline,
    venueType: activeVenue.venueType,
    city: activeVenue.city,
    location: activeVenue.location,
    postcode: activeVenue.postcode,
    gstin: activeVenue.gstin ?? "",
    fssaiNumber: activeVenue.fssaiNumber ?? "",
    phone: activeVenue.phone,
    email: activeVenue.email,
    heroImage: activeVenue.heroImage,
    logo: activeVenue.logo,
    googleReviewUrl: activeVenue.googleReviewUrl,
    instagram: activeVenue.socialLinks.instagram || "",
    facebook: activeVenue.socialLinks.facebook || "",
    tiktok: activeVenue.socialLinks.tiktok || "",
    website: activeVenue.socialLinks.website || "",
    wifiSsid: activeVenue.wifi.ssid,
    wifiPassword: activeVenue.wifi.password,
    loyaltyName: activeVenue.loyaltyProgram.name,
    targetStamps: activeVenue.loyaltyProgram.targetStamps,
    rewardText: activeVenue.loyaltyProgram.rewardText,
    rewardDescription: activeVenue.loyaltyProgram.rewardDescription,
    welcomeMessage: activeVenue.loyaltyProgram.welcomeMessage,
    sudokuEnabled: activeVenue.gamesConfig.sudokuEnabled,
  });

  const handleSave = () => {
    updateVenue(activeVenue.id, {
      name: formData.name,
      tagline: formData.tagline,
      venueType: formData.venueType,
      city: formData.city,
      location: formData.location,
      postcode: formData.postcode,
      gstin: formData.gstin.trim().toUpperCase(),
      fssaiNumber: formData.fssaiNumber.trim(),
      phone: formData.phone,
      email: formData.email,
      heroImage: formData.heroImage,
      logo: formData.logo,
      googleReviewUrl: formData.googleReviewUrl,
      wifi: {
        ...activeVenue.wifi,
        ssid: formData.wifiSsid,
        password: formData.wifiPassword,
      },
      socialLinks: {
        instagram: formData.instagram,
        facebook: formData.facebook,
        tiktok: formData.tiktok,
        website: formData.website,
      },
      loyaltyProgram: {
        ...activeVenue.loyaltyProgram,
        name: formData.loyaltyName,
        targetStamps: formData.targetStamps,
        rewardText: formData.rewardText,
        rewardDescription: formData.rewardDescription,
        welcomeMessage: formData.welcomeMessage,
      },
      gamesConfig: {
        ...activeVenue.gamesConfig,
        sudokuEnabled: formData.sudokuEnabled,
      },
    });

    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              Venue Profile & Brand Identity
            </h1>
            <Badge variant="emerald">{activeVenue.name}</Badge>
          </div>
          <p className="text-sm text-zinc-500 mt-0.5">
            Configure your brand assets, location coordinates, guest touchpoints and customer rules.
          </p>
        </div>

        <Button onClick={handleSave} className="gap-2">
          {saved ? (
            <>
              <Check className="w-4 h-4 text-emerald-200" />
              <span>Saved Successfully</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>Save Changes</span>
            </>
          )}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Form Sections */}
        <div className="lg:col-span-2 space-y-6">
          {/* Section: General Information */}
          <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card space-y-4">
            <h3 className="text-sm font-bold text-zinc-900 border-b border-zinc-100 pb-3">
              1. General Information
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Venue Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
                />
              </div>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Hospitality Concept
                </label>
                <select
                  value={formData.venueType}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      venueType: e.target.value as any,
                    })
                  }
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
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

              <div className="sm:col-span-2">
                <label className="font-semibold text-zinc-700 block mb-1">
                  Tagline & Mission
                </label>
                <input
                  type="text"
                  value={formData.tagline}
                  onChange={(e) =>
                    setFormData({ ...formData, tagline: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
                />
              </div>
            </div>
          </div>

          {/* Section: Address & Contact */}
          <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card space-y-4">
            <h3 className="text-sm font-bold text-zinc-900 border-b border-zinc-100 pb-3">
              2. Location & Contact Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="sm:col-span-2">
                <label className="font-semibold text-zinc-700 block mb-1">
                  Street Address
                </label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) =>
                    setFormData({ ...formData, location: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
                />
              </div>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  City
                </label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) =>
                    setFormData({ ...formData, city: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
                />
              </div>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  PIN code
                </label>
                <input
                  type="text"
                  value={formData.postcode}
                  inputMode="numeric"
                  maxLength={6}
                  onChange={(e) =>
                    setFormData({ ...formData, postcode: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
                />
              </div>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1" htmlFor="venue-gstin">
                  GSTIN <span className="font-normal text-zinc-400">(printed on bills)</span>
                </label>
                <input
                  id="venue-gstin"
                  type="text"
                  value={formData.gstin}
                  maxLength={15}
                  placeholder="e.g. 27ABCDE1234F1Z5"
                  onChange={(e) =>
                    setFormData({ ...formData, gstin: e.target.value.toUpperCase() })
                  }
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1" htmlFor="venue-fssai">
                  FSSAI licence no. <span className="font-normal text-zinc-400">(printed on bills)</span>
                </label>
                <input
                  id="venue-fssai"
                  type="text"
                  value={formData.fssaiNumber}
                  inputMode="numeric"
                  maxLength={14}
                  placeholder="14 digits"
                  onChange={(e) =>
                    setFormData({ ...formData, fssaiNumber: e.target.value.replace(/\D/g, "") })
                  }
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Phone
                </label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
                />
              </div>

              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
                />
              </div>
            </div>
          </div>

          {/* Section: Google & Social Links */}
          <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card space-y-4">
            <h3 className="text-sm font-bold text-zinc-900 border-b border-zinc-100 pb-3">
              3. Google Business Profile & Socials
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-zinc-700 block mb-1">
                  Google Maps Review Direct Link
                </label>
                <input
                  type="text"
                  value={formData.googleReviewUrl}
                  onChange={(e) =>
                    setFormData({ ...formData, googleReviewUrl: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl font-mono text-[11px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">
                    Instagram Handle
                  </label>
                  <input
                    type="text"
                    value={formData.instagram}
                    onChange={(e) =>
                      setFormData({ ...formData, instagram: e.target.value })
                    }
                    placeholder="@venue_uk"
                    className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold text-zinc-700 block mb-1">
                    Website URL
                  </label>
                  <input
                    type="text"
                    value={formData.website}
                    onChange={(e) =>
                      setFormData({ ...formData, website: e.target.value })
                    }
                    placeholder="https://venue.co.uk"
                    className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Col: Live Live Mobile Branding Preview */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card sticky top-24">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-zinc-900">
                Live Guest Branding Preview
              </h3>
              <Badge variant="emerald">Live Synchronised</Badge>
            </div>

            {/* Simulated Guest Card Header */}
            <div className="rounded-2xl border border-zinc-200 overflow-hidden bg-[#FAF9F6] shadow-sm">
              <div className="relative h-32 w-full bg-zinc-200">
                <img
                  src={formData.heroImage}
                  alt={formData.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute -bottom-6 left-1/2 -translate-x-1/2">
                  <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-white shadow-md bg-white">
                    <img
                      src={formData.logo}
                      alt={formData.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-8 pb-5 px-4 text-center">
                <h4 className="text-sm font-bold text-zinc-900">
                  {formData.name}
                </h4>
                <p className="text-[11px] text-[#064E3B] font-semibold mt-0.5">
                  {formData.tagline}
                </p>
                <p className="text-[10px] text-zinc-400 mt-1">
                  {formData.location}, {formData.city}
                </p>

                <div className="mt-4 pt-3 border-t border-zinc-200/60 flex items-center justify-center gap-3">
                  <a
                    href={`/v/${activeVenue.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-[#064E3B] flex items-center gap-1 hover:underline"
                  >
                    <span>Open Live Webpage</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>

            <div className="mt-4 p-3 bg-zinc-50 rounded-xl border border-zinc-100 text-xs text-zinc-500 space-y-1">
              <p className="font-semibold text-zinc-700">Digital Touchpoints:</p>
              <p>• Wi-Fi SSID: {formData.wifiSsid}</p>
              <p>• Loyalty Target: {formData.targetStamps} stamps</p>
              <p>• Mini Game (Sudoku): {formData.sudokuEnabled ? "Enabled" : "Disabled"}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
