import { ResetPasswordForm } from "@/app/forgot-password/reset-password-form";

export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Reset password</h1>
      <p className="subheading mt-2 max-w-xl">
        Enter your email and we will send you a link to reset your password.
      </p>
      <ResetPasswordForm />
    </main>
  );
}
