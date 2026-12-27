/** Small pieces that several pages share. */
import { NOT_SET } from "@money-memory/shared/legal";
import { html, raw, type Html } from "./html.js";
import { dirOf, plain, t, type Lang, type TextKey } from "./i18n.js";
import { derived, formatIls, type Pricing } from "./pricing.js";
import type { Settings } from "./settings.js";

export interface Context {
  lang: Lang;
  settings: Settings;
  pricing: Pricing;
  /** The published address of a file from public/, or null when there is no such file. */
  asset: (name: string) => string | null;
}

export const pageUrl = (lang: Lang, slug: string): string => `/${lang}/${slug === "" ? "" : `${slug}/`}`;

/** Numbers, amounts and addresses keep their left-to-right order inside any sentence. */
export const ltr = (value: string): Html => html`<bdi dir="ltr">${value}</bdi>`;
export const orNotSet = (value: string): string => (value === "" ? NOT_SET : value);
export const detail = (value: string): Html => html`<bdi>${orNotSet(value)}</bdi>`;
export const money = (agorot: number): Html => ltr(formatIls(agorot));

export function mail(address: string): Html {
  return address === "" ? ltr(NOT_SET) : html`<a class="mail" href="mailto:${address}">${ltr(address)}</a>`;
}

/** Every amount a text may ask for. */
export function moneyTokens(pricing: Pricing): Record<string, Html> {
  const { perMonthAgorot, savedAgorot, subscriptionYearAgorot } = derived(pricing);
  return {
    zero: money(0),
    proMonthly: money(pricing.monthlyAgorot),
    proYearly: money(pricing.yearlyAgorot),
    perMonth: money(perMonthAgorot),
    saving: money(savedAgorot),
    subMonth: money(pricing.subscriptionExampleAgorot),
    subYear: money(subscriptionYearAgorot),
  };
}

export const hasStore = (settings: Settings): boolean => settings.appStoreUrl !== "" || settings.playUrl !== "";

/** The store buttons when the app is out, and until then one plain line. */
export function stores({ lang, settings }: Context): Html {
  if (!hasStore(settings)) return html`<p class="soon">${t(lang, "common.soon")}</p>`;
  const link = (url: string, key: TextKey): Html | false => url !== "" && html`<a class="btn" href="${url}" rel="noopener">${t(lang, key)}</a>`;
  return html`<div class="stores" role="group" aria-label="${plain(lang, "common.getApp")}">${link(settings.appStoreUrl, "common.appStore")}${link(settings.playUrl, "common.play")}</div>`;
}

export type Screen = "home" | "bills" | "forecast" | "subs" | "plan" | "assistant";

export const PICTURE_WIDTH = 640;
export const PICTURE_HEIGHT = 1385;

/** A picture of the app in a phone frame. The dark picture follows the device. */
export function phone({ asset }: Context, screen: Screen, lang: Lang, alt: string, options: { eager?: boolean; kind?: string } = {}): Html | false {
  const light = asset(`img/${lang}-${screen}-light.webp`);
  const dark = asset(`img/${lang}-${screen}-dark.webp`);
  if (light === null || dark === null) return false;
  return html`<figure class="phone ${options.kind ?? ""}" dir="${dirOf(lang)}"><picture><source media="(prefers-color-scheme: dark)" srcset="${dark}"><img src="${light}" alt="${alt}" width="${PICTURE_WIDTH}" height="${PICTURE_HEIGHT}" decoding="async"${raw(options.eager ? "" : ' loading="lazy"')}></picture></figure>`;
}

export type Question = "bank" | "when" | "cost" | "data" | "remind" | "left" | "ai" | "who" | "advice" | "delete";

/** One question that opens to its answer. The answer about stores and prices follows the settings. */
export function question(context: Context, id: Question, open = false): Html {
  const { lang, settings, pricing } = context;
  const answer: TextKey =
    id === "when"
      ? hasStore(settings) ? "faq.when.on" : "faq.when.off"
      : id === "cost"
        ? settings.sales ? "faq.cost.on" : "faq.cost.off"
        : `faq.${id}.a`;
  return html`<details class="question"${raw(open ? " open" : "")}><summary><h3>${t(lang, `faq.${id}.q`)}</h3></summary><div class="answer"><p>${t(lang, answer, moneyTokens(pricing))}</p>${
    id === "delete" && html`<p><a href="${pageUrl(lang, "delete-account")}">${t(lang, "faq.delete.link")}</a></p>`
  }</div></details>`;
}
