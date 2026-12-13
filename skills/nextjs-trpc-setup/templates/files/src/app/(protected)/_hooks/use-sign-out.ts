"use client";

import { useMutation } from "@tanstack/react-query";
import { authClient } from "@/lib/auth-client";
import { AuthRequestError } from "@/lib/auth-errors";

export function useSignOut() {
  return useMutation({
    mutationFn: async () => {
      const { error } = await authClient.signOut();
      if (error) throw new AuthRequestError(error.code);
    },
    onSuccess: () => {
      // Carga completa após mudar a autenticação: descarta o cache da sessão anterior.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- carga completa intencional após mudar a sessão
      window.location.assign("/sign-in");
    },
  });
}
