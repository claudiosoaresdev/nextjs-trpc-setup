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
