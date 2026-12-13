"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useSignOut } from "../_hooks/use-sign-out";

export function SignOutButton() {
  const t = useTranslations();
  const signOut = useSignOut();

  return (
    <Button
      variant="outline"
      onClick={() => signOut.mutate()}
      disabled={signOut.isPending || signOut.isSuccess}
    >
      {t("auth.signOut")}
    </Button>
  );
}
