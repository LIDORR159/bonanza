/**
 * Medusa's built-in manual payment provider. The shop uses it for orders that
 * are paid at the barbershop on pickup (apps/backend/src/scripts/setup-pickup.ts):
 * the order is placed without a payment page, and staff record the payment in
 * the admin when the customer pays.
 */
export const PAY_AT_PICKUP = "pp_system_default"
