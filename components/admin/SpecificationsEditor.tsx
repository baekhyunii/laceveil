"use client";

import { Plus, Trash2 } from "lucide-react";
import type { ProductSpecification } from "@/types";

interface SpecificationsEditorProps {
  value: ProductSpecification[];
  onChange: (specs: ProductSpecification[]) => void;
}

export default function SpecificationsEditor({
  value,
  onChange,
}: SpecificationsEditorProps) {
  const add = () => {
    onChange([...value, { label: "", value: "" }]);
  };

  const remove = (idx: number) => {
    onChange(value.filter((_, i) => i !== idx));
  };

  const update = (idx: number, field: "label" | "value", val: string) => {
    const next = [...value];
    next[idx] = { ...next[idx], [field]: val };
    onChange(next);
  };

  return (
    <div>
      <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
        Specifications
      </label>

      {value.length === 0 && (
        <p className="text-xs text-muted-foreground">No specifications added yet.</p>
      )}

      <div className="space-y-2">
        {value.map((spec, i) => (
          <div key={i} className="flex gap-2">
            <input
              type="text"
              value={spec.label}
              onChange={(e) => update(i, "label", e.target.value)}
              placeholder="Label (e.g. Material)"
              className="w-1/3 rounded-md border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:border-dusty-rose focus:outline-none focus:ring-1 focus:ring-dusty-rose"
            />
            <input
              type="text"
              value={spec.value}
              onChange={(e) => update(i, "value", e.target.value)}
              placeholder="Value (e.g. 100% cotton)"
              className="flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:border-dusty-rose focus:outline-none focus:ring-1 focus:ring-dusty-rose"
            />
            <button
              type="button"
              onClick={() => remove(i)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={add}
        className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-dusty-rose-dark hover:underline"
      >
        <Plus size={14} />
        Add Specification
      </button>
    </div>
  );
}
