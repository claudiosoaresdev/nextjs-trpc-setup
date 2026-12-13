# Formulários: react-hook-form + zod + Field do shadcn

No estilo `base-nova` do shadcn **não existe** `Form`/`FormField` (o item `form` do registry vem vazio). Use `Field`, `FieldLabel`, `FieldError` e `FieldGroup` de `@/components/ui/field` com o `Controller` do react-hook-form.

## Schemas zod com chaves do next-intl

Schemas ficam em `src/lib/validation/<domínio>.ts`. As **mensagens são chaves do next-intl**, não texto: o componente de campo traduz, e um schema serve todos os idiomas. Toda chave `validation.*` usada precisa existir em todos os `src/messages/*.json` (o teste de paridade garante).

`src/lib/validation/auth.ts`:

Modelo: [`templates/files/src/lib/validation/auth.ts`](../templates/files/src/lib/validation/auth.ts).

Os mesmos schemas validam o `input` das procedures do tRPC: uma regra só no cliente e no servidor.

## Campo reutilizável — `src/components/form/text-field.tsx`

Modelo: [`templates/files/src/components/form/text-field.tsx`](../templates/files/src/components/form/text-field.tsx).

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

Modelo: [`templates/files/src/lib/auth-errors.ts`](../templates/files/src/lib/auth-errors.ts).

`src/app/(public)/_hooks/use-sign-in.ts`:

Modelo: [`templates/files/src/app/(public)/_hooks/use-sign-in.ts`](../templates/files/src/app/(public)/_hooks/use-sign-in.ts).

Após sign-in, sign-up e sign-out use carga completa (`window.location.assign`), nunca `router.replace`/`router.push` (ver armadilhas).

## Paridade das mensagens — `src/messages/messages.test.ts`

Falha se faltar chave em algum idioma ou se houver mensagem vazia. Ajuste os imports aos idiomas do projeto. Precisa do Vitest (skill `nextjs-quality-setup`).

Modelo: [`templates/files/src/messages/messages.test.ts`](../templates/files/src/messages/messages.test.ts).

O `tsconfig.json` do `create-next-app` já tem `resolveJsonModule`, necessário para importar os JSON.
