import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react"
import { Toaster as Sonner, type ToasterProps } from "sonner"

const Toaster = ({ theme = "light", ...props }: ToasterProps) => {
  return (
    <Sonner
      theme={theme}
      className="toaster group"
      icons={{
        // Toasts sit on the card surface (no rich fills); the icon alone carries the status colour.
        success: <CircleCheckIcon className="size-4 text-success-fg" />,
        info: <InfoIcon className="size-4 text-text-2" />,
        warning: <TriangleAlertIcon className="size-4 text-warning" />,
        error: <OctagonXIcon className="size-4 text-destructive" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          "--width": "var(--toast-width)", // as wide as the sidebar allows (main.css)
          fontFamily: "inherit", // Sonner sets its own system font
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      // Sonner's own description grey outranks a plain class, hence the "!".
      toastOptions={{ classNames: { description: "text-text-2!" } }}
      {...props}
    />
  )
}

export { Toaster }
