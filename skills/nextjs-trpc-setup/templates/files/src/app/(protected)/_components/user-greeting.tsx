"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useTRPC } from "@/trpc/client";

export function UserGreeting() {
  const t = useTranslations();
  const trpc = useTRPC();
  const me = useQuery(trpc.me.queryOptions());

  if (me.isPending) return <p>{t("common.loading")}</p>;
  if (me.isError) return <p role="alert">{t("auth.errors.generic")}</p>;

  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-2xl font-semibold">
        {t("home.greeting", { name: me.data.name })}
      </h1>
      <p className="text-muted-foreground">
        {t("home.role", { role: me.data.role })}
      </p>
    </div>
  );
}
