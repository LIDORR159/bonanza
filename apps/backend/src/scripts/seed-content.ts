import type { HomepageSectionType, NavigationMenu } from "@bonanza/types"
import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import {
  createProductCategoriesWorkflow,
  createProductTagsWorkflow,
  updateProductCategoriesWorkflow,
} from "@medusajs/medusa/core-flows"
import { CMS_MODULE } from "../modules/cms"
import type CmsModuleService from "../modules/cms/service"
import { uploadSeedAssets } from "./assets"
import { ensureTranslationLocales, seedTranslations, type Translated } from "./translations"

/**
 * Starter structure for a new site: the product category tree, the tags the
 * shop rails read, the home pages of the barbershop site and of the shop, the
 * menus of both, site settings, the shop's questions and answers, and empty
 * content pages.
 *
 *   pnpm exec medusa exec ./src/scripts/seed-content.ts
 *
 * Safe to run in any environment and safe to run again: it only creates what
 * is missing and never overwrites anything edited in the admin.
 *
 * It states nothing about the business that has not been supplied: no phone,
 * address, opening hours, prices, team, photographs of work or reviews. Those
 * are entered in the admin. Content pages are created as drafts with no text;
 * policies and legal pages have to be written by the business and reviewed
 * before they are published. The shop's questions are drafts too: their
 * answers leave what only the business can say in [brackets].
 *
 * The English and Arabic texts below are drafts for the owner to review. They
 * are stored as translations and edited under Settings → Translations.
 */

/** The external page where appointments are booked. */
const BOOKING_URL = "https://customers.dibs-app.com/business-page/6a38ed88c63c46952e6a3716"

type Photo = { path: string; alt: Record<"he" | "en" | "ar", string> }

/** The photographs of the site's hero and About sections. The shop's home page shows them too. */
const HERO_PHOTO: Photo = {
  path: "site/hero.jpg",
  alt: {
    he: "ספר מדייק קו תספורת של לקוח במכונת תספורת",
    en: "A barber sharpening a customer's hairline with a clipper",
    ar: "حلاق يحدد قصة شعر زبون بماكينة حلاقة",
  },
}
const ABOUT_PHOTO: Photo = {
  path: "site/about.jpg",
  alt: {
    he: "חזית המספרה של BONANZA: שלט מואר וכיסאות ספר מבעד לחלון הראווה",
    en: "The BONANZA barbershop front: a lit sign and barber chairs seen through the window",
    ar: "واجهة صالون BONANZA: لافتة مضيئة وكراسي الحلاقة من خلف الواجهة الزجاجية",
  },
}

/** The line in the shop's top bar. */
const SHOP_ANNOUNCEMENT = {
  he: "מזמינים אונליין ואוספים מהמספרה · בוגרשוב 56, תל אביב · משלמים באיסוף",
  en: "Order online, collect at the barbershop · 56 Bograshov St., Tel Aviv · Pay on pickup",
  ar: "اطلبوا أونلاين واستلموا من الصالون · شارع بوغراشوف 56، تل أبيب · الدفع عند الاستلام",
}

type CategorySeed = {
  handle: string
  name: string
  description: string
  translations: Translated
}

/**
 * The shop's departments, in menu order: the top-level product categories.
 * Every other category sits under one of them.
 */
export const DEPARTMENTS = [
  {
    handle: "tools", name: "מכונות וכלים", description: "מכונות תספורת, טרימרים, מכונות גילוח ומספריים.",
    translations: {
      en: { name: "Tools & machines", description: "Clippers, trimmers, shavers and scissors." },
      ar: { name: "الأدوات والماكينات", description: "ماكينات قص الشعر والتحديد والحلاقة، والمقصات." },
    },
  },
  {
    handle: "care", name: "טיפוח ועיצוב", description: "מוצרי עיצוב שיער וטיפוח לזקן.",
    translations: {
      en: { name: "Care & styling", description: "Hair styling and beard care products." },
      ar: { name: "العناية والتصفيف", description: "منتجات تصفيف الشعر والعناية باللحية." },
    },
  },
  {
    handle: "station", name: "ציוד למספרה", description: "ציוד מקצועי ואביזרים לעמדת העבודה.",
    translations: {
      en: { name: "Barber station", description: "Professional equipment and accessories for the barber station." },
      ar: { name: "تجهيزات الصالون", description: "معدات احترافية وإكسسوارات لمحطة العمل." },
    },
  },
] as const satisfies readonly CategorySeed[]

type DepartmentHandle = (typeof DEPARTMENTS)[number]["handle"]

/**
 * The categories products are filed under, department by department, in menu
 * order. Their handles are part of the storefront's addresses
 * (`/categories/clippers`), so they never change.
 */
