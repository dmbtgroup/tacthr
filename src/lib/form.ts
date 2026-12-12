import { redirect } from "next/navigation";
import { msg, type MsgVars } from "@/lib/i18n/message";

/** A message for the person filling in a form, e.g. a number that is already used. */
export class FormError extends Error {
  constructor(readonly text: string) {
    super(text);
  }
}

export function failWith(key: string, vars?: MsgVars): never {
  throw new FormError(msg(key, vars));
}

/**
 * Runs a form's action. Sent from a popup (see PopupForm), its error comes back to the popup, which stays
 * open with what was typed; any other form goes to `path?error=…`. Typed as void so plain forms accept it.
 */
export async function runForm(form: FormData, path: string, act: () => Promise<unknown>): Promise<void> {
  try {
    await act();
  } catch (e) {
    if (!(e instanceof FormError)) throw e;
    if (form.get("_popup")) return { error: e.text } as unknown as void;
    redirect(`${path}?error=${encodeURIComponent(e.text)}`);
  }
}
