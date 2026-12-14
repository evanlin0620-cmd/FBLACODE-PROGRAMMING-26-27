import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"
import { Loader2 } from "lucide-react"

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow,transform,scale] duration-100 ease-snappy active:duration-[160ms] not-focus-visible:active:scale-[0.97] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-[color-mix(in_srgb,var(--primary)_86%,black)]",
        destructive:
          "bg-destructive text-white hover:bg-[color-mix(in_srgb,var(--destructive)_86%,black)] focus-visible:ring-destructive/20 dark:bg-destructive/60 dark:focus-visible:ring-destructive/40",
        outline:
          "border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost:
          "hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3 [--h:2.25rem]",
        xs: "h-6 gap-1 rounded-md px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3 [--h:1.5rem]",
        sm: "h-8 gap-1.5 rounded-md px-3 has-[>svg]:px-2.5 [--h:2rem]",
        lg: "h-10 rounded-md px-6 has-[>svg]:px-4 [--h:2.5rem]",
        icon: "size-9",
        "icon-xs": "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

/**
 * Morph to a spinner while `pending`: the button keeps its box (nothing around it moves) and a clip-path pulls it in
 * to a circle the button's height, with a spinner inside. The label stays in the DOM, so its accessible name holds,
 * and aria-busy says it's working. Pass `pending` (even false) only on buttons that send something.
 */
const morph =
  "relative [clip-path:inset(-6px_-6px_round_0px)] transition-[color,background-color,border-color,box-shadow,transform,scale,clip-path] duration-150 data-[pending=true]:duration-200 data-[pending=true]:text-transparent data-[pending=true]:[clip-path:inset(max(0px,calc(50%_-_var(--h)/2))_calc(50%_-_var(--h)/2)_round_var(--h))] data-[pending=true]:opacity-100!"

const spinnerTone = {
  default: "text-primary-foreground",
  destructive: "text-white",
  outline: "text-foreground",
  secondary: "text-secondary-foreground",
  ghost: "text-foreground",
  link: "text-primary",
}

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  pending,
  disabled,
  children,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    pending?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"
  const morphs = pending !== undefined && !asChild

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-pending={morphs ? pending : undefined}
      aria-busy={pending || undefined}
      disabled={disabled || pending}
      className={cn(buttonVariants({ variant, size, className }), morphs && morph)}
      {...props}
    >
      {morphs ? (
        <>
          {children}
          {pending && (
            <span className={cn("absolute inset-0 grid place-items-center", spinnerTone[variant ?? "default"])} aria-hidden>
              <Loader2 className="size-4 animate-spin" />
            </span>
          )}
        </>
      ) : (
        children
      )}
    </Comp>
  )
}

export { Button, buttonVariants }
