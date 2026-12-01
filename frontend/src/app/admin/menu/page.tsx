"use client";

import React from "react";
import Link from "next/link";
import {
  UtensilsCrossed,
  Tags,
  Coffee,
  AlertCircle,
  Plus,
  ArrowRight,
  Eye,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { useHospitalia } from "@/context/HospitaliaContext";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { formatINR } from "@/lib/utils";

export default function MenuOverviewPage() {
  const {
    activeVenue,
    activeVenueCategories,
    activeVenueMenuItems,
  } = useHospitalia();

  const totalItems = activeVenueMenuItems.length;
  const availableItems = activeVenueMenuItems.filter((i) => i.isAvailable).length;
  const unavailableItems = totalItems - availableItems;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              Menu Management Overview
            </h1>
            <Badge variant="emerald">{activeVenue.name}</Badge>
          </div>
          <p className="text-sm text-zinc-500 mt-0.5">
            Configure dishes, beverages, allergen information, and real-time stock availability.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/admin/menu/items">
            <Button variant="outline" size="sm">
              <Coffee className="w-3.5 h-3.5 mr-1" />
              <span>All Menu Items</span>
            </Button>
          </Link>
          <Link href="/admin/menu/categories">
            <Button variant="primary" size="sm">
              <Tags className="w-3.5 h-3.5 mr-1" />
              <span>Manage Categories</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-card">
          <span className="text-xs font-medium text-zinc-500">Total Categories</span>
          <div className="text-2xl font-bold text-zinc-900 mt-1">
            {activeVenueCategories.length}
          </div>
          <span className="text-[11px] text-zinc-400 mt-0.5 block">
            HOT, FOOD & COLD groups
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-card">
          <span className="text-xs font-medium text-zinc-500">Total Menu Items</span>
          <div className="text-2xl font-bold text-zinc-900 mt-1">
            {totalItems}
          </div>
          <span className="text-[11px] text-zinc-400 mt-0.5 block">
            Across active menu
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-card">
          <span className="text-xs font-medium text-zinc-500">Available / In Stock</span>
          <div className="text-2xl font-bold text-emerald-700 mt-1 flex items-center gap-2">
            <span>{availableItems}</span>
            <CheckCircle className="w-4 h-4 text-emerald-600" />
          </div>
          <span className="text-[11px] text-zinc-400 mt-0.5 block">
            Instant guest ordering
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-card">
          <span className="text-xs font-medium text-zinc-500">Unavailable / 86&apos;d</span>
          <div className="text-2xl font-bold text-zinc-600 mt-1 flex items-center gap-2">
            <span>{unavailableItems}</span>
            {unavailableItems > 0 && <XCircle className="w-4 h-4 text-rose-500" />}
          </div>
          <span className="text-[11px] text-zinc-400 mt-0.5 block">
            Hidden or marked sold out
          </span>
        </div>
      </div>

      {/* Modules Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link
          href="/admin/menu/categories"
          className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card hover:shadow-elevated transition-all group flex flex-col justify-between"
        >
          <div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#064E3B] flex items-center justify-center mb-3">
              <Tags className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-zinc-900 group-hover:text-[#064E3B] transition-colors">
              Menu Categories & Sections
            </h3>
            <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
              Organise dishes into HOT, FOOD and COLD parent groups with subcategory pills (e.g. Coffee - Short, Sourdough Toasties).
            </p>
          </div>
          <div className="mt-5 flex items-center gap-1 text-xs font-semibold text-[#064E3B]">
            <span>Manage Categories</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>

        <Link
          href="/admin/menu/items"
          className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card hover:shadow-elevated transition-all group flex flex-col justify-between"
        >
          <div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center mb-3">
              <Coffee className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-zinc-900 group-hover:text-amber-800 transition-colors">
              Menu Items, Pricing & GST
            </h3>
            <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
              Add recipe descriptions, INR (₹) pricing, GST-inclusive prices (5% for most restaurants), portion sizes and dietary badges.
            </p>
          </div>
          <div className="mt-5 flex items-center gap-1 text-xs font-semibold text-amber-800">
            <span>Manage Menu Items</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>

        <Link
          href="/admin/allergens"
          className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card hover:shadow-elevated transition-all group flex flex-col justify-between"
        >
          <div>
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center mb-3">
              <AlertCircle className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-zinc-900 group-hover:text-rose-700 transition-colors">
              14 Major Allergens
            </h3>
            <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
              Allergen declarations, cross-contamination warnings, and printable allergen matrices.
            </p>
          </div>
          <div className="mt-5 flex items-center gap-1 text-xs font-semibold text-rose-700">
            <span>Allergen Matrix & Sheet</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>
      </div>

      {/* Popular Items Preview Table */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-zinc-900">
            Menu Items Quick Look
          </h3>
          <Link
            href="/admin/menu/items"
            className="text-xs font-semibold text-[#064E3B] hover:underline"
          >
            Open full editor →
          </Link>
        </div>

        <div className="divide-y divide-zinc-100">
          {activeVenueMenuItems.map((item) => (
            <div
              key={item.id}
              className="py-3 flex items-center justify-between hover:bg-zinc-50/50 px-2 rounded-xl transition-colors"
            >
              <div className="flex items-center gap-3">
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-12 h-12 rounded-xl object-cover border border-zinc-200 shrink-0"
                />
                <div>
                  <h4 className="text-xs font-bold text-zinc-900 leading-tight">
                    {item.name}
                  </h4>
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    {item.subCategory} • {formatINR(item.price)} (incl. {Math.round(item.vatRate * 100)}% GST)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Badge variant={item.isAvailable ? "emerald" : "outline"}>
                  {item.isAvailable ? "Available" : "Sold Out"}
                </Badge>
                <span className="text-xs text-zinc-400 font-mono hidden sm:inline">
                  {item.viewsCount} views
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
