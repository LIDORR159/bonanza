import { NextResponse, type NextRequest } from "next/server"
import { DEFAULT_LOCALE, isLocale } from "@/lib/config"
import { runWithLocale } from "@/lib/i18n/server"
import { liveSearch } from "@/lib/search"

/**
 * Live search results for the search box, as JSON. Public catalog data only,
 * nothing tied to the visitor, so a short shared cache is fine.
 *
 *   GET /api/search?q=מכונה&locale=he
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const language = params.get("locale")
  const locale = isLocale(language) ? language : DEFAULT_LOCALE
  const result = await runWithLocale(locale, () => liveSearch(params.get("q") ?? ""))
  return NextResponse.json(result, {
    headers: { "Cache-Control": "public, max-age=60, s-maxage=60" },
  })
}