export const CATEGORIES = [
  {
    department: "tools", handle: "clippers", name: "מכונות תספורת", description: "מכונות תספורת מקצועיות לעבודה יומיומית במספרה.",
    translations: {
      en: { name: "Clippers", description: "Professional clippers for everyday work in the barbershop." },
      ar: { name: "ماكينات قص الشعر", description: "ماكينات قص شعر احترافية للعمل اليومي في صالون الحلاقة." },
    },
  },
  {
    department: "tools", handle: "trimmers", name: "טרימרים", description: "טרימרים לקווים חדים, דיוקים וגימורים.",
    translations: {
      en: { name: "Trimmers", description: "Trimmers for sharp lines, detailing and finishing." },
      ar: { name: "ماكينات تحديد", description: "ماكينات تحديد للخطوط الحادة والتفاصيل واللمسات النهائية." },
    },
  },
  {
    department: "tools", handle: "shavers", name: "מכונות גילוח", description: "מכונות גילוח לגימור חלק ונקי.",
    translations: {
      en: { name: "Shavers", description: "Shavers for a smooth, clean finish." },
      ar: { name: "ماكينات حلاقة", description: "ماكينات حلاقة للمسة نهائية ناعمة ونظيفة." },
    },
  },
  {
    department: "tools", handle: "scissors", name: "מספריים", description: "מספרי תספורת ודילול לספרים.",
    translations: {
      en: { name: "Scissors", description: "Cutting and thinning scissors for barbers." },
      ar: { name: "مقصات", description: "مقصات قص وتخفيف للحلاقين." },
    },
  },
  {
    department: "care", handle: "styling", name: "עיצוב שיער", description: "ווקסים, משחות, ג׳לים וספריי לעיצוב.",
    translations: {
      en: { name: "Hair styling", description: "Waxes, pastes, gels and styling sprays." },
      ar: { name: "تصفيف الشعر", description: "واكس، معاجين، جل وبخاخات لتصفيف الشعر." },
    },
  },
  {
    department: "care", handle: "beard-care", name: "טיפוח הזקן", description: "שמנים, באלמים ומוצרי טיפוח לזקן.",
    translations: {
      en: { name: "Beard care", description: "Oils, balms and grooming products for the beard." },
      ar: { name: "العناية باللحية", description: "زيوت وبلسم ومنتجات للعناية باللحية." },
    },
  },
  {
    department: "station", handle: "professional-equipment", name: "ציוד מקצועי", description: "ציוד וריהוט לעמדת העבודה במספרה.",
    translations: {
      en: { name: "Professional equipment", description: "Equipment and furniture for the barber station." },
      ar: { name: "معدات احترافية", description: "معدات وأثاث لمحطة العمل في صالون الحلاقة." },
    },
  },
  {
    department: "station", handle: "accessories", name: "אביזרים", description: "מסרקים, מברשות, סינרים ואביזרי עבודה.",
    translations: {
      en: { name: "Accessories", description: "Combs, brushes, capes and work accessories." },
      ar: { name: "إكسسوارات", description: "أمشاط، فُرش، مرايل وإكسسوارات للعمل." },
    },
  },
] as const satisfies readonly (CategorySeed & { department: DepartmentHandle })[]

/** A category's position among the others of its department. */
const rankInDepartment = (handle: string): number => {
  const category = CATEGORIES.find((candidate) => candidate.handle === handle)!
  return CATEGORIES.filter((candidate) => candidate.department === category.department)
    .findIndex((candidate) => candidate.handle === handle)
}

/** Tags that decide which products the home page rails show. */
export const MERCHANDISING_TAGS = ["featured", "best-seller"] as const

const PAGES: { slug: string; title: string; translations: Translated }[] = [
  { slug: "about", title: "אודות", translations: { en: { title: "About" }, ar: { title: "من نحن" } } },
  { slug: "contact", title: "צור קשר", translations: { en: { title: "Contact" }, ar: { title: "اتصل بنا" } } },
  { slug: "academy", title: "האקדמיה", translations: { en: { title: "The Academy" }, ar: { title: "الأكاديمية" } } },
  { slug: "shipping", title: "איסוף הזמנות", translations: { en: { title: "Order pickup" }, ar: { title: "استلام الطلبات" } } },
  { slug: "returns", title: "החזרות וביטולים", translations: { en: { title: "Returns & cancellations" }, ar: { title: "الإرجاع والإلغاء" } } },
  { slug: "privacy", title: "מדיניות פרטיות", translations: { en: { title: "Privacy policy" }, ar: { title: "سياسة الخصوصية" } } },
  { slug: "terms", title: "תקנון האתר", translations: { en: { title: "Terms of use" }, ar: { title: "شروط الاستخدام" } } },
  { slug: "accessibility", title: "הצהרת נגישות", translations: { en: { title: "Accessibility statement" }, ar: { title: "بيان إمكانية الوصول" } } },
]

type SectionSeed = {
  type: HomepageSectionType
  /** Also the section's anchor on the home page: `/#pricing`. */
  key: string
  title?: string
  subtitle?: string
  body?: string
  /** A picture in `seed-assets/`. */
  image?: string
  image_alt?: string
  cta_label?: string
  cta_url?: string
  secondary_cta_label?: string
  secondary_cta_url?: string
  settings?: Record<string, unknown>
  translations?: Translated
}

type MenuEntry = {
  label: string
  link_type: "custom" | "page" | "category"
  url?: string
  link_ref?: string
  translations?: Translated
}

const custom = (label: string, url: string, en: string, ar: string): MenuEntry => ({
  label,
  link_type: "custom",
  url,
  translations: { en: { label: en }, ar: { label: ar } },
})

/** A link to a content page. It appears in the menu once the page is published. */
const page = (label: string, slug: string, en: string, ar: string): MenuEntry => ({
  label,
  link_type: "page",
  link_ref: slug,
  translations: { en: { label: en }, ar: { label: ar } },
})

/** A link to a category page, by handle. */
const category = (label: string, handle: string, en: string, ar: string): MenuEntry => ({
  label,
  link_type: "category",
  link_ref: handle,
  translations: { en: { label: en }, ar: { label: ar } },
})

/**
 * The shop's questions and answers, in order. What only the business can
 * answer is left in [brackets].
 */
