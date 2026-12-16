"use client";

import { X } from "lucide-react";
import type { Category } from "@/types/category";
import { categoryPath } from "@/types/category";
import { CategorySelect } from "./category-select";

const MAX_CATEGORIES = 10;

/** The categories of a product: add as many as fit, the first is the main one */
export function CategoriesSelect({ value, onChange }: { value: Category[]; onChange: (categories: Category[]) => void }) {
  const add = (category: Category | null) => {
    if (category && !value.some((item) => item.id === category.id)) onChange([...value, category]);
  };

  return (
    <div className="space-y-2">
      {value.length < MAX_CATEGORIES && (
        <CategorySelect
          label="Categories"
          isRequired
          value={null}
          onChange={add}
          placeholder={value.length ? "Add another category" : undefined}
          chosenIds={value.map((item) => item.id)}
        />
      )}
      {value.length > 0 && (
        <ul aria-label="Chosen categories" className="flex flex-wrap gap-2">
          {value.map((category, index) => (
            <li key={category.id} className="inline-flex max-w-full items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 pl-3 text-sm text-gray-900">
              <span className="min-w-0 break-words py-1.5">{categoryPath(category)}</span>
              {index === 0 ? (
                value.length > 1 && <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">Main</span>
              ) : (
                <button
                  type="button"
                  onClick={() => onChange([category, ...value.filter((item) => item.id !== category.id)])}
                  className="min-h-9 px-1 text-xs font-medium text-gray-500 underline hover:text-brand-700"
                >
                  Make main
                </button>
              )}
              <button
                type="button"
                onClick={() => onChange(value.filter((item) => item.id !== category.id))}
                aria-label={`Remove ${category.name}`}
                className="flex size-9 shrink-0 items-center justify-center text-gray-400 hover:text-red-700"
              >
                <X className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
