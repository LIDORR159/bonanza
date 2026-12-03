import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import {
  createShippingOptionsWorkflow,
  createShippingProfilesWorkflow,
  updateRegionsWorkflow,
} from "@medusajs/medusa/core-flows"

/**
 * Online orders that are paid and collected at the barbershop: the shop's
 * checkout until a card payment provider is integrated.
 *
 *   pnpm exec medusa exec ./src/scripts/setup-pickup.ts
 *
 * - Payment: Medusa's built-in manual provider (`pp_system_default`). The order
 *   is placed without taking money; the payment shows as authorized, and staff
 *   capture it in the admin when the customer pays at the barbershop.
 * - Delivery: one free option, pickup at the barbershop.
 *
 * Safe to run again. The provider is attached only while the region has none,
 * so it never replaces a real provider (or the development one). The pickup
 * option is created only while the pickup zone has no option.
 */

export const PAY_AT_PICKUP_PROVIDER = "pp_system_default"

export default async function setupPickup({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)

  const [{ data: regions }, { data: fulfillmentSets }, { data: profiles }] = await Promise.all([
    query.graph({ entity: "region", fields: ["id", "name", "payment_providers.id"] }),
    query.graph({
      entity: "fulfillment_set",
      fields: ["id", "type", "service_zones.id", "service_zones.shipping_options.id"],
    }),
    query.graph({ entity: "shipping_profile", fields: ["id", "type"] }),
  ])

  const region = regions[0]
  if (!region) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "No region: run `medusa db:migrate` first (it creates the store setup)."
    )
  }

  // ── Payment: pay at the barbershop ──────────────────────────────────────────
  const attached = (region.payment_providers ?? []).map((provider) => provider?.id)
  if (attached.length) {
    logger.info(`Region "${region.name}" already has a payment provider (${attached.join(", ")}); left as it is.`)
  } else {
    await updateRegionsWorkflow(container).run({
      input: {
        selector: { id: region.id },
        update: { payment_providers: [PAY_AT_PICKUP_PROVIDER] },
      },
    })
    logger.info(`Attached pay-at-the-barbershop (${PAY_AT_PICKUP_PROVIDER}) to "${region.name}".`)
  }

  // ── Delivery: pickup at the barbershop ──────────────────────────────────────
  const pickupZone = fulfillmentSets.find((set) => set.type === "pickup")?.service_zones?.[0]
  if (!pickupZone) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "No pickup zone: the store setup from `medusa db:migrate` is missing."
    )
  }
  if (pickupZone.shipping_options?.length) {
    logger.info("The pickup zone already has a shipping option; left as it is.")
    return
  }

  let profileId = (profiles.find((profile) => profile.type === "default") ?? profiles[0])?.id
  if (!profileId) {
    const { result } = await createShippingProfilesWorkflow(container).run({
      input: { data: [{ name: "Default", type: "default" }] },
    })
    profileId = result[0]!.id
  }

  await createShippingOptionsWorkflow(container).run({
    input: [
      {
        name: "איסוף עצמי מהמספרה",
        price_type: "flat",
        provider_id: "manual_manual",
        service_zone_id: pickupZone.id,
        shipping_profile_id: profileId,
        type: {
          label: "איסוף עצמי",
          description: "בוגרשוב 56, תל אביב. משלמים במספרה באיסוף.",
          code: "pickup",
        },
        prices: [
          { currency_code: "ils", amount: 0 },
          { region_id: region.id, amount: 0 },
        ],
        rules: [
          { attribute: "enabled_in_store", value: "true", operator: "eq" },
          { attribute: "is_return", value: "false", operator: "eq" },
        ],
      },
    ],
  })
  logger.info("Created the pickup option: free, at the barbershop.")
}