const FAQ: { question: string; answer: string; translations: Translated }[] = [
  {
    question: "איזו מכונת תספורת מתאימה לי?",
    answer:
      "לעבודה במספרה: מכונה אלחוטית עם מנוע חזק שמחזיקה יום עבודה. לבית: מכונה קלה עם סט מסרקי אורך. אפשר לסנן לפי מותג ומחיר, ולשאול אותנו בוואטסאפ.",
    translations: {
      en: {
        question: "Which clipper is right for me?",
        answer:
          "For work in a barbershop: a cordless clipper with a strong motor that lasts a full working day. For home: a light clipper with a set of guards. You can filter by brand and price, and ask us on WhatsApp.",
      },
      ar: {
        question: "أي ماكينة قص شعر تناسبني؟",
        answer:
          "للعمل في الصالون: ماكينة لاسلكية بمحرك قوي تصمد يوم عمل كامل. للبيت: ماكينة خفيفة مع طقم أمشاط قياس. يمكنكم التصفية حسب العلامة التجارية والسعر، وسؤالنا على واتساب.",
      },
    },
  },
  {
    question: "איך מקבלים את ההזמנה?",
    answer:
      "אוספים אותה מהמספרה בבוגרשוב 56, תל אביב. ניצור קשר כשההזמנה מוכנה לאיסוף. [שעות האיסוף].",
    translations: {
      en: {
        question: "How do I get my order?",
        answer:
          "You collect it at the barbershop, 56 Bograshov St., Tel Aviv. We'll contact you when it is ready. [Pickup hours].",
      },
      ar: {
        question: "كيف أستلم طلبي؟",
        answer:
          "تستلمونه من الصالون في شارع بوغراشوف 56، تل أبيب. سنتواصل معكم عندما يكون جاهزًا للاستلام. [ساعات الاستلام].",
      },
    },
  },
  {
    question: "איך משלמים?",
    answer: "משלמים במספרה כשאוספים את ההזמנה. [אמצעי התשלום במספרה].",
    translations: {
      en: {
        question: "How do I pay?",
        answer: "You pay at the barbershop when you collect your order. [Payment methods at the barbershop].",
      },
      ar: {
        question: "كيف أدفع؟",
        answer: "تدفعون في الصالون عند استلام الطلب. [طرق الدفع في الصالون].",
      },
    },
  },
  {
    question: "אפשר לשלם בתשלומים?",
    answer: "[ייקבע לפי חברת הסליקה שתיבחר].",
    translations: {
      en: {
        question: "Can I pay in installments?",
        answer: "[To be set by the payment provider that is chosen].",
      },
      ar: {
        question: "هل يمكن الدفع بالتقسيط؟",
        answer: "[يُحدَّد حسب شركة معالجة المدفوعات التي سيتم اختيارها].",
      },
    },
  },
  {
    question: "ואם המוצר לא מתאים?",
    answer: "[תנאי ההחזרה והביטול]. הפרטים המלאים בעמוד החזרות וביטולים.",
    translations: {
      en: {
        question: "What if the product isn't right for me?",
        answer: "[Return and cancellation terms]. Full details are on the Returns & cancellations page.",
      },
      ar: {
        question: "وماذا لو لم يناسبني المنتج؟",
        answer: "[شروط الإرجاع والإلغاء]. التفاصيل الكاملة في صفحة الإرجاع والإلغاء.",
      },
    },
  },
  {
    question: "יש אחריות על המכשירים?",
    answer: "[תנאי האחריות]. האחריות של כל מכשיר מופיעה בעמוד המוצר, תחת המפרט.",
    translations: {
      en: {
        question: "Do the devices come with a warranty?",
        answer: "[Warranty terms]. Each device's warranty is listed on its product page, under the specifications.",
      },
      ar: {
        question: "هل الأجهزة مشمولة بضمان؟",
        answer: "[شروط الضمان]. ضمان كل جهاز يظهر في صفحة المنتج، تحت المواصفات.",
      },
    },
  },
]

export type SeedContentOptions = {
  /** Publish the FAQ instead of leaving it in draft. The demo seed does. */
  publishFaq?: boolean
}

