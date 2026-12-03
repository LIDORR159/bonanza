import type { Metadata } from "next"
import { AuthCard } from "@/components/account/auth-card"
import { LoginForm } from "@/components/account/auth-forms"
import { GoogleSignIn } from "@/components/account/google-sign-in"
import { FormMessage } from "@/components/ui/field"
import { getT, withLocale } from "@/lib/i18n/server"

export const generateMetadata = withLocale((): Metadata => {
  const t = getT()
  return {
    title: t.account.loginTitle,
    robots: { index: false, follow: false },
  }
})

export default withLocale(async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>
}) {
  const t = getT()
  const { next, error } = await searchParams
  return (
    <AuthCard title={t.account.loginTitle}>
      {error === "google" && (
        <div className="mb-5">
          <FormMessage tone="error">{t.account.errors.google}</FormMessage>
        </div>
      )}
      <GoogleSignIn next={next ?? "/account"} divider={t.account.orWithEmail} />
      <LoginForm next={next ?? "/account"} />
    </AuthCard>
  )
})
