import { cookies } from "next/headers"
import { NextResponse, type NextRequest } from "next/server"
import { DEFAULT_LOCALE, LOCALE_COOKIE, SHOP_BASE_URL, isLocale } from "@/lib/config"
import { localePath } from "@/lib/i18n"
import { completeGoogleSignIn } from "@/lib/medusa/google"

export const dynamic = "force-dynamic"

/**
 * Where Google sends the visitor back after "Continue with Google". The address
 * registered with Google has no language in it, so the visitor's language comes
 * from the cookie the storefront keeps. Success leads to where the sign-in
 * started from; anything else back to the sign-in page with a message.
 */
export async function GET(request: NextRequest) {
  const remembered = (await cookies()).get(LOCALE_COOKIE)?.value
  const locale = isLocale(remembered) ? remembered : DEFAULT_LOCALE
  const done = await completeGoogleSignIn(request.nextUrl.searchParams)
  const path = done ? done.next : "/account/login?error=google"
  return NextResponse.redirect(`${SHOP_BASE_URL}${localePath(locale, path)}`, 303)
}