export default async function seedContent(
  { container }: ExecArgs,
  options: SeedContentOptions = {}
) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const cms: CmsModuleService = container.resolve(CMS_MODULE)

  // ── Languages ─────────────────────────────────────────────────────────────
  await ensureTranslationLocales(container)

  // ── Categories ────────────────────────────────────────────────────────────
  // A tree: the departments at the top, the categories products are filed
  // under below them.
  const { data: existingCategories } = await query.graph({
    entity: "product_category",
    fields: ["id", "handle", "parent_category_id"],
  })
  const categoryIds = new Map(existingCategories.map((c) => [c.handle, c.id]))

  const missingDepartments = DEPARTMENTS.filter((d) => !categoryIds.has(d.handle))
  if (missingDepartments.length) {
    const { result } = await createProductCategoriesWorkflow(container).run({
      input: {
        product_categories: missingDepartments.map((department) => ({
          name: department.name,
          handle: department.handle,
          description: department.description,
          is_active: true,
          is_internal: false,
          rank: DEPARTMENTS.findIndex((d) => d.handle === department.handle),
        })),
      },
    })
    for (const department of result) {
      categoryIds.set(department.handle, department.id)
    }
    await seedTranslations(
      container,
      "product_category",
      result.map((department) => ({
        id: department.id,
        translations: DEPARTMENTS.find((d) => d.handle === department.handle)?.translations,
      }))
    )
    logger.info(`Created ${result.length} shop departments.`)

    // Categories from before the departments existed move under the new
    // ones. A category the owner has already placed under another is left.
    const created = new Set<string>(missingDepartments.map((d) => d.handle))
    const topLevel = CATEGORIES.filter((category) =>
      existingCategories.some(
        (existing) => existing.handle === category.handle && !existing.parent_category_id
      )
    ).filter((category) => created.has(category.department))
    for (const category of topLevel) {
      await updateProductCategoriesWorkflow(container).run({
        input: {
          selector: { id: categoryIds.get(category.handle)! },
          update: {
            parent_category_id: categoryIds.get(category.department)!,
            rank: rankInDepartment(category.handle),
          },
        },
      })
    }
    if (topLevel.length) {
      logger.info(`Moved ${topLevel.length} categories under their departments.`)
    }
  }

  const missingCategories = CATEGORIES.filter((c) => !categoryIds.has(c.handle))
  if (missingCategories.length) {
    const { result } = await createProductCategoriesWorkflow(container).run({
      input: {
        product_categories: missingCategories.map((category) => ({
          name: category.name,
          handle: category.handle,
          description: category.description,
          is_active: true,
          is_internal: false,
          parent_category_id: categoryIds.get(category.department)!,
          rank: rankInDepartment(category.handle),
        })),
      },
    })
    for (const category of result) {
      categoryIds.set(category.handle, category.id)
    }
    await seedTranslations(
      container,
      "product_category",
      result.map((category) => ({
        id: category.id,
        translations: CATEGORIES.find((c) => c.handle === category.handle)?.translations,
      }))
    )
    logger.info(`Created ${result.length} product categories.`)
  }

  // ── Merchandising tags ────────────────────────────────────────────────────
  const { data: existingTags } = await query.graph({
    entity: "product_tag",
    fields: ["id", "value"],
  })
  const tagIds = new Map(existingTags.map((t) => [t.value, t.id]))
  const missingTags = MERCHANDISING_TAGS.filter((value) => !tagIds.has(value))
  if (missingTags.length) {
    const { result } = await createProductTagsWorkflow(container).run({
      input: { product_tags: missingTags.map((value) => ({ value })) },
    })
    for (const tag of result) {
      tagIds.set(tag.value, tag.id)
    }
    logger.info(`Created ${result.length} product tags.`)
  }

  // ── Site settings ─────────────────────────────────────────────────────────
  // The booking link and the address were supplied by the owner. Phone,
  // WhatsApp, Instagram, opening hours and Google review details are left
  // empty: the owner enters them in the admin. With no map address set, the
  // storefront draws the map from the street address.
  let [settings] = await cms.listSiteSettings({}, { take: 1 })
  if (!settings) {
    settings = await cms.createSiteSettings({
      store_name: "BONANZA",
      tagline: "BARBERSHOP & ACADEMY",
      title_template: "%s | BONANZA",
      default_meta_title: "BONANZA — מספרה, אקדמיה וחנות",
      default_meta_description: "מספרה, אקדמיה לספרים וחנות לציוד מקצועי ומוצרי טיפוח.",
      booking_url: BOOKING_URL,
      address: "בוגרשוב 56, תל אביב",
      shop_announcement: SHOP_ANNOUNCEMENT.he,
      newsletter_enabled: true,
    })
    await seedTranslations(container, "site_setting", [
      {
        id: settings.id,
        translations: {
          en: {
            address: "56 Bograshov St., Tel Aviv",
            default_meta_title: "BONANZA — Barbershop, Academy & Shop",
            default_meta_description:
              "A barbershop, a barber academy and a shop for professional equipment and grooming products.",
            shop_announcement: SHOP_ANNOUNCEMENT.en,
          },
          ar: {
            address: "شارع بوغراشوف 56، تل أبيب",
            default_meta_title: "BONANZA — صالون حلاقة، أكاديمية ومتجر",
            default_meta_description:
              "صالون حلاقة، أكاديمية للحلاقين ومتجر للمعدات الاحترافية ومنتجات العناية.",
            shop_announcement: SHOP_ANNOUNCEMENT.ar,
          },
        },
      },
    ])
    logger.info("Created site settings.")
  } else if (settings.shop_announcement == null) {
    // Settings saved before the shop had its own top bar.
    settings = await cms.updateSiteSettings({
      id: settings.id,
      shop_announcement: SHOP_ANNOUNCEMENT.he,
    })
    await seedTranslations(container, "site_setting", [
      {
        id: settings.id,
        translations: {
          en: { shop_announcement: SHOP_ANNOUNCEMENT.en },
          ar: { shop_announcement: SHOP_ANNOUNCEMENT.ar },
        },
      },
    ])
    logger.info("Added the shop announcement to the site settings.")
  }
  // Where the shop's "book an appointment" links lead: the link in the settings.
  const bookingUrl = settings.booking_url ?? null

  // ── Content pages (drafts) ────────────────────────────────────────────────
  const existingPages = await cms.listContentPages({}, { select: ["slug"], take: 500 })
  const pageSlugs = new Set(existingPages.map((existing) => existing.slug))
  const missingPages = PAGES.filter((candidate) => !pageSlugs.has(candidate.slug))
  if (missingPages.length) {
    const created = await cms.createContentPages(
      missingPages.map(({ slug, title }) => ({ slug, title, body: "", status: "draft" as const }))
    )
    await seedTranslations(
      container,
      "content_page",
      created.map((record) => ({
        id: record.id,
        translations: PAGES.find((candidate) => candidate.slug === record.slug)?.translations,
      }))
    )
    logger.info(`Created ${missingPages.length} draft content pages.`)
  }

  // ── Home page ─────────────────────────────────────────────────────────────
  const existingSections = await cms.listHomepageSections(
    { surface: "site" },
    { select: ["key"], take: 200 }
  )
  if (!existingSections.length) {
    // The page as approved, top to bottom. The storefront links to these keys
    // as anchors (`/#pricing`), so they are part of its contract.
    const layout: SectionSeed[] = [
      {
        type: "hero",
        key: "hero",
        title: "מספרה. אקדמיה. חנות.",
        subtitle: "קובעים תור, לומדים את המקצוע וקונים את הכלים. הכול במקום אחד.",
        image: HERO_PHOTO.path,
        image_alt: HERO_PHOTO.alt.he,
        cta_label: "קביעת תור אונליין",
        cta_url: BOOKING_URL,
        secondary_cta_label: "מחירון",
        secondary_cta_url: "/#pricing",
        translations: {
          en: {
            title: "Barbershop. Academy. Shop.",
            subtitle: "Book a chair, learn the craft and buy the tools. All in one place.",
            image_alt: HERO_PHOTO.alt.en,
            cta_label: "Book online",
            secondary_cta_label: "Price list",
          },
          ar: {
            title: "صالون حلاقة. أكاديمية. متجر.",
            subtitle: "احجزوا موعدًا، تعلّموا المهنة واشتروا الأدوات. كل شيء في مكان واحد.",
            image_alt: HERO_PHOTO.alt.ar,
            cta_label: "احجزوا موعدًا أونلاين",
            secondary_cta_label: "قائمة الأسعار",
          },
        },
      },
      // Opening hours, address and phone, read from the site settings.
      { type: "info_strip", key: "info" },
      // The shop's story, in the owner's words, beside the photograph of the
      // shop front. The title is the opening quote.
      {
        type: "about",
        key: "about",
        subtitle: "הסיפור",
        title: "”כל תספורת מתחילה בשיחה. רק אחרי שמבינים מה מתאים לך, מתחילים לעבוד.“",
        body: [
          "בוננזה היא מספרת גברים קטנה בבוגרשוב 56, בלב תל אביב. אנחנו עובדים בקצב שמאפשר לכל לקוח זמן ותשומת לב מלאה, בלי פס ייצור.",
          "אנחנו מתמחים בפיידים, טייפר, עבודת מספריים לשיער ארוך ועיצוב זקן. כל תספורת כוללת ייעוץ, שטיפה, עיצוב והמלצה על המוצר הנכון לבית.",
        ].join("\n\n"),
        image: ABOUT_PHOTO.path,
        image_alt: ABOUT_PHOTO.alt.he,
        translations: {
          en: {
            subtitle: "Our story",
            title:
              "“Every haircut starts with a conversation. Only once we understand what suits you do we start working.”",
            body: [
              "Bonanza is a small men's barbershop at 56 Bograshov St., in the heart of Tel Aviv. We work at a pace that gives every customer time and full attention, with no production line.",
              "We specialise in fades, tapers, scissor work for long hair and beard styling. Every haircut includes a consultation, a wash, styling and a recommendation for the right product to use at home.",
            ].join("\n\n"),
            image_alt: ABOUT_PHOTO.alt.en,
          },
          ar: {
            subtitle: "حكايتنا",
            title: "”كل قصة شعر تبدأ بحديث. فقط بعد أن نفهم ما يناسبك، نبدأ العمل.“",
            body: [
              "بونانزا صالون حلاقة رجالي صغير في شارع بوغراشوف 56، في قلب تل أبيب. نعمل بوتيرة تمنح كل زبون الوقت والاهتمام الكامل، بلا خط إنتاج.",
              "نتخصص في قصات الفيد والتيبر، قص الشعر الطويل بالمقص وتهذيب اللحية. كل قصة تشمل استشارة، غسل الشعر، تصفيفه وتوصية بالمنتج المناسب للبيت.",
            ].join("\n\n"),
            image_alt: ABOUT_PHOTO.alt.ar,
          },
        },
      },
      // The groups and prices come from the Price list tab.
      {
        type: "pricing",
        key: "pricing",
        subtitle: "שירותי המספרה",
        title: "מחירון",
        body: "המחירים כוללים מע״מ.",
        cta_label: "קביעת תור אונליין",
        cta_url: BOOKING_URL,
        translations: {
          en: {
            subtitle: "Barbershop services",
            title: "Price list",
            body: "Prices include VAT.",
            cta_label: "Book online",
          },
          ar: {
            subtitle: "خدمات الصالون",
            title: "قائمة الأسعار",
            body: "الأسعار تشمل ضريبة القيمة المضافة.",
            cta_label: "احجزوا موعدًا أونلاين",
          },
        },
      },
      {
        type: "product_rail",
        key: "shop",
        title: "החנות",
        subtitle: "ציוד מקצועי ומוצרי טיפוח",
        cta_label: "לכל המוצרים",
        cta_url: "/products",
        settings: {
          product_source: { type: "tag", id: tagIds.get("featured")! },
          limit: 4,
        },
        translations: {
          en: {
            title: "The shop",
            subtitle: "Professional equipment and grooming products",
            cta_label: "All products",
          },
          ar: {
            title: "المتجر",
            subtitle: "معدات احترافية ومنتجات عناية",
            cta_label: "كل المنتجات",
          },
        },
      },
      {
        type: "academy",
        key: "academy",
        subtitle: "BONANZA ACADEMY",
        title: "מקצוע לומדים מהידיים.",
        body: "קורסים וסדנאות לספרים בתחילת הדרך ולספרים מנוסים.",
        // The Academy page is a draft until its text is written and published.
        cta_label: "לפרטים על האקדמיה",
        cta_url: "/academy",
        secondary_cta_label: "דברו איתנו",
        secondary_cta_url: "/#contact",
        translations: {
          en: {
            title: "A craft you learn hands-on.",
            body: "Courses and workshops for new and experienced barbers.",
            cta_label: "About the academy",
            secondary_cta_label: "Talk to us",
          },
          ar: {
            title: "مهنة تُتعلَّم باليدين.",
            body: "دورات وورش عمل للحلاقين المبتدئين وذوي الخبرة.",
            cta_label: "تفاصيل عن الأكاديمية",
            secondary_cta_label: "تواصلوا معنا",
          },
        },
      },
      // The photographs come from the Gallery tab: the ones marked for the home page.
      {
        type: "gallery",
        key: "gallery",
        subtitle: "גלריה",
        title: "עבודות",
        cta_label: "לכל העבודות",
        cta_url: "/gallery",
        settings: { limit: 4 },
        translations: {
          en: { subtitle: "Gallery", title: "Our work", cta_label: "See all work" },
          ar: { subtitle: "المعرض", title: "أعمالنا", cta_label: "كل الأعمال" },
        },
      },
      // The reviews come from the Reviews tab; the score and link from the settings.
      {
        type: "reviews",
        key: "reviews",
        subtitle: "ביקורות בגוגל",
        title: "מה הלקוחות אומרים",
        settings: { limit: 3 },
        translations: {
          en: { subtitle: "Google reviews", title: "What customers say" },
          ar: { subtitle: "تقييمات جوجل", title: "ماذا يقول الزبائن" },
        },
      },
    ]

    // Ready to use but switched off: the owner turns one on with "Show on the
    // site" in the admin.
    const hidden: SectionSeed[] = [
      {
        type: "categories",
        key: "categories",
        title: "קטגוריות",
        settings: { limit: 8 },
        translations: { en: { title: "Categories" }, ar: { title: "الفئات" } },
      },
      {
        type: "banner_slot",
        key: "promo-primary",
        settings: { banner_placement: "home_primary" },
      },
      {
        type: "product_rail",
        key: "best-sellers",
        title: "הנמכרים ביותר",
        settings: {
          product_source: { type: "tag", id: tagIds.get("best-seller")! },
          limit: 4,
        },
        translations: { en: { title: "Best sellers" }, ar: { title: "الأكثر مبيعًا" } },
      },
      {
        type: "product_rail",
        key: "new-arrivals",
        title: "חדש על המדף",
        cta_label: "לכל החדשים",
        cta_url: "/products?sort=newest",
        settings: { product_source: { type: "newest" }, limit: 4 },
        translations: {
          en: { title: "New arrivals", cta_label: "All new arrivals" },
          ar: { title: "وصل حديثًا", cta_label: "كل الجديد" },
        },
      },
      {
        type: "brands",
        key: "brands",
        title: "המותגים שלנו",
        cta_label: "לכל המותגים",
        cta_url: "/brands",
        settings: { limit: 8 },
        translations: {
          en: { title: "Our brands", cta_label: "All brands" },
          ar: { title: "علاماتنا التجارية", cta_label: "كل العلامات التجارية" },
        },
      },
      {
        type: "product_rail",
        key: "deals",
        title: "מבצעים",
        cta_label: "לכל המבצעים",
        cta_url: "/products?sale=1",
        settings: { product_source: { type: "on_sale" }, limit: 4 },
        translations: {
          en: { title: "Deals", cta_label: "All deals" },
          ar: { title: "عروض", cta_label: "كل العروض" },
        },
      },
      {
        type: "product_rail",
        key: "pro-equipment",
        title: "ציוד מקצועי למספרה",
        cta_label: "לקטגוריה",
        cta_url: "/categories/professional-equipment",
        settings: {
          product_source: {
            type: "category",
            id: categoryIds.get("professional-equipment")!,
          },
          limit: 4,
        },
        translations: {
          en: { title: "Professional barbershop equipment", cta_label: "View category" },
          ar: { title: "معدات احترافية لصالون الحلاقة", cta_label: "إلى الفئة" },
        },
      },
      {
        type: "banner_slot",
        key: "promo-secondary",
        settings: { banner_placement: "home_secondary" },
      },
      {
        type: "newsletter",
        key: "newsletter",
        title: "נשארים מעודכנים",
        subtitle: "מוצרים חדשים ומבצעים, ישירות למייל.",
        translations: {
          en: { title: "Stay in the loop", subtitle: "New products and deals, straight to your inbox." },
          ar: { title: "ابقوا على اطلاع", subtitle: "منتجات جديدة وعروض، مباشرة إلى بريدكم." },
        },
      },
    ]

    const seeds = [
      ...layout.map((section) => ({ ...section, is_visible: true })),
      ...hidden.map((section) => ({ ...section, is_visible: false })),
    ]
    const images = await uploadSeedAssets(
      container,
      seeds.flatMap((section) => (section.image ? [section.image] : []))
    )
    const created = await cms.createHomepageSections(
      seeds.map(({ image, translations: _translations, ...section }, index) => {
        const imageUrl = image ? images.get(image) : undefined
        return {
          ...section,
          // An alt text without its picture would describe nothing.
          image_alt: imageUrl ? section.image_alt : undefined,
          image_url: imageUrl,
          surface: "site" as const,
          status: "published" as const,
          rank: index * 10,
        }
      })
    )
    await seedTranslations(
      container,
      "homepage_section",
      created.map((record) => ({
        id: record.id,
        translations: seeds.find((section) => section.key === record.key)?.translations,
      }))
    )
    logger.info(
      `Created ${layout.length} home page sections, and ${hidden.length} more that are switched off.`
    )
  }

  // ── Shop home page ────────────────────────────────────────────────────────
  // The shop is served on its own address and has its own home page. Its two
  // photographs are the ones the site's hero and About sections show.
  const [anyShopSection] = await cms.listHomepageSections(
    { surface: "shop" },
    { select: ["id"], take: 1 }
  )
  if (!anyShopSection) {
    const sitePhotos = await cms.listHomepageSections(
      { surface: "site", key: ["hero", "about"] },
      { select: ["key", "image_url", "image_alt"] }
    )
    /**
     * The picture a site section shows. Its seeded description is translated;
     * a description the owner has rewritten since is reused as written.
     */
    const reuse = (key: string, photo: Photo) => {
      const section = sitePhotos.find((candidate) => candidate.key === key)
      if (!section?.image_url) {
        return { fields: {}, en: {}, ar: {} }
      }
      const seeded = section.image_alt === photo.alt.he
      return {
        fields: { image_url: section.image_url, image_alt: section.image_alt ?? undefined },
        en: seeded ? { image_alt: photo.alt.en } : {},
        ar: seeded ? { image_alt: photo.alt.ar } : {},
      }
    }
    const hero = reuse("hero", HERO_PHOTO)
    const about = reuse("about", ABOUT_PHOTO)
    const booking = bookingUrl
      ? { cta_label: "קביעת תור במספרה", cta_url: bookingUrl }
      : {}

    const shop: (Omit<SectionSeed, "image"> & { image_url?: string })[] = [
      {
        type: "shop_hero",
        key: "shop-hero",
        subtitle: "Tools of the Trade.",
        title: "הכלים של\nהמקצוענים.",
        body: "ציוד מקצועי ומוצרי טיפוח, מהמספרה של BONANZA בתל אביב.",
        ...hero.fields,
        cta_label: "לכל המוצרים",
        cta_url: "/products",
        secondary_cta_label: "למבצעים",
        secondary_cta_url: "/products?sale=1",
        settings: { product_source: { type: "tag", id: tagIds.get("featured")! }, limit: 3 },
        translations: {
          en: {
            title: "The tools of\nthe pros.",
            body: "Professional equipment and grooming products, from the BONANZA barbershop in Tel Aviv.",
            cta_label: "All products",
            secondary_cta_label: "Deals",
            ...hero.en,
          },
          ar: {
            subtitle: "أدوات المهنة.",
            title: "أدوات\nالمحترفين.",
            body: "معدات احترافية ومنتجات عناية، من صالون BONANZA في تل أبيب.",
            cta_label: "كل المنتجات",
            secondary_cta_label: "إلى العروض",
            ...hero.ar,
          },
        },
      },
      {
        type: "product_slider",
        key: "shop-slider",
        title: "הנמכר ביותר",
        settings: { product_source: { type: "tag", id: tagIds.get("best-seller")! }, limit: 3 },
        translations: { en: { title: "Best sellers" }, ar: { title: "الأكثر مبيعًا" } },
      },
      {
        type: "categories",
        key: "shop-categories",
        title: "קנו לפי קטגוריה",
        settings: { limit: 8 },
        translations: { en: { title: "Shop by category" }, ar: { title: "تسوّقوا حسب الفئة" } },
      },
      {
        // The tab labels live in `settings`, which is not translatable: they
        // show in Hebrew in every language.
        type: "product_tabs",
        key: "shop-products",
        title: "מוצרים",
        settings: {
          tabs: [
            { label: "הנמכרים ביותר", product_source: { type: "tag", id: tagIds.get("best-seller")! } },
            { label: "חדשים", product_source: { type: "newest" } },
            { label: "מבצעים", product_source: { type: "on_sale" } },
          ],
          limit: 4,
        },
        translations: { en: { title: "Products" }, ar: { title: "المنتجات" } },
      },
      {
        type: "editorial",
        key: "shop-editorial",
        subtitle: "מהמספרה לחנות",
        title: "קונים כאן,\nמסתפרים בבוגרשוב 56.",
        body: "יש שאלה על מוצר? הספרים שלנו עונים בוואטסאפ. את ההזמנה אוספים מהמספרה ומשלמים באיסוף.",
        ...about.fields,
        ...booking,
        secondary_cta_label: "לאתר המספרה",
        secondary_cta_url: "site:/",
        translations: {
          en: {
            subtitle: "From the barbershop to the shop",
            title: "Shop here,\nget your cut at 56 Bograshov.",
            body: "A question about a product? Our barbers answer on WhatsApp. You collect your order at the barbershop and pay on pickup.",
            cta_label: bookingUrl ? "Book at the barbershop" : undefined,
            secondary_cta_label: "Visit the barbershop site",
            ...about.en,
          },
          ar: {
            subtitle: "من الصالون إلى المتجر",
            title: "تسوّقوا هنا،\nواحلقوا في بوغراشوف 56.",
            body: "لديكم سؤال عن منتج؟ حلاقونا يجيبون على واتساب. وتستلمون الطلب من الصالون وتدفعون عند الاستلام.",
            cta_label: bookingUrl ? "احجزوا موعدًا في الصالون" : undefined,
            secondary_cta_label: "إلى موقع الصالون",
            ...about.ar,
          },
        },
      },
      {
        type: "brands",
        key: "shop-brands",
        title: "המותגים בחנות",
        settings: { limit: 8 },
        translations: {
          en: { title: "Brands in the shop" },
          ar: { title: "العلامات التجارية في المتجر" },
        },
      },
      {
        // The questions come from the FAQ tab. The button opens WhatsApp with
        // the number in the site settings.
        type: "faq",
        key: "shop-faq",
        subtitle: "שאלות נפוצות",
        title: "שאלות\nלפני שקונים.",
        body: "לא מצאתם תשובה? הספרים שלנו עונים בוואטסאפ.",
        cta_label: "שאלו את הספר בוואטסאפ",
        translations: {
          en: {
            subtitle: "FAQ",
            title: "Questions\nbefore you buy.",
            body: "Didn't find an answer? Our barbers answer on WhatsApp.",
            cta_label: "Ask a barber on WhatsApp",
          },
          ar: {
            subtitle: "أسئلة شائعة",
            title: "أسئلة\nقبل الشراء.",
            body: "لم تجدوا إجابة؟ حلاقونا يجيبون على واتساب.",
            cta_label: "اسألوا الحلاق على واتساب",
          },
        },
      },
      {
        // One promise per line, written `title | text`.
        type: "promises",
        key: "shop-promises",
        body: [
          "מזמינים אונליין | המוצר נשמר לכם במספרה",
          "איסוף מהמספרה | בוגרשוב 56, תל אביב",
          "משלמים באיסוף | במספרה, כשאוספים את ההזמנה",
          "ייעוץ מספר בוואטסאפ | שאלה על מוצר? עונים לכם",
        ].join("\n"),
        translations: {
          en: {
            body: [
              "Order online | We keep it for you at the barbershop",
              "Pickup at the barbershop | 56 Bograshov St., Tel Aviv",
              "Pay on pickup | At the barbershop, when you collect",
              "Advice from a barber on WhatsApp | A question about a product? We'll answer",
            ].join("\n"),
          },
          ar: {
            body: [
              "اطلبوا أونلاين | نحتفظ بالمنتج لكم في الصالون",
              "استلام من الصالون | شارع بوغراشوف 56، تل أبيب",
              "الدفع عند الاستلام | في الصالون عند استلام الطلب",
              "استشارة حلاق على واتساب | سؤال عن منتج؟ نجيبكم",
            ].join("\n"),
          },
        },
      },
    ]

    const created = await cms.createHomepageSections(
      shop.map(({ translations: _translations, ...section }, index) => ({
        ...section,
        surface: "shop" as const,
        is_visible: true,
        status: "published" as const,
        rank: index * 10,
      }))
    )
    await seedTranslations(
      container,
      "homepage_section",
      created.map((record) => ({
        id: record.id,
        translations: shop.find((section) => section.key === record.key)?.translations,
      }))
    )
    logger.info(`Created ${created.length} shop home page sections.`)
  }

  // ── Menus ─────────────────────────────────────────────────────────────────
  // The site's two menus and the shop's two are each created while that
  // site's menus are empty.
  const labels: { id: string; translations?: Translated }[] = []
  const createMenu = async (
    menu: NavigationMenu,
    tree: { item: MenuEntry; children?: MenuEntry[] }[]
  ) => {
    for (const [index, { item, children }] of tree.entries()) {
      const { translations, ...parentData } = item
      const parent = await cms.createNavigationItems({ menu, rank: index * 10, ...parentData })
      labels.push({ id: parent.id, translations })
      if (children?.length) {
        const createdChildren = await cms.createNavigationItems(
          children.map(({ translations: _translations, ...child }, childIndex) => ({
            menu,
            parent_id: parent.id,
            rank: childIndex * 10,
            ...child,
          }))
        )
        createdChildren.forEach((child, childIndex) =>
          labels.push({ id: child.id, translations: children[childIndex].translations })
        )
      }
    }
  }

  const [anySiteLink] = await cms.listNavigationItems(
    { menu: ["header", "footer"] },
    { select: ["id"], take: 1 }
  )
  if (!anySiteLink) {
    // `/#…` links scroll to the home page section with that key. `/#contact`
    // is the contact block of the footer.
    await createMenu("header", [
      { item: custom("מחירון", "/#pricing", "Price list", "قائمة الأسعار") },
      // "/shop" is the shop's home page (on its own address when it has one).
      { item: custom("חנות", "/shop", "Shop", "المتجر") },
      { item: custom("עבודות", "/gallery", "Our work", "أعمالنا") },
      { item: custom("אקדמיה", "/#academy", "Academy", "الأكاديمية") },
      { item: custom("אודות", "/#about", "About", "من نحن") },
      { item: custom("צור קשר", "/#contact", "Contact", "اتصل بنا") },
    ])

    await createMenu("footer", [
      {
        item: custom("חנות", "/shop", "Shop", "المتجر"),
        children: [
          custom("כל המוצרים", "/products", "All products", "كل المنتجات"),
          custom("מבצעים", "/products?sale=1", "Deals", "عروض"),
          custom("מותגים", "/brands", "Brands", "العلامات التجارية"),
        ],
      },
      {
        item: custom("שירות לקוחות", "/account", "Customer service", "خدمة الزبائن"),
        children: [
          page("איסוף הזמנות", "shipping", "Order pickup", "استلام الطلبات"),
          page("החזרות וביטולים", "returns", "Returns & cancellations", "الإرجاع والإلغاء"),
          page("צור קשר", "contact", "Contact", "اتصل بنا"),
          custom("החשבון שלי", "/account", "My account", "حسابي"),
        ],
      },
      {
        item: custom("מידע", "/", "Information", "معلومات"),
        children: [
          page("אודות", "about", "About", "من نحن"),
          page("האקדמיה", "academy", "The Academy", "الأكاديمية"),
          page("תקנון האתר", "terms", "Terms of use", "شروط الاستخدام"),
          page("מדיניות פרטיות", "privacy", "Privacy policy", "سياسة الخصوصية"),
          page("הצהרת נגישות", "accessibility", "Accessibility statement", "بيان إمكانية الوصول"),
        ],
      },
    ])
    logger.info("Created header and footer menus.")
  }

  const [anyShopLink] = await cms.listNavigationItems(
    { menu: ["shop_header", "shop_footer"] },
    { select: ["id"], take: 1 }
  )
  if (!anyShopLink) {
    // The shop's menu row shows the departments first; these links follow them.
    await createMenu("shop_header", [
      { item: custom("חדש בחנות", "/products?sort=newest", "New in", "جديد في المتجر") },
      { item: custom("הנמכרים ביותר", "/products?tag=best-seller", "Best sellers", "الأكثر مبيعًا") },
      { item: custom("מבצעים", "/products?sale=1", "Deals", "عروض") },
    ])

    // One column per top-level link. `site:/…` leads to the barbershop site,
    // which is served on its own address.
    await createMenu("shop_footer", [
      {
        item: custom("החנות", "/products", "The shop", "المتجر"),
        children: [
          ...DEPARTMENTS.map((department) =>
            category(
              department.name,
              department.handle,
              department.translations.en.name,
              department.translations.ar.name
            )
          ),
          custom("מבצעים", "/products?sale=1", "Deals", "عروض"),
        ],
      },
      {
        item: custom("שירות לקוחות", "/account", "Customer service", "خدمة الزبائن"),
        children: [
          page("איסוף הזמנות", "shipping", "Order pickup", "استلام الطلبات"),
          page("החזרות וביטולים", "returns", "Returns & cancellations", "الإرجاع والإلغاء"),
          page("צור קשר", "contact", "Contact", "اتصل بنا"),
          custom("החשבון שלי", "/account", "My account", "حسابي"),
        ],
      },
      {
        // A Latin name: the same in every language.
        item: { label: "BONANZA", link_type: "custom", url: "site:/" },
        children: [
          custom("אתר המספרה", "site:/", "The barbershop", "موقع الصالون"),
          ...(bookingUrl
            ? [custom("קביעת תור", bookingUrl, "Book an appointment", "حجز موعد")]
            : []),
          custom("האקדמיה", "site:/#academy", "The Academy", "الأكاديمية"),
          custom("עבודות", "site:/gallery", "Our work", "أعمالنا"),
        ],
      },
    ])
    logger.info("Created the shop's menus.")
  }
  await seedTranslations(container, "navigation_item", labels)

  // ── Shop FAQ ──────────────────────────────────────────────────────────────
  // Drafts unless asked otherwise: the answers leave what only the business
  // can say in [brackets], to be written in before they are published.
  const [anyQuestion] = await cms.listFaqItems({}, { select: ["id"], take: 1 })
  if (!anyQuestion) {
    const created = await cms.createFaqItems(
      FAQ.map(({ question, answer }, index) => ({
        question,
        answer,
        status: options.publishFaq ? ("published" as const) : ("draft" as const),
        rank: index * 10,
      }))
    )
    await seedTranslations(
      container,
      "faq_item",
      created.map((item, index) => ({ id: item.id, translations: FAQ[index].translations }))
    )
    logger.info(
      `Created ${created.length} shop questions${options.publishFaq ? "" : " as drafts"}.`
    )
  }

  logger.info("Starter content is in place.")
}
