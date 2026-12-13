import { describe, expect, it } from "vitest";
import en from "./en.json";
import ptBR from "./pt-BR.json";

const others = { en } as const;

function flattenEntries(value: unknown, prefix = ""): [string, unknown][] {
  if (value === null || typeof value !== "object") return [[prefix, value]];
  return Object.entries(value as Record<string, unknown>).flatMap(
    ([key, child]) => flattenEntries(child, prefix ? `${prefix}.${key}` : key),
  );
}

const keysOf = (messages: unknown) =>
  flattenEntries(messages)
    .map(([path]) => path)
    .sort();

describe("mensagens de interface", () => {
  const base = keysOf(ptBR);

  it.each(Object.entries(others))(
    "%s tem exatamente as mesmas chaves que pt-BR",
    (_locale, messages) => {
      expect(keysOf(messages)).toEqual(base);
    },
  );

  it("nenhuma mensagem está vazia", () => {
    for (const [locale, messages] of Object.entries({
      "pt-BR": ptBR,
      ...others,
    })) {
      for (const [path, leaf] of flattenEntries(messages)) {
        expect(
          typeof leaf === "string" && leaf.trim().length > 0,
          `${locale}:${path}`,
        ).toBe(true);
      }
    }
  });
});
