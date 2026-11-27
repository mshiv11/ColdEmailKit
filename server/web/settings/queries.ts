import { unstable_cacheLife as cacheLife, unstable_cacheTag as cacheTag } from "next/cache"
import { config } from "~/config"
import { db } from "~/services/db"

export const DEALS_TITLE_KEY = "deals_title"
export const DEALS_DESCRIPTION_KEY = "deals_description"

export const DEFAULT_DEALS_TITLE = "Black Friday deals on Sales Tools"
export const DEFAULT_DEALS_DESCRIPTION = `Save on top cold email, lead generation, and sales outreach software with verified Black Friday deals and exclusive coupon codes on ${config.site.name}.`

export const getDealsPageSettings = async () => {
  "use cache"

  cacheTag("site-settings", "deals-settings")
  cacheLife("max")

  const settings = await db.siteSetting.findMany({
    where: { key: { in: [DEALS_TITLE_KEY, DEALS_DESCRIPTION_KEY] } },
  })

  const map = new Map(settings.map(s => [s.key, s.value]))

  return {
    title: map.get(DEALS_TITLE_KEY)?.trim() || DEFAULT_DEALS_TITLE,
    description: map.get(DEALS_DESCRIPTION_KEY)?.trim() || DEFAULT_DEALS_DESCRIPTION,
  }
}
