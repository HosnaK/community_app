"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { captchaEnabled } from "@/lib/captcha";
import { createClient } from "@/lib/supabase/server";

export type AuthFormState = {
  error?: string;
  checkEmail?: boolean;
} | null;

const captchaRetryMessage =
  "Please try again, security check needs to be done one more";

export async function login(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const captchaToken = String(formData.get("captchaToken") ?? "").trim();

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  if (captchaEnabled && !captchaToken) {
    return { error: captchaRetryMessage };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
    ...(captchaEnabled ? { options: { captchaToken } } : {}),
  });

  if (error) {
    return { error: authErrorMessage(error.message) };
  }

  redirect("/feed");
}

export async function signup(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const captchaToken = String(formData.get("captchaToken") ?? "").trim();

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  if (captchaEnabled && !captchaToken) {
    return { error: captchaRetryMessage };
  }

  const headerStore = await headers();
  const origin = headerStore.get("origin") ?? requestOrigin(headerStore);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      ...(captchaEnabled ? { captchaToken } : {}),
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });

  if (error) {
    return { error: authErrorMessage(error.message) };
  }

  if (data.session) {
    redirect("/feed");
  }

  return { checkEmail: true };
}

export async function resetPassword(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "").trim();
  const captchaToken = String(formData.get("captchaToken") ?? "").trim();

  if (!email) {
    return { error: "Email is required." };
  }

  if (captchaEnabled && !captchaToken) {
    return { error: captchaRetryMessage };
  }

  const headerStore = await headers();
  const origin = headerStore.get("origin") ?? requestOrigin(headerStore);
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    ...(captchaEnabled ? { captchaToken } : {}),
    redirectTo: `${origin}/auth/callback`,
  });

  if (error) {
    return { error: authErrorMessage(error.message) };
  }

  return { checkEmail: true };
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

function authErrorMessage(message: string) {
  if (message.toLowerCase().includes("captcha")) {
    return captchaRetryMessage;
  }
  return message;
}

function requestOrigin(headerStore: Headers) {
  const host =
    headerStore.get("x-forwarded-host") ?? headerStore.get("host") ?? "localhost:3000";
  const proto = headerStore.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}
