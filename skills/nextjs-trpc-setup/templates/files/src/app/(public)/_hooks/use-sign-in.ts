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
