"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import type { ComponentProps } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"
import { useServerAction } from "zsa-react"
import { Button } from "~/components/common/button"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "~/components/common/form"
import { H3 } from "~/components/common/heading"
import { Icon } from "~/components/common/icon"
import { Input } from "~/components/common/input"
import { Link } from "~/components/common/link"
import { Stack } from "~/components/common/stack"
import { TextArea } from "~/components/common/textarea"
import { updateDealsSettings } from "~/server/admin/settings/actions"
import { cx } from "~/utils/cva"

const formSchema = z.object({
  title: z.string().min(1, "Page title is required"),
  description: z.string().min(1, "Page description is required"),
})

type DealsSettingsFormProps = ComponentProps<"form"> & {
  initialTitle: string
  initialDescription: string
}

export function DealsSettingsForm({
  className,
  initialTitle,
  initialDescription,
  ...props
}: DealsSettingsFormProps) {
  const router = useRouter()

  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: initialTitle,
      description: initialDescription,
    },
  })

  const updateAction = useServerAction(updateDealsSettings, {
    onSuccess: () => {
      toast.success("Deals page settings updated")
      router.refresh()
    },
    onError: ({ err }) => {
      toast.error(err.message)
    },
  })

  const onSubmit = form.handleSubmit(data => {
    updateAction.execute(data)
  })

  return (
    <Form {...form}>
      <Stack className="justify-between">
        <H3 className="flex-1 truncate">Deals Page Settings</H3>

        <Button
          variant="secondary"
          size="sm"
          prefix={<Icon name="lucide/arrow-up-right" />}
          asChild
        >
          <Link href="/deals" target="_blank">
            View /deals
          </Link>
        </Button>
      </Stack>

      <form
        onSubmit={onSubmit}
        className={cx("grid gap-4 max-w-2xl", className)}
        noValidate
        {...props}
      >
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Page Title (H1 &amp; SEO Title)</FormLabel>
              <FormControl>
                <Input placeholder="Black Friday deals on Sales Tools" {...field} />
              </FormControl>
              <FormDescription>
                Shown as the main heading and browser/SEO title on /deals. Change this anytime
                (e.g., to &ldquo;Sales Tools Deals &amp; Discount Codes&rdquo; after Black Friday).
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Page Description (Subtitle &amp; Meta Description)</FormLabel>
              <FormControl>
                <TextArea rows={3} placeholder="Save on top cold email tools..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex items-center gap-3 pt-2">
          <Button type="submit" isPending={updateAction.isPending}>
            Save Settings
          </Button>
        </div>
      </form>
    </Form>
  )
}
