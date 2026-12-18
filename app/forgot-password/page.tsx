import { ResetPasswordForm } from "@/app/forgot-password/reset-password-form";

export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Reset password</h1>
      <p className="mt-2 max-w-xl text-zinc-600 dark:text-zinc-400">
        Enter your email and we will send you a link to reset your password.
      </p>
      <ResetPasswordForm />
    </main>
  );
}
