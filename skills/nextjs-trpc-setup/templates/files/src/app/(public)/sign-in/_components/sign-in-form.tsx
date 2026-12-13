"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import type { FormEvent } from "react";
import { useForm } from "react-hook-form";
import { TextField } from "@/components/form/text-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { authErrorKey } from "@/lib/auth-errors";
import { signInSchema, type SignInInput } from "@/lib/validation/auth";
import { useSignIn } from "../../_hooks/use-sign-in";

export function SignInForm() {
  const t = useTranslations();
  const signIn = useSignIn();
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

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>
          <h1>{t("auth.signInTitle")}</h1>
        </CardTitle>
        <CardDescription>{t("auth.signInDescription")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
          {signIn.isError ? (
            <Alert variant="destructive">
              <AlertDescription>
                {t(authErrorKey(signIn.error))}
              </AlertDescription>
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
            <TextField
              control={form.control}
              name="password"
              type="password"
              autoComplete="current-password"
              label={t("auth.fields.password")}
            />
          </FieldGroup>
          <Button
            type="submit"
            size="lg"
            disabled={signIn.isPending || signIn.isSuccess}
          >
            {signIn.isPending ? t("auth.signingIn") : t("auth.signIn")}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
