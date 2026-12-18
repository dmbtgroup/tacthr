"use client";

import { useId, useMemo, useRef, useState } from "react";
import { fold } from "@/lib/search";

type Option = { value: string; label: string };

/**
 * A list to choose from by typing: what is typed shows in the box, and every choice containing all the
 * typed words, anywhere (a surname, the second word of a department), is offered below it.
 */
export function SearchSelect({
  name,
  options,
  defaultValue = "",
  required,
  emptyLabel = "—",
  id,
}: {
  name: string;
  options: Option[];
  defaultValue?: string;
  required?: boolean;
  /** The label of the "none" choice; with `required` there is none. */
  emptyLabel?: string;
  id?: string;
}) {
  const choices = useMemo(() => (required ? options : [{ value: "", label: emptyLabel }, ...options]), [options, required, emptyLabel]);
  const labelOf = (v: string) => (v ? (choices.find((o) => o.value === v)?.label ?? "") : "");
  const [value, setValue] = useState(defaultValue);
  const [text, setText] = useState(labelOf(defaultValue));
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState(false);
  const [active, setActive] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const listId = useId();

  const words = fold(typed ? text : "").split(" ").filter(Boolean);
  const shown = choices.filter((o) => !words.length || words.every((w) => fold(o.label).includes(w)));

  const choose = (o: Option) => {
    setValue(o.value);
    setText(o.value ? o.label : "");
    setTyped(false);
    setOpen(false);
  };
  const move = (i: number) => {
    setActive(i);
    list.current?.children[i]?.scrollIntoView({ block: "nearest" });
  };

  return (
    <div className="relative">
      <input type="hidden" name={name} value={value} />
      <input
        id={id}
        className="input pe-8"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        autoComplete="off"
        required={required}
        value={text}
        placeholder={required ? "" : emptyLabel}
        onFocus={(e) => {
          e.currentTarget.select();
          setOpen(true);
          setActive(Math.max(0, shown.findIndex((o) => o.value === value)));
        }}
        onChange={(e) => {
          setText(e.currentTarget.value);
          setTyped(true);
          setOpen(true);
          setActive(0);
        }}
        onBlur={() => {
          // Leaving the box keeps the last choice; a box emptied by hand means none.
          if (!text.trim() && !required) choose({ value: "", label: "" });
          else setText(labelOf(value));
          setTyped(false);
          setOpen(false);
        }}
        onKeyDown={(e) => {
          switch (e.key) {
            case "ArrowDown":
              e.preventDefault();
              if (!open) setOpen(true);
              else move(Math.min(active + 1, shown.length - 1));
              break;
            case "ArrowUp":
              e.preventDefault();
              move(Math.max(active - 1, 0));
              break;
            case "Enter":
              if (!open) break;
              e.preventDefault();
              if (shown[active]) choose(shown[active]);
              break;
            case "Escape":
              if (!open) break;
              e.preventDefault();
              e.stopPropagation();
              setText(labelOf(value));
              setTyped(false);
              setOpen(false);
          }
        }}
      />
      <svg className="pointer-events-none absolute end-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="m6 9 6 6 6-6" />
      </svg>
      {open && (
        <ul ref={list} id={listId} role="listbox" className="absolute z-30 mt-1 max-h-60 w-full overflow-auto rounded-md border border-slate-200 bg-white py-1 text-sm shadow-lg">
          {shown.map((o, i) => (
            <li
              key={o.value}
              role="option"
              aria-selected={o.value === value}
              className={`cursor-pointer px-3 py-1.5 text-start ${i === active ? "bg-brand-50 text-brand-700" : ""} ${o.value === value ? "font-semibold" : ""} ${o.value ? "" : "text-slate-500"}`}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(o);
              }}
              onMouseEnter={() => setActive(i)}
            >
              {o.label}
            </li>
          ))}
          {shown.length === 0 && <li className="px-3 py-1.5 text-slate-400">—</li>}
        </ul>
      )}
    </div>
  );
}
