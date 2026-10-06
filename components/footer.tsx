import { LogoMark } from "@/components/logo"
import { APP_NAME, COPYRIGHT_YEAR } from "@/lib/constants"

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border/70">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <LogoMark className="size-7 rounded-lg" />
          <div>
            <p className="text-sm font-semibold tracking-tight">{APP_NAME}</p>
            <p className="text-sm text-muted-foreground">Fast, simple image conversion.</p>
          </div>
        </div>
        <div className="flex flex-col gap-2 text-sm text-muted-foreground sm:items-end">
          <nav aria-label="Footer" className="flex gap-5">
            <a href="#privacy" className="rounded-sm hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              Privacy
            </a>
            <a href="https://github.com" target="_blank" rel="noreferrer" className="rounded-sm hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              GitHub
            </a>
          </nav>
          <p>© {COPYRIGHT_YEAR} {APP_NAME}</p>
        </div>
      </div>
    </footer>
  )
}
