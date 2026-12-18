import { NextResponse } from "next/server";
import { getVerifiedUser } from "@/lib/auth";

export async function GET() {
  const user = await getVerifiedUser();
  return NextResponse.json(user ? { id: user.id } : null, {
    headers: { "Cache-Control": "no-store" },
  });
}
