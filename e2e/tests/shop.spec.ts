import { expect, test, type APIRequestContext } from "@playwright/test"

/**
 * The shop: its own address, its header with the department menu, and the
 * home page sections (hero with picked products, slider, tabs, FAQ).
 *
 * With SHOP_URL set on the storefront, the shop has its own address and store
 * addresses on the site's address redirect there. Without it, the shop's home
 * page is /shop on the site's address. The tests find out which by asking.
 */

const SITE = process.env.STOREFRONT_URL || "http://localhost:8000"

/** The shop's home page address, read from where /shop leads. */
async function shopHome(request: APIRequestContext): Promise<{ home: string; ownAddress: boolean }> {
  const response = await request.get(`${SITE}/shop`, { maxRedirects: 0 })
  if (response.status() === 307 || response.status() === 308) {
    return { home: response.headers().location!, ownAddress: true }
  }
  return { home: `${SITE}/shop`, ownAddress: false }
}

test.describe("addresses", () => {
  test("store pages on the site's address go to the shop, with language and query", async ({
    request,
  }) => {
    const { home, ownAddress } = await shopHome(request)
    test.skip(!ownAddress, "the shop has no address of its own here")
    const shop = new URL(home).origin

    for (const path of ["/products?sale=1", "/en/cart", "/account/login"]) {
      const response = await request.get(`${SITE}${path}`, { maxRedirects: 0 })
      expect(response.status(), path).toBe(307)
      expect(response.headers().location).toBe(`${shop}${path}`)
    }
    // The barbershop's own pages stay where they are.
    expect((await request.get(`${SITE}/gallery`, { maxRedirects: 0 })).status()).toBe(200)
    expect((await request.get(`${shop}/gallery`, { maxRedirects: 0 })).status()).toBe(404)
  })

  test("the site's store links point straight at the shop", async ({ page, request }) => {
    const { home, ownAddress } = await shopHome(request)
    test.skip(!ownAddress, "the shop has no address of its own here")
    await page.goto(SITE)
    const cart = page.getByRole("banner").getByRole("link", { name: /סל הקניות/ })
    await expect(cart).toHaveAttribute("href", `${new URL(home).origin}/cart`)
  })

  test("each address lists its own pages in the sitemap", async ({ request }) => {
    const { home, ownAddress } = await shopHome(request)
    test.skip(!ownAddress, "the shop has no address of its own here")
    const shop = new URL(home).origin
    const shopMap = await (await request.get(`${shop}/sitemap.xml`)).text()
    const siteMap = await (await request.get(`${SITE}/sitemap.xml`)).text()
    expect(shopMap).toContain(`<loc>${shop}/products</loc>`)
    expect(shopMap).not.toContain(`${SITE}/`)
    expect(siteMap).toContain(`<loc>${SITE}/gallery</loc>`)
    expect(siteMap).not.toContain("/products/")
  })
})

