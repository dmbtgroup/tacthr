import { dateInputValue } from "@/lib/dates";

/** A date box: the browser's date picker. */
export function DateField({ name, value, required }: { name: string; value?: Date | null; required?: boolean }) {
  return <input className="input" type="date" name={name} defaultValue={dateInputValue(value)} required={required} />;
}
