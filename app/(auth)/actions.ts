"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE_NAME = "cf-access";
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  maxAge: 60 * 60 * 24 * 30,
  path: "/",
};

export async function login(formData: FormData) {
  const password = formData.get("password") as string;

  if (!password || password !== process.env.SHARED_PASSWORD) {
    return { error: "סיסמה שגויה" };
  }

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, password, COOKIE_OPTIONS);

  const next = (formData.get("next") as string) || "/dashboard";
  redirect(next);
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
  redirect("/login");
}
