import { Check } from "lucide-react";
import { VENDOR_PROFESSION_LIST } from "../../constants/eventSaarthi";

export default function VendorCategoryPicker({
  selectedCategories,
  onToggle,
  hint = "Select one or more",
}) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="block text-xs font-semibold text-stone-700">Vendor Category</span>
        {hint ? <span className="text-[11px] text-stone-400">{hint}</span> : null}
      </div>
      <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {VENDOR_PROFESSION_LIST.map((prof) => {
          const selected = selectedCategories.includes(prof.key);
          return (
            <button
              key={prof.key}
              type="button"
              onClick={() => onToggle(prof.key)}
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition ${
                selected
                  ? "border-[#ad6d6d] bg-[#FAF0F0] text-[#8d5252]"
                  : "border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:text-stone-900"
              }`}
            >
              {selected ? <Check className="h-3 w-3 shrink-0" strokeWidth={2.5} /> : null}
              <span className="truncate">{prof.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
