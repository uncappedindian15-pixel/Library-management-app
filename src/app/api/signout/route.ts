import { NextResponse } from "next/server";
import { signOut } from "@/auth";

export async function POST(request: Request) {
  if (!process.env.AUTH_GOOGLE_ID) {
    return NextResponse.redirect(new URL("/login", request.url), { status: 303 });
  }
  await signOut({ redirect: false });
  return NextResponse.redirect(new URL("/login", request.url), { status: 303 });
}
