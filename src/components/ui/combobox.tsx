"use client";

import clsx from "clsx";
import { Check, ChevronDown, Loader2, Plus, Search, X } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { RequiredMark } from "./required-mark";

export interface ComboboxOption {
  value: string;
  label: string;
  /** Small grey text under the label */
  description?: string;
  /** Options with the same group are shown under one heading, in the order they come */
  group?: string;
  disabled?: boolean;
  /** Extra words the search also looks in (e.g. an account number) */
  keywords?: string;
}

interface BaseProps {
  label?: string;
  /** For screen readers when there is no visible label */
  ariaLabel?: string;
  isRequired?: boolean;
  placeholder?: string;
  searchPlaceholder?: string;
  options: ComboboxOption[];
  isLoading?: boolean;
  disabled?: boolean;
  error?: string;
  emptyText?: string;
  /** Show the search box. Default: when there are more than 6 options or something can be created */
  searchable?: boolean;
  /** Turns on "Create “…”": makes the item and gives back its value, which is then selected. Throw an Error to show its message. */
  onCreate?: (name: string) => Promise<string | null | undefined>;
  createLabel?: (name: string) => string;
  /** Show an × to empty it (single: when not required) */
  clearable?: boolean;
  className?: string;
}

interface SingleProps extends BaseProps {
  multiple?: false;
  value: string | null;
  onChange: (value: string | null) => void;
}

interface MultiProps extends BaseProps {
  multiple: true;
  value: string[];
  onChange: (value: string[]) => void;
  /** Shown on the button when nothing is chosen, e.g. "Every type" */
  allLabel?: string;
}

export type ComboboxProps = SingleProps | MultiProps;

const normalize = (text: string) => text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();

interface Position {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
}

/**
 * The project's dropdown: one or several choices, search, groups, keyboard, and an optional
 * "Create …" row. The list is `position: fixed`, so it works inside dialogs and scrolling boxes.
 */
