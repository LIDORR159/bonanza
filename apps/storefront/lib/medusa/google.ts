import "server-only"
import { cachedFetch, privateFetch, sdk } from "./client"
import { authHeaders, getCartId, setAuthToken, takeGoogleStart } from "./cookies"
import { visitorHeaders } from "./visitor"

/**
 * "Continue with Google", on top of Medusa's Google provider. The flow:
 *
 * 1. `startGoogleSignIn` (lib/medusa/customer.ts) asks Medusa where to send the
 *    visitor, remembers Google's `state` in a cookie and redirects to Google.
 * 2. Google sends the visitor to /account/google/callback, which calls
 *    `completeGoogleSignIn` here: Medusa checks the code with Google and
 *    returns a token.
 * 3. A first-time Google sign-in has no customer yet. If an account already
 *    uses the same (Google-verified) email, the backend links the two;
 *    otherwise a customer is created from the Google profile. A refreshed
 *    token then carries the customer, and is stored like a password sign-in.
 */

/** Whether the shop offers Google sign-in (a Google client is configured). */
export async function googleSignInEnabled(): Promise<boolean> {
  try {
    return (await cachedFetch<{ google?: boolean }>("/store/sign-in-methods", { tags: ["cms"] }))
      .google === true
  } catch {
    return false
  }
}

type TokenPayload = {
  actor_id?: string
  user_metadata?: {
    email?: string
    given_name?: string
    family_name?: string
    name?: string
  }
}

/** The claims of a token Medusa just issued to this server. Not a verification. */
function readToken(token: string): TokenPayload {
  try {
    return JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8"))
  } catch {
    return {}
  }
}

const bearer = (token: string) => ({ authorization: `Bearer ${token}` })

/** Steps 2 and 3. Returns where to send the visitor, or null when it failed. */
export async function completeGoogleSignIn(params: URLSearchParams): Promise<{ next: string } | null> {
  const started = await takeGoogleStart()
  const code = params.get("code")
  const state = params.get("state")
  if (params.get("error") || !code || !state || !started || started.state !== state) {
    return null
  }

  let token: string
  try {
    const result = await privateFetch<{ token?: string }>("/auth/customer/google/callback", {
      query: { code, state },
      headers: await visitorHeaders(),
    })
    if (!result.token) {
      return null
    }
    token = result.token
  } catch {
    return null
  }

  if (!readToken(token).actor_id) {
    const profile = readToken(token).user_metadata ?? {}
    const email = String(profile.email ?? "").trim().toLowerCase()
    if (!email) {
      return null
    }
    try {
      await sdk.store.customer.create(
        {
          email,
          first_name: profile.given_name || profile.name || undefined,
          last_name: profile.family_name || undefined,
        },
        {},
        { ...(await visitorHeaders()), ...bearer(token) }
      )
    } catch (error) {
      // The email already has an account (registered with a password): link.
      if (!/already has an account/i.test(String((error as { message?: unknown }).message ?? ""))) {
        return null
      }
      try {
        await privateFetch("/store/google-account/link", {
          method: "POST",
          headers: { ...(await visitorHeaders()), ...bearer(token) },
        })
      } catch {
        return null
      }
    }
    try {
      const refreshed = await privateFetch<{ token?: string }>("/auth/token/refresh", {
        method: "POST",
        headers: bearer(token),
      })
      if (!refreshed.token || !readToken(refreshed.token).actor_id) {
        return null
      }
      token = refreshed.token
    } catch {
      return null
    }
  }

  await setAuthToken(token)
  // A guest cart becomes the customer's cart, as with a password sign-in.
  const cartId = await getCartId()
  if (cartId) {
    await sdk.store.cart.transferCart(cartId, {}, await authHeaders()).catch(() => undefined)
  }
  return { next: started.next }
}
