/**
 * The store's pages, by path without the language prefix. They belong to the
 * shop: proxy.ts serves them from it, and links to them from the barbershop
 * site go to the shop's address.
 */
export const STORE_PAGES = /^\/(?:products|categories|brands|cart|checkout|account|order)(?:[/?#]|$)/
