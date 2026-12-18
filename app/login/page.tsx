import { LoginForm } from "@/app/login/login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Login</h1>
      <p className="subheading mt-2 max-w-xl">
        Sign in to post progress, cheer someone on, and get a tip from the
        coach.
      </p>
      <LoginForm />
    </main>
  );
}