export function Combobox(props: ComboboxProps) {
  const {
    label,
    ariaLabel,
    isRequired,
    placeholder = "Choose",
    searchPlaceholder = "Search…",
    options,
    isLoading,
    disabled,
    error,
    emptyText = "Nothing found",
    onCreate,
    createLabel = (name: string) => `Create “${name}”`,
    clearable,
    className,
  } = props;
  const isMulti = props.multiple === true;
  const selected = useMemo(() => (isMulti ? (props.value as string[]) : props.value ? [props.value as string] : []), [isMulti, props.value]);
  const buttonId = useId();
  const listId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [position, setPosition] = useState<Position | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const searchable = props.searchable ?? (options.length > 6 || Boolean(onCreate));

  const typed = query.trim().replace(/\s+/g, " ");
  const shown = useMemo(() => {
    const words = normalize(typed).split(" ").filter(Boolean);
    if (!words.length) return options;
    return options.filter((option) => {
      const text = normalize(`${option.label} ${option.description ?? ""} ${option.keywords ?? ""} ${option.group ?? ""}`);
      return words.every((word) => text.includes(word));
    });
  }, [options, typed]);
  const exists = options.some((option) => normalize(option.label) === normalize(typed));
  const canCreate = Boolean(onCreate) && typed.length >= 2 && !exists;
  const rowCount = shown.length + (canCreate ? 1 : 0);

  const close = useCallback((focusButton = true) => {
    setIsOpen(false);
    setPosition(null);
    setQuery("");
    setCreateError("");
    if (focusButton) triggerRef.current?.focus();
  }, []);

  const place = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const gap = 4;
    const below = window.innerHeight - rect.bottom - gap - 8;
    const above = rect.top - gap - 8;
    const width = Math.min(Math.max(rect.width, 240), window.innerWidth - 16);
    const left = Math.min(Math.max(rect.left, 8), window.innerWidth - width - 8);
    // Opens upwards only when there is clearly more room above
    if (below < 260 && above > below) setPosition({ bottom: window.innerHeight - rect.top + gap, left, width, maxHeight: Math.min(above, 360) });
    else setPosition({ top: rect.bottom + gap, left, width, maxHeight: Math.min(Math.max(below, 160), 360) });
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) return;
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [isOpen, place]);

  useEffect(() => {
    if (!isOpen) return;
    const closeOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!triggerRef.current?.contains(target) && !popoverRef.current?.contains(target)) close(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [isOpen, close]);

  // Focus the search once the list is on screen (it appears after it's placed)
  const isShown = isOpen && position !== null;
  useEffect(() => {
    if (isShown) (searchRef.current ?? listRef.current)?.focus();
  }, [isShown]);

  // Keep the active row in view
  useEffect(() => {
    if (isOpen) listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, isOpen]);

  const open = () => {
    if (disabled) return;
    const first = shown.findIndex((option) => selected.includes(option.value));
    setActive(Math.max(first, 0));
    setIsOpen(true);
  };

  const pick = (value: string) => {
    if (isMulti) {
      const current = props.value as string[];
      (props.onChange as (value: string[]) => void)(current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);
    } else {
      (props.onChange as (value: string | null) => void)(value);
      close();
    }
  };

  const create = async () => {
    if (!onCreate || isCreating) return;
    setIsCreating(true);
    setCreateError("");
    try {
      const value = await onCreate(typed);
      setQuery("");
      if (value) pick(value);
    } catch (problem) {
      setCreateError(problem instanceof Error ? problem.message : "Could not create it.");
    } finally {
      setIsCreating(false);
    }
  };

  const choose = (index: number) => {
    if (index < shown.length) {
      if (!shown[index].disabled) pick(shown[index].value);
    } else if (canCreate) create();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault(); // keeps a dialog around it open
      event.stopPropagation();
      close();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (rowCount) setActive((current) => (current + (event.key === "ArrowDown" ? 1 : -1) + rowCount) % rowCount);
    } else if (event.key === "Home" || event.key === "End") {
      if (!searchable) {
        event.preventDefault();
        setActive(event.key === "Home" ? 0 : rowCount - 1);
      }
    } else if (event.key === "Enter") {
      event.preventDefault(); // never submits the form around it
      if (rowCount) choose(Math.min(active, rowCount - 1));
    } else if (event.key === "Tab") {
      close(false);
    }
  };

  const labels = selected.map((value) => options.find((option) => option.value === value)?.label ?? "…");
  const canClear = clearable && selected.length > 0 && !disabled && (isMulti || !isRequired);
  const clear = () => (isMulti ? (props.onChange as (value: string[]) => void)([]) : (props.onChange as (value: string | null) => void)(null));

  let buttonText: React.ReactNode;
  if (isMulti) {
    if (!selected.length) buttonText = <span className="text-gray-500">{(props as MultiProps).allLabel ?? placeholder}</span>;
    else if (selected.length <= 2) buttonText = labels.join(", ");
    else buttonText = `${labels[0]} +${selected.length - 1}`;
  } else buttonText = selected.length ? labels[0] : <span className="text-gray-400">{isLoading ? "Loading…" : placeholder}</span>;

  return (
    <div className={clsx("min-w-0 space-y-1.5", className)}>
      {label && (
        <label htmlFor={buttonId} className="block text-sm font-medium text-gray-700">
          {label}
          {isRequired && <RequiredMark />}
        </label>
      )}
      <div className="relative">
        <button
          ref={triggerRef}
          id={buttonId}
          type="button"
          role="combobox"
          aria-label={label ? undefined : ariaLabel}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={isOpen ? listId : undefined}
          aria-invalid={Boolean(error)}
          disabled={disabled}
          onClick={() => (isOpen ? close() : open())}
          onKeyDown={(event) => {
            const isLetter = event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey && (isOpen || event.key !== " ");
            if (searchable && isLetter) {
              // Typing on the dropdown goes into its search, even before the search box has focus
              event.preventDefault();
              if (!isOpen) open();
              setQuery((current) => current + event.key);
              setActive(0);
            } else if (!isOpen && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
              event.preventDefault();
              open();
            }
          }}
          className={clsx(
            "flex h-11 w-full min-w-0 items-center gap-2 rounded-lg border bg-white pl-3 text-left text-sm text-gray-900 focus:ring-2 focus:outline-none disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-500 sm:h-10",
            canClear ? "pr-16" : "pr-9",
            error ? "border-red-400 focus:ring-red-200" : isOpen ? "border-brand-500 ring-2 ring-brand-100" : "border-gray-300 focus:border-brand-500 focus:ring-brand-100",
          )}
        >
          <span className="min-w-0 flex-1 truncate">{buttonText}</span>
          {isMulti && selected.length > 0 && <span className="shrink-0 rounded-full bg-brand-50 px-1.5 text-xs font-semibold text-brand-700">{selected.length}</span>}
        </button>
        {canClear && (
          <button
            type="button"
            aria-label={label ? `Clear ${label}` : "Clear"}
            onClick={clear}
            className="absolute inset-y-0 right-8 flex w-8 items-center justify-center text-gray-400 hover:text-gray-700"
          >
            <X className="size-4" aria-hidden />
          </button>
        )}
        {isLoading ? (
          <Loader2 className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-gray-400" aria-hidden />
        ) : (
          <ChevronDown
            className={clsx("pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-gray-400 transition-transform", isOpen && "rotate-180")}
            aria-hidden
          />
        )}
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}

      {isOpen && position && (
        <div
          ref={popoverRef}
          style={{ top: position.top, bottom: position.bottom, left: position.left, width: position.width, maxHeight: position.maxHeight }}
          className="fixed z-50 flex flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg"
          onKeyDown={onKeyDown}
        >
          {searchable && (
            <div className="relative border-b border-gray-100">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-gray-400" aria-hidden />
              <input
                ref={searchRef}
                role="searchbox"
                aria-controls={listId}
                aria-activedescendant={rowCount ? `${listId}-${Math.min(active, rowCount - 1)}` : undefined}
                value={query}
                maxLength={80}
                autoComplete="off"
                placeholder={onCreate ? `${searchPlaceholder} or type a new one` : searchPlaceholder}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActive(0);
                  setCreateError("");
                }}
                className="h-11 w-full bg-transparent pr-3 pl-9 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none"
              />
            </div>
          )}
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            tabIndex={searchable ? -1 : 0}
            aria-label={label ?? ariaLabel}
            aria-multiselectable={isMulti || undefined}
            aria-activedescendant={!searchable && rowCount ? `${listId}-${Math.min(active, rowCount - 1)}` : undefined}
            className="min-h-0 flex-1 overflow-y-auto py-1 focus:outline-none"
          >
            {isLoading && !options.length && (
              <li role="presentation" className="flex justify-center py-4">
                <Loader2 className="size-5 animate-spin text-brand-600" aria-label="Loading" />
              </li>
            )}
            {!isLoading && !shown.length && !canCreate && (
              <li role="presentation" className="px-3 py-3 text-sm text-gray-500">
                {emptyText}
              </li>
            )}
            {shown.map((option, index) => {
              const isSelected = selected.includes(option.value);
              // A heading where a new group starts
              const heading = option.group && option.group !== shown[index - 1]?.group ? option.group : null;
              return [
                heading && (
                  <li key={`group-${heading}`} role="presentation" className="px-3 pt-2.5 pb-1 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    {heading}
                  </li>
                ),
                <li
                  key={option.value}
                  id={`${listId}-${index}`}
                  data-index={index}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={option.disabled || undefined}
                  onMouseEnter={() => setActive(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(index)}
                  className={clsx(
                    "flex min-h-11 items-center gap-2.5 px-3 py-2 text-sm sm:min-h-9",
                    option.disabled ? "cursor-not-allowed text-gray-400" : "cursor-pointer text-gray-900",
                    active === index && !option.disabled && "bg-brand-50",
                  )}
                >
                  {isMulti && (
                    <span
                      aria-hidden
                      className={clsx(
                        "flex size-4 shrink-0 items-center justify-center rounded border",
                        isSelected ? "border-brand-600 bg-brand-600 text-white" : "border-gray-300 bg-white",
                      )}
                    >
                      {isSelected && <Check className="size-3" strokeWidth={3} />}
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{option.label}</span>
                    {option.description && <span className="block truncate text-xs text-gray-500">{option.description}</span>}
                  </span>
                  {!isMulti && isSelected && <Check className="size-4 shrink-0 text-brand-600" aria-hidden />}
                </li>,
              ];
            })}
            {canCreate && (
              <li
                id={`${listId}-${shown.length}`}
                data-index={shown.length}
                role="option"
                aria-selected={false}
                onMouseEnter={() => setActive(shown.length)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={create}
                className={clsx(
                  "flex min-h-11 cursor-pointer items-center gap-2 px-3 py-2 text-sm font-medium text-brand-700 sm:min-h-9",
                  shown.length > 0 && "border-t border-gray-100",
                  active === shown.length && "bg-brand-50",
                )}
              >
                {isCreating ? <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden /> : <Plus className="size-4 shrink-0" aria-hidden />}
                <span className="min-w-0 break-words">{createLabel(typed)}</span>
              </li>
            )}
          </ul>
          {createError && <p className="border-t border-red-100 bg-red-50 px-3 py-2 text-xs text-red-700">{createError}</p>}
          {isMulti && (
            <div className="flex items-center justify-between border-t border-gray-100 px-2 py-1.5">
              <button type="button" onClick={clear} disabled={!selected.length} className="min-h-9 rounded-md px-2 text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-40">
                Clear
              </button>
              <button type="button" onClick={() => close()} className="min-h-9 rounded-md bg-brand-600 px-3 text-sm font-medium text-white hover:bg-brand-700">
                Done
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
