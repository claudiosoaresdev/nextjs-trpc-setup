# Formulários: react-hook-form + zod + Field do shadcn

No estilo `base-nova` do shadcn **não existe** `Form`/`FormField` (o item `form` do registry vem vazio). Use `Field`, `FieldLabel`, `FieldError` e `FieldGroup` de `@/components/ui/field` com o `Controller` do react-hook-form.

## Schemas zod com chaves do next-intl

Schemas ficam em `src/lib/validation/<domínio>.ts`. As **mensagens são chaves do next-intl**, não texto: o componente de campo traduz, e um schema serve todos os idiomas. Toda chave `validation.*` usada precisa existir em todos os `src/messages/*.json` (o teste de paridade garante).

`src/lib/validation/auth.ts`:

```ts
import { z } from "zod";

// As mensagens são chaves do next-intl, traduzidas pelo componente de campo.
const email = z
  .string()
  .trim()
  .min(1, "validation.required")
  .pipe(z.email("validation.emailInvalid"));

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "validation.required"),
});

export const signUpSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "validation.nameMin")
    .max(60, "validation.nameMax"),
  email,
  password: z
    .string()
    .min(8, "validation.passwordMin")
    .regex(/\p{L}/u, "validation.passwordWeak")
    .regex(/\d/, "validation.passwordWeak"),
});

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
```

Os mesmos schemas validam o `input` das procedures do tRPC: uma regra só no cliente e no servidor.

## Campo reutilizável — `src/components/form/text-field.tsx`

```tsx
"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type TextFieldProps<TValues extends FieldValues> = {
  control: Control<TValues>;
  name: FieldPath<TValues>;
  label: string;
  type?: "text" | "email" | "password";
  autoComplete?: string;
};

// Campo de texto do react-hook-form com o `Field` do shadcn.
// A mensagem de erro do zod é uma chave i18n e é traduzida aqui.
export function TextField<TValues extends FieldValues>({
  control,
  name,
  label,
  type = "text",
  autoComplete,
}: TextFieldProps<TValues>) {
  const t = useTranslations();
  const id = useId();

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const errorId = `${id}-error`;

        return (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <Input
              {...field}
              id={id}
              type={type}
              autoComplete={autoComplete}
              autoCapitalize={type === "email" ? "none" : undefined}
              spellCheck={type === "email" ? false : undefined}
              aria-invalid={fieldState.invalid}
              aria-describedby={fieldState.invalid ? errorId : undefined}
            />
            {fieldState.error?.message ? (
              <FieldError
                id={errorId}
                errors={[{ message: t(fieldState.error.message) }]}
              />
            ) : null}
          </Field>
        );
      }}
    />
  );
}
```

## Ligação do formulário

`useForm<Input>({ resolver: zodResolver(schema), defaultValues })` com default para **todos** os campos (senão o input vira não controlado). No submit: `mutation.reset()` limpa o erro anterior, `form.handleSubmit(...)(event)` valida e chama a mutation, e `onError` devolve o foco ao primeiro campo. O botão fica desabilitado em `isPending || isSuccess` (evita duplo envio durante o redirect).

Trecho de `src/app/(public)/sign-in/_components/sign-in-form.tsx`:

```tsx
const form = useForm<SignInInput>({
  resolver: zodResolver(signInSchema),
  defaultValues: { email: "", password: "" },
});

const onSubmit = (event: FormEvent<HTMLFormElement>) => {
  signIn.reset();
  return form.handleSubmit((values) =>
    signIn.mutate(values, { onError: () => form.setFocus("email") }),
  )(event);
};

// ...
<form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
  {signIn.isError ? (
    <Alert variant="destructive">
      <AlertDescription>{t(authErrorKey(signIn.error))}</AlertDescription>
    </Alert>
  ) : null}
  <FieldGroup>
    <TextField
      control={form.control}
      name="email"
      type="email"
      autoComplete="email"
      label={t("auth.fields.email")}
    />
    {/* ...demais campos com <TextField /> */}
  </FieldGroup>
  <Button type="submit" size="lg" disabled={signIn.isPending || signIn.isSuccess}>
    {t("auth.signIn")}
  </Button>
</form>
```

## Erros do Better Auth

O client do Better Auth **não lança**: devolve `{ data, error }`. Sem checar `error`, um login falho parece sucesso. Os hooks fazem `if (error) throw new AuthRequestError(error.code)` e o formulário traduz o código para uma chave i18n.

`src/lib/auth-errors.ts`:

```ts
// Erro lançado pelos hooks quando o Better Auth devolve `error` (o client não lança sozinho).
export class AuthRequestError extends Error {
  constructor(public readonly code: string | undefined) {
    super(code ?? "AUTH_ERROR");
    this.name = "AuthRequestError";
  }
}

const ERROR_KEYS: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "auth.errors.invalidCredentials",
  USER_ALREADY_EXISTS: "auth.errors.emailTaken",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "auth.errors.emailTaken",
};

export function authErrorKey(error: unknown): string {
  if (
    error instanceof AuthRequestError &&
    error.code &&
    Object.hasOwn(ERROR_KEYS, error.code)
  ) {
    return ERROR_KEYS[error.code];
  }
  return "auth.errors.generic";
}
```

`src/app/(public)/_hooks/use-sign-in.ts`:

```ts
"use client";

import { useMutation } from "@tanstack/react-query";
import { authClient } from "@/lib/auth-client";
import { AuthRequestError } from "@/lib/auth-errors";
import type { SignInInput } from "@/lib/validation/auth";

export function useSignIn() {
  return useMutation({
    mutationFn: async (input: SignInInput) => {
      const { error } = await authClient.signIn.email(input);
      if (error) throw new AuthRequestError(error.code);
    },
    onSuccess: () => {
      // Carga completa após mudar a autenticação: evita reusar um prefetch feito sem sessão.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- carga completa intencional após mudar a sessão
      window.location.assign("/");
    },
  });
}
```

Após sign-in, sign-up e sign-out use carga completa (`window.location.assign`), nunca `router.replace`/`router.push` (ver armadilhas).

## Paridade das mensagens — `src/messages/messages.test.ts`

Falha se faltar chave em algum idioma ou se houver mensagem vazia. Ajuste os imports aos idiomas do projeto. Precisa do Vitest (skill `nextjs-quality-setup`).

```ts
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
    for (const [locale, messages] of Object.entries({ "pt-BR": ptBR, ...others })) {
      for (const [path, leaf] of flattenEntries(messages)) {
        expect(
          typeof leaf === "string" && leaf.trim().length > 0,
          `${locale}:${path}`,
        ).toBe(true);
      }
    }
  });
});
```

O `tsconfig.json` do `create-next-app` já tem `resolveJsonModule`, necessário para importar os JSON.
