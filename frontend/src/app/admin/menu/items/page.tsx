"use client";

import React, { useState } from "react";
import {
  Coffee,
  Plus,
  Search,
  Filter,
  Edit2,
  Copy,
  Trash2,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Flame,
  Check,
  Eye,
} from "lucide-react";
import { useHospitalia } from "@/context/HospitaliaContext";
import { MenuItem, UKAllergen, DietaryTag } from "@/types";
import { UK_ALLERGENS, ALLERGEN_MAP } from "@/data/allergens";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { formatCurrency, formatGBP } from "@/lib/utils";

const DIETARY_OPTIONS: { id: DietaryTag; label: string; badgeVariant: "emerald" | "amber" | "purple" | "default" | "success" }[] = [
  { id: "vegetarian", label: "Vegetarian", badgeVariant: "emerald" },
  { id: "vegan", label: "Vegan", badgeVariant: "success" },
  { id: "gluten_free", label: "Gluten-Free", badgeVariant: "amber" },
  { id: "bestseller", label: "Bestseller", badgeVariant: "purple" },
  { id: "chef_recommendation", label: "Chef's Pick", badgeVariant: "amber" },
  { id: "spicy", label: "Spicy", badgeVariant: "default" },
  { id: "dairy_free", label: "Dairy-Free", badgeVariant: "emerald" },
];

