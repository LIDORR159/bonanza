import { WorkflowResponse, createWorkflow } from "@medusajs/framework/workflows-sdk"
import { setAuthAppMetadataStep } from "@medusajs/medusa/core-flows"

/**
 * Makes a Google sign-in belong to an existing customer. Medusa's step refuses
 * to replace a customer the sign-in already belongs to.
 */
export const linkGoogleAccountWorkflow = createWorkflow(
  "link-google-account",
  (input: { authIdentityId: string; customerId: string }) => {
    const identity = setAuthAppMetadataStep({
      authIdentityId: input.authIdentityId,
      actorType: "customer",
      value: input.customerId,
    })
    return new WorkflowResponse(identity)
  }
)
