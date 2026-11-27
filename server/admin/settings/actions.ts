"use server"

import { revalidatePath, revalidateTag } from "next/cache"
import { z } from "zod"
import { adminProcedure } from "~/lib/safe-actions"
import { DEALS_DESCRIPTION_KEY, DEALS_TITLE_KEY } from "~/server/web/settings/queries"
import { db } from "~/services/db"

export const dealsSettingsSchema = z.object({
  title: z.string().min(1, "Page title is required"),
  description: z.string().min(1, "Page description is required"),
})

export const updateDealsSettings = adminProcedure
  .createServerAction()
  .input(dealsSettingsSchema)
  .handler(async ({ input: { title, description } }) => {
    await db.$transaction([
      db.siteSetting.upsert({
        where: { key: DEALS_TITLE_KEY },
        update: { value: title.trim() },
        create: { key: DEALS_TITLE_KEY, value: title.trim() },
      }),
      db.siteSetting.upsert({
        where: { key: DEALS_DESCRIPTION_KEY },
        update: { value: description.trim() },
        create: { key: DEALS_DESCRIPTION_KEY, value: description.trim() },
      }),
    ])

    revalidateTag("site-settings")
    revalidateTag("deals-settings")
    revalidatePath("/deals")

    return { title: title.trim(), description: description.trim() }
  })
