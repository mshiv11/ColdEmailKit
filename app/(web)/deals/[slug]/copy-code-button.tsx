"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/common/button"
import { Icon } from "~/components/common/icon"

type CopyCodeButtonProps = {
  code: string
}

export const CopyCodeButton = ({ code }: CopyCodeButtonProps) => {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      toast.success(`Copied code "${code}" to clipboard`)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error("Failed to copy discount code")
    }
  }

  return (
    <Button
      type="button"
      variant="secondary"
      size="md"
      onClick={handleCopy}
      prefix={
        copied ? (
          <Icon name="lucide/check" className="size-4" />
        ) : (
          <Icon name="lucide/square-percent" className="size-4" />
        )
      }
    >
      {copied ? "Copied" : "Copy code"}
    </Button>
  )
}
