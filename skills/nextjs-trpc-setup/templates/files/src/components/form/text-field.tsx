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
