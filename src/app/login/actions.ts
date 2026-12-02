"use server";

import { redirect } from "next/navigation";
import { signIn } from "@/auth";

export async function signInAction(formData: FormData) {
  const demo = formData.get("demo");
  if (demo === "1") redirect("/dashboard");
  await signIn("google", { redirectTo: "/dashboard" });
}
