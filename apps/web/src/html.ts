/** A tiny HTML template: every value is escaped. Markup passes through only as `Html`. */
import { escapeHtml } from "@money-memory/shared/legal";

export class Html {
  constructor(readonly value: string) {}
  toString(): string {
    return this.value;
  }
}

export type Value = string | number | Html | false | null | undefined | readonly Value[];

/** The one way to add markup that did not come from `html`. */
export function raw(markup: string): Html {
  return new Html(markup);
}

function print(value: Value): string {
  if (value instanceof Html) return value.value;
  if (typeof value === "string") return escapeHtml(value);
  if (typeof value === "number") return String(value);
  if (value === false || value === null || value === undefined) return "";
  return value.map(print).join("");
}

export function html(strings: TemplateStringsArray, ...values: Value[]): Html {
  let out = strings[0] ?? "";
  values.forEach((value, i) => {
    out += print(value) + (strings[i + 1] ?? "");
  });
  return new Html(out);
}
