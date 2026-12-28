import Link from "next/link"
import { ArrowRightIcon, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { Card } from "@/components/admin/ui"

// One page on the Overview: the whole card opens it. `actions` are buttons on
// its right side, beside the link and not in it.
export function PageCard({ href, icon: Icon, title, badge, description, note, actions }: {
  href: string
  icon: LucideIcon
  title: string
  badge?: React.ReactNode
  description: string
  note?: string
  actions?: React.ReactNode
}) {
  return (
    <div className="relative">
      <Link href={href} className="group block h-full rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal">
        <Card
          className={cn(
            "flex h-full items-start gap-4 p-5 transition-[border-color,box-shadow] group-hover:border-teal/40 group-hover:shadow-[0_4px_16px_-6px_rgba(0,16,27,0.12)]",
            actions && "pr-28",
          )}
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-mint text-teal-deep">
            <Icon className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className="min-w-0 font-heading text-[1.0625rem] font-semibold break-words text-ink">{title}</span>
                {badge}
              </span>
              {!actions && <ArrowRightIcon className="size-4 shrink-0 text-slate/50 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-deep" aria-hidden />}
            </span>
            <span className="mt-1 block text-sm leading-relaxed break-words text-slate">{description}</span>
            {note && <span className="mt-3 block text-xs text-slate/80">{note}</span>}
          </span>
        </Card>
      </Link>
      {actions && <div className="absolute top-1/2 right-3 flex -translate-y-1/2 items-center gap-0.5">{actions}</div>}
    </div>
  )
}
