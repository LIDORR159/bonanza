import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { useEffect } from "react"
import { useTranslation } from "react-i18next"

/** Remembers that this browser already got the default, so a later choice of English sticks. */
const APPLIED = "bnz_admin_hebrew_default"

/**
 * Makes Hebrew the admin's default language. Medusa's dashboard otherwise
 * follows the browser's language and falls back to English. On the first
 * visit from a browser this switches to Hebrew (right to left) once; after
 * that the language chosen under Settings → Profile is kept.
 *
 * It sits on the sign-in page, which every new browser passes through, and
 * renders nothing.
 */
const HebrewByDefault = () => {
  const { i18n } = useTranslation()

  useEffect(() => {
    try {
      if (window.localStorage.getItem(APPLIED)) {
        return
      }
      window.localStorage.setItem(APPLIED, "1")
    } catch {
      // Storage blocked: leave the language as the dashboard chose it.
      return
    }
    if (!i18n.language?.startsWith("he")) {
      // The dashboard sets the page direction when it starts, so reload
      // once to come back right to left.
      void i18n.changeLanguage("he").then(() => window.location.reload())
    }
  }, [i18n])

  return null
}

export const config = defineWidgetConfig({
  zone: "login.before",
})

export default HebrewByDefault