test.describe("shop home", () => {
  test.beforeEach(async ({ page, request }) => {
    await page.goto((await shopHome(request)).home)
  })

  test("has its own header, a hero and its sections", async ({ page }) => {
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl")
    const header = page.getByRole("banner")
    await expect(header.getByRole("link", { name: /BONANZA SHOP/ })).toBeVisible()
    await expect(header.getByRole("search")).toBeVisible()
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
    await expect(page.getByRole("tablist")).toBeVisible()
    await expect(page.getByRole("contentinfo")).toBeVisible()
  })

  test("a picked product opens a card on hover and leads to its page", async ({ page }) => {
    const picks = page.getByRole("list", { name: "מוצרים נבחרים" })
    await expect(picks.getByRole("listitem")).toHaveCount(3)
    const first = picks.getByRole("listitem").first()
    await first.hover()
    await expect(first.getByText("לעמוד המוצר")).toBeVisible()
    // Leaving closes it.
    await page.mouse.move(5, 5)
    await expect(first.getByText("לעמוד המוצר")).toBeHidden()

    await first.getByRole("link").first().click()
    await expect(page).toHaveURL(/\/products\/[a-z0-9-]+$/)
  })

  test("the department menu opens on hover and closes when the pointer leaves", async ({
    page,
  }) => {
    const nav = page.getByRole("navigation", { name: "מחלקות החנות" })
    const trigger = nav.getByRole("button").first()
    await trigger.hover()
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    const panel = page.locator(`#${await trigger.getAttribute("aria-controls")}`)
    await expect(panel).toBeVisible()
    await expect(panel.getByRole("link").first()).toBeVisible()

    // Away from both the menu and its link: it closes.
    await page.mouse.move(700, 890)
    await expect(trigger).toHaveAttribute("aria-expanded", "false")

    // Escape closes it too.
    await trigger.hover()
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await page.keyboard.press("Escape")
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
  })

  test("the slider moves on request only", async ({ page }) => {
    const slider = page.locator('[aria-roledescription="carousel"]')
    const slide = slider.locator('[aria-roledescription="slide"]')
    await expect(slide).toHaveAttribute("aria-label", /^1 מתוך/)
    await slider.getByRole("button", { name: "המוצר הבא" }).click()
    await expect(slide).toHaveAttribute("aria-label", /^2 מתוך/)
    await slider.getByRole("button", { name: "המוצר הקודם" }).click()
    await expect(slide).toHaveAttribute("aria-label", /^1 מתוך/)
  })

  test("product tabs switch with a click and with the arrow keys", async ({ page }) => {
    const tabs = page.getByRole("tablist").getByRole("tab")
    await expect(tabs.first()).toHaveAttribute("aria-selected", "true")
    await tabs.nth(1).click()
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true")
    await expect(page.getByRole("tabpanel")).toHaveCount(1)
    // Right to left: the left arrow moves forward.
    await tabs.nth(1).press("ArrowRight")
    await expect(tabs.first()).toHaveAttribute("aria-selected", "true")
    await expect(tabs.first()).toBeFocused()
  })

  test("the FAQ opens and closes answers", async ({ page }) => {
    const faq = page.locator("#shop-faq")
    test.skip(!(await faq.count()), "no FAQ section on this shop home page")
    const questions = faq.getByRole("button", { expanded: false })
    const first = faq.locator("h3 button").first()
    await expect(first).toHaveAttribute("aria-expanded", "true")
    const second = questions.first()
    await second.click()
    await expect(faq.locator("h3 button").nth(1)).toHaveAttribute("aria-expanded", "true")
    await first.click()
    await expect(first).toHaveAttribute("aria-expanded", "false")
  })

  test("search shows live results from the third letter", async ({ page }) => {
    const box = page.locator("#shop-search")
    const results = page.getByRole("region", { name: "תוצאות חיפוש" })
    await box.click()
    await box.pressSequentially("מכ")
    await expect(results).toContainText("עוד אות או שתיים")
    await box.pressSequentially("ו")

    // Products with picture and price, then matching categories.
    await expect(results.getByRole("heading", { name: "מוצרים" })).toBeVisible()
    await expect(results.getByRole("link", { name: /מכונת/ }).first()).toBeVisible()
    await expect(results.getByRole("heading", { name: "קטגוריות" })).toBeVisible()
    await expect(page.getByRole("status").filter({ hasText: /נמצאו \d+ מוצרים/ })).toHaveCount(1)

    // The keyboard moves into the results; Escape closes them and returns to the box.
    await box.press("ArrowDown")
    await expect(results.getByRole("link").first()).toBeFocused()
    await page.keyboard.press("Escape")
    await expect(results).toHaveCount(0)
    await expect(box).toBeFocused()

    // A brand matches by name.
    await box.fill("olivo")
    await expect(results.getByRole("heading", { name: "מותגים" })).toBeVisible()

    // Enter opens the full results page.
    await box.fill("מכונה")
    await box.press("Enter")
    await expect(page).toHaveURL(/\/products\?q=/)
  })

  test("a product with one version goes to the cart from the home page", async ({ page }) => {
    const panel = page.getByRole("tabpanel")
    const add = panel.getByRole("button", { name: /הוספה לסל/ }).first()
    await add.click()
    await expect(panel.getByText("המוצר נוסף לסל").first()).toBeVisible()
    await expect(page.getByRole("banner").getByRole("link", { name: /סל הקניות, \d+/ }).first()).toBeVisible()
  })
})
