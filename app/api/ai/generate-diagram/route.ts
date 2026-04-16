import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "AI diagram generation has been removed from this project." },
    { status: 410 }
  );
}
