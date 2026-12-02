import { redirect } from "next/navigation";
import { requireSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { library } = await requireSession();
  if (!library || !library.onboardingComplete) redirect("/onboarding");
  redirect("/dashboard");
}
