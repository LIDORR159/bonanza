import {
  CreateFaqItem,
  CreateNavigationItem,
  CreateSection,
  isSafeLinkUrl,
  isSafeUrl,
  isVideoUrl,
  UpdateSection,
  UpdateSiteSettings,
} from "../../api/validators"

describe("link addresses", () => {
  it("accepts site paths and http(s) addresses", () => {
    for (const value of ["/products", "/", "/#about", "https://example.com", "http://example.com/x"]) {
      expect(isSafeUrl(value)).toBe(true)
    }
  })

  it("refuses scripts, data, other schemes and paths that leave the site", () => {
    for (const value of [
      "javascript:alert(1)",
      "data:text/html,x",
      "mailto:a@example.com",
      "//evil.example",
      "/\\evil.example",
      "products",
      "",
    ]) {
      expect(isSafeUrl(value)).toBe(false)
    }
  })

  it("takes site: followed by a path as a link to the barbershop site", () => {
    for (const value of ["site:/", "site:/#about", "site:/gallery", "site:/products?sale=1"]) {
      expect(isSafeLinkUrl(value)).toBe(true)
    }
    // Everything a plain link takes is still taken.
    expect(isSafeLinkUrl("/products")).toBe(true)
    expect(isSafeLinkUrl("https://example.com")).toBe(true)
  })

  it("refuses site: without a path of the site after it", () => {
    for (const value of [
      "site:",
      "site:about",
      "site://evil.example",
      "site:/\\evil.example",
      "site:https://example.com",
      "site:javascript:alert(1)",
      "SITE:/",
    ]) {
      expect(isSafeLinkUrl(value)).toBe(false)
    }
  })

  it("takes a video from a site path or an https address only", () => {
    expect(isVideoUrl("/static/shop.mp4")).toBe(true)
    expect(isVideoUrl("https://cdn.example.com/shop.webm")).toBe(true)
    expect(isVideoUrl("http://cdn.example.com/shop.mp4")).toBe(false)
    expect(isVideoUrl("//cdn.example.com/shop.mp4")).toBe(false)
    expect(isVideoUrl("site:/shop.mp4")).toBe(false)
  })
})

describe("home page sections", () => {
  const section = { type: "shop_hero", key: "shop-hero" }

  it("puts a section without a surface on the barbershop site", () => {
    expect(CreateSection.parse({ type: "hero", key: "hero" }).surface).toBe("site")
    expect(CreateSection.parse({ ...section, surface: "shop" }).surface).toBe("shop")
    expect(CreateSection.safeParse({ ...section, surface: "blog" }).success).toBe(false)
  })

  it("leaves the surface alone when a section is updated without one", () => {
    expect(UpdateSection.parse({ title: "x" })).not.toHaveProperty("surface")
  })

  it("accepts site: links on both buttons", () => {
    const parsed = CreateSection.parse({
      ...section,
      cta_url: "site:/",
      secondary_cta_url: "site:/#academy",
    })
    expect(parsed.cta_url).toBe("site:/")
    expect(CreateSection.safeParse({ ...section, cta_url: "site:evil" }).success).toBe(false)
  })

  it("takes a video address and up to three tabs", () => {
    const tab = (label: string) => ({ label, product_source: { type: "newest" } })
    expect(
      CreateSection.safeParse({
        ...section,
        settings: { video_url: "https://cdn.example.com/a.mp4", limit: 3 },
      }).success
    ).toBe(true)
    expect(
      CreateSection.safeParse({ ...section, settings: { video_url: "http://cdn.example.com/a.mp4" } })
        .success
    ).toBe(false)
    expect(
      CreateSection.safeParse({
        type: "product_tabs",
        key: "shop-products",
        settings: { tabs: [tab("א"), tab("ב"), tab("ג")] },
      }).success
    ).toBe(true)
    expect(
      CreateSection.safeParse({
        type: "product_tabs",
        key: "shop-products",
        settings: { tabs: [tab("א"), tab("ב"), tab("ג"), tab("ד")] },
      }).success
    ).toBe(false)
  })

  it("checks each tab's label and product source", () => {
    const parse = (tab: unknown) =>
      CreateSection.safeParse({ type: "product_tabs", key: "t", settings: { tabs: [tab] } }).success
    expect(parse({ label: "x".repeat(40), product_source: { type: "on_sale" } })).toBe(true)
    expect(parse({ label: "x".repeat(41), product_source: { type: "on_sale" } })).toBe(false)
    expect(parse({ label: " ", product_source: { type: "on_sale" } })).toBe(false)
    expect(parse({ label: "x", product_source: { type: "tag" } })).toBe(false)
    expect(parse({ label: "x", product_source: { type: "tag", id: "ptag_1" }, extra: 1 })).toBe(false)
  })
})

describe("menus, settings and questions", () => {
  it("accepts the shop's menus and site: links", () => {
    expect(
      CreateNavigationItem.safeParse({
        menu: "shop_footer",
        label: "אתר המספרה",
        link_type: "custom",
        url: "site:/",
      }).success
    ).toBe(true)
    expect(
      CreateNavigationItem.safeParse({ menu: "sidebar", label: "x", link_type: "custom", url: "/" })
        .success
    ).toBe(false)
  })

  it("takes the shop announcement", () => {
    expect(UpdateSiteSettings.parse({ shop_announcement: "משלוח חינם" }).shop_announcement).toBe(
      "משלוח חינם"
    )
    expect(UpdateSiteSettings.safeParse({ shop_announcement: "x".repeat(201) }).success).toBe(false)
  })

  it("needs a question and an answer", () => {
    expect(CreateFaqItem.safeParse({ question: "?", answer: "!" }).success).toBe(true)
    expect(CreateFaqItem.safeParse({ question: "?" }).success).toBe(false)
    expect(CreateFaqItem.safeParse({ question: "?", answer: "!", status: "live" }).success).toBe(
      false
    )
  })
})
