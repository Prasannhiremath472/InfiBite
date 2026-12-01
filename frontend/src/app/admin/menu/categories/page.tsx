"use client";

import React, { useState } from "react";
import {
  Tags,
  Plus,
  Edit2,
  Trash2,
  MoveUp,
  MoveDown,
  Check,
  Eye,
  UtensilsCrossed,
} from "lucide-react";
import { useHospitalia } from "@/context/HospitaliaContext";
import { MenuCategory } from "@/types";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";

export default function MenuCategoriesPage() {
  const {
    activeVenue,
    activeVenueCategories,
    addCategory,
    updateCategory,
    deleteCategory,
    reorderCategories,
    activeVenueMenuItems,
  } = useHospitalia();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<MenuCategory | null>(null);

  const [formData, setFormData] = useState<{
    name: string;
    group: "HOT" | "FOOD" | "COLD";
    subCategories: string;
    description: string;
    isActive: boolean;
  }>({
    name: "",
    group: "HOT",
    subCategories: "Coffee - Short, Coffee - Long, Tea & Infusions",
    description: "",
    isActive: true,
  });

  const handleOpenAdd = () => {
    setEditingCat(null);
    setFormData({
      name: "",
      group: "HOT",
      subCategories: "Coffee - Short, Coffee - Long, Tea & Infusions",
      description: "",
      isActive: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (cat: MenuCategory) => {
    setEditingCat(cat);
    setFormData({
      name: cat.name,
      group: cat.group,
      subCategories: cat.subCategories.join(", "),
      description: cat.description,
      isActive: cat.isActive,
    });
    setIsModalOpen(true);
  };

  const handleSave = () => {
    const subCategoriesList = formData.subCategories
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingCat) {
      updateCategory(editingCat.id, {
        name: formData.name,
        group: formData.group,
        subCategories: subCategoriesList,
        description: formData.description,
        isActive: formData.isActive,
      });
    } else {
      addCategory({
        venueId: activeVenue.id,
        name: formData.name,
        slug: formData.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        group: formData.group,
        subCategories: subCategoriesList,
        description: formData.description,
        order: activeVenueCategories.length + 1,
        isActive: formData.isActive,
      });
    }

    setIsModalOpen(false);
  };

  const moveCategory = (index: number, direction: "up" | "down") => {
    const newCats = [...activeVenueCategories];
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newCats.length) return;

    const temp = newCats[index];
    newCats[index] = newCats[targetIndex];
    newCats[targetIndex] = temp;

    reorderCategories(newCats);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              Menu Categories & Sections
            </h1>
            <Badge variant="emerald">{activeVenue.name}</Badge>
          </div>
          <p className="text-sm text-zinc-500 mt-0.5">
            Organise menu architecture into HOT, FOOD, and COLD groupings with subcategory filter pills.
          </p>
        </div>

        <Button onClick={handleOpenAdd}>
          <Plus className="w-4 h-4 mr-1.5" />
          <span>Add Category</span>
        </Button>
      </div>

      {/* Categories Listing */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-card overflow-hidden">
        <div className="divide-y divide-zinc-100">
          {activeVenueCategories.map((cat, index) => {
            const itemCount = activeVenueMenuItems.filter(
              (i) => i.categoryId === cat.id
            ).length;

            return (
              <div
                key={cat.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-zinc-50/50 transition-colors"
              >
                <div className="flex items-start gap-4">
                  {/* Order controls */}
                  <div className="flex flex-col gap-1 items-center justify-center shrink-0">
                    <button
                      disabled={index === 0}
                      onClick={() => moveCategory(index, "up")}
                      className="p-1 rounded text-zinc-400 hover:text-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-zinc-200"
                      title="Move up"
                    >
                      <MoveUp className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-[10px] font-bold text-zinc-400 font-mono">
                      {index + 1}
                    </span>
                    <button
                      disabled={index === activeVenueCategories.length - 1}
                      onClick={() => moveCategory(index, "down")}
                      className="p-1 rounded text-zinc-400 hover:text-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-zinc-200"
                      title="Move down"
                    >
                      <MoveDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-zinc-900">
                        {cat.name}
                      </h3>
                      <Badge
                        variant={
                          cat.group === "HOT"
                            ? "amber"
                            : cat.group === "FOOD"
                            ? "emerald"
                            : "blue"
                        }
                      >
                        {cat.group}
                      </Badge>
                      <Badge variant={cat.isActive ? "success" : "outline"}>
                        {cat.isActive ? "Active" : "Disabled"}
                      </Badge>
                    </div>

                    <p className="text-xs text-zinc-500 mt-1 max-w-xl">
                      {cat.description || "No description provided."}
                    </p>

                    {/* Subcategories pills */}
                    <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                      <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mr-1">
                        Subcategories:
                      </span>
                      {cat.subCategories.map((sub, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-700 text-[10px] font-medium border border-zinc-200/60"
                        >
                          {sub}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Side Stats & Actions */}
                <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-100">
                  <div className="text-left sm:text-right mr-2">
                    <span className="text-xs font-bold text-zinc-800">
                      {itemCount}
                    </span>
                    <p className="text-[10px] text-zinc-400">items listed</p>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenEdit(cat)}
                    className="text-xs"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </Button>

                  <button
                    onClick={() => deleteCategory(cat.id)}
                    className="p-2 rounded-xl text-zinc-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Delete category"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add / Edit Category Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCat ? "Edit Menu Category" : "Add New Menu Category"}
        description="Categories appear as top-level navigation tabs on the guest QR menu."
        maxWidth="md"
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-zinc-700 block mb-1">
              Category Name *
            </label>
            <input
              type="text"
              placeholder="e.g. Speciality Coffee & Hot Drinks"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
            />
          </div>

          <div>
            <label className="font-semibold text-zinc-700 block mb-1">
              Primary Menu Group
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(["HOT", "FOOD", "COLD"] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setFormData({ ...formData, group: g })}
                  className={`py-2 rounded-xl font-bold transition-all border text-center ${
                    formData.group === g
                      ? "bg-[#064E3B] text-white border-[#064E3B] shadow-sm"
                      : "bg-zinc-50 text-zinc-600 border-zinc-200 hover:bg-zinc-100"
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="font-semibold text-zinc-700 block mb-1">
              Subcategory Pills (comma separated)
            </label>
            <input
              type="text"
              placeholder="e.g. Coffee - Short, Coffee - Long, Tea & Infusions"
              value={formData.subCategories}
              onChange={(e) =>
                setFormData({ ...formData, subCategories: e.target.value })
              }
              className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
            />
            <span className="text-[10px] text-zinc-400 mt-1 block">
              Guests tap these pills to filter dishes quickly inside this category.
            </span>
          </div>

          <div>
            <label className="font-semibold text-zinc-700 block mb-1">
              Description / Sourcing Notes
            </label>
            <textarea
              rows={3}
              placeholder="e.g. Single-origin beans roasted weekly in East London, pulled on our Synesso MVP."
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="catActive"
              checked={formData.isActive}
              onChange={(e) =>
                setFormData({ ...formData, isActive: e.target.checked })
              }
              className="rounded text-[#064E3B] focus:ring-[#064E3B]"
            />
            <label htmlFor="catActive" className="text-zinc-700 font-medium">
              Category is active and visible on guest QR menu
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
              Save Category
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
