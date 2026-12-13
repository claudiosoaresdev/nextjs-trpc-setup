import { SignOutButton } from "./_components/sign-out-button";
import { UserGreeting } from "./_components/user-greeting";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col items-start justify-center gap-6 p-6">
      <UserGreeting />
      <SignOutButton />
    </main>
  );
}
