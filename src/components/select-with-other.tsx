"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

const fieldInputClass =
  "h-11 rounded-lg border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#064E3B] focus:ring-[#064E3B]/15";
const fieldLabelClass = "block text-sm font-medium text-slate-800 mb-1.5";

const OTHER_SENTINEL = "__OTHER__";

export function SelectWithOther({
  label,
  placeholder,
  customPlaceholder,
  options,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  placeholder: string;
  customPlaceholder?: string;
  options: string[];
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
}) {
  const isKnown = !value || options.includes(value);
  const [otherMode, setOtherMode] = useState(!isKnown);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  const effectiveOther = otherMode || (!isKnown && Boolean(value));
  const useSearchable = options.length > 50;

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const filteredOptions = useMemo(() => {
    if (!useSearchable) return options;
    const q = query.trim().toLowerCase();
    if (!q) return options.slice(0, 80);
    const matches: string[] = [];
    for (let i = 0; i < options.length; i++) {
      if (options[i].toLowerCase().includes(q)) {
        matches.push(options[i]);
        if (matches.length >= 100) break;
      }
    }
    return matches;
  }, [options, query, useSearchable]);

  if (useSearchable) {
    return (
      <div ref={containerRef} className="relative space-y-2">
        <div>
          <label className={fieldLabelClass}>{label}</label>
          <button
            type="button"
            disabled={disabled}
            onClick={() => setOpen(!open)}
            className="flex h-11 w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-left hover:border-slate-300 disabled:bg-slate-50 cursor-pointer"
          >
            <span
              className={`truncate ${
                value || effectiveOther ? "text-slate-900" : "text-slate-400"
              }`}
            >
              {effectiveOther
                ? value || "Other (Custom)"
                : value || placeholder}
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
          </button>
        </div>

        {open && !disabled && (
          <div className="absolute left-0 right-0 z-30 mt-1 rounded-xl border border-slate-200 bg-white p-2.5 shadow-lg space-y-2">
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
              <Input
                className="pl-9 h-9 text-sm"
                placeholder={`Search from ${options.length.toLocaleString()} options (name, place, district)...`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoFocus
              />
            </div>

            <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
              {filteredOptions.map((opt) => {
                const selected = value === opt && !effectiveOther;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setOtherMode(false);
                      onChange(opt);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 text-left text-sm rounded hover:bg-emerald-50/70 cursor-pointer ${
                      selected ? "bg-emerald-50 font-medium text-[#064E3B]" : "text-slate-800"
                    }`}
                  >
                    <span className="truncate">{opt}</span>
                    {selected && (
                      <Check className="h-4 w-4 shrink-0 text-[#064E3B]" />
                    )}
                  </button>
                );
              })}

              {filteredOptions.length === 0 && (
                <p className="py-3 text-center text-xs text-slate-500">
                  No matching result. Select &quot;Other (Enter custom)&quot; below.
                </p>
              )}
            </div>

            <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">
                {query.trim()
                  ? `Showing ${filteredOptions.length} match${
                      filteredOptions.length === 1 ? "" : "es"
                    }`
                  : `Showing first 80 of ${options.length.toLocaleString()}`}
              </span>
              <button
                type="button"
                onClick={() => {
                  setOtherMode(true);
                  onChange(query.trim());
                  setOpen(false);
                }}
                className="text-xs font-medium text-[#064E3B] hover:underline cursor-pointer"
              >
                Other (Enter custom)
              </button>
            </div>
          </div>
        )}

        {effectiveOther && !disabled && (
          <Input
            className={fieldInputClass}
            placeholder={
              customPlaceholder || `Enter custom ${label.toLowerCase()}`
            }
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
        )}
      </div>
    );
  }

  const selectValue = effectiveOther ? OTHER_SENTINEL : value;

  return (
    <div className="space-y-2">
      <div>
        <label className={fieldLabelClass}>{label}</label>
        <Select
          className={fieldInputClass}
          value={selectValue}
          disabled={disabled}
          onChange={(e) => {
            const val = e.target.value;
            if (val === OTHER_SENTINEL) {
              setOtherMode(true);
              onChange("");
            } else {
              setOtherMode(false);
              onChange(val);
            }
          }}
        >
          <option value="">{placeholder}</option>
          {options.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
          <option value={OTHER_SENTINEL}>Other (Enter custom)</option>
        </Select>
      </div>

      {effectiveOther && !disabled && (
        <Input
          className={fieldInputClass}
          placeholder={customPlaceholder || `Enter custom ${label.toLowerCase()}`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  );
}
