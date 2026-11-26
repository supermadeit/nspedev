// Uniform "{sports}" nav control — dropped into the same spot on every
// sport's rankings/matchups page (WorldCupApp.tsx for NFL, SportSeasonPage.tsx
// for NBA/MLB/NHL) and next to {HOMEPAGE} on the charts page, so a visitor
// can jump straight from any one of these pages to any other sport without
// routing back through the homepage first. Standalone styling (not importing
// any host page's own `C` palette, since the three host files don't share
// one) — just the app's usual cyan accent + dark panel, consistent with
// every other small popover in the app (the homepage's own mobile {sports}
// toggle, the mobile leaderboard, etc).
import { useEffect, useRef, useState } from 'react'

export type SportKey = 'nfl' | 'nba' | 'mlb' | 'nhl'

const RANKINGS_LINKS: { sport: SportKey; href: string; label: string }[] = [
  { sport: 'nfl', href: '/nfl.season', label: 'nfl.season' },
  { sport: 'nba', href: '/nba.season', label: 'nba.season' },
  { sport: 'mlb', href: '/mlb.playoffs', label: 'mlb.playoffs' },
  { sport: 'nhl', href: '/nhl.season', label: 'nhl.season' },
]

// Charts pages stay on charts pages when switching sport, same as rankings
// pages stay on rankings pages. NFL's route is still the original bare
// "/charts" (no "nfl." prefix, predates the other three existing at all) —
// not worth a route migration just for naming symmetry — but its *label* in
// this menu reads "nfl.charts" to match the other three's uniform
// "{sport}.charts" naming, even though the URL itself stays "/charts".
const CHARTS_LINKS: { sport: SportKey; href: string; label: string }[] = [
  { sport: 'nfl', href: '/charts', label: 'nfl.charts' },
  { sport: 'nba', href: '/nba.charts', label: 'nba.charts' },
  { sport: 'mlb', href: '/mlb.charts', label: 'mlb.charts' },
  { sport: 'nhl', href: '/nhl.charts', label: 'nhl.charts' },
]

// Exported for pages that want a direct, non-popup {charts} link next to
// their {sports} switcher (rankings/matchups pages, per the owner's
// 2026-09-30 ask) rather than the full switcher UI — they already know
// their own sport, so no popup/choice is needed, just "go to my charts page."
export function chartsHrefFor(sport: SportKey): string {
  return CHARTS_LINKS.find((l) => l.sport === sport)?.href ?? '/charts'
}

// {team.metrics} — mlb joined nfl/nba/nhl 2026-10-01 (its original "no
// opponent side" gap got a dedicated mlb engine, not retrofitted onto the
// team feed that gap was about). All four sports now covered, same as
// CHARTS_LINKS/RANKINGS_LINKS.
const METRICS_LINKS: { sport: SportKey; href: string; label: string }[] = [
  { sport: 'nfl', href: '/nfl.team.metrics', label: 'nfl.team.metrics' },
  { sport: 'nba', href: '/nba.team.metrics', label: 'nba.team.metrics' },
  { sport: 'mlb', href: '/mlb.team.metrics', label: 'mlb.team.metrics' },
  { sport: 'nhl', href: '/nhl.team.metrics', label: 'nhl.team.metrics' },
]

export function metricsHrefFor(sport: SportKey): string | undefined {
  return METRICS_LINKS.find((l) => l.sport === sport)?.href
}

const ACCENT = 'oklch(0.85 0.15 195)'

// `current` is left off the list (no point linking a page to itself) —
// omitted entirely (e.g. from the homepage's {matchups} entry point, or the
// charts page, neither of which is itself "a sport page") to show all four
// instead.
// `label` overrides the trigger button's own text — "sports" everywhere this
// is a lateral nav control on a page that's already a specific sport
// ({nfl.rankings}'s old slot, each SportSeasonPage, {HOMEPAGE} next to
// {sports} on the charts page), "matchups" on the homepage itself, where
// it's the discovery entry point into this whole feature rather than a
// same-page switch.
// `direction` picks which way the menu opens — "down" (default) for every
// per-page header placement, which all sit near the top of the screen;
// "up" for the homepage's {matchups} entry point specifically, which sits
// near the BOTTOM of the screen on both platforms, where a downward-opening
// menu would either run off-screen or read backwards.
// `variant` picks which link set to switch between — "rankings" (default)
// for every sport's rankings/matchups page, "charts" for every sport's
// {chart} page, "metrics" for {team.metrics} (all four sports as of
// 2026-10-01) — so switching sport from any one of these lands on the same
// kind of page for the next sport, not a different one.
// `triggerSizePx` overrides the closed-button text size — 14px everywhere by
// default (unchanged), but the homepage's {charts}/{matchups} pair use 15px
// so they read the same size as the {chart} title text on the page they
// actually link to, rather than looking a size smaller by comparison.
// `align` picks which way the menu opens horizontally — "right" (default,
// unchanged) anchors the menu's right edge to the trigger's, so it opens
// *leftward*; "left" anchors the menu's left edge instead, opening
// *rightward*. Needed wherever a trigger sits close enough to the left
// edge of a narrow mobile viewport that opening leftward runs the menu
// off-screen (owner report, 2026-10-19 — team.metrics' {sports} and the
// homepage mobile corner's {charts}, both left-aligned/leftmost triggers
// with little room to their left on mobile; every other placement has
// enough room to spare and is left on the default).
export function SportsSwitcher({
  current,
  label = 'sports',
  direction = 'down',
  variant = 'rankings',
  triggerSizePx = 14,
  align = 'right',
  disabled = false,
}: {
  current?: SportKey
  label?: string
  direction?: 'up' | 'down'
  variant?: 'rankings' | 'charts' | 'metrics'
  triggerSizePx?: number
  align?: 'left' | 'right'
  /** Greyed-out, non-opening trigger — the homepage's under-construction
   * mode (see SITE_UNDER_CONSTRUCTION in App.tsx). */
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [open])

  const linkSet = variant === 'charts' ? CHARTS_LINKS : variant === 'metrics' ? METRICS_LINKS : RANKINGS_LINKS
  const others = linkSet.filter((l) => l.sport !== current)

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        disabled={disabled}
        title={disabled ? 'under construction — temporarily unavailable' : undefined}
        className="font-mono font-bold underline hover:opacity-80 transition-opacity whitespace-nowrap"
        style={
          disabled
            ? { color: 'oklch(0.42 0 0)', fontSize: `${triggerSizePx}px`, opacity: 1, cursor: 'not-allowed' }
            : { color: ACCENT, fontSize: `${triggerSizePx}px` }
        }
        aria-label="Switch sport"
      >
        {`{${label}}`}
      </button>
      {open && (
        <div
          className={`absolute z-30 flex flex-col gap-2 rounded px-3 py-2 ${align === 'left' ? 'left-0 items-start' : 'right-0 items-end'} ${direction === 'up' ? 'bottom-[26px]' : 'top-[26px]'}`}
          style={{ backgroundColor: 'oklch(0.14 0 0)', border: '1px solid oklch(0.28 0 0)' }}
        >
          {others.map((l) => (
            <a
              key={l.sport}
              href={l.href}
              className="font-mono font-bold text-[13px] underline hover:opacity-80 transition-opacity whitespace-nowrap"
              style={{ color: ACCENT }}
            >
              {`{${l.label}}`}
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