export default function MenuItemsPage() {
  const {
    activeVenue,
    activeVenueMenuItems,
    activeVenueCategories,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    duplicateMenuItem,
  } = useHospitalia();

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [availabilityFilter, setAvailabilityFilter] = useState("all");
  const [dietaryFilter, setDietaryFilter] = useState<string>("all");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);

  // Form state
  const [formData, setFormData] = useState<{
    name: string;
    description: string;
    categoryId: string;
    subCategory: string;
    price: string;
    vatRate: string;
    image: string;
    portionSize: string;
    spiceLevel: number;
    dietaryTags: DietaryTag[];
    allergens: UKAllergen[];
    mayContainAllergens: UKAllergen[];
    isAvailable: boolean;
  }>({
    name: "",
    description: "",
    categoryId: activeVenueCategories[0]?.id || "cat-1",
    subCategory: "Breakfast",
    price: "8.50",
    vatRate: "0.20",
    image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80",
    portionSize: "Standard Portion",
    spiceLevel: 0,
    dietaryTags: ["vegetarian"],
    allergens: [],
    mayContainAllergens: [],
    isAvailable: true,
  });

  // Filter items
  const filteredItems = activeVenueMenuItems.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      categoryFilter === "all" || item.categoryId === categoryFilter;
    const matchesAvailability =
      availabilityFilter === "all" ||
      (availabilityFilter === "available" && item.isAvailable) ||
      (availabilityFilter === "soldout" && !item.isAvailable);
    const matchesDietary =
      dietaryFilter === "all" || item.dietaryTags.includes(dietaryFilter as DietaryTag);

    return matchesSearch && matchesCategory && matchesAvailability && matchesDietary;
  });

  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormData({
      name: "",
      description: "",
      categoryId: activeVenueCategories[0]?.id || "cat-1",
      subCategory: activeVenueCategories[0]?.subCategories[0] || "General",
      price: "6.50",
      vatRate: "0.20",
      image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80",
      portionSize: "Standard Portion",
      spiceLevel: 0,
      dietaryTags: ["vegetarian"],
      allergens: [],
      mayContainAllergens: [],
      isAvailable: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: MenuItem) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      description: item.description,
      categoryId: item.categoryId,
      subCategory: item.subCategory || "",
      price: item.price.toString(),
      vatRate: item.vatRate.toString(),
      image: item.image,
      portionSize: item.portionSize || "",
      spiceLevel: item.spiceLevel || 0,
      dietaryTags: item.dietaryTags,
      allergens: item.allergens,
      mayContainAllergens: item.mayContainAllergens || [],
      isAvailable: item.isAvailable,
    });
    setIsModalOpen(true);
  };

  const handleSave = () => {
    const priceNum = parseFloat(formData.price) || 0;
    const vatNum = parseFloat(formData.vatRate) || 0.2;

    if (editingItem) {
      updateMenuItem(editingItem.id, {
        name: formData.name,
        description: formData.description,
        categoryId: formData.categoryId,
        subCategory: formData.subCategory,
        price: priceNum,
        vatRate: vatNum,
        image: formData.image,
        portionSize: formData.portionSize,
        spiceLevel: formData.spiceLevel as any,
        dietaryTags: formData.dietaryTags,
        allergens: formData.allergens,
        mayContainAllergens: formData.mayContainAllergens,
        isAvailable: formData.isAvailable,
      });
    } else {
      addMenuItem({
        venueId: activeVenue.id,
        name: formData.name,
        description: formData.description,
        categoryId: formData.categoryId,
        subCategory: formData.subCategory,
        price: priceNum,
        vatRate: vatNum,
        image: formData.image,
        portionSize: formData.portionSize,
        spiceLevel: formData.spiceLevel as any,
        dietaryTags: formData.dietaryTags,
        allergens: formData.allergens,
        mayContainAllergens: formData.mayContainAllergens,
        isAvailable: formData.isAvailable,
      });
    }

    setIsModalOpen(false);
  };

  const toggleDietaryTag = (tag: DietaryTag) => {
    setFormData((prev) => ({
      ...prev,
      dietaryTags: prev.dietaryTags.includes(tag)
        ? prev.dietaryTags.filter((t) => t !== tag)
        : [...prev.dietaryTags, tag],
    }));
  };

  const toggleAllergen = (allergenId: UKAllergen) => {
    setFormData((prev) => {
      const contains = prev.allergens.includes(allergenId);
      return {
        ...prev,
        allergens: contains
          ? prev.allergens.filter((a) => a !== allergenId)
          : [...prev.allergens, allergenId],
        // Remove from may contain if added to contains
        mayContainAllergens: prev.mayContainAllergens.filter((a) => a !== allergenId),
      };
    });
  };

  const toggleMayContain = (allergenId: UKAllergen) => {
    setFormData((prev) => {
      const mayContain = prev.mayContainAllergens.includes(allergenId);
      return {
        ...prev,
        mayContainAllergens: mayContain
          ? prev.mayContainAllergens.filter((a) => a !== allergenId)
          : [...prev.mayContainAllergens, allergenId],
        // Remove from contains if added to may contain
        allergens: prev.allergens.filter((a) => a !== allergenId),
      };
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              Menu Items & Recipe Registry
            </h1>
            <Badge variant="coffee">{activeVenue.name}</Badge>
          </div>
          <p className="text-sm text-zinc-500 mt-0.5">
            Manage dishes, prices ({activeVenue.currency || "₹"}), dietary markers, and UK Food Standards Agency allergen tags.
          </p>
        </div>

        <Button onClick={handleOpenAdd}>
          <Plus className="w-4 h-4 mr-1.5" />
          <span>Add New Menu Item</span>
        </Button>
      </div>

      {/* Advanced Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-zinc-200/80 shadow-card space-y-3">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search recipes, ingredients, allergens..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
            />
          </div>

          {/* Category Dropdown */}
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto text-xs">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl font-medium text-zinc-700"
            >
              <option value="all">All Categories</option>
              {activeVenueCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.group})
                </option>
              ))}
            </select>

            {/* Availability Filter */}
            <select
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value)}
              className="px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl font-medium text-zinc-700"
            >
              <option value="all">All Status</option>
              <option value="available">In Stock (Available)</option>
              <option value="soldout">Sold Out (Unavailable)</option>
            </select>

            {/* Dietary Filter */}
            <select
              value={dietaryFilter}
              onChange={(e) => setDietaryFilter(e.target.value)}
              className="px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl font-medium text-zinc-700"
            >
              <option value="all">All Dietary Tags</option>
              <option value="vegetarian">Vegetarian</option>
              <option value="vegan">Vegan</option>
              <option value="gluten_free">Gluten-Free</option>
              <option value="bestseller">Bestseller</option>
            </select>
          </div>
        </div>
      </div>

      {/* Advanced Data Table */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-zinc-50/80 border-b border-zinc-200 text-zinc-500 font-semibold">
              <tr>
                <th className="p-4">Item & Description</th>
                <th className="p-4">Category</th>
                <th className="p-4">Price (GBP)</th>
                <th className="p-4">Dietary</th>
                <th className="p-4">UK Allergens</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filteredItems.map((item) => {
                const category = activeVenueCategories.find(
                  (c) => c.id === item.categoryId
                );

                return (
                  <tr
                    key={item.id}
                    className="hover:bg-zinc-50/60 transition-colors group"
                  >
                    {/* Item Name & Image */}
                    <td className="p-4">
                      <div className="flex items-center gap-3 min-w-[240px]">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-12 h-12 rounded-xl object-cover border border-zinc-200 shrink-0"
                        />
                        <div>
                          <p className="font-bold text-zinc-900 line-clamp-1">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-zinc-400 line-clamp-1 mt-0.5">
                            {item.description}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="p-4 text-zinc-600 whitespace-nowrap">
                      <span className="font-semibold block text-zinc-800">
                        {category?.name || "General"}
                      </span>
                      <span className="text-[10px] text-zinc-400">
                        {item.subCategory || "Regular"}
                      </span>
                    </td>

                    {/* Price & VAT */}
                    <td className="p-4 whitespace-nowrap">
                      <span className="font-bold text-zinc-900 text-sm block">
                        {formatCurrency(item.price, activeVenue.currency || "₹")}
                      </span>
                      <span className="text-[10px] text-zinc-400">
                        tax & service ({formatCurrency(item.price * item.vatRate, activeVenue.currency || "₹")})
                      </span>
                    </td>

                    {/* Dietary Badges */}
                    <td className="p-4">
                      <div className="flex flex-wrap gap-1 max-w-[160px]">
                        {item.dietaryTags.map((tag) => (
                          <span
                            key={tag}
                            className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/80"
                          >
                            {tag.replace("_", "-")}
                          </span>
                        ))}
                      </div>
                    </td>

                    {/* Allergens Count & Codes */}
                    <td className="p-4 whitespace-nowrap">
                      {item.allergens.length > 0 ? (
                        <div className="flex flex-wrap gap-1 max-w-[140px]">
                          {item.allergens.map((alg) => {
                            const def = ALLERGEN_MAP[alg];
                            return (
                              <span
                                key={alg}
                                className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-rose-50 text-rose-700 border border-rose-200"
                                title={def?.name}
                              >
                                {def?.code || alg}
                              </span>
                            );
                          })}
                        </div>
                      ) : (
                        <span className="text-[11px] text-emerald-700 font-medium">
                          No major allergens
                        </span>
                      )}
                    </td>

                    {/* Availability Status */}
                    <td className="p-4 whitespace-nowrap">
                      <button
                        onClick={() =>
                          updateMenuItem(item.id, {
                            isAvailable: !item.isAvailable,
                          })
                        }
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition-all ${
                          item.isAvailable
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : "bg-zinc-100 text-zinc-500 border border-zinc-200"
                        }`}
                      >
                        {item.isAvailable ? (
                          <>
                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                            <span>In Stock</span>
                          </>
                        ) : (
                          <>
                            <div className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
                            <span>86&apos;d (Sold Out)</span>
                          </>
                        )}
                      </button>
                    </td>

                    {/* Actions */}
                    <td className="p-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleOpenEdit(item)}
                          className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition-colors"
                          title="Edit recipe"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => duplicateMenuItem(item.id)}
                          className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition-colors"
                          title="Duplicate item"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteMenuItem(item.id)}
                          className="p-1.5 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Delete item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Recipe Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem ? "Edit Menu Recipe" : "Add New Menu Recipe"}
        description="Configure recipe ingredients, pricing, VAT rates, and UK Food Standards Agency allergens."
        maxWidth="2xl"
      >
        <div className="space-y-4 text-xs max-h-[75vh] overflow-y-auto pr-1">
          {/* General Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-zinc-700 block mb-1">
                Dish / Drink Name *
              </label>
              <input
                type="text"
                placeholder="e.g. Avocado & Heritage Tomato Sourdough"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
              />
            </div>

            <div>
              <label className="font-semibold text-zinc-700 block mb-1">
                Category
              </label>
              <select
                value={formData.categoryId}
                onChange={(e) => {
                  const cat = activeVenueCategories.find(
                    (c) => c.id === e.target.value
                  );
                  setFormData({
                    ...formData,
                    categoryId: e.target.value,
                    subCategory: cat?.subCategories[0] || "General",
                  });
                }}
                className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
              >
                {activeVenueCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.group})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="font-semibold text-zinc-700 block mb-1">
                Price in GBP (£) *
              </label>
              <input
                type="number"
                step="0.10"
                min="0"
                value={formData.price}
                onChange={(e) =>
                  setFormData({ ...formData, price: e.target.value })
                }
                className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl font-bold"
              />
            </div>

            <div>
              <label className="font-semibold text-zinc-700 block mb-1">
                UK VAT Rate
              </label>
              <select
                value={formData.vatRate}
                onChange={(e) =>
                  setFormData({ ...formData, vatRate: e.target.value })
                }
                className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
              >
                <option value="0.20">20% Standard UK Hospitality VAT</option>
                <option value="0.05">5% Concession Rate</option>
                <option value="0.00">0% Zero-Rated Cold Food</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-zinc-700 block mb-1">
                Portion Size
              </label>
              <input
                type="text"
                placeholder="e.g. 6 oz or Single Plate"
                value={formData.portionSize}
                onChange={(e) =>
                  setFormData({ ...formData, portionSize: e.target.value })
                }
                className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-zinc-700 block mb-1">
              Description & Guest Notes
            </label>
            <textarea
              rows={2}
              placeholder="Detailed culinary breakdown of ingredients and preparation method..."
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
            />
          </div>

          <div>
            <label className="font-semibold text-zinc-700 block mb-1">
              High Resolution Image URL
            </label>
            <input
              type="text"
              value={formData.image}
              onChange={(e) =>
                setFormData({ ...formData, image: e.target.value })
              }
              className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl font-mono text-[11px]"
            />
          </div>

          {/* Dietary Tags Selector */}
          <div>
            <label className="font-semibold text-zinc-700 block mb-1.5">
              Dietary Badges & Highlights
            </label>
            <div className="flex flex-wrap gap-1.5">
              {DIETARY_OPTIONS.map((opt) => {
                const isSelected = formData.dietaryTags.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleDietaryTag(opt.id)}
                    className={`px-2.5 py-1 rounded-xl text-xs font-semibold border transition-all ${
                      isSelected
                        ? "bg-[#064E3B] text-white border-[#064E3B] shadow-sm"
                        : "bg-zinc-50 text-zinc-600 border-zinc-200 hover:bg-zinc-100"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* UK 14 Allergens Matrix Checklist */}
          <div className="p-3 bg-zinc-50 rounded-2xl border border-zinc-200/80 space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-bold text-zinc-900 block">
                  UK Food Standards Agency — 14 Regulated Allergens
                </span>
                <span className="text-[10px] text-zinc-500">
                  Select allergens present as recipe ingredients or potential cross-contamination.
                </span>
              </div>
              <Badge variant="emerald">Natasha&apos;s Law Compliant</Badge>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {UK_ALLERGENS.map((alg) => {
                const contains = formData.allergens.includes(alg.id as UKAllergen);
                const mayContain = formData.mayContainAllergens.includes(
                  alg.id as UKAllergen
                );

                return (
                  <div
                    key={alg.id}
                    className={`p-2 rounded-xl border transition-all flex flex-col justify-between ${
                      contains
                        ? "bg-rose-50 border-rose-300 text-rose-900"
                        : mayContain
                        ? "bg-amber-50 border-amber-300 text-amber-900"
                        : "bg-white border-zinc-200 text-zinc-700"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[11px] line-clamp-1">
                        {alg.name}
                      </span>
                      <span className="font-mono text-[9px] px-1 bg-black/5 rounded">
                        {alg.code}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 mt-2 pt-1 border-t border-black/5 text-[10px]">
                      <button
                        type="button"
                        onClick={() => toggleAllergen(alg.id as UKAllergen)}
                        className={`px-1.5 py-0.5 rounded font-semibold ${
                          contains ? "bg-rose-600 text-white" : "text-zinc-500 hover:text-zinc-900"
                        }`}
                      >
                        Contains
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleMayContain(alg.id as UKAllergen)}
                        className={`px-1.5 py-0.5 rounded font-semibold ${
                          mayContain ? "bg-amber-600 text-white" : "text-zinc-500 hover:text-zinc-900"
                        }`}
                      >
                        Traces
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Availability Toggle */}
          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="itemAvailable"
              checked={formData.isAvailable}
              onChange={(e) =>
                setFormData({ ...formData, isAvailable: e.target.checked })
              }
              className="rounded text-[#064E3B] focus:ring-[#064E3B]"
            />
            <label htmlFor="itemAvailable" className="text-zinc-700 font-semibold">
              Currently Available for Guest Ordering (uncheck to 86 / mark Sold Out)
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-zinc-100">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!formData.name.trim()}
              onClick={handleSave}
            >
              Save Recipe & Sync
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
