import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261125205309 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "faq_item" ("id" text not null, "question" text not null, "answer" text not null, "rank" integer not null default 0, "status" text check ("status" in ('draft', 'published')) not null default 'draft', "updated_by" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "faq_item_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_faq_item_deleted_at" ON "faq_item" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_faq_item_rank" ON "faq_item" ("rank") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "homepage_section" drop constraint if exists "homepage_section_type_check";`);

    this.addSql(`alter table if exists "navigation_item" drop constraint if exists "navigation_item_menu_check";`);

    this.addSql(`drop index if exists "IDX_homepage_section_rank";`);

    this.addSql(`alter table if exists "homepage_section" add column if not exists "surface" text check ("surface" in ('site', 'shop')) not null default 'site';`);
    this.addSql(`alter table if exists "homepage_section" add constraint "homepage_section_type_check" check("type" in ('hero', 'categories', 'product_rail', 'banner_slot', 'brands', 'academy', 'editorial', 'newsletter', 'info_strip', 'about', 'pricing', 'gallery', 'reviews', 'shop_hero', 'product_slider', 'product_tabs', 'faq', 'promises'));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_homepage_section_surface_rank" ON "homepage_section" ("surface", "rank") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "navigation_item" add constraint "navigation_item_menu_check" check("menu" in ('header', 'footer', 'shop_header', 'shop_footer'));`);

    this.addSql(`alter table if exists "site_setting" add column if not exists "shop_announcement" text null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "faq_item" cascade;`);

    this.addSql(`alter table if exists "homepage_section" drop constraint if exists "homepage_section_type_check";`);

    this.addSql(`alter table if exists "navigation_item" drop constraint if exists "navigation_item_menu_check";`);

    this.addSql(`drop index if exists "IDX_homepage_section_surface_rank";`);
    this.addSql(`alter table if exists "homepage_section" drop column if exists "surface";`);

    this.addSql(`alter table if exists "homepage_section" add constraint "homepage_section_type_check" check("type" in ('hero', 'categories', 'product_rail', 'banner_slot', 'brands', 'academy', 'editorial', 'newsletter', 'info_strip', 'about', 'pricing', 'gallery', 'reviews'));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_homepage_section_rank" ON "homepage_section" ("rank") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "navigation_item" add constraint "navigation_item_menu_check" check("menu" in ('header', 'footer'));`);

    this.addSql(`alter table if exists "site_setting" drop column if exists "shop_announcement";`);
  }

}
