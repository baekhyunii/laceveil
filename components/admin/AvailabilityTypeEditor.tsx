"use client";

import { cn } from "@/lib/utils";
import type { AvailabilityType } from "@/types";

interface AvailabilityTypeEditorProps {
  availabilityType: AvailabilityType;
  onTypeChange: (type: AvailabilityType) => void;
  stock: number;
  onStockChange: (val: number) => void;
  productionTimeDays: number;
  onProductionTimeChange: (val: number) => void;
  preOrderBatchDate: string;
  onBatchDateChange: (val: string) => void;
  preOrderSlotsTotal: number;
  onSlotsTotalChange: (val: number) => void;
  preOrderSlotsFilled: number;
  onSlotsFilledChange: (val: number) => void;
}

const TYPES: { value: AvailabilityType; label: string; desc: string }[] = [
  {
    value: "in_stock",
    label: "In Stock",
    desc: "Item is ready to ship immediately",
  },
  {
    value: "made_to_order",
    label: "Made to Order",
    desc: "Created after the order is placed",
  },
  {
    value: "pre_order",
    label: "Pre-order",
    desc: "Reserve a spot in an upcoming batch",
  },
];

export default function AvailabilityTypeEditor({
  availabilityType,
  onTypeChange,
  stock,
  onStockChange,
  productionTimeDays,
  onProductionTimeChange,
  preOrderBatchDate,
  onBatchDateChange,
  preOrderSlotsTotal,
  onSlotsTotalChange,
  preOrderSlotsFilled,
  onSlotsFilledChange,
}: AvailabilityTypeEditorProps) {
  return (
    <div>
      <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
        Availability Type
      </label>

      {/* Toggle buttons */}
      <div className="flex gap-2">
        {TYPES.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => onTypeChange(t.value)}
            className={cn(
              "rounded-full border px-4 py-2 text-sm font-medium transition-colors",
              availabilityType === t.value
                ? "border-dusty-rose bg-dusty-rose/10 text-dusty-rose-dark"
                : "border-border text-muted-foreground hover:text-foreground"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Active type description + fields */}
      {TYPES.filter((t) => t.value === availabilityType).map((t) => (
        <div key={t.value} className="mt-4 rounded-lg border border-border bg-muted/30 p-4">
          <p className="mb-4 text-xs text-muted-foreground">{t.desc}</p>

          {availabilityType === "in_stock" && (
            <div>
              <label className="mb-1 block text-sm font-medium">Stock Count</label>
              <input
                type="number"
                min={0}
                value={stock}
                onChange={(e) => onStockChange(Math.max(0, parseInt(e.target.value) || 0))}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:border-dusty-rose focus:outline-none focus:ring-1 focus:ring-dusty-rose"
              />
            </div>
          )}

          {availabilityType === "made_to_order" && (
            <div>
              <label className="mb-1 block text-sm font-medium">
                Production Time (days)
              </label>
              <input
                type="number"
                min={1}
                value={productionTimeDays}
                onChange={(e) =>
                  onProductionTimeChange(Math.max(1, parseInt(e.target.value) || 1))
                }
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:border-dusty-rose focus:outline-none focus:ring-1 focus:ring-dusty-rose"
              />
            </div>
          )}

          {availabilityType === "pre_order" && (
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-sm font-medium">Batch Date</label>
                <input
                  type="date"
                  value={preOrderBatchDate}
                  onChange={(e) => onBatchDateChange(e.target.value)}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:border-dusty-rose focus:outline-none focus:ring-1 focus:ring-dusty-rose"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Total Slots</label>
                <input
                  type="number"
                  min={1}
                  value={preOrderSlotsTotal}
                  onChange={(e) =>
                    onSlotsTotalChange(Math.max(1, parseInt(e.target.value) || 1))
                  }
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:border-dusty-rose focus:outline-none focus:ring-1 focus:ring-dusty-rose"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Filled Slots</label>
                <input
                  type="number"
                  min={0}
                  value={preOrderSlotsFilled}
                  onChange={(e) =>
                    onSlotsFilledChange(Math.max(0, parseInt(e.target.value) || 0))
                  }
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:border-dusty-rose focus:outline-none focus:ring-1 focus:ring-dusty-rose"
                />
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
