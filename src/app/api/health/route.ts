import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "teamca-client-portal",
    timestamp: new Date().toISOString(),
  });
}
