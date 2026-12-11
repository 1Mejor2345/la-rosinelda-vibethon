import { NextResponse, type NextRequest } from "next/server";

// The shared root layout needs the public page language before it emits <html>.
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set("x-rosinelda-language", "en");
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ["/en/:path*"] };
