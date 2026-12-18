import { SignupForm } from "@/app/signup/signup-form";

export default function SignupPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Sign up</h1>
      <p className="mt-2 max-w-xl text-zinc-600 dark:text-zinc-400">
        Create an account with your email and a password.
      </p>
      <SignupForm />
    </main>
  );
}
