"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { Alert, BrandMark, Button, Field, Input } from "~/app/_components/ui";
import { errorMessage, isWrongPassword } from "~/lib/errors";
import { api } from "~/trpc/react";

/** CLI-001 — Login. The session cookie is HttpOnly: JavaScript never sees the token. */
export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const passwordField = useRef<HTMLInputElement>(null);
  const login = api.auth.login.useMutation({
    onSuccess: () => {
      router.replace("/");
      router.refresh();
    },
    onError: (err) => {
      // Contraseña mala: se vacía y el cursor vuelve a ella (Kenry, 05-dic).
      if (isWrongPassword(err)) {
        setPassword("");
        passwordField.current?.focus();
      }
    },
  });

  return (
    <main className="bg-pit flex min-h-screen items-center justify-center px-4 text-neutral-100">
      <form
        className="border-t-brand-600 w-full max-w-sm space-y-5 rounded-lg border border-t-2 border-neutral-800 bg-neutral-900 p-6 shadow-xl shadow-neutral-50/8"
        onSubmit={(e) => {
          e.preventDefault();
          login.mutate({ username, password });
        }}
      >
        <div className="flex items-center gap-3">
          <BrandMark className="h-11 w-11 text-lg" />
          <div>
            <h1 className="font-display text-3xl leading-none font-semibold tracking-wide">
              Motor IRM
            </h1>
            <p className="mt-1 text-sm text-neutral-400">
              Inicie sesión para continuar
            </p>
          </div>
        </div>
        <Field label="Usuario">
          <Input
            autoFocus
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            onKeyDown={(e) => {
              // Enter en el usuario pasa a la contraseña (Enter en la contraseña entra).
              if (e.key === "Enter") {
                e.preventDefault();
                passwordField.current?.focus();
              }
            }}
          />
        </Field>
        <Field label="Contraseña">
          <Input
            ref={passwordField}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <Alert>{login.error && errorMessage(login.error)}</Alert>
        <Button
          type="submit"
          className="w-full"
          disabled={login.isPending || !username || !password}
        >
          {login.isPending ? "Entrando…" : "Entrar"}
        </Button>
      </form>
    </main>
  );
}
