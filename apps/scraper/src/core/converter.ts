import { normalizeTerminology } from "@mnst/core";
import * as OpenCC from "opencc-js";

type ConvertFn = (text: string) => string;

let cachedConverter: ConvertFn | null = null;

function getConverter(): ConvertFn {
  if (!cachedConverter) {
    const rawConvert = OpenCC.Converter({ from: "cn", to: "tw" });
    cachedConverter = (input: string) => {
      if (!input) return input;
      return normalizeTerminology(rawConvert(input));
    };
  }
  return cachedConverter;
}

export function toTraditional(text: string): string {
  return getConverter()(text);
}

export function toTraditionalNullable(text: string | null | undefined): string | null {
  if (!text) return null;
  const converted = toTraditional(text).trim();
  return converted.length > 0 ? converted : null;
}

export function toTraditionalArray(items: readonly string[]): string[] {
  const convert = getConverter();
  return items.map((item) => convert(item).trim()).filter(Boolean);
}
