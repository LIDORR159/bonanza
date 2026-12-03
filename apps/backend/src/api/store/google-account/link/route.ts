import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import { linkGoogleAccountWorkflow } from "../../../../workflows/auth/link-google-account"

/**
 * Connects a first "Continue with Google" sign-in to the shop account that
 * already uses the same email address, so a shopper who registered with a
 * password does not end up with a second, empty account.
 *
 * Only a Google sign-in can be linked: Medusa's Google provider accepts an
 * address only when Google reports it as verified, so whoever signed in owns
 * the mailbox the account belongs to. After this, a token refresh carries the
 * customer.
 *
 * Called by the storefront with the token from Google's callback; see the
 * middleware in ../../../middlewares.ts.
 */
export const POST = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  const { auth_identity_id, actor_id } = req.auth_context
  if (actor_id) {
    // Already belongs to a customer: nothing to link.
    res.json({ linked: true })
    return
  }

  const auth = req.scope.resolve(Modules.AUTH)
  const identity = await auth.retrieveAuthIdentity(auth_identity_id, {
    relations: ["provider_identities"],
  })
  const google = identity.provider_identities?.find((provider) => provider.provider === "google")
  if (!google) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Only a Google sign-in can be linked")
  }
  const email = String(google.user_metadata?.email ?? "").trim().toLowerCase()
  if (!email) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "The Google account has no email address")
  }

  const customers = req.scope.resolve(Modules.CUSTOMER)
  const [customer] = await customers.listCustomers({ email, has_account: true }, { take: 1 })
  if (!customer) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "No account uses this email address")
  }

  await linkGoogleAccountWorkflow(req.scope).run({
    input: { authIdentityId: identity.id, customerId: customer.id },
  })
  res.json({ linked: true })
}
