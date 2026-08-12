"use client";

import { Plus, Trash2 } from "lucide-react";
import type { ProductColor } from "@/types";

interface ColorEditorProps {
  value: ProductColor[];
  onChange: (colors: ProductColor[]) => void;
}

export default function ColorEditor({ value, onChange }: ColorEditorProps) {
  const add = () => {
    onChange([...value, { name: "", hex: "#000000" }]);
  };

  const remove = (idx: number) => {
    onChange(value.filter((_, i) => i !== idx));
  };

  const update = (idx: number, field: "name" | "hex", val: string) => {
    const next = [...value];
    next[idx] = { ...next[idx], [field]: val };
    onChange(next);
  };

  return (
    <div>
      <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
        Available Colors
      </label>
      <p className="mb-3 text-xs text-muted-foreground">
        Clients will pick one of these swatches when ordering a made-to-order piece.
      </p>

      {value.length === 0 && (
        <p className="text-xs text-muted-foreground">No colors added yet.</p>
      )}

      <div className="space-y-2">
        {value.map((color, i) => (
          <div key={i} className="flex gap-2">
            <input
              type="color"
              value={color.hex}
              onChange={(e) => update(i, "hex", e.target.value)}
              className="h-10 w-12 shrink-0 cursor-pointer rounded-md border border-border bg-background p-1"
              title="Pick color"
            />
            <input
              type="text"
              value={color.name}
              onChange={(e) => update(i, "name", e.target.value)}
              placeholder="Name (e.g. Rose Pink)"
              className="w-1/3 rounded-md border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:border-dusty-rose focus:outline-none focus:ring-1 focus:ring-dusty-rose"
            />
            <input
              type="text"
              value={color.hex}
              onChange={(e) => update(i, "hex", e.target.value)}
              placeholder="#FFC0CB"
              className="flex-1 rounded-md border border-border bg-background px-3 py-2 font-mono text-sm placeholder:text-muted-foreground focus:border-dusty-rose focus:outline-none focus:ring-1 focus:ring-dusty-rose"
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
        Add Color
      </button>
    </div>
  );
}
