import { createContext, isValidElement, useContext, useState, useEffect, useLayoutEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import hitlistData from '@/assets/data/hitlist.json'
import leaderboardData from '@/assets/data/leaderboard.json'
import nflLeaderboardData from '@/assets/data/nfl-leaderboard.json'
import madeitLogo from '@/assets/images/madeit-tech-logo-v2.jpeg'
import { useIsMobile } from '@/hooks/use-mobile'
import { useAuth } from '@/context/AuthContext'
import { PocketsModal } from '@/components/PocketsModal'
import { PocketError, getPocket, savePocket, type Pocket } from '@/lib/pockets'
import { useUsername } from '@/hooks/useUsername'
import { QueryBuilder, clearPersistedBuilderState } from '@/components/QueryBuilder'
import { QueryBuilderTutorial } from '@/components/QueryBuilderTutorial'
import { AutoDemo } from '@/components/AutoDemo'
import { SampleQueriesModal } from '@/components/SampleQueriesModal'
import { contextFromResponse, detectFollowup, hasPendingDisambiguation, type LastNlContext } from '@/lib/followupQuery'
import { LearnNspeModal } from '@/components/LearnNspeModal'
import { SiteTour } from '@/components/SiteTour'
import { H2hStaffOverlay } from '@/components/H2hStaffOverlay'
import { MatchupInsightOverlay } from '@/components/MatchupInsightOverlay'
import { PlayerSearchDropdown } from '@/components/PlayerSearchDropdown'
import { SyntaxSuggestionDropdown } from '@/components/SyntaxSuggestionDropdown'
import { SportsSwitcher } from '@/components/SportsSwitcher'
import { VoiceInputButton } from '@/components/VoiceInputButton'
import { HomeLogoLink } from '@/components/HomeLogoLink'
import { PLAYER_INDEX, loadPlayerIndex, resolvePlayerTeam, searchPlayers, searchPlayersFuzzy, searchPlayersLoose, hasProfilePage } from '@/lib/playerSearch'
import {
  findPlayerSpotlightCommands,
  getMatchupSuggestions,
  rankByKeywords,
  searchKeywords,
  searchSyntax,
} from '@/lib/syntaxSuggestions'
import { authHeader } from '@/lib/auth-token'
import {
  type ApiPayload,
  AGENT_ENDPOINTS,
  asNumber,
  buildAgentHistory,
  fetchFirstSuccessful,
  formatQueryError,
  getPayloadError,
  isAuthenticatedQuotaKind,
  looksLikeNspeSyntax,
  parseApiPayload,
  QUESTION_LEAD_WORDS,
  QueryGateError,
  queryTimeoutMs,
  readGuestQuota,
  RUN_ENDPOINTS,
  sanitizeQueryForApi,
} from '@/lib/nspe-api'
import { guestTokenHeader, setGuestToken } from '@/lib/guestToken'
import { fetchHitlist, fetchNflLeaderboardHeat } from '@/lib/databaseApi'
import {
  buildStatsOverviewFromH2h,
  detectStatContext,
  extractDateToken,
  extractH2hPayload,
  extractMatchupInsightPayload,
  extractMlbBatTeamPayload,
  extractMlbBvpPitcherPayload,
  extractMlbFirstPaTrendPayload,
  extractMlbHrPayload,
  extractMlbPitchFpvPayload,
  extractMlbPitchH2hPayload,
  extractMlbPlayerReportPayload,
  extractMlbReportLeaderboardPayload,
  extractMlbTeamOverviewPayload,
  extractMlbTeamRunsPayload,
  extractNflTeamYardsPayload,
  extractNbaVsEveryTeamPayload,
  extractNflTeamOverviewPayload,
  extractNflTeamPtsLeaderboardPayload,
  extractPowerRankingsPayload,
  extractTeamH2hPayload,
  extractNhlVsGoaliePairingPayload,
  extractAgentChatPayload,
  extractAgentTurnPayload,
  extractAgentQuota,
  extractExplosiveOverviewPayload,
  extractNflParlayPayload,
  extractNflPlayerSlotsPayload,
  extractNflTeamSlotsPayload,
  extractNflPlayerLegsPayload,
  extractNflOverviewScopesPayload,
  extractNflOverviewStatNPayload,
  extractOverviewStatNPayload,
  extractDateBoxScorePayload,
  extractNflQuarterLeaguePayload,
  extractNflQuarterMatchupPayload,
  extractNflTeamLeadersPayload,
  extractNflTeammateSplitPayload,
  extractNflWeekTeamPayload,
  extractPvpPayload,
  extractRefPayload,
  extractStatsOverviewPayload,
  extractMlbOverviewBattingPayload,
  extractNflExplosivePayload,
  isNflExplosivePayload,
  normalizeDisplayPlayer,
  normalizeQueryResults,
  statDisplayLabel,
  type H2hPayload,
  type MatchupInsightPayload,
  type MlbBatTeamPayload,
  type MlbBvpPitcherPayload,
  type MlbFirstPaTrendPayload,
  type MlbHrComputeResult,
  type MlbHrPayload,
  type MlbHrTrendResult,
  type MlbPitchFpvPayload,
  type MlbPitchH2hPayload,
  type MlbPlayerReportBreakdown,
  type MlbPlayerReportPayload,
  type MlbReportLeaderboardPayload,
  type MlbTeamOverviewPayload,
  type MlbTeamRunsComputeResult,
  type MlbTeamRunsPayload,
  type MlbTeamRunsTrendResult,
  type NflTeamYardsPayload,
  type NbaVsEveryTeamPayload,
  type NflTeamOverviewPayload,
  type NflTeamPtsLeaderboardPayload,
  type PowerRankingsPayload,
  type TeamH2hPayload,
  type NhlVsGoaliePairingPayload,
  type AgentBlock,
  type AgentQuota,
  type ExplosiveOverviewPayload,
  type NflParlayLeg,
  type NflParlayPayload,
  type NflPlayerSlotsPayload,
  type NflTeamSlotsPayload,
  type NflPlayerLegsPayload,
  type NflOverviewScopesPayload,
  type NflOverviewStatNPayload,
  type OverviewStatNPayload,
  type DateBoxScorePayload,
  type NflQuarterLeaguePayload,
  type NflQuarterMatchupPayload,
  type NflQuarterComputeRow,
  type NflQuarterTrendRow,
  type NflQuarterTeamAllowedRow,
  type NflTeamLeadersPayload,
  type NflTeammateSplitPayload,
  type NflWeekTeamPayload,
  type PvpPayload,
  type RefPayload,
  type StatsOverviewPayload,
  type StatsOverviewRow,
  type MlbOverviewBattingRow,
  type MlbOverviewBattingPayload,
  type NflExplosivePayload,
  type QueryResult,
} from '@/lib/nspe-payloads'

const STARFIELD_CHARS = ['$', '*', '+', '⋇', '𝛯', '☼', '➲','✦','⚛︎','⚇']

const TERMINAL_COLORS = [
  'oklch(0.95 0 0)',
  'oklch(0.85 0.15 195)',
  'oklch(0.75 0.15 145)',
  'oklch(0.65 0.15 250)',
]

const PLACEHOLDER_TEXTS = ['{SPORTS}{WORLD} IS YOURS']

const COMMAND_EXAMPLES = [
  {
    command: 'nba -pts30 -last3/5',
    description: 'Players with 30+ points in 3 of their last 5 games',
  },
  {
    command: 'nhl -pts min100 -season',
    description: 'Skaters with 100+ points this season',
  },
  {
    command: 'nba -ast10 -last7/10',
    description: 'Players with 10+ assists in 7 of their last 10 games',
  },
  {
    command: 'mlb -dub -last3/5',
    description: 'Batters with a double in 3 of their last 5 games',
  },
  {
    command: 'nba -pts min1500 -season',
    description: 'Players with 1500+ points this season',
  },
  {
    command: 'nba -reb min100 -last10',
    description: 'Players with 100+ rebounds in their last 10 games',
  },
]

const SAMPLE_COMMANDS: Array<{ label: string; command: string; comingSoon?: boolean }> = [
  { label: 'nspe nba post -pts/-ast350 -last10', command: 'nspe nba post -pts/-ast350 -last10' },
  { label: 'nspe nba post 1h -pts15 -last3/5', command: 'nspe nba post 1h -pts15 -last3/5' },
  { label: 'nspe nba post q1 -tpm2 -last2/5', command: 'nspe nba post q1 -tpm2 -last2/5' },
  { label: 'nspe nba -ast8 -last8/10', command: 'nspe nba -ast8 -last8/10' },
  { label: 'nspe nba -pts30 -streak5', command: 'nspe nba -pts30 -streak5' },
  { label: 'nspe nhl post -g1 -last3/5', command: 'nspe nhl post -g1 -last3/5' },
  { label: 'nspe nhl post p1 -pts1 -last3/5', command: 'nspe nhl post p1 -pts1 -last3/5' },
  { label: 'nspe nhl -pts min80 -season', command: 'nspe nhl -pts min80 -season' },
  { label: 'nspe mlb -hits2 -last3/5', command: 'nspe mlb -hits2 -last3/5' },
  { label: 'nspe mlb -hr -streak3', command: 'nspe mlb -hr -streak3' },
  { label: 'nspe mlb -tb2 -last3/5', command: 'nspe mlb -tb2 -last3/5' },
  { label: 'nspe mlb -tb min20 -last10', command: 'nspe mlb -tb min20 -last10' },
  { label: 'nspe mlb -tb2 -streak5', command: 'nspe mlb -tb2 -streak5' },
  { label: 'nspe mlb shohei ohtani vs SF', command: 'nspe mlb shohei ohtani vs SF' },
  // Shelved (SHOW_PITCHER_FPV) — no pitcher first-pitch data right now.
  // { label: 'nspe mlb pitch wheeler -vfp', command: 'nspe mlb pitch wheeler -vfp' },
  { label: 'nspe mlb pitch skenes -outs', command: 'nspe mlb pitch skenes -outs' },
  { label: 'nspe mlb pitch gavin -3down', command: 'nspe mlb pitch gavin -3down' },
  { label: 'nspe mlb bat LAD -outs -season', command: 'nspe mlb bat LAD -outs -season' },
  { label: 'nspe mlb LAD -ov -season', command: 'nspe mlb LAD -ov -season' },
  { label: 'nspe mlb -report', command: 'nspe mlb -report' },
  { label: 'nspe mlb -report -last5', command: 'nspe mlb -report -last5' },
  { label: 'nspe mlb DH -report -season', command: 'nspe mlb DH -report -season' },
  { label: 'nspe mlb juan soto -report -last20', command: 'nspe mlb juan soto -report -last20' },
  { label: 'nspe nfl long pass -yds30 -last2/5', command: 'nspe nfl long pass -yds30 -last2/5' },
  { label: 'nspe nfl long rush -yds20 -last3/5', command: 'nspe nfl long rush -yds20 -last3/5' },
  { label: 'nspe nfl long rec -yds40 -last3/5', command: 'nspe nfl long rec -yds40 -last3/5' },
  { label: 'nspe nfl rush -yds100 -last3/5', command: 'nspe nfl rush -yds100 -last3/5' },
  { label: 'nspe nfl pass -yds250 -last2/5', command: 'nspe nfl pass -yds250 -last2/5' },
  { label: 'nspe nfl -rush min800 -season', command: 'nspe nfl -rush min800 -season' },
  { label: 'nspe nfl -rec min1000 -season', command: 'nspe nfl -rec min1000 -season' },
]

interface Star {
  char: string
  x: number
  y: number
  color: string
  opacity: number
}

interface HitlistEntry {
  player?: string
  team?: string
  stat?: string
  values?: number[]
  threshold?: number
  window?: string
  hit_dates?: string[]
  games_meeting?: number
  window_games?: number
  // The specific game the leaderboard-style entry most recently hit this
  // in — e.g. "101yds 9/20/26" appended after the {100yds 1G season} tag.
  latest_value?: number
  latest_date?: string
  raw?: string
}

const STAT_LABELS: Record<string, string> = {
  tpm: '3pm',
  reb: 'reb',
  stl: 'stl',
  ast: 'ast',
  // NFL leaderboard entries carry the raw stat key (e.g. "pass_yds") — map
  // to the short display unit so the ticker reads "300yds" not
  // "300pass_yds". Covers the yds/td categories across all three play
  // types since the backend's NFL formatting isn't limited to passing.
  pass_yds: 'yds',
  rush_yds: 'yds',
  rec_yds: 'yds',
  pass_td: 'td',
  rush_td: 'td',
  rec_td: 'td',
}

interface GlossaryEntry {
  term: string
  meaning: string
}

const GLOSSARY_STATS: { sport: string; entries: GlossaryEntry[] }[] = [
  {
    sport: 'nba',
    entries: [
      { term: 'pts', meaning: 'Points' },
      { term: 'reb', meaning: 'Rebounds' },
      { term: 'ast', meaning: 'Assists' },
      { term: 'stl', meaning: 'Steals' },
      { term: 'blk', meaning: 'Blocks' },
      { term: 'tpm / 3pm', meaning: 'Three-Pointers Made' },
      { term: 'pts+ast', meaning: 'Points + Assists combined' },
      { term: 'pts+reb', meaning: 'Points + Rebounds combined' },
      { term: 'reb+ast', meaning: 'Rebounds + Assists combined' },
      { term: 'total', meaning: 'Points + Rebounds + Assists' },
      { term: 'q1 / q2 / q3 / q4', meaning: 'By quarter (e.g. q1 -pts10)' },
      { term: '1h', meaning: 'First half' },
    ],
  },
  {
    sport: 'nhl',
    entries: [
      { term: 'g', meaning: 'Goals' },
      { term: 'a', meaning: 'Assists' },
      { term: 'pts', meaning: 'Points (Goals + Assists)' },
      { term: 'sog', meaning: 'Shots On Goal' },
      { term: 'blk', meaning: 'Blocks' },
      { term: 'pim', meaning: 'Penalty Minutes' },
      { term: 'p1 / p2 / p3', meaning: 'By period' },
    ],
  },
  {
    sport: 'mlb',
    entries: [
      { term: 'hits', meaning: 'Hits' },
      { term: 'hr', meaning: 'Home Runs' },
      { term: 'rbi', meaning: 'Runs Batted In' },
      { term: 'dub', meaning: 'Doubles (2B)' },
      { term: 'trp', meaning: 'Triples (3B)' },
      { term: 'tb', meaning: 'Total Bases' },
      { term: 'sb', meaning: 'Stolen Bases' },
      { term: 'k', meaning: 'Strikeouts' },
      { term: 'bb', meaning: 'Walks (Base on Balls)' },
    ],
  },
]

const GLOSSARY_QUERY: GlossaryEntry[] = [
  { term: '-statN', meaning: 'Per-game threshold (e.g. -pts30 = 30+ points in a game)' },
  { term: '-stat minN', meaning: 'Season/window total (e.g. -pts min1500)' },
  { term: '-lastN', meaning: 'Look back across the player\'s last N games' },
  { term: '-lastM/N', meaning: 'M of the last N games meeting the threshold' },
  { term: '-streakN', meaning: 'Active streak of N+ consecutive games meeting the threshold' },
  { term: '-season', meaning: 'Use the full current season window' },
  { term: 'post', meaning: 'Postseason / playoff scope' },
]

const GLOSSARY_LEADERBOARD: GlossaryEntry[] = [
  { term: 'Rank', meaning: 'Position in the top list (sorted by Score)' },
  { term: 'Player / Team', meaning: 'Player name and team abbreviation' },
  { term: 'Label(N)', meaning: 'Active streak type with (N) = number of games the streak is currently on' },
  { term: '★', meaning: 'Top 3 indicator' },
  { term: 'Score', meaning: 'Composite ranking value combining streak length, type weight, and recent form' },
]

const GLOSSARY_STREAK_LABELS: GlossaryEntry[] = [
  { term: 'HR', meaning: 'Home Run streak — HR in each game' },
  { term: '2TB', meaning: '2+ Total Bases in each game' },
  { term: 'Hit', meaning: 'Hit streak — at least one hit each game' },
  { term: '2H', meaning: '2+ Hits in each game' },
  { term: 'OB', meaning: 'On-Base streak — reached base each game' },
  { term: '2R', meaning: '2+ Runs scored in each game' },
  { term: '2RBI', meaning: '2+ RBI in each game' },
]

function formatTickerEntry(entry: HitlistEntry): string {
  if (entry.raw) {
    return entry.raw
  }

  const statLabel = entry.stat ? (STAT_LABELS[entry.stat] || entry.stat) : ''
  const playerLabel = entry.player ? normalizeDisplayPlayer(entry.player) : ''

  // Leaderboard style (MLB and now NFL both use this): team + player +
  // {Nstat MG <window>} — e.g. "DAL Dak Prescott {300yds 6G season}". This
  // branch is sport-agnostic; it only fires once an entry actually carries
  // games_meeting. NFL leaderboard entries added so far (team/player/stat/
  // threshold only, no games_meeting) fall through to the legacy branch
  // below and render without a games count until the backend adds that
  // field — this function doesn't need to change again once it does.
  if (entry.team && typeof entry.games_meeting === 'number') {
    const windowSuffix =
      typeof entry.window_games === 'number' ? `L${entry.window_games}` : 'season'
    const tag = `{${entry.threshold ?? ''}${statLabel} ${entry.games_meeting}G ${windowSuffix}}`
    // The actual game it happened in, e.g. "101yds 9/20/26" — same
    // value-then-unit convention as the tag itself, date normalized to
    // M/D/YY the same way every other date in this app is.
    const latestPart =
      typeof entry.latest_value === 'number' && entry.latest_date
        ? ` ${entry.latest_value}${statLabel} ${extractDateToken(entry.latest_date) ?? entry.latest_date}`
        : ''
    return `${entry.team} ${playerLabel} ${tag}${latestPart}`.trim()
  }

  // Legacy per-player rolling entries. Also the current fallback path for
  // NFL leaderboard entries (see above) — includes team when present so
  // those don't lose it entirely just because games_meeting isn't there yet.
  const windowPart = entry.window ? ` last${entry.window}` : ''
  // Value-then-unit ("300yds", not "yds300") to match the leaderboard-style
  // branch above and every other stat display in this app.
  const header = `{${entry.threshold ?? ''}${statLabel}${windowPart}}`
  const dates = entry.hit_dates ?? []
  const values = entry.values ?? []
  const pairs = dates.map((date, i) => {
    const value = values[i]
    return `"${date}" {${value ?? ''}}`
  })

  const teamPrefix = entry.team ? `${entry.team} ` : ''
  return `${teamPrefix}${playerLabel} ${header} ${pairs.join(', ')}`.trim()
}

// Rescored 2026-10-19 (owner-driven — the old streak/heater model let a
// player rank #1 off a long-but-bad streak, e.g. Geno Smith leading throwing
// for 119/182/252 yds in losses) from pure streak-length to weighted recent
// form. A player no longer needs an active streak to appear at all — the
// streak is now just a tag alongside the score, not the score itself —
// so streak_length can be 0 (display_label/streak_label then read "-").
// `quality`/`length_points`/`streak_score`/`heater_bonus`/`sustained_bonus`/
// `heater_window`/`heater{...}` are gone from the new model; this interface
// never actually had those fields right in the first place (the old one
// listed avg/hits/at_bats, which were never real either — this is the
// first time it matches a real curl'd response). `recent`/`season`/`games`/
// `big_games_last5`/`duds_last3`/`last5` are new — optional since cached/
// stale payloads from before the rescore won't have them.
interface LeaderboardRow {
  player: string
  team: string
  category: string
  // Null on a zero-streak row (confirmed live 2026-10-19 against Joe
  // Burrow's post-rescore entry) — kept for completeness, not read for
  // display anywhere (the old streak tag/tooltip this fed is gone, see
  // season_stats below), but the type should say so.
  streak_type: string | null
  streak_label: string
  display_label: string
  streak_length: number
  streak_active: boolean
  score: number
  recent?: number
  season?: number
  games?: number
  big_games_last5?: number
  duds_last3?: number
  last5?: { date: string; opp: string; pts: number }[]
  // Refined 2026-10-19 (owner, superseding a same-day "just remove the
  // streak column" ask): rather than drop the column, it becomes the
  // player's season total at their position's headline stat plus their
  // league rank there — ordered by display priority, e.g. QB:
  // [{pass_yds,...}, {pass_td,...}], rush/rec: [{_yds,...}, {td,...}].
  // `of` is the full size of that position's pool this season (every
  // detected player with a game on file, not just ranked ones). Can be
  // empty in theory — render nothing for that row when it is. Absent
  // entirely on NBA/MLB rows (not rescored to carry this yet).
  season_stats?: LeaderboardSeasonStat[]
}

interface LeaderboardSeasonStat {
  key: string
  label: string
  value: number
  rank: number
  of: number
}

interface LeaderboardPayload {
  kind: string
  generated_at: string
  thresholds?: Record<string, number>
  rows: LeaderboardRow[]
}

function formatLeaderboardDate(iso: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getMonth() + 1}/${d.getDate()}`
}

function leaderboardSportLabel(kind: string): string {
  // NFL's real live `kind` is "nfl_leaderboard_heat" (an extra "_heat" suffix
  // other sports' plain "<sport>_leaderboard" kind doesn't have) — the old
  // exact-match regex missed that suffix entirely and fell through to
  // rendering the raw kind string, which the header's `uppercase` styling
  // then displayed literally as "NFL_LEADERBOARD_HEAT" instead of "NFL".
  // Matching an optional trailing "_anything" instead of requiring an exact
  // end-of-string makes this tolerant of that (and any future) suffix, same
  // "don't hardcode one sport's exact string" principle as the engine-name
  // regexes in nspe-payloads.ts.
  const m = /^([a-z]+)_leaderboard(?:_.+)?$/i.exec(kind)
  return m ? m[1].toLowerCase() : kind
}

// Homepage {leaderboard} panel: shelved 2026-11-26 (owner ask — coming off
// the homepage, replacement still to be decided). Shelve-don't-delete: the
// panel, its mobile modal, state and helpers all stay in this file; this
// flag just gates the desktop render and the live fetch that only it used.
// Flip to true to bring it back exactly as it was.
const SHOW_HOMEPAGE_LEADERBOARD = false

// Homepage "under construction" mode (owner ask, 2026-11-26 — the backend
// at api.nspe.dev is down, so nothing these controls lead to can work).
// One switch: shows the {under.construction} tag at the top center and
// greys out + disables every homepage control that needs the backend
// (search bar, {search}/{build}, {chat}/{pocket}/{learn.nspe}/
// {sample-queries}/{why.nspe}, the bottom nav row, {sign-up}), and swaps
// the bottom ticker's {hitlist} rows for the same notice. {log-in}/
// account stays live on purpose — auth runs on Supabase, not the downed
// backend, and existing users still need a way into their account.
// Flip to false to restore every control exactly as it was.
const SITE_UNDER_CONSTRUCTION = true
const UC_GREY = 'oklch(0.42 0 0)'
const UC_TITLE = 'under construction — temporarily unavailable'
// Spread onto a <button> AFTER its own props so `title` wins.
const UC_BUTTON_PROPS = SITE_UNDER_CONSTRUCTION ? { disabled: true, title: UC_TITLE } : {}
// Wraps a control's normal inline style. Inline opacity:1 also cancels the
// hover:opacity-80 class, so a disabled control doesn't react to hover.
function ucStyle(style: CSSProperties): CSSProperties {
  if (!SITE_UNDER_CONSTRUCTION) return style
  return { ...style, color: UC_GREY, borderColor: 'oklch(0.3 0 0)', boxShadow: 'none', opacity: 1, cursor: 'not-allowed' }
}

const LEADERBOARD_SCORE_TOOLTIP = 'Composite ranking value based on recent and season form'

// The old streak_type/streak_label glossary (STREAK_TOKEN_LABELS,
// describeStreakType, the "stat(streak)" tag/tooltip) is gone along with the
// column it only existed for — superseded 2026-10-19 by season_stats below,
// same day as the rescore itself. streak_type/streak_label/streak_length/
// streak_active/display_label are still real fields on the row (backend
// keeps sending them), just nothing here reads them for display anymore.

// pass/rush/rec -> the position word a rank is "#N of M" within — matches
// season_stats' own category field, not a guess at every possible value.
function leaderboardPositionWord(category: string): string {
  if (category === 'pass') return 'QB'
  if (category === 'rush') return 'RB'
  if (category === 'rec') return 'WR/TE'
  return category.toUpperCase()
}

function formatSeasonStatValue(value: number): string {
  return Number.isInteger(value) ? value.toLocaleString() : value.toFixed(1)
}

// Desktop's visible season-stat cell — e.g. "1,504 Pass Yds · #7 QB". Only
// the first (headline) entry; the second lives in the tooltip alongside
// recent/season. Null renders nothing, same as an empty/absent list.
function leaderboardSeasonCellText(row: LeaderboardRow): string | null {
  const stat = row.season_stats?.[0]
  if (!stat) return null
  return `${formatSeasonStatValue(stat.value)} ${stat.label} · #${stat.rank} ${leaderboardPositionWord(row.category)}`
}

// Mobile's collapsed-row version — shorter since the row has less width to
// give it; the label/position move into the cell's own title tooltip
// instead of being spelled out inline.
function leaderboardSeasonCellCompact(row: LeaderboardRow): string | null {
  const stat = row.season_stats?.[0]
  if (!stat) return null
  return `${formatSeasonStatValue(stat.value)} · #${stat.rank}`
}

// Full context for the season-stat cell — desktop hover, and mobile's
// existing tap-to-expand panel: the headline stat's full "#N of M" pool
// size, the second season_stats entry (e.g. Pass TD) when there is one, and
// recent/season form alongside it — the actual answer to "why is this
// player ranked here," not spread across a separate streak explanation
// anymore.
function leaderboardSeasonTooltip(row: LeaderboardRow): string {
  const parts: string[] = []
  const headline = row.season_stats?.[0]
  if (headline) {
    parts.push(`${headline.label}: ${formatSeasonStatValue(headline.value)}, #${headline.rank} of ${headline.of} ${leaderboardPositionWord(row.category)}`)
  }
  const second = row.season_stats?.[1]
  if (second) {
    parts.push(`${second.label}: ${formatSeasonStatValue(second.value)} (#${second.rank} of ${second.of})`)
  }
  if (row.recent != null && row.season != null) {
    parts.push(`recent ${row.recent.toFixed(1)} / season ${row.season.toFixed(1)}`)
  }
  return parts.join(' · ')
}

function normalizeLeaderboardPlayer(name: string): string {
  if (!name) return ''
  if (name.includes(' ')) return name
  return name.replace(/([a-z])([A-Z])/g, '$1 $2')
}

/** Extract a stat value from a full-game-stats match object for demo display. */
function demoMatchValue(m: Record<string, unknown>, cmd: string): number | null {
  if (m.val != null) return asNumber(m.val)
  if (/\bpass\b/.test(cmd) && m.pass_yds != null) return asNumber(m.pass_yds)
  if (/\brush\b/.test(cmd) && m.rush_yds != null) return asNumber(m.rush_yds)
  if (/\brec\b/.test(cmd) && m.rec_yds != null) return asNumber(m.rec_yds)
  if (m.points != null) return asNumber(m.points)
  if (m.sog != null) return asNumber(m.sog)
  const s = m.stats as Record<string, unknown> | undefined
  if (s && typeof s === 'object') {
    for (const k of ['points', 'sog', 'goals', 'assists']) {
      if (s[k] != null) return asNumber(s[k])
    }
  }
  return null
}

/** Extract a short display date from a full-game-stats match object. */
function demoMatchDate(m: Record<string, unknown>): string {
  const raw = typeof m.date_iso === 'string' ? m.date_iso
            : typeof m.date === 'string' ? m.date : ''
  return extractDateToken(raw) ?? ''
}

// ---------------- NFL explosive view ----------------

/** Extract the yards threshold from a query string like "nfl long rush ydsmin30 last5 reqmet2" */
function parseExplosiveThreshold(query: string | string[]): number | null {
  const q = Array.isArray(query) ? query.join(' ') : query
  const m = q.match(/yds(?:min)?(\d+)/i)
  return m ? parseInt(m[1], 10) : null
}

// Newest match in a per-game list, chosen by date rather than position —
// backend engines don't agree on ordering (verified live: NFL explosive and
// MLB team-runs matches come newest-first, MLB HR and first-PA come
// oldest-first). Falls back to the last element if no dates parse.
function newestMatch<T extends { date?: string; date_iso?: string }>(list: T[]): T | null {
  if (list.length === 0) return null
  let best = list[list.length - 1]
  let bestTime = Date.parse(best.date_iso ?? best.date ?? '')
  for (const m of list) {
    const t = Date.parse(m.date_iso ?? m.date ?? '')
    if (!Number.isNaN(t) && (Number.isNaN(bestTime) || t > bestTime)) {
      best = m
      bestTime = t
    }
  }
  return best
}

// "met=N" alone drops the window it was measured against — "met=2" reads
// very differently depending on whether the window was -last2/3 or
// -last2/10. Appending "/window" whenever the window size is known keeps
// that scope visible even when there's no per-match value/date to show
// instead (the fallback path below, for engines whose per-match values
// don't parse yet).
function formatMet(met: number, window?: number | null): string {
  return window != null ? `met=${met}/${window}` : `met=${met}`
}

// Shared collapsed-row badge for every trend-shaped view (generic results
// panel, NFL explosive, MLB HR/first-PA/team-runs) — a small lowercase
// "met=N · latest" header (same monospace/cyan family as the TEAM acronym
// beside it, but dim and tiny so it doesn't compete with the value line)
// stacked over the actual {value/stat/date} for the most recent qualifying
// game. Uniform across sports/engines per the explicit ask that trend rows
// read the same way everywhere. `ml-auto` (not `justify-between` on the row)
// is what lets this badge drop to its own line on narrow/mobile widths while
// staying right-aligned — flex auto-margins resolve per wrapped line, so it
// works whether it shares a line with the name or not.
function TrendBadge({
  header,
  value,
  expanded,
  onToggle,
  accent = 'oklch(0.85 0.15 145)',
  ariaLabel,
}: {
  header?: string | null
  value: string
  expanded?: boolean
  onToggle?: () => void
  accent?: string
  ariaLabel?: string
}) {
  // Clickability hint — appended to the small header line so a real stat
  // value (met=N/window, a yardage total, etc.) can stay the headline text
  // instead of being replaced by the word "view" itself. Skipped when `value`
  // IS already "view"/"hide" (the {overview} row shape, where that word is
  // the badge's own primary text) to avoid saying it twice.
  const isValueItselfToggleLabel = value.toLowerCase() === 'view' || value.toLowerCase() === 'hide'
  const toggleHint = onToggle && !isValueItselfToggleLabel ? (expanded ? 'hide' : 'view') : null
  const headerLine = header && toggleHint ? `${header} · ${toggleHint}` : header || toggleHint

  const inner = (
    <span className="flex flex-col items-end gap-0.5 leading-none">
      {headerLine && (
        <span className="text-[9px] lowercase tracking-wide" style={{ color: 'oklch(0.55 0.07 195)' }}>
          {headerLine}
        </span>
      )}
      <span className="font-bold text-[13px]" style={{ color: accent }}>
        {value}
      </span>
    </span>
  )
  const className = `font-mono ml-auto shrink-0 px-2 py-1 rounded${onToggle ? ' border' : ''}`
  const style = {
    backgroundColor: expanded ? 'oklch(0.27 0.03 145)' : 'oklch(0.22 0 0)',
    borderColor: onToggle ? 'oklch(0.35 0 0)' : undefined,
    cursor: onToggle ? 'pointer' : undefined,
  }
  if (!onToggle) {
    return (
      <span className={className} style={style}>
        {inner}
      </span>
    )
  }
  return (
    <button
      type="button"
      onClick={onToggle}
      className={className}
      style={style}
      aria-expanded={expanded}
      aria-label={ariaLabel}
    >
      {inner}
    </button>
  )
}

// The expanded per-game breakdown under a trend row (met=N · view) used to
// be one inline comma-joined blob — 40+ dates run together with no visual
// anchor, unreadable past a handful of games (flagged live via
// `nhl -ast2 -leaderboard`, screenshot showed exactly this). Boxed container
// + one row per game, zebra-striped so a long list stays scannable, value
// left / date right like the rest of the result rows read. The trend header
// (met=N · window) sits once at the top of the box instead of repeated or
// buried inline with the first date.
function MatchDetailsBox({
  header,
  details,
}: {
  header?: string | null
  details: { value: number | string; statLabel: string; date: string }[]
}) {
  return (
    <div className="rounded overflow-hidden" style={{ border: '1px solid oklch(0.26 0 0)' }}>
      {header && (
        <div
          className="px-2.5 py-1 font-mono text-[11px] font-bold"
          style={{
            backgroundColor: 'oklch(0.20 0.03 145)',
            color: 'oklch(0.85 0.15 145)',
            borderBottom: '1px solid oklch(0.26 0 0)',
          }}
        >
          {header}
        </div>
      )}
      <div>
        {details.map((m, i) => (
          <div
            key={i}
            className="flex items-center justify-between px-2.5 py-1 font-mono text-[12px]"
            style={{
              backgroundColor: i % 2 === 0 ? 'oklch(0.135 0 0)' : 'oklch(0.155 0 0)',
              borderTop: i === 0 ? undefined : '1px solid oklch(0.21 0 0)',
            }}
          >
            <span style={{ color: 'oklch(0.92 0 0)' }}>{`${m.value}${m.statLabel}`}</span>
            <span style={{ color: 'oklch(0.60 0.07 195)' }}>{m.date}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// Per-payload collapse/expand state for a list of result rows, keyed by
// index. Was previously copy-pasted (identical useState<Set<number>> +
// toggle function) into every trend/compute view separately — pulled out
// once so there's a single implementation to get right.
function useExpandableRows() {
  const [expanded, setExpanded] = useState<Set<number>>(new Set())
  const toggle = (i: number) =>
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(i)) next.delete(i)
      else next.add(i)
      return next
    })
  return { isExpanded: (i: number) => expanded.has(i), toggle }
}

// Results filter — the text typed into the results panel's filter box. Every
// ResultRow reads it and hides itself when its label (player/team text) doesn't
// match, so all row-based views get filtering without each one being wired up.
const ResultsFilterContext = createContext('')

// Plain text of a row label (labels are fragments of spans + strings).
function nodeText(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(nodeText).join('')
  if (isValidElement<{ children?: ReactNode }>(node)) return nodeText(node.props.children)
  return ''
}

function normalizeFilterText(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

// Shared by every sport's curated "popular players" h2h chip list (NBA, and
// MLB as of the leaderboard.json swap to NFL \u2014 see mlbPopularPlayers below)
// \u2014 matches a hand-typed star name against the live player index regardless
// of a trailing "Jr."/"Sr."/"II"/"III" being present on one side and not the
// other (a real risk for this exact roster: Acuna Jr., Witt Jr., Guerrero
// Jr., Tatis Jr.). Suffix words are dropped entirely before comparing, on
// both sides, rather than assumed to match a fixed spelling.
const NAME_SUFFIX_WORDS = new Set(['jr', 'sr', 'ii', 'iii', 'iv'])
function normalizeNameForCuratedMatch(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z\s]/g, '')
    .split(/\s+/)
    .filter((w) => w && !NAME_SUFFIX_WORDS.has(w))
    .join('')
}

// A trailing "Jr"/"Sr"/"Ii"/"Iii"/"Iv" straight out of normalizeDisplayPlayer's
// regex reconstruction (title-cased like any other word-looking chunk) reads
// wrong on its own terms, independent of whether the player has a live
// player-index entry to pull the real name from (H2hView's own index lookup
// only covers its much smaller curated roster — reported 2026-10-03 for
// James Cook III, who isn't indexed at all). Fixes the suffix in place
// rather than requiring an index match just for this one, common case.
const NAME_SUFFIX_RECASE: Record<string, string> = { jr: 'Jr.', sr: 'Sr.', ii: 'II', iii: 'III', iv: 'IV' }
function fixNameSuffixCasing(name: string): string {
  const words = name.split(' ')
  const lastKey = words[words.length - 1]?.toLowerCase()
  if (lastKey && NAME_SUFFIX_RECASE[lastKey]) {
    words[words.length - 1] = NAME_SUFFIX_RECASE[lastKey]
    return words.join(' ')
  }
  return name
}

// Every whitespace-separated term must appear (any order), so "judge nyy"
// finds Aaron Judge on the Yankees and "mahomes" finds him anywhere.
function rowMatchesFilter(filter: string, text: string): boolean {
  const terms = normalizeFilterText(filter).split(/\s+/).filter(Boolean)
  if (terms.length === 0) return true
  const haystack = normalizeFilterText(text)
  return terms.every((t) => haystack.includes(t))
}

// One shared row shell for every "one entity + a headline stat badge + an
// optional expandable per-game breakdown" result — the shape every trend
// AND compute engine in this app actually has. Centralizing it is what makes
// TrendBadge usage, the collapsed-by-default toggle, and the border/spacing
// automatic for any view, instead of depending on whoever writes the next
// one remembering to copy the pattern by hand — the exact way the compute
// branches (mlb_hr_compute, mlb_team_runs_compute, NFL explosive's leaderboard
// shape) drifted into their own bespoke, non-collapsible layouts instead of
// matching their trend siblings one function down.
function ResultRow({
  label,
  badgeHeader,
  badgeValue,
  accent,
  expanded,
  onToggle,
  ariaLabel,
  filterable = true,
  children,
}: {
  label: ReactNode
  badgeHeader?: string | null
  badgeValue: string
  accent?: string
  expanded?: boolean
  onToggle?: () => void
  ariaLabel?: string
  /** false for rows that aren't a player/team (e.g. a "N of M games" toggle) —
   * they ignore the results filter and don't count toward its totals. */
  filterable?: boolean
  children?: ReactNode
}) {
  const filter = useContext(ResultsFilterContext)
  if (!filterable) {
    return (
      <div className="py-2 border-b" style={{ borderColor: PITCH_BORDER }}>
        <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
          <span className="font-mono text-[13px] min-w-0" style={{ color: PITCH_ACCENT }}>
            {label}
          </span>
          <TrendBadge
            header={badgeHeader}
            value={badgeValue}
            expanded={expanded}
            onToggle={onToggle}
            accent={accent}
            ariaLabel={ariaLabel}
          />
        </div>
        {expanded && children && <div className="mt-2 space-y-1.5 pl-2">{children}</div>}
      </div>
    )
  }
  // Filtered-out rows leave a hidden marker (not nothing) so the panel can
  // count "shown of total" straight from the DOM.
  if (filter && !rowMatchesFilter(filter, nodeText(label))) {
    return <div hidden data-result-row="hidden" />
  }
  return (
    <div className="py-2 border-b" data-result-row="shown" style={{ borderColor: PITCH_BORDER }}>
      <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
        <span className="font-mono text-[13px] min-w-0" style={{ color: PITCH_ACCENT }}>
          {label}
        </span>
        <TrendBadge
          header={badgeHeader}
          value={badgeValue}
          expanded={expanded}
          onToggle={onToggle}
          accent={accent}
          ariaLabel={ariaLabel}
        />
      </div>
      {expanded && children && <div className="mt-2 space-y-1.5 pl-2">{children}</div>}
    </div>
  )
}

function NflExplosiveView({ payload }: { payload: NflExplosivePayload }) {
  const { isExpanded, toggle } = useExpandableRows()
  const results = payload.results

  // Compute (leaderboard) shape — results have value/games/yards, no matches array
  const isCompute = results.length > 0 && results[0].value != null && !results[0].matches
  if (isCompute) {
    return (
      <div className="space-y-0">
        {results.map((r, i) => (
          <ResultRow
            key={i}
            label={normalizeDisplayPlayer(r.player)}
            badgeHeader={`${r.games}gp`}
            badgeValue={`${(r.yards ?? r.value)?.toLocaleString()}yds`}
          />
        ))}
      </div>
    )
  }

  // Trend (per-game drill-down) shape
  const threshold = parseExplosiveThreshold(payload.query)
  // Pull window from the first result that has one
  const globalWindow = results.find((r) => r.window != null)?.window ?? null

  return (
    <div className="space-y-0">
      {/* context header */}
      {(threshold != null || globalWindow != null) && (
        <div
          className="flex items-center gap-2 pb-1.5 mb-1 font-mono text-[11px]"
          style={{ color: 'oklch(0.92 0 0)', borderBottom: `1px solid ${PITCH_BORDER}` }}
        >
          {threshold != null && (
            <span>yds<span style={{ color: 'oklch(0.92 0 0)' }}>&ge;{threshold}</span></span>
          )}
          {threshold != null && globalWindow != null && (
            <span style={{ color: 'oklch(0.92 0 0)' }}>·</span>
          )}
          {globalWindow != null && (
            <span>last <span style={{ color: 'oklch(0.92 0 0)' }}>{globalWindow}</span> games</span>
          )}
        </div>
      )}
      {results.map((r, i) => {
        const matchList = r.matches ?? []
        const metCount = r.met_count ?? r.met ?? matchList.length
        const metLabel = formatMet(metCount, r.window)
        // Pick the newest match by date, not by array position — engines
        // disagree on order (NFL explosive/team-runs come newest-first, MLB
        // HR/first-PA oldest-first; verified live).
        const latest = newestMatch(matchList)
        // The trend rows carry no row-level `team` — only each match does —
        // so fall back to the newest match's team, then the player index.
        const rowTeam = (r.team && r.team !== 'UNK' ? r.team : undefined) ?? latest?.team ?? resolvePlayerTeam(r.player)
        const latestYds = latest ? (Array.isArray(latest.yards_list) ? latest.yards_list.join(', ') : latest.yards) : null
        const latestValue = latest
          ? `${latestYds}yds ${extractDateToken(latest.date_iso ?? latest.date) ?? (latest.date_iso ?? latest.date)}`
          : null
        return (
          <ResultRow
            key={i}
            label={
              <>
                {rowTeam && (
                  <>
                    <span style={{ color: 'oklch(0.70 0.10 195)' }}>{rowTeam}</span>
                    <span style={{ color: 'oklch(0.92 0 0)' }}>{' — '}</span>
                  </>
                )}
                {normalizeDisplayPlayer(r.player)}
              </>
            }
            badgeHeader={latestValue ? `${metLabel} · latest` : null}
            badgeValue={latestValue ?? metLabel}
            expanded={isExpanded(i)}
            onToggle={() => toggle(i)}
          >
            {matchList.map((m, j) => {
              const ydsDisplay = Array.isArray(m.yards_list)
                ? m.yards_list.join(', ')
                : String(m.yards)
              return (
                <div key={j} className="font-mono text-[12px]" style={{ color: 'oklch(0.92 0 0)' }}>
                  <span style={{ color: 'oklch(0.92 0 0)' }}>{extractDateToken(m.date_iso ?? m.date) ?? (m.date_iso ?? m.date)}</span>
                  {m.opponent && (
                    <>
                      <span style={{ color: 'oklch(0.92 0 0)' }}>{' vs '}</span>
                      <span style={{ color: 'oklch(0.75 0.08 220)' }}>{m.opponent}</span>
                    </>
                  )}
                  <span style={{ color: 'oklch(0.92 0 0)' }}>{' · '}</span>
                  <span style={{ color: 'oklch(0.85 0.15 145)' }}>{ydsDisplay}yds</span>
                  {m.quarter != null && (
                    <span style={{ color: 'oklch(0.92 0 0)' }}> Q{m.quarter}</span>
                  )}
                  {m.touchdown && (
                    <span style={{ color: 'oklch(0.80 0.18 60)' }}> TD</span>
                  )}
                  {m.receiver && (
                    <>
                      <span style={{ color: 'oklch(0.92 0 0)' }}>{' → '}</span>
                      <span style={{ color: 'oklch(0.92 0 0)' }}>{normalizeDisplayPlayer(m.receiver)}</span>
                    </>
                  )}
                  {m.passer && (
                    <>
                      <span style={{ color: 'oklch(0.92 0 0)' }}>{' from '}</span>
                      <span style={{ color: 'oklch(0.92 0 0)' }}>{normalizeDisplayPlayer(m.passer)}</span>
                    </>
                  )}
                  {m.count != null && m.count > 1 && (
                    <span style={{ color: 'oklch(0.92 0 0)' }}> ({m.count} plays)</span>
                  )}
                </div>
              )
            })}
          </ResultRow>
        )
      })}
    </div>
  )
}

// ---- NFL primetime slots ------------------------------------------------
const SLOT_WHITE = 'oklch(0.95 0 0)'

function slotName(slot: string): string {
  const t = slot.toLowerCase()
  return t === 'primetime' ? 'PRIME' : slot.toUpperCase()
}

function fmtInt(n: number): string {
  return n.toLocaleString()
}

// One boxed card per broadcast slot; PRIME and ALL are the rollups, so they
// read a little stronger than the individual slots.
function NflPlayerSlotsView({ payload }: { payload: NflPlayerSlotsPayload }) {
  const q = payload.query
  const s = payload.summary
  const rollup = (slot: string) => slot === 'PRIME' || slot === 'ALL'
  return (
    <div className="space-y-3">
      <div className="font-mono text-[13px]" style={{ color: 'oklch(0.90 0.18 195)' }}>
        <span>{normalizeDisplayPlayer(q.player)}</span>
        <span style={{ color: SLOT_WHITE, fontWeight: 700 }}>{` · ${q.category} by slot · ${q.window_label}`}</span>
      </div>

      {s && (
        <div
          className="rounded p-3 font-mono text-[12px]"
          style={{ backgroundColor: 'oklch(0.18 0 0)', border: '1px solid oklch(0.28 0 0)' }}
        >
          <div style={{ color: 'oklch(0.88 0 0)' }}>
            <span className="font-bold">primetime</span> {s.prime_avg.toFixed(1)} avg vs{' '}
            <span className="font-bold">other slots</span> {s.other_avg.toFixed(1)} avg
          </div>
          <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5">
            <span
              className="font-bold whitespace-nowrap"
              style={{ color: s.pct_diff >= 0 ? PARLAY_GREEN : 'oklch(0.75 0.15 25)' }}
            >
              {`${s.pct_diff >= 0 ? '+' : ''}${s.pct_diff.toFixed(1)}% in primetime`}
            </span>
            <span className="whitespace-nowrap" style={{ color: PARLAY_DIM }}>
              {`${s.prime_games} prime · ${s.other_games} other games`}
            </span>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {payload.rows.map((r) => {
          const name = slotName(r.slot)
          const strong = rollup(name)
          return (
            <div
              key={r.slot}
              className="rounded p-3 font-mono text-[12px]"
              style={{
                backgroundColor: 'oklch(0.18 0 0)',
                border: `1px solid ${strong ? 'oklch(0.45 0.08 195)' : 'oklch(0.28 0 0)'}`,
              }}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-bold text-[13px]" style={{ color: strong ? 'oklch(0.90 0.18 195)' : PARLAY_CYAN }}>
                  {name}
                </span>
                <span style={{ color: PARLAY_DIM }}>{`${r.games} game${r.games === 1 ? '' : 's'}`}</span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5" style={{ color: PARLAY_GREEN }}>
                <span className="whitespace-nowrap font-bold">{`${r.avg.toFixed(1)} avg`}</span>
                <span className="whitespace-nowrap">{`${fmtInt(r.yards)} yds`}</span>
                <span className="whitespace-nowrap">{`${r.td} td (${r.td_per_game.toFixed(2)}/g)`}</span>
                {r.extra ? <span className="whitespace-nowrap">{r.extra}</span> : null}
              </div>
            </div>
          )
        })}
      </div>

      {payload.unclassified_games ? (
        <div className="font-mono text-[11px]" style={{ color: PARLAY_DIM }}>
          {`${payload.unclassified_games} game${payload.unclassified_games === 1 ? '' : 's'} couldn't be classified into a slot`}
        </div>
      ) : null}
    </div>
  )
}

// Team record in the requested slot(s): one card per team, plus each game
// when a single team was named.
function NflTeamSlotsView({ payload }: { payload: NflTeamSlotsPayload }) {
  const q = payload.query
  const slots = Array.from(new Set(q.slots.map(slotName))).join(' + ')
  const games = payload.games ?? []
  return (
    <div className="space-y-3">
      <div className="font-mono text-[13px]" style={{ color: 'oklch(0.90 0.18 195)' }}>
        <span>{q.teams && q.teams.length > 0 ? q.teams.join(', ') : 'nfl teams'}</span>
        <span style={{ color: SLOT_WHITE, fontWeight: 700 }}>{` · ${slots} · ${q.window_label}`}</span>
      </div>

      <div className="space-y-2">
        {payload.rows.map((r) => (
          <div
            key={r.team}
            className="rounded p-3 font-mono text-[12px]"
            style={{ backgroundColor: 'oklch(0.18 0 0)', border: '1px solid oklch(0.28 0 0)' }}
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-bold text-[13px]" style={{ color: 'oklch(0.90 0.18 195)' }}>{r.team}</span>
              <span className="font-bold text-[14px]" style={{ color: PARLAY_GREEN }}>
                {`${r.wins}-${r.losses}${r.ties ? `-${r.ties}` : ''}`}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5" style={{ color: 'oklch(0.92 0 0)' }}>
              <span className="whitespace-nowrap">{`${(r.win_pct * 100).toFixed(1)}% win`}</span>
              <span className="whitespace-nowrap">{`${r.games} game${r.games === 1 ? '' : 's'}`}</span>
              <span className="whitespace-nowrap">{`${r.pf.toFixed(1)} pf`}</span>
              <span className="whitespace-nowrap">{`${r.pa.toFixed(1)} pa`}</span>
              <span className="whitespace-nowrap font-bold" style={{ color: r.diff >= 0 ? PARLAY_GREEN : 'oklch(0.75 0.15 25)' }}>
                {`${r.diff >= 0 ? '+' : ''}${r.diff.toFixed(1)} diff`}
              </span>
            </div>
          </div>
        ))}
      </div>

      {games.length > 0 && (
        <>
          <div className="font-mono text-[10px] uppercase tracking-widest" style={{ color: 'oklch(0.92 0 0)' }}>
            games
          </div>
          <div className="space-y-2">
            {games.map((g, i) => {
              const won = g.result.trim().toUpperCase().startsWith('W')
              const lost = g.result.trim().toUpperCase().startsWith('L')
              return (
                <div
                  key={`${g.date}-${i}`}
                  className="rounded p-3 font-mono text-[12px]"
                  style={{ backgroundColor: 'oklch(0.18 0 0)', border: '1px solid oklch(0.28 0 0)' }}
                >
                  <div>
                    <span style={{ color: PARLAY_DIM }}>{extractDateToken(g.date) ?? g.date}</span>
                    <span style={{ color: 'oklch(0.92 0 0)' }}>{'  '}</span>
                    <span style={{ color: PARLAY_CYAN }}>{`${g.venue === 'away' ? '@' : 'vs'} ${g.opponent}`}</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-x-3">
                    <span className="whitespace-nowrap font-bold" style={{ color: won ? PARLAY_GREEN : lost ? 'oklch(0.75 0.15 25)' : 'oklch(0.92 0 0)' }}>
                      {g.result}
                    </span>
                    <span className="whitespace-nowrap" style={{ color: PARLAY_DIM }}>{slotName(g.slot)}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}

// "Running query..." for ordinary commands; -parlay/-legs build a whole slate
// server-side and take 45-70s, so they get a message that says so, with an
// elapsed-seconds counter so it visibly isn't hung. A plain-English question
// gets the same elapsed-counter treatment (2026-10-12) — the assistant takes
// 3-25s, and per backend the thinking state has to start the instant the
// query is sent (the slow part is the model planning before its first
// command even runs), which this already does since LoadingMessage mounts
// the moment isLoading flips true, before the fetch itself starts.
function LoadingMessage({ query }: { query: string }) {
  const isParlay = /(^|\s)-parlay\b/.test(query)
  const isLegs = /(^|\s)-legs\b/.test(query)
  const isChat = !isParlay && !isLegs && !looksLikeNspeSyntax(query)
  const slow = isParlay || isLegs || isChat
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    if (!slow) return
    const id = window.setInterval(() => setElapsed((n) => n + 1), 1000)
    return () => window.clearInterval(id)
  }, [slow])
  if (!slow) return <>Running query...</>
  return (
    <div className="space-y-1">
      <div style={{ color: 'oklch(0.85 0.15 195)' }}>
        {isParlay ? 'building parlay…' : isLegs ? 'building legs…' : 'thinking…'}
      </div>
      <div className="text-[11px]" style={{ color: 'oklch(0.92 0 0)' }}>
        {isChat ? `usually 3-25s · ${elapsed}s` : `this can take up to a minute · ${elapsed}s`}
      </div>
    </div>
  )
}

export interface QueryGateState {
  status: 401 | 402 | 429
  detail: string | null
  retryAfterSeconds: number | null
}

// The /run allowance gate: shown in place of results when fetchFirstSuccessful
// throws a QueryGateError (401 not logged in, 402 allowance used up, 429 the
// subscriber rate limit), instead of the plain error text every other failure
// gets — 401/402 are real answers from the backend, not something gone wrong,
// so they read as an invitation rather than an error. Copy differs by status
// and by whether the visitor is already logged in (402 while logged in means
// "buy more credits," not "sign up" — they already have an account). 429 is
// its own case — no sign-up/login helps, the account is fine, it's just going
// too fast — with a live countdown when the backend sends Retry-After.
function QueryGateNotice({ gate, isLoggedIn, onRetry }: { gate: QueryGateState; isLoggedIn: boolean; onRetry?: () => void }) {
  const ACCENT = 'oklch(0.78 0.18 145)'
  const DIM = 'oklch(0.92 0 0)'
  const [secondsLeft, setSecondsLeft] = useState(gate.retryAfterSeconds ?? 0)
  useEffect(() => {
    setSecondsLeft(gate.retryAfterSeconds ?? 0)
    if (!gate.retryAfterSeconds) return
    const id = window.setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000)
    return () => window.clearInterval(id)
  }, [gate.retryAfterSeconds])

  if (gate.status === 429) {
    return (
      <div
        className="rounded-lg px-4 py-4 space-y-2 text-center font-mono"
        style={{ backgroundColor: 'oklch(0.16 0 0)', border: '1px solid oklch(0.55 0 0)' }}
      >
        <div className="text-[14px] font-bold" style={{ color: 'oklch(0.85 0 0)' }}>Too many queries at once</div>
        <div className="text-[13px]" style={{ color: 'oklch(0.85 0 0)' }}>
          {secondsLeft > 0 ? `Give it ${secondsLeft}s and try again.` : 'Give it a few seconds and try again.'}
        </div>
        {gate.detail && <div className="text-[11px]" style={{ color: DIM }}>{gate.detail}</div>}
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            disabled={secondsLeft > 0}
            className="font-mono font-bold text-[13px] underline hover:opacity-80 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ color: ACCENT }}
          >
            {'{try again}'}
          </button>
        )}
      </div>
    )
  }

  const isRefill = gate.status === 402 && isLoggedIn
  const headline = isRefill
    ? "You're out of credits for now"
    : gate.status === 402
    ? "You've used today's free queries"
    : 'Your session has expired'
  const body = isRefill
    ? 'Refill to keep running queries.'
    : gate.status === 402
    ? 'Create a free account to keep going — or come back tomorrow for another free batch.'
    : 'Log in again to keep running queries.'

  return (
    <div
      className="rounded-lg px-4 py-4 space-y-3 text-center font-mono"
      style={{ backgroundColor: 'oklch(0.16 0 0)', border: `1px solid ${ACCENT}` }}
    >
      <div className="text-[14px] font-bold" style={{ color: ACCENT }}>{headline}</div>
      <div className="text-[13px]" style={{ color: 'oklch(0.85 0 0)' }}>{body}</div>
      {gate.detail && (
        <div className="text-[11px]" style={{ color: DIM }}>{gate.detail}</div>
      )}
      <div className="flex items-center justify-center gap-4 pt-1">
        {isRefill ? (
          <a href="/refill" className="font-mono font-bold text-[13px] underline hover:opacity-80 transition-opacity" style={{ color: ACCENT }}>
            {'{refill}'}
          </a>
        ) : (
          <>
            <a href="/signup" className="font-mono font-bold text-[13px] underline hover:opacity-80 transition-opacity" style={{ color: ACCENT }}>
              {'{sign-up}'}
            </a>
            <a href="/login" className="font-mono font-bold text-[13px] underline hover:opacity-80 transition-opacity" style={{ color: 'oklch(0.85 0.15 195)' }}>
              {'{log-in}'}
            </a>
          </>
        )}
      </div>
    </div>
  )
}

// Guest quota warning — sits above the search bar's left edge (right edge is
// {pocket}), opposite corner so the two never collide. Three states, agreed
// on before building this: quiet most of the time, a quiet nudge once 5 or
// fewer are left, and an urgent one right before the wall at 1. Nothing
// renders once logged in (App.tsx clears `remaining` to null there) or before
// the first response has told us a count at all.
//
// `stacked` (mobile only): {sample-queries} now also lives in this same
// left-edge slot on mobile, so this notice sits one line further up there
// instead of sharing the row — desktop still has the slot to itself.
function GuestQuotaNotice({ remaining, stacked }: { remaining: number | null; stacked?: boolean }) {
  if (remaining == null || remaining > 5) return null
  const urgent = remaining <= 1
  return (
    <span
      className={`absolute ${stacked ? '-top-11' : '-top-6'} left-0 font-mono font-bold text-[12px] whitespace-nowrap`}
      style={{ color: urgent ? 'oklch(0.78 0.18 145)' : 'oklch(0.92 0 0)' }}
    >
      {urgent ? '1 free query left today — ' : `${remaining} free queries left today`}
      {urgent && (
        <a href="/signup" className="underline hover:opacity-80 transition-opacity">
          {'{sign-up}'}
        </a>
      )}
    </span>
  )
}

// ---- Plain-English chat (2026-10-12 backend handoff) --------------------
// The query-results panel's second render mode, alongside the unchanged
// rows/CLI-text "results mode" every other View in this file produces —
// picked in applyPayload by whether the response's `agent` field is a
// non-null object (see extractAgentChatPayload, nspe-payloads.ts). No
// markdown library pulled in for this — `marked` sits in package.json
// unused by anything, and dangerouslySetInnerHTML-ing an LLM's own text
// (which a crafted question could in principle try to steer) isn't worth it
// for a scope this narrow. AnswerBlock below hand-parses exactly the three
// constructs the spec names (bold, bullets, a short table) straight to React
// elements — no HTML injection surface at all.

interface AgentChatResult {
  question: string
  output: string
  agent: AgentBlock
  quota: AgentQuota | null
}

// A follow-up's own network/gate error renders as a synthesized turn (see
// askFollowup) rather than a separate error UI — this is that turn's base
// AgentBlock, overridden with `unavailable: true` (+ `reason` for the
// sign-in case) so it reuses AgentChatView's existing unavailable handling.
const EMPTY_AGENT_BLOCK: AgentBlock = {
  commands: [],
  model: null,
  cost_usd: null,
  elapsed_s: null,
  deterministic: false,
  unavailable: false,
  reason: null,
  fallback: null,
  cached: false,
  data_as_of: null,
  needs_clarification: false,
  clarificationOptions: [],
}

// The answer always ends with a literal "Commands:" block (one `nspe ...`
// per line) per spec — that block is also in `agent.commands` pre-parsed,
// which is what the chip row below actually renders, so this just trims the
// redundant text tail off the prose rather than parsing it.
function splitAnswerFromCommandsBlock(output: string): string {
  const idx = output.search(/\n\s*Commands:\s*\n/i)
  return (idx === -1 ? output : output.slice(0, idx)).trim()
}

function renderInlineBold(text: string, keyPrefix: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
      <strong key={`${keyPrefix}-${i}`} style={{ color: 'oklch(0.97 0 0)' }}>
        {part.slice(2, -2)}
      </strong>
    ) : (
      <span key={`${keyPrefix}-${i}`}>{part}</span>
    ),
  )
}

function splitTableRow(line: string): string[] {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim())
}

// Finds a GFM pipe table anywhere within `lines`, not just starting at
// line 0 — a short prose lead-in before the table ("Breakdown of those 53
// games by TD count:") is common, and isTableBlock's old lines[0]-only
// check missed the table entirely whenever one preceded it, falling
// through to one big literal-pipes paragraph (screenshot, 2026-10-17: a
// real 6-row table rendered as raw "| 0 | 7 |" text with no lead-in prose
// shown as prose either). Returns -1 when no table's found at all.
function findTableStart(lines: string[]): number {
  for (let i = 0; i < lines.length - 1; i++) {
    if (lines[i].includes('|') && /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)+\|?\s*$/.test(lines[i + 1])) return i
  }
  return -1
}

function AnswerBlock({ block, blockKey }: { block: string; blockKey: string }) {
  const lines = block.split('\n').filter((l) => l.trim().length > 0)
  if (lines.length === 0) return null

  if (lines.every((l) => /^\s*[-•*]\s+/.test(l))) {
    return (
      <ul className="list-disc pl-5 space-y-0.5">
        {lines.map((l, i) => (
          <li key={`${blockKey}-${i}`}>{renderInlineBold(l.replace(/^\s*[-•*]\s+/, ''), `${blockKey}-${i}`)}</li>
        ))}
      </ul>
    )
  }

  const tableStart = findTableStart(lines)
  if (tableStart !== -1) {
    const before = lines.slice(0, tableStart)
    const header = splitTableRow(lines[tableStart])
    // Data rows: every line after the separator that still looks like a
    // pipe row. Stops at the first one that doesn't, so trailing prose in
    // the same block (rare — usually a blank line splits it into its own
    // block first) renders as prose after the table instead of erroring
    // trying to parse it as a row.
    let rowsEnd = tableStart + 2
    while (rowsEnd < lines.length && lines[rowsEnd].includes('|')) rowsEnd++
    const rows = lines.slice(tableStart + 2, rowsEnd).map(splitTableRow)
    const after = lines.slice(rowsEnd)

    return (
      <div className="space-y-2">
        {before.length > 0 && (
          <p className="leading-relaxed whitespace-pre-line">{renderInlineBold(before.join('\n'), `${blockKey}-pre`)}</p>
        )}
        <div className="overflow-x-auto rounded" style={{ border: '1px solid oklch(0.26 0 0)' }}>
          <table className="text-[12px] w-full" style={{ borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: 'oklch(0.16 0 0)' }}>
                {header.map((h, i) => (
                  <th
                    key={i}
                    className="text-left px-2.5 py-1.5 whitespace-nowrap"
                    style={{ borderBottom: '1px solid oklch(0.30 0 0)', color: 'oklch(0.85 0.15 195)' }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri} style={ri % 2 === 1 ? { backgroundColor: 'oklch(0.13 0 0)' } : undefined}>
                  {r.map((c, ci) => (
                    <td
                      key={ci}
                      className="px-2.5 py-1 whitespace-nowrap"
                      style={{ borderBottom: '1px solid oklch(0.20 0 0)', color: ci === 0 ? 'oklch(0.92 0 0)' : 'oklch(0.85 0.15 195)' }}
                    >
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {after.length > 0 && (
          <p className="leading-relaxed whitespace-pre-line">{renderInlineBold(after.join('\n'), `${blockKey}-post`)}</p>
        )}
      </div>
    )
  }

  return <p className="leading-relaxed whitespace-pre-line">{renderInlineBold(lines.join('\n'), blockKey)}</p>
}

function AgentAnswerText({ text }: { text: string }) {
  const blocks = text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean)
  return (
    <div className="space-y-2 font-mono text-[13px]" style={{ color: 'oklch(0.92 0 0)' }}>
      {blocks.map((b, i) => (
        <AnswerBlock key={i} block={b} blockKey={`b${i}`} />
      ))}
    </div>
  )
}

// `label` is the clarification-chip case (a human-readable interpretation,
// e.g. "NBA player points leaderboard (2025-26 season so far)") — the chip
// still runs `command` on click either way, it just displays something
// readable instead of raw syntax when one's given. Omitted entirely (every
// "run it yourself" chip) falls back to showing the command itself, exactly
// as before.
function AgentCommandChip({ command, label, onRun }: { command: string; label?: string; onRun: (cmd: string) => void }) {
  return (
    <button
      type="button"
      onClick={() => onRun(command)}
      className="font-mono text-[12px] rounded px-2.5 py-1.5 text-left hover:opacity-80 transition-opacity"
      style={{ backgroundColor: 'oklch(0.14 0 0)', border: '1px solid oklch(0.85 0.15 195)', color: 'oklch(0.85 0.15 195)' }}
    >
      {label ?? command}
    </button>
  )
}

// Signed-out question — `output` IS the backend's own sign-in message
// ("Sign in to ask questions in plain English -- typed nspe syntax ...
// works without an account."), shown as-is rather than paired with a
// redundant headline that would just repeat it. Nothing ran, nothing was
// charged, per spec — this is an invitation, same posture QueryGateNotice
// already takes for the syntax-side 401/402/429 gates.
function AgentSignInCard({ message }: { message: string }) {
  const ACCENT = 'oklch(0.78 0.18 145)'
  return (
    <div
      className="rounded-lg px-4 py-4 space-y-3 text-center font-mono"
      style={{ backgroundColor: 'oklch(0.16 0 0)', border: `1px solid ${ACCENT}` }}
    >
      <div className="text-[13px]" style={{ color: 'oklch(0.85 0 0)' }}>{message}</div>
      <div className="flex items-center justify-center gap-4 pt-1">
        <a href="/signup" className="font-mono font-bold text-[13px] underline hover:opacity-80 transition-opacity" style={{ color: ACCENT }}>
          {'{sign-up}'}
        </a>
        <a href="/login" className="font-mono font-bold text-[13px] underline hover:opacity-80 transition-opacity" style={{ color: 'oklch(0.85 0.15 195)' }}>
          {'{log-in}'}
        </a>
      </div>
    </div>
  )
}

// agent.unavailable with a reason other than sign_in (agent.fallback names
// it — a model error or outage) — `output` already tells the visitor to
// type the syntax instead, per spec, so this is a quiet notice, not an
// error banner.
function AgentNoticeCard({ message }: { message: string }) {
  return (
    <div
      className="rounded-lg px-4 py-3 font-mono text-[13px]"
      style={{ backgroundColor: 'oklch(0.16 0 0)', border: '1px solid oklch(0.28 0 0)', color: 'oklch(0.85 0 0)' }}
    >
      {message}
    </div>
  )
}

function AgentChatTurnView({ turn, onRunCommand }: { turn: AgentChatResult; onRunCommand: (cmd: string) => void }) {
  const { question, output, agent, quota } = turn

  if (agent.unavailable && agent.reason === 'sign_in') return <AgentSignInCard message={output} />
  if (agent.unavailable) return <AgentNoticeCard message={output} />

  const answerText = splitAnswerFromCommandsBlock(output)

  return (
    <div className="space-y-4">
      <div className="rounded-lg px-4 py-3" style={{ backgroundColor: 'oklch(0.14 0 0)', border: '1px solid oklch(0.28 0 0)' }}>
        <div className="font-mono text-[9px] uppercase tracking-widest mb-1" style={{ color: 'oklch(0.92 0 0)' }}>
          you asked
        </div>
        <div className="font-mono text-[13px]" style={{ color: 'oklch(0.85 0.15 195)' }}>{question}</div>
      </div>

      <div className="rounded-lg px-4 py-3" style={{ backgroundColor: 'oklch(0.12 0 0)', border: '1px solid oklch(0.30 0 0)' }}>
        <AgentAnswerText text={answerText} />
      </div>

      {/* Cross-domain ambiguity ("who leads in points" — team points across
          four sports, or player points across two) — the model chose to ask
          instead of guess, per its own dedicated prompt rule (backend,
          2026-10-15). `answerText` above already carries the lead-in line
          (the model's own, or a backend-filled default — always something
          there). A click reruns that option's `command` as a normal typed
          query via the same onRunCommand path "run it yourself" chips use —
          deliberately NOT a follow-up question back to the model: it's
          already valid nspe syntax, so running it directly is cheaper,
          faster, and more reliable than rephrasing it into English first. */}
      {agent.clarificationOptions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {agent.clarificationOptions.map((opt, i) => (
            <AgentCommandChip key={`${opt.command}-${i}`} command={opt.command} label={opt.label} onRun={onRunCommand} />
          ))}
        </div>
      )}

      {agent.commands.length > 0 && (
        <div>
          <div className="font-mono text-[9px] uppercase tracking-widest mb-1.5" style={{ color: 'oklch(0.92 0 0)' }}>
            run it yourself
          </div>
          <div className="flex flex-wrap gap-2">
            {agent.commands.map((cmd) => (
              <AgentCommandChip key={cmd} command={cmd} onRun={onRunCommand} />
            ))}
          </div>
        </div>
      )}

      {/* cost_usd is for the owner's dashboard, never shown here, per spec. */}
      {quota?.kind === 'free' && typeof quota.remaining === 'number' && (
        <div className="font-mono text-[11px]" style={{ color: 'oklch(0.92 0 0)' }}>
          {quota.remaining} question{quota.remaining === 1 ? '' : 's'} left today
        </div>
      )}
    </div>
  )
}

// ~6 lines of 13px/mono text before the follow-up textarea caps out and
// scrolls internally instead of growing further.
const FOLLOWUP_TEXTAREA_MAX_HEIGHT = 140

// Real multi-turn conversation (owner ask, 2026-10-16 — replaces the old
// single-shot-only /run chat card). Stacks one AgentChatTurnView per turn,
// oldest first — same order the model itself sees them in via /agent's
// history field (see buildAgentHistory, nspe-api.ts) — plus a follow-up
// input pinned at the bottom so the whole exchange reads top to bottom in
// one card. Input's hidden once the latest turn hits the sign-in wall — a
// follow-up would just hit the same wall again, nothing useful for it to do
// until that's resolved some other way (the sign-in card itself, not this).
function AgentChatView({
  turns,
  onRunCommand,
  onAskFollowup,
  isFollowupLoading,
}: {
  turns: AgentChatResult[]
  onRunCommand: (cmd: string) => void
  onAskFollowup: (question: string) => void
  isFollowupLoading: boolean
}) {
  const [followupText, setFollowupText] = useState('')
  const followupTextareaRef = useRef<HTMLTextAreaElement>(null)
  const lastTurn = turns[turns.length - 1]
  const blockedOnSignIn = Boolean(lastTurn?.agent.unavailable && lastTurn.agent.reason === 'sign_in')

  // Owner report, 2026-10-16: a follow-up's answer renders below the fold,
  // requiring a manual scroll to see it. scrollIntoView on this anchor (sits
  // right after the last turn, where the input/status line lives) walks up
  // every scrollable ancestor that needs it — works regardless of which
  // parent is the actual scroll container, no prop-drilling resultsScrollRef
  // down into this component needed. Guarded to only fire when turns.length
  // actually grows (a real follow-up landed), not on first mount — the first
  // turn is already in view when the card first appears, nothing to scroll
  // to yet.
  const followupAnchorRef = useRef<HTMLDivElement>(null)
  const prevTurnCountRef = useRef(turns.length)
  useEffect(() => {
    if (turns.length > prevTurnCountRef.current) {
      followupAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    }
    prevTurnCountRef.current = turns.length
  }, [turns.length])

  const submit = () => {
    const trimmed = followupText.trim()
    if (!trimmed || isFollowupLoading) return
    onAskFollowup(trimmed)
    setFollowupText('')
  }

  // Auto-grows with the text it holds — manually typed or dictated, same
  // treatment either way (owner ask, 2026-10-17: this used to be a
  // single-line <input>, which left a dictated-but-not-yet-reviewed prompt
  // mostly hidden off the right edge, exactly when a user most needs to
  // read it back and fix any speech-to-text typos before sending). Capped
  // at FOLLOWUP_TEXTAREA_MAX_HEIGHT so one very long prompt doesn't push the
  // ask button off whatever room is left in the panel — it scrolls inside
  // itself past that instead of growing forever.
  useEffect(() => {
    const el = followupTextareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, FOLLOWUP_TEXTAREA_MAX_HEIGHT)}px`
  }, [followupText])

  return (
    <div className="space-y-6">
      {turns.map((turn, i) => (
        <AgentChatTurnView key={i} turn={turn} onRunCommand={onRunCommand} />
      ))}

      {!blockedOnSignIn && (
        <div className="space-y-1.5" ref={followupAnchorRef}>
          <div
            className="rounded-lg px-3 py-2 flex items-end gap-2"
            style={{ backgroundColor: 'oklch(0.12 0 0)', border: '1px solid oklch(0.26 0 0)' }}
          >
            <textarea
              ref={followupTextareaRef}
              rows={1}
              value={followupText}
              onChange={(e) => setFollowupText(e.target.value)}
              onKeyDown={(e) => {
                // Shift+Enter inserts a newline (now that this is a real
                // multi-line field) — plain Enter still submits, same as
                // before.
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  submit()
                }
              }}
              disabled={isFollowupLoading}
              placeholder={turns.length === 0 ? 'ask about any matchup…' : 'ask a follow-up…'}
              className="flex-1 bg-transparent font-mono text-[13px] outline-none disabled:opacity-50 resize-none py-1"
              style={{ color: 'oklch(0.92 0 0)', maxHeight: `${FOLLOWUP_TEXTAREA_MAX_HEIGHT}px` }}
            />
            <VoiceInputButton
              getBaseText={() => followupText}
              onTranscript={setFollowupText}
              className="mb-1 p-1"
            />
            {/* Button's own label stays fixed ("ask") whether loading or not —
                swapping it to "…" (the original approach) changed the
                button's content/width mid-interaction, which is what read as
                a glitch right as it was clicked. The "{answering your
                query}" line below carries the loading state instead, same
                {brace} convention as every other status line in the app. */}
            <button
              type="button"
              onClick={submit}
              disabled={isFollowupLoading || !followupText.trim()}
              className="font-mono text-[11px] uppercase tracking-widest px-2.5 py-1.5 rounded transition-opacity hover:opacity-80 disabled:opacity-40"
              style={{ color: 'oklch(0.85 0.15 195)', border: '1px solid oklch(0.85 0.15 195)' }}
            >
              ask
            </button>
          </div>
          {isFollowupLoading && (
            <div className="font-mono text-[11px] px-1" style={{ color: 'oklch(0.70 0.10 195)' }}>
              {'{answering your query}'}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ---- NFL parlay builder / player legs ----------------------------------
// One boxed card per leg, same treatment as the h2h game log: player + matchup
// + confidence on top, the leg's label under it, then its hit-rate evidence
// left to right.
const PARLAY_DIM = 'oklch(0.92 0 0)'
const PARLAY_CYAN = 'oklch(0.70 0.10 195)'
const PARLAY_GREEN = 'oklch(0.85 0.15 145)'

function pct(rate: number | undefined): string {
  return typeof rate === 'number' ? `${Math.round(rate * 100)}%` : '—'
}

function ParlayLegCard({ leg, showPlayer = true }: { leg: NflParlayLeg; showPlayer?: boolean }) {
  const stats: { text: string; color?: string }[] = [
    { text: `career ${leg.overall} (${pct(leg.overall_rate)})` },
    { text: `recent ${leg.recent} (${pct(leg.recent_rate)})` },
    { text: `vs ${leg.opponent} ${leg.vs_opp} (${pct(leg.vs_opp_rate)})` },
  ]
  return (
    <div
      className="rounded p-3 font-mono text-[12px]"
      style={{ backgroundColor: 'oklch(0.18 0 0)', border: '1px solid oklch(0.28 0 0)' }}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span>
          {showPlayer && (
            <span className="font-bold text-[13px]" style={{ color: 'oklch(0.90 0.18 195)' }}>
              {normalizeDisplayPlayer(leg.player)}
            </span>
          )}
          <span style={{ color: PARLAY_CYAN }}>{`${showPlayer ? '  ' : ''}${leg.team} vs ${leg.opponent}`}</span>
        </span>
        <span className="font-bold text-[14px]" style={{ color: PARLAY_GREEN }}>{pct(leg.confidence)}</span>
      </div>
      <div className="mt-1" style={{ color: 'oklch(0.88 0 0)' }}>
        {leg.label}
        {leg.shadow ? <span style={{ color: PARLAY_DIM }}>{'  (shadow)'}</span> : null}
      </div>
      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5" style={{ color: 'oklch(0.92 0 0)' }}>
        {stats.map((st, i) => (
          <span key={i} className="whitespace-nowrap" style={st.color ? { color: st.color } : undefined}>
            {st.text}
          </span>
        ))}
      </div>
      {leg.pair_reason ? (
        <div className="mt-1" style={{ color: PARLAY_DIM }}>{`pairing: ${leg.pair_reason}`}</div>
      ) : null}
    </div>
  )
}

function NflParlayView({ payload }: { payload: NflParlayPayload }) {
  const q = payload.query ?? {}
  const picks = payload.parlay?.picks ?? []
  const shape = (q.shape ?? '3/2/1').replace(/[{}]/g, '')
  const excluded = (payload.parlay?.excluded_teams ?? []).filter((t): t is string => typeof t === 'string')
  return (
    <div className="space-y-3">
      <div className="font-mono text-[13px]" style={{ color: 'oklch(0.90 0.18 195)' }}>
        <span>nfl parlay</span>
        <span style={{ color: 'oklch(0.95 0 0)', fontWeight: 700 }}>
          {` · week ${q.week ?? '—'} · shape ${shape} · ${q.risk ?? 'standard'} · ${payload.parlay?.legs ?? picks.length} legs`}
        </span>
      </div>
      {picks.length === 0 ? (
        <div className="text-center py-4 font-mono text-[12px]" style={{ color: 'oklch(0.92 0 0)' }}>
          No legs qualified for this shape
        </div>
      ) : (
        <div className="space-y-2">
          {picks.map((leg, i) => (
            <ParlayLegCard key={`${leg.player}-${leg.category}-${i}`} leg={leg} />
          ))}
        </div>
      )}
      {excluded.length > 0 && (
        <div className="font-mono text-[11px]" style={{ color: PARLAY_DIM }}>
          {`excluded teams: ${excluded.join(', ')}`}
        </div>
      )}
    </div>
  )
}

function NflPlayerLegsView({ payload }: { payload: NflPlayerLegsPayload }) {
  const q = payload.query ?? {}
  const legs = payload.legs ?? []
  const first = legs[0]
  return (
    <div className="space-y-3">
      <div className="font-mono text-[13px]" style={{ color: 'oklch(0.90 0.18 195)' }}>
        {first?.team ? (
          <>
            <span style={{ color: PARLAY_CYAN }}>{first.team}</span>
            <span style={{ color: PARLAY_DIM }}>{' — '}</span>
          </>
        ) : null}
        <span>{normalizeDisplayPlayer(payload.player || q.player || 'player')}</span>
        <span style={{ color: 'oklch(0.95 0 0)', fontWeight: 700 }}>
          {` · week ${q.week ?? '—'}${first ? ` · vs ${first.opponent}` : ''} · ${legs.length} leg${legs.length === 1 ? '' : 's'}`}
        </span>
      </div>
      {legs.length === 0 ? (
        <div className="text-center py-4 font-mono text-[12px]" style={{ color: 'oklch(0.92 0 0)' }}>
          No legs for this player this week
        </div>
      ) : (
        <div className="space-y-2">
          {legs.map((leg, i) => (
            <ParlayLegCard key={`${leg.category}-${i}`} leg={leg} showPlayer={false} />
          ))}
        </div>
      )}
    </div>
  )
}

// ---------- Explosive-play overview (single player, bar chart) ----------
// Sport-agnostic — see ExplosiveOverviewPayload's comment in nspe-payloads.ts
// for why (matched by engine suffix, tolerant field-name resolution, an
// explicit/inferred `unit` so this same view can print "64yds" for NFL or
// "450ft" for a future MLB variant without knowing the sport). The app's
// first result rendered as an actual chart rather than stat cards or a
// table — horizontal bars (not vertical) since they read cleanly at the
// mini panel's fixed ~620px width without needing extra height. Terminal
// palette per request: cyan/white text, green bars.

function ExplosiveOverviewView({ payload }: { payload: ExplosiveOverviewPayload }) {
  const CYAN = 'oklch(0.85 0.15 195)'
  const CYAN_BRIGHT = 'oklch(0.90 0.18 195)'
  const GREEN = 'oklch(0.75 0.16 145)'
  const DIM = 'oklch(0.92 0 0)'
  const BORDER = 'oklch(0.22 0 0)'

  const player = normalizeDisplayPlayer(payload.query.player)
  const category = payload.query.category
  const unit = payload.unit
  const [yearStart, yearEnd] = payload.query.year_window ?? []
  const yearLabel = yearStart != null ? (yearStart === yearEnd ? `${yearStart}` : `${yearStart}-${yearEnd}`) : ''

  const buckets = payload.buckets
  const maxCount = Math.max(1, ...buckets.map((b) => b.count))

  return (
    <div className="space-y-4 font-mono">
      <div className="flex items-baseline gap-2 pb-2" style={{ borderBottom: `1px solid ${BORDER}` }}>
        <span className="text-[14px] font-bold" style={{ color: CYAN_BRIGHT }}>
          {player}
        </span>
        <span className="text-[12px]" style={{ color: DIM }}>
          explosive {category} plays{yearLabel ? ` · ${yearLabel}` : ''}
        </span>
      </div>

      <div className="flex flex-wrap gap-5 text-[12px]">
        <div>
          <div className="text-[9px] uppercase tracking-wider" style={{ color: DIM }}>
            Plays
          </div>
          <div className="text-[16px] font-bold" style={{ color: CYAN }}>
            {payload.totalPlays}
          </div>
        </div>
        <div>
          <div className="text-[9px] uppercase tracking-wider" style={{ color: DIM }}>
            Total {unit}
          </div>
          <div className="text-[16px] font-bold" style={{ color: CYAN }}>
            {payload.totalValue.toLocaleString()}
          </div>
        </div>
        <div>
          <div className="text-[9px] uppercase tracking-wider" style={{ color: DIM }}>
            Avg {unit}
          </div>
          <div className="text-[16px] font-bold" style={{ color: CYAN }}>
            {payload.avgValue.toFixed(1)}
          </div>
        </div>
        {payload.longest && (
          <div>
            <div className="text-[9px] uppercase tracking-wider" style={{ color: DIM }}>
              Longest
            </div>
            <div className="text-[16px] font-bold" style={{ color: GREEN }}>
              {payload.longest.value}
              {unit}
              <span className="text-[11px] font-normal ml-1.5" style={{ color: DIM }}>
                {[
                  payload.longest.opponent,
                  payload.longest.quarter ? `Q${payload.longest.quarter}` : null,
                  extractDateToken(payload.longest.date_iso),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </div>
          </div>
        )}
      </div>

      <div>
        <div className="text-[9px] uppercase tracking-wider mb-2" style={{ color: DIM }}>
          by distance
        </div>
        <div className="space-y-1.5">
          {buckets.map((b) => {
            const widthPct = Math.max(4, (b.count / maxCount) * 100)
            return (
              <div key={b.range} className="flex items-center gap-2">
                <span className="text-[11px] w-[46px] flex-none text-right" style={{ color: DIM }}>
                  {b.range}
                </span>
                <div className="flex-1 h-[16px] rounded relative overflow-hidden" style={{ backgroundColor: 'oklch(0.20 0 0)' }}>
                  <div className="h-full rounded" style={{ width: `${widthPct}%`, backgroundColor: GREEN }} />
                </div>
                <span className="text-[11px] w-[22px] flex-none font-bold text-right" style={{ color: CYAN_BRIGHT }}>
                  {b.count}
                </span>
                <span className="text-[10px] w-[100px] flex-none" style={{ color: DIM }}>
                  {b.value}
                  {unit} · {b.avg.toFixed(1)}avg
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function scopeLabel(scope: string | null): string {
  if (scope === null) return 'every quarter/half'
  if (scope === 'q1') return 'Q1'
  if (scope === '1h') return '1H'
  return scope.toUpperCase()
}

function NflOverviewScopesView({ payload }: { payload: NflOverviewScopesPayload }) {
  const [expanded, setExpanded] = useState<Set<number>>(new Set())
  const toggle = (i: number) =>
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(i)) next.delete(i)
      else next.add(i)
      return next
    })

  const CYAN = 'oklch(0.85 0.15 195)'
  const CYAN_BRIGHT = 'oklch(0.90 0.18 195)'
  const DIM = 'oklch(0.92 0 0)'
  const BORDER = 'oklch(0.22 0 0)'

  const player = normalizeDisplayPlayer(payload.query.player)
  const category = payload.query.category
  const yearWindow = payload.query.year_window
  const yearLabel = yearWindow == null ? 'career' : yearWindow[0] === yearWindow[1] ? `${yearWindow[0]}` : `${yearWindow[0]}-${yearWindow[1]}`

  return (
    <div className="space-y-4 font-mono">
      <div className="flex items-baseline gap-2 pb-2" style={{ borderBottom: `1px solid ${BORDER}` }}>
        <span className="text-[14px] font-bold" style={{ color: CYAN_BRIGHT }}>
          {player}
        </span>
        <span className="text-[12px]" style={{ color: DIM }}>
          {category} · {scopeLabel(payload.query.scope)} · {yearLabel}
        </span>
      </div>

      {payload.rows.map((r, i) => {
        const isOpen = expanded.has(i)
        const hasCompletions = r.completions != null && r.attempts != null
        // Only shown when there's more than one row (the bare "-ov" case,
        // no period specified — one row per scope) — a single-row result
        // already has its one scope named in the header above, repeating it
        // per-row there would be redundant.
        return (
          <div key={i} className="space-y-3">
            {payload.rows.length > 1 && (
              <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: CYAN_BRIGHT }}>
                {scopeLabel(r.scope)}
                {r.share_pct != null && (
                  <span className="font-normal normal-case ml-2" style={{ color: DIM }}>
                    {r.share_pct.toFixed(1)}% of full game
                  </span>
                )}
              </div>
            )}
            <div className="flex flex-wrap gap-5 text-[12px]">
              <div>
                <div className="text-[9px] uppercase tracking-wider" style={{ color: DIM }}>Games</div>
                <div className="text-[16px] font-bold" style={{ color: CYAN }}>{r.games}</div>
              </div>
              <div>
                <div className="text-[9px] uppercase tracking-wider" style={{ color: DIM }}>Total Yards</div>
                <div className="text-[16px] font-bold" style={{ color: CYAN }}>{r.total_yards.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-[9px] uppercase tracking-wider" style={{ color: DIM }}>Avg</div>
                <div className="text-[16px] font-bold" style={{ color: CYAN }}>{r.avg.toFixed(1)}</div>
              </div>
              {r.total_td != null && (
                <div>
                  <div className="text-[9px] uppercase tracking-wider" style={{ color: DIM }}>TD</div>
                  <div className="text-[16px] font-bold" style={{ color: CYAN }}>{r.total_td}</div>
                </div>
              )}
              {hasCompletions && (
                <div>
                  <div className="text-[9px] uppercase tracking-wider" style={{ color: DIM }}>Comp/Att</div>
                  <div className="text-[16px] font-bold" style={{ color: CYAN }}>
                    {r.completions}/{r.attempts}
                    {r.completion_pct != null && (
                      <span className="text-[11px] font-normal ml-1" style={{ color: DIM }}>{r.completion_pct.toFixed(1)}%</span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {r.breakdown.length > 0 && (
              <div className="flex items-start gap-x-3">
                <TrendBadge
                  header={`${r.breakdown.length} games`}
                  value={isOpen ? 'hide' : 'view'}
                  expanded={isOpen}
                  onToggle={() => toggle(i)}
                  ariaLabel="Toggle game-by-game breakdown"
                />
              </div>
            )}
            {isOpen && (
              <div className="space-y-1 pl-1">
                {r.breakdown.map((b, j) => (
                  <div key={j} className="font-mono text-[12px]" style={{ color: 'oklch(0.92 0 0)' }}>
                    {b.date && <span style={{ color: 'oklch(0.92 0 0)' }}>{extractDateToken(b.date) ?? b.date}</span>}
                    {b.opponent && (
                      <>
                        <span style={{ color: 'oklch(0.92 0 0)' }}>{b.date ? ' vs ' : 'vs '}</span>
                        <span style={{ color: 'oklch(0.75 0.08 220)' }}>{b.opponent}</span>
                      </>
                    )}
                    {(b.date || b.opponent) && <span style={{ color: 'oklch(0.92 0 0)' }}>{' · '}</span>}
                    <span style={{ color: CYAN }}>{b.amount} yds</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

// ---------- NFL overview stat-threshold view (-statN -ov) ----------
// Third -ov sibling — see NflOverviewStatNPayload's comment in
// nspe-payloads.ts for why this isn't a trend view despite having a
// `matches` array. Mirrors NflOverviewScopesView's structure (header ·
// tiles · TrendBadge-toggled breakdown) for visual consistency across the
// -ov family, even though the data shape is single-row rather than
// multi-row.

// Broadcast-slot tokens on a command ("-mnf", "-snf", "-tnf", "-prime",
// "-1pm", "-4pm") -> a display label. Slot-filtered -statN -ov responses
// don't echo the slot back, so the view reads it off the command instead.
function slotLabelFromQuery(query: string): string {
  const found = query.toLowerCase().match(/(?:^|\s)-(mnf|snf|tnf|prime|1pm|4pm)\b/g) ?? []
  return found.map((t) => t.trim().slice(1).toUpperCase()).join('+')
}

function NflOverviewStatNView({ payload, query = '' }: { payload: NflOverviewStatNPayload; query?: string }) {
  const { isExpanded, toggle } = useExpandableRows()

  const CYAN = 'oklch(0.85 0.15 195)'
  const CYAN_BRIGHT = 'oklch(0.90 0.18 195)'
  const DIM = 'oklch(0.92 0 0)'
  const BORDER = 'oklch(0.22 0 0)'

  const player = normalizeDisplayPlayer(payload.query.player)
  const { category, threshold, stat_kind, window_label } = payload.query
  // window_games first — without it this fell back to the match count and
  // read "56/56 games" for a 141-game window.
  const windowGames = payload.window_games ?? payload.window ?? payload.games_in_window ?? payload.count
  // mode "long" ("dak long -yds40 -ov"): counts games with a qualifying long
  // play, plus how many plays / yards those were.
  const isLong = payload.mode === 'long' || payload.total_plays != null
  const scopeText = payload.scope != null ? scopeLabel(payload.scope) : slotLabelFromQuery(query) || 'full game'
  // "rcpt" (receptions) already names its own category — showing "rec" in
  // front of it is pure repetition. "yds"/"td" don't carry that same
  // information on their own (rush/rec/pass yards and TDs all read "yds"/
  // "td"), so category stays for those — dropping it there would make the
  // subtitle genuinely ambiguous, not just wordy. Reported 2026-10-01: the
  // full "rec · full game · ≥10rcpt · career" line was wide enough to wrap
  // the player's own name onto two lines on mobile.
  const showCategory = stat_kind !== 'rcpt'
  const showScope = scopeText !== 'full game'
  const subtitle = [showCategory ? category : null, showScope ? scopeText : null, `≥${threshold}${stat_kind}`, window_label]
    .filter(Boolean)
    .join(' · ')

  return (
    <div className="space-y-4 font-mono">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 pb-2" style={{ borderBottom: `1px solid ${BORDER}` }}>
        <span className="text-[14px] font-bold whitespace-nowrap shrink-0" style={{ color: CYAN_BRIGHT }}>
          {player}
        </span>
        <span className="text-[12px]" style={{ color: DIM }}>
          {isLong ? `${category} · ${threshold}${stat_kind}+ plays · ${window_label}` : subtitle}
        </span>
      </div>

      {isLong ? (
        <div className="text-[13px]" style={{ color: 'oklch(0.92 0 0)' }}>
          <span className="font-bold" style={{ color: CYAN }}>{`${payload.count}/${windowGames}`}</span>
          <span> games with a qualifying play</span>
          {payload.pct_of_games != null && <span style={{ color: DIM }}>{` (${payload.pct_of_games}%)`}</span>}
          {(payload.total_plays != null || payload.total_yards != null) && (
            <span style={{ color: DIM }}>
              {` (${[
                payload.total_plays != null && `${payload.total_plays} total plays`,
                payload.total_yards != null && `${payload.total_yards.toLocaleString()} yards`,
              ].filter(Boolean).join(', ')})`}
            </span>
          )}
        </div>
      ) : (
      <div className="flex flex-wrap gap-5 text-[12px]">
        <div>
          <div className="text-[9px] uppercase tracking-wider" style={{ color: DIM }}>Games</div>
          <div className="text-[16px] font-bold" style={{ color: CYAN }}>{payload.count}</div>
        </div>
        <div>
          <div className="text-[9px] uppercase tracking-wider" style={{ color: DIM }}>Window</div>
          <div className="text-[16px] font-bold" style={{ color: CYAN }}>{windowGames}</div>
        </div>
        {payload.pct_of_games != null && (
          <div>
            <div className="text-[9px] uppercase tracking-wider" style={{ color: DIM }}>Pct</div>
            <div className="text-[16px] font-bold" style={{ color: CYAN }}>{`${payload.pct_of_games}%`}</div>
          </div>
        )}
      </div>
      )}

      {payload.matches.length > 0 && (
        <ResultRow
          label={`${payload.count} of ${windowGames} games`}
          filterable={false}
          badgeValue={isExpanded(0) ? 'hide' : 'view'}
          expanded={isExpanded(0)}
          onToggle={() => toggle(0)}
        >
          {payload.matches.map((m, j) => (
            <div key={j} className="font-mono text-[12px]" style={{ color: 'oklch(0.92 0 0)' }}>
              <span style={{ color: 'oklch(0.92 0 0)' }}>{extractDateToken(m.date_iso ?? m.date) ?? m.date_iso ?? m.date}</span>
              {m.opponent && (
                <>
                  <span style={{ color: 'oklch(0.92 0 0)' }}>{' vs '}</span>
                  <span style={{ color: 'oklch(0.75 0.08 220)' }}>{m.opponent}</span>
                </>
              )}
              <span style={{ color: 'oklch(0.92 0 0)' }}>{' · '}</span>
              {isLong && m.plays != null && m.yards != null ? (
                <>
                  <span style={{ color: CYAN }}>{`${m.plays} play${m.plays === 1 ? '' : 's'} · ${m.yards}${stat_kind}`}</span>
                  {m.plays > 1 && m.value != null && (
                    <span style={{ color: DIM }}>{` (longest ${m.value})`}</span>
                  )}
                </>
              ) : (
                <span style={{ color: CYAN }}>{m.value ?? m.val}{stat_kind}</span>
              )}
            </div>
          ))}
        </ResultRow>
      )}
    </div>
  )
}

// ---------- Stat-threshold overview view (-statN -ov, MLB / NBA / NHL) ----------
// Mirrors the backend's text form:
//   Connor McDavid | 3+ PTS | window: career | regular season
//   17/82 games (total 138 PTS, last match 2026-04-16)
//   Data on file: 2025-26 (1 season, regular season) -- ...
// Stat labels come from the payload when the backend sends one (MLB's
// `stat_label`, moving from "2B" to "doubles"); the maps only cover keys that
// still arrive raw.
const MLB_STAT_CODE_LABELS: Record<string, string> = {
  '2B': 'doubles',
  '3B': 'triples',
  HR: 'home runs',
  H: 'hits',
  R: 'runs',
  RBI: 'rbis',
  BB: 'walks',
  SO: 'strikeouts',
  SB: 'stolen bases',
  TB: 'total bases',
}

// Box-score column keys (NBA/NHL) -> short labels for headers and game rows.
const BOX_STAT_LABELS: Record<string, string> = {
  points: 'PTS',
  rebounds: 'REB',
  assists: 'AST',
  three_made: '3PM',
  steals: 'STL',
  blocks: 'BLK',
  toi: 'MIN',
  goals: 'G',
  shots_on_goal: 'SOG',
  plus_minus: '+/-',
  ppg: 'PPG',
  ppa: 'PPA',
  gwg: 'GWG',
  // NBA -ov's combined lines (confirmed live 2026-10-26) — the internal key
  // on query.thresholds[].stat and avg_in_matches/totals is double-
  // underscored ("__pa__"), which the plain underscore->space fallback
  // would otherwise render as "  pa  " instead of a real label.
  __pa__: 'PTS+AST',
  __pra__: 'PTS+REB+AST',
  __pr__: 'PTS+REB',
  __ra__: 'REB+AST',
  __stocks__: 'STOCKS',
}

function boxStatLabel(key: string): string {
  return BOX_STAT_LABELS[key] ?? key.replace(/_/g, ' ')
}

const OVERVIEW_GAME_META_KEYS = new Set(['date', 'date_iso', 'season', 'game_id', 'opponent', 'home_away', 'result', 'outcome', 'value'])

// ---------- shared filterable game log (NFL/NBA/MLB/NHL "vs team" game lists) ----------
// A long-running rivalry's h2h-shaped game log (either engine family: the
// dedicated -h2h engine's H2hView, or the -ov/statN engine's
// OverviewStatNGenericView) can run 40-60+ games — every row already carries
// its full box-score line, so filtering down to notable games (20+ pts, a
// hat trick, etc.) is a pure client-side array filter over data already
// on hand, no new endpoint for any sport. Every sport now shares one compact
// per-game row format and one filter-chip bar (NFL's own bespoke rush/rec/
// pass boxed-card layout was retired in favor of this one — see H2hView).
// NFL's chips (added 2026-10-01) are built from `displayFields` instead of
// a fixed list — unlike NBA/MLB/NHL's always-identical field sets, NFL's
// varies by position (a QB's h2h sends pass_*/rush_*, a WR's sends
// rec_*/rush_*), so a fixed chip list would either show irrelevant chips
// for some positions or miss relevant ones for others.

interface GameLogCategory {
  id: string
  label: string
  predicate: (game: Record<string, unknown>) => boolean
}

function numField(g: Record<string, unknown>, key: string): number {
  return typeof g[key] === 'number' ? (g[key] as number) : 0
}

// Counted the same way engines/nba/player_profile.py already does for
// double-double/triple-double: 2 (or 3) of these five categories at 10+ in
// one game.
const NBA_DOUBLE_DOUBLE_KEYS = ['points', 'rebounds', 'assists', 'steals', 'blocks']

// customTotal is the user's own typed threshold for the one open-ended
// category per sport ("totalN") — omitted entirely until they type a number,
// rather than showing a chip with no meaningful threshold yet. `displayFields`
// is NFL-only (see above) — every other sport ignores it. `category` is also
// NFL-only (payload.pbp?.category, see H2hView) — the player's own primary
// stat family (rush/rec/pass), used to pick WHICH chip set applies.
//
// Reworked 2026-10-03 (owner request) from a pure displayFields-presence
// check to a category-gated one: a WR/TE's own display_fields legitimately
// include rush_* (jet sweeps, reverses), which fired the RB-style 100+ Rush
// Yds/2+ Rush TD chips for every receiver regardless of how rarely they
// actually rush. Falls back to the old presence-only behavior if category is
// ever missing, rather than silently hiding chips for an untested edge case.
function buildGameLogCategories(
  sport: string,
  customTotal: number | null,
  displayFields?: string[] | null,
  category?: string | null,
): GameLogCategory[] {
  if (sport === 'nfl') {
    const has = (f: string) => !!displayFields?.includes(f)
    const showPass = category === 'pass' || (!category && has('pass_yds'))
    const showRush = category === 'rush' || (!category && has('rush_yds'))
    const showRec = category === 'rec' || (!category && has('rec_yds'))
    const cats: GameLogCategory[] = []

    if (showPass) {
      if (has('pass_yds')) {
        cats.push({ id: 'pyds250', label: '250+ Pass Yds', predicate: (g) => numField(g, 'pass_yds') >= 250 })
        cats.push({ id: 'pyds300', label: '300+ Pass Yds', predicate: (g) => numField(g, 'pass_yds') >= 300 })
      }
      if (has('pass_td')) {
        cats.push({ id: 'ptd2', label: '2+ Pass TD', predicate: (g) => numField(g, 'pass_td') >= 2 })
        cats.push({ id: 'ptd3', label: '3+ Pass TD', predicate: (g) => numField(g, 'pass_td') >= 3 })
      }
      // QBs keep a single light rushing threshold rather than the RB-style
      // set below — a real rushing game for a QB starts well under 100 yds.
      if (has('rush_yds')) {
        cats.push({ id: 'qbrush25', label: '25+ Rush Yds', predicate: (g) => numField(g, 'rush_yds') >= 25 })
      }
    }

    if (showRush) {
      if (has('rush_yds')) {
        cats.push({ id: 'ryds100', label: '100+ Rush Yds', predicate: (g) => numField(g, 'rush_yds') >= 100 })
      }
      if (has('rush_td')) {
        cats.push({ id: 'rtd2', label: '2+ Rush TD', predicate: (g) => numField(g, 'rush_td') >= 2 })
      }
      // Lightened from 100 to 50 — a back rarely clears 100 receiving yards,
      // so that threshold almost never lit up for anyone at the position.
      if (has('rec_yds')) {
        cats.push({ id: 'recyds50', label: '50+ Rec Yds', predicate: (g) => numField(g, 'rec_yds') >= 50 })
      }
      if (has('rec')) {
        cats.push({ id: 'rec10', label: '10+ Receptions', predicate: (g) => numField(g, 'rec') >= 10 })
      }
      cats.push({
        id: 'multitd',
        label: 'multi-TD game',
        predicate: (g) => numField(g, 'pass_td') + numField(g, 'rush_td') + numField(g, 'rec_td') >= 2,
      })
    }

    if (showRec) {
      // Replaces the old single "multi-TD game" chip with a 2-step ladder —
      // same idea (any TD at all, counting pass/rush/rec td together), just
      // with a lighter first rung.
      if (has('rec_td') || has('rush_td') || has('pass_td')) {
        cats.push({
          id: 'anytd1',
          label: '1+ Any TD',
          predicate: (g) => numField(g, 'pass_td') + numField(g, 'rush_td') + numField(g, 'rec_td') >= 1,
        })
        cats.push({
          id: 'anytd2',
          label: '2+ Any TD',
          predicate: (g) => numField(g, 'pass_td') + numField(g, 'rush_td') + numField(g, 'rec_td') >= 2,
        })
      }
      if (has('rec_yds')) {
        cats.push({ id: 'recyds80', label: '80+ Rec Yds', predicate: (g) => numField(g, 'rec_yds') >= 80 })
        cats.push({ id: 'recyds100', label: '100+ Rec Yds', predicate: (g) => numField(g, 'rec_yds') >= 100 })
      }
      if (has('rec')) {
        cats.push({ id: 'rec6', label: '6+ Receptions', predicate: (g) => numField(g, 'rec') >= 6 })
        cats.push({ id: 'rec8', label: '8+ Receptions', predicate: (g) => numField(g, 'rec') >= 8 })
        cats.push({ id: 'rec10', label: '10+ Receptions', predicate: (g) => numField(g, 'rec') >= 10 })
      }
    }

    if (customTotal != null) {
      // "Total yards from scrimmage" (rush+rec) is the closest NFL
      // equivalent to NBA's PTS+REB+AST / MLB's H+R+RBI combined-total idea
      // — adding pass_yds too so it still means something for a QB's card,
      // which has no rush/rec yards to combine otherwise.
      cats.push({
        id: 'total',
        label: `${customTotal}+ total yds`,
        predicate: (g) => numField(g, 'rush_yds') + numField(g, 'rec_yds') + numField(g, 'pass_yds') >= customTotal,
      })
    }
    return cats
  }
  if (sport === 'nba') {
    const cats: GameLogCategory[] = [
      { id: 'pts20', label: '20+ PTS', predicate: (g) => numField(g, 'points') >= 20 },
      { id: 'pts30', label: '30+ PTS', predicate: (g) => numField(g, 'points') >= 30 },
      { id: 'dd', label: 'double-double', predicate: (g) => NBA_DOUBLE_DOUBLE_KEYS.filter((k) => numField(g, k) >= 10).length >= 2 },
      { id: 'td', label: 'triple-double', predicate: (g) => NBA_DOUBLE_DOUBLE_KEYS.filter((k) => numField(g, k) >= 10).length >= 3 },
      { id: 'tpm3', label: '3+ 3PM', predicate: (g) => numField(g, 'three_made') >= 3 },
      { id: 'tpm4', label: '4+ 3PM', predicate: (g) => numField(g, 'three_made') >= 4 },
      { id: 'tpm5', label: '5+ 3PM', predicate: (g) => numField(g, 'three_made') >= 5 },
    ]
    if (customTotal != null) {
      cats.push({
        id: 'total',
        label: `${customTotal}+ PTS+REB+AST`,
        predicate: (g) => numField(g, 'points') + numField(g, 'rebounds') + numField(g, 'assists') >= customTotal,
      })
    }
    return cats
  }
  if (sport === 'mlb') {
    // Hits/HR were already 2-step ladders, just under one-off labels ("HR
    // game"/"multi-HR game") instead of the "N+ Stat" ladder convention used
    // everywhere else — relabeled for consistency. RBI/runs each only had
    // one rung before (2026-10-03, owner request to ladder every sport);
    // both get a second, heavier step the same way Pass TD/Any TD did.
    //
    // 2B/3B added 2026-10-04 (owner: "2bases 3bases 4bases") — HR already
    // covers "4 bases" under its existing hr1/hr2 chips above, so no
    // separate entry for that. Confirmed live that every MLB per-game row
    // carries `2B`/`3B` fields (box-score doubles/triples), same casing as
    // `H`/`HR`/`RBI`/`R`. Triples get a single rung, not a 2-step ladder —
    // a multi-triple game is rare enough it isn't worth a "2+ 3B" chip that
    // would almost never light up.
    const cats: GameLogCategory[] = [
      { id: 'h2', label: '2+ Hits', predicate: (g) => numField(g, 'H') >= 2 },
      { id: 'h3', label: '3+ Hits', predicate: (g) => numField(g, 'H') >= 3 },
      { id: 'db1', label: '1+ 2B', predicate: (g) => numField(g, '2B') >= 1 },
      { id: 'db2', label: '2+ 2B', predicate: (g) => numField(g, '2B') >= 2 },
      { id: 'tb1', label: '1+ 3B', predicate: (g) => numField(g, '3B') >= 1 },
      { id: 'hr1', label: '1+ HR', predicate: (g) => numField(g, 'HR') >= 1 },
      { id: 'hr2', label: '2+ HR', predicate: (g) => numField(g, 'HR') >= 2 },
      { id: 'rbi2', label: '2+ RBI', predicate: (g) => numField(g, 'RBI') >= 2 },
      { id: 'rbi3', label: '3+ RBI', predicate: (g) => numField(g, 'RBI') >= 3 },
      { id: 'r2', label: '2+ Runs', predicate: (g) => numField(g, 'R') >= 2 },
      { id: 'r3', label: '3+ Runs', predicate: (g) => numField(g, 'R') >= 3 },
    ]
    if (customTotal != null) {
      cats.push({
        id: 'total',
        label: `${customTotal}+ H+R+RBI`,
        predicate: (g) => numField(g, 'H') + numField(g, 'R') + numField(g, 'RBI') >= customTotal,
      })
    }
    return cats
  }
  if (sport === 'nhl') {
    // No separate "totalN" category here — in hockey, points already IS
    // goals+assists combined, so a customizable points threshold fills the
    // same role a combined "total" plays for NBA/MLB. Goals were already a
    // 3-step ladder under their own recognizable hockey names (goal/multi-
    // goal/hat trick) — left those as-is. Points only had one rung ("3+
    // points"); added a lighter one below it (2026-10-03, owner request to
    // ladder every sport).
    //
    // Bug fix (2026-10-03, found while wiring up NBA/NHL's new vs-team games
    // array): these predicates read numField(g, 'g')/numField(g, 'pts'), but
    // every real NHL per-game row (confirmed live, both the existing -ov
    // engine and the new vs-team one) uses the long-form keys 'goals'/
    // 'points' — 'g'/'pts' never existed on any row, so every chip here
    // except a 0-threshold always evaluated to 0 and matched nothing. Was
    // never caught because nothing before this exercised NHL's own filter
    // chips end to end.
    const cats: GameLogCategory[] = [
      { id: 'goal1', label: 'goal', predicate: (g) => numField(g, 'goals') >= 1 },
      { id: 'goal2', label: 'multi-goal game', predicate: (g) => numField(g, 'goals') >= 2 },
      { id: 'hat', label: 'hat trick', predicate: (g) => numField(g, 'goals') >= 3 },
      { id: 'pts2', label: '2+ Points', predicate: (g) => numField(g, 'points') >= 2 },
      { id: 'pts3', label: '3+ Points', predicate: (g) => numField(g, 'points') >= 3 },
    ]
    if (customTotal != null) {
      cats.push({ id: 'ptsN', label: `${customTotal}+ points`, predicate: (g) => numField(g, 'points') >= customTotal })
    }
    return cats
  }
  return []
}

const CHIP_ACTIVE = 'oklch(0.90 0.18 195)'
const CHIP_INACTIVE = 'oklch(0.92 0 0)'
const CHIP_BORDER_ACTIVE = 'oklch(0.85 0.15 195)'
const CHIP_BORDER_INACTIVE = 'oklch(0.28 0 0)'

// Render-prop rather than a fixed row renderer — H2hView and
// OverviewStatNGenericView each pass their own meta-key set into the shared
// table (see GameLogTable below, which both now use), this component only
// owns the chip bar, the custom-total input, and the filtering itself. Chips are OR'd
// together (a game matching ANY active chip shows) rather than AND'd — these
// are for spotlighting notable games, not narrowing to a rare intersection
// of several thresholds at once.
function GameLogFilterBar({
  sport,
  games,
  displayFields,
  category,
  children,
}: {
  sport: string
  games: Record<string, unknown>[]
  /** NFL only — see buildGameLogCategories' own comment on why. */
  displayFields?: string[] | null
  /** NFL only — payload.pbp?.category, picks which chip set applies. */
  category?: string | null
  children: (filteredGames: Record<string, unknown>[]) => React.ReactNode
}) {
  const [activeIds, setActiveIds] = useState<Set<string>>(new Set())
  const [customTotalInput, setCustomTotalInput] = useState('')
  const parsedCustomTotal = customTotalInput.trim() && Number.isFinite(Number(customTotalInput))
    ? Number(customTotalInput)
    : null
  const categories = useMemo(
    () => buildGameLogCategories(sport, parsedCustomTotal, displayFields, category),
    [sport, parsedCustomTotal, displayFields, category],
  )

  if (categories.length === 0) {
    // Sport not covered by a category list (yet) — render unfiltered rather
    // than hiding the game log entirely.
    return <>{children(games)}</>
  }

  const toggle = (id: string) =>
    setActiveIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  const activeCategories = categories.filter((c) => activeIds.has(c.id))
  const filtered = activeCategories.length === 0 ? games : games.filter((g) => activeCategories.some((c) => c.predicate(g)))

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => toggle(c.id)}
            className="font-mono text-[11px] px-2 py-0.5 rounded border transition-opacity hover:opacity-80"
            style={{
              borderColor: activeIds.has(c.id) ? CHIP_BORDER_ACTIVE : CHIP_BORDER_INACTIVE,
              color: activeIds.has(c.id) ? CHIP_ACTIVE : CHIP_INACTIVE,
              backgroundColor: activeIds.has(c.id) ? 'oklch(0.22 0.04 195)' : 'transparent',
            }}
          >
            {c.label}
          </button>
        ))}
        <input
          type="number"
          value={customTotalInput}
          onChange={(e) => setCustomTotalInput(e.target.value)}
          placeholder="custom total"
          className="font-mono text-[11px] w-[92px] px-2 py-0.5 rounded border bg-transparent outline-none"
          style={{ borderColor: CHIP_BORDER_INACTIVE, color: 'oklch(0.85 0 0)' }}
        />
        {activeIds.size > 0 && (
          <button
            type="button"
            onClick={() => setActiveIds(new Set())}
            className="font-mono text-[11px] underline hover:opacity-80"
            style={{ color: CHIP_INACTIVE }}
          >
            clear
          </button>
        )}
      </div>
      {activeCategories.length > 0 && (
        <div className="font-mono text-[11px]" style={{ color: CHIP_INACTIVE }}>
          {filtered.length} of {games.length} games
        </div>
      )}
      {children(filtered)}
    </div>
  )
}

// A real box-score table for the game log — one header row (date/opp/
// result/stat columns), then one aligned row per game. Replaces the old
// GameLogRow, which rendered each game as a single comma-joined line of
// "9 rush att, 135 rush yds, 28 rush lng, ..." — fine for a sport with 2-3
// box fields, but NFL's 7-11 display_fields made that line wrap across 5-6
// ragged lines per game (reported 2026-10-01 as reading like "loose text").
// `metaKeys` tells it which fields are already shown as their own column
// (date/opponent/etc, plus each caller's own already-highlighted fields) so
// they don't also show up as a stat column. Every game in one h2h/overview
// response shares the same field shape, so the column set is built once
// from the union of fields actually present (first-seen order) and reused
// for every row — wrapped in its own horizontal scroll for NFL's wider rows,
// same pattern as StatsOverviewBody's table above it.
function GameLogTable({ games, valueLabel, metaKeys }: { games: Record<string, unknown>[]; valueLabel?: string; metaKeys: Set<string> }) {
  const DIM = 'oklch(0.92 0 0)'
  const BORDER = 'oklch(0.22 0 0)'

  const statKeys: string[] = []
  for (const g of games) {
    for (const [k, v] of Object.entries(g)) {
      if (!metaKeys.has(k) && typeof v === 'number' && !statKeys.includes(k)) statKeys.push(k)
    }
  }
  const hasValue = games.some((g) => typeof g.value === 'number')
  const hasResult = games.some((g) => typeof g.result === 'string' && g.result)
  const gridCols = `56px minmax(50px,1fr)${hasResult ? ' 64px' : ''}${hasValue ? ' 44px' : ''} repeat(${statKeys.length}, minmax(40px, 1fr))`
  const minWidth = 56 + 50 + (hasResult ? 64 : 0) + (hasValue ? 44 : 0) + statKeys.length * 42

  if (games.length === 0) return null

  return (
    <div className="overflow-x-auto">
      <div style={{ minWidth }} className="font-mono text-[11px]">
        <div
          className="grid items-baseline gap-x-2 pb-1 text-[9px] uppercase tracking-widest"
          style={{ gridTemplateColumns: gridCols, color: DIM, borderBottom: `1px solid ${BORDER}` }}
        >
          <span>date</span>
          <span>opp</span>
          {hasResult && <span>result</span>}
          {hasValue && <span className="text-right">{valueLabel ?? 'val'}</span>}
          {statKeys.map((k) => (
            <span key={k} className="text-right">{boxStatLabel(k)}</span>
          ))}
        </div>
        {games.map((g, i) => {
          const dateRaw = (g.date_iso as string) ?? (g.date as string) ?? ''
          const opponent = typeof g.opponent === 'string' ? g.opponent : ''
          const result = typeof g.result === 'string' ? g.result : ''
          const outcome = typeof g.outcome === 'string' ? g.outcome : ''
          return (
            <div
              key={(g.game_id as string) ?? `${dateRaw}-${i}`}
              className="grid items-baseline gap-x-2 py-1"
              style={{ gridTemplateColumns: gridCols, borderBottom: `1px solid ${BORDER}` }}
            >
              <span style={{ color: DIM }}>{extractDateToken(dateRaw) ?? dateRaw}</span>
              <span className="truncate" style={{ color: 'oklch(0.75 0.08 220)' }}>{opponent || '—'}</span>
              {hasResult && (
                <span
                  style={{
                    // NHL's third outcome (an overtime/shootout loss still
                    // earns a standings point, unlike a regulation loss) —
                    // its own amber shade keeps it visually distinct from a
                    // plain win/loss rather than falling into the same grey
                    // "no result" bucket a missing result gets.
                    color:
                      outcome === 'W' ? 'oklch(0.78 0.18 145)' : outcome === 'L' ? 'oklch(0.70 0.15 25)' : outcome === 'OTL' ? 'oklch(0.80 0.15 85)' : DIM,
                  }}
                >
                  {result || '—'}
                </span>
              )}
              {hasValue && (
                <span className="text-right" style={{ color: 'oklch(0.85 0.15 195)' }}>
                  {typeof g.value === 'number' ? g.value : '—'}
                </span>
              )}
              {statKeys.map((k) => (
                <span key={k} className="text-right" style={{ color: DIM }}>
                  {typeof g[k] === 'number' ? (g[k] as number) : '—'}
                </span>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function OverviewStatNGenericView({ payload }: { payload: OverviewStatNPayload }) {
  const { isExpanded, toggle } = useExpandableRows()
  const CYAN = 'oklch(0.85 0.15 195)'
  const CYAN_BRIGHT = 'oklch(0.90 0.18 195)'
  const DIM = 'oklch(0.92 0 0)'
  const BORDER = 'oklch(0.22 0 0)'

  const q = payload.query
  const player = normalizeDisplayPlayer(q.player)
  const thresholds = q.thresholds ?? []
  const thresholdKeys = new Set(thresholds.map((t) => t.stat))
  // MLB's original shape names one stat; NBA/NHL send a thresholds list.
  const mlbLabel = q.stat_label ?? (q.stat ? (MLB_STAT_CODE_LABELS[q.stat] ?? q.stat) : '')
  const criteria = thresholds.length > 0
    ? thresholds.map((t) => `${t.min}+ ${boxStatLabel(t.stat)}`).join(' & ')
    : `${mlbLabel}${(q.threshold ?? 1) > 1 ? ` · ${q.threshold}+ per game` : ''}`
  // Total(s) across the qualifying games, labeled per stat.
  const totalText = payload.totals && Object.keys(payload.totals).length > 0
    ? Object.entries(payload.totals).map(([k, v]) => `${v} ${boxStatLabel(k)}`).join(', ')
    : payload.total != null
    ? `${payload.total} ${mlbLabel}`
    : ''
  // Compact averages line: the stat's average in the games that qualified, and
  // the season average when the backend sends it.
  const avgParts: string[] = []
  if (payload.avg_in_matches) {
    const inMatches = Object.entries(payload.avg_in_matches).map(([k, v]) => `${v} ${boxStatLabel(k)}`).join(', ')
    if (inMatches) avgParts.push(`avg ${inMatches} when met`)
  }
  if (payload.season_avg != null) avgParts.push(`season avg ${Number(payload.season_avg.toFixed(2))}`)
  const avgText = avgParts.join(' · ')
  // "-- earlier seasons are not in the scrape yet" is backend-internal; the
  // "2025-26 (1 season, regular season)" part is all the reader needs.
  const coverageLines = cleanCoverageLines(payload.coverage)
  const valueLabel = thresholds.length === 1 ? boxStatLabel(thresholds[0].stat) : (q.stat ?? '')
  const games = payload.results
  // engine is "{sport}_overview_statn" (underscore-joined) — drives which
  // game-log filter-chip set applies (see buildGameLogCategories).
  const sport = payload.engine.split('_')[0]
  const gameLogMetaKeys = new Set([...OVERVIEW_GAME_META_KEYS, ...thresholdKeys])
  const latest = newestMatch(games)
  const latestDate = latest ? (extractDateToken(latest.date_iso) ?? latest.date_iso) : null
  const lastText = latest ? `last match ${latestDate}${latest.opponent ? ` ${latest.opponent}` : ''}` : ''

  return (
    <div className="space-y-4 font-mono">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 pb-2" style={{ borderBottom: `1px solid ${BORDER}` }}>
        <span className="text-[14px] font-bold" style={{ color: CYAN_BRIGHT }}>{player}</span>
        <span className="text-[12px]" style={{ color: DIM }}>
          {criteria} · window: {q.window_label}
          {q.source ? ` · ${q.source}` : ''}
        </span>
      </div>

      <div className="text-[13px]" style={{ color: 'oklch(0.92 0 0)' }}>
        <span className="font-bold" style={{ color: CYAN }}>{`${payload.count}/${payload.window_games}`}</span>
        <span> games</span>
        {(totalText || lastText) && (
          <span style={{ color: DIM }}>{` (${[totalText && `total ${totalText}`, lastText].filter(Boolean).join(', ')})`}</span>
        )}
        {payload.pct_of_games != null && (
          <span style={{ color: DIM }}>{` · ${payload.pct_of_games}%`}</span>
        )}
      </div>

      {avgText && (
        <div className="text-[12px]" style={{ color: DIM }}>{avgText}</div>
      )}

      {coverageLines.length > 0 && (
        <div className="space-y-0.5 text-[11px]" style={{ color: DIM }}>
          {coverageLines.map((line, i) => (
            <div key={i}>{line}</div>
          ))}
        </div>
      )}

      {games.length > 0 && (
        <ResultRow
          label={`${payload.count} of ${payload.window_games} games`}
          filterable={false}
          badgeValue={isExpanded(0) ? 'hide' : 'view'}
          expanded={isExpanded(0)}
          onToggle={() => toggle(0)}
        >
          <GameLogFilterBar sport={sport} games={games as unknown as Record<string, unknown>[]}>
            {(filteredGames) => <GameLogTable games={filteredGames} valueLabel={valueLabel} metaKeys={gameLogMetaKeys} />}
          </GameLogFilterBar>
        </ResultRow>
      )}
    </div>
  )
}

// "-- earlier seasons are not in the scrape yet" is backend-internal; the
// "2025-26 (1 season, regular season)" part is all the reader needs.
function cleanCoverageLines(lines: string[] | undefined): string[] {
  return (lines ?? []).map((line) => line.replace(/\s*--\s*earlier seasons are not in the scrape yet\.?/i, ''))
}

// ---------- Player overview view (-ov, NBA / NHL) ----------
// Self-describing table from the payload's `columns`; per-game by default with
// a totals toggle. TOTAL is pinned first (multi-season windows list one row
// per season below it).
function fmtOverviewValue(key: string, v: number | undefined, kind: 'totals' | 'per_game'): string {
  if (v == null || Number.isNaN(v)) return '—'
  const signed = key === 'plus_minus' && v > 0 ? '+' : ''
  if (kind === 'totals') return `${signed}${Number.isInteger(v) ? v : v.toFixed(1)}`
  return `${signed}${Math.abs(v) < 1 ? v.toFixed(2) : v.toFixed(1)}`
}

function StatsOverviewView({ payload }: { payload: StatsOverviewPayload }) {
  const DIM = 'oklch(0.92 0 0)'
  const CYAN_BRIGHT = 'oklch(0.90 0.18 195)'
  const BORDER = 'oklch(0.22 0 0)'
  const q = payload.query
  // engine is "{sport}_overview" (underscore-joined) — drives which filter-
  // chip set applies, same role `sport` plays in H2hView.
  const sport = payload.engine.split('_')[0]
  const games = payload.games ?? []

  return (
    <div className="space-y-3 font-mono">
      <div className="pb-2" style={{ borderBottom: `1px solid ${BORDER}` }}>
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-[14px] font-bold" style={{ color: CYAN_BRIGHT }}>{normalizeDisplayPlayer(q.player)}</span>
          {q.team && <span className="text-[12px]" style={{ color: DIM }}>{q.team}</span>}
        </div>
        <div className="mt-1 text-[12px]" style={{ color: DIM }}>
          {[q.window_label && `window: ${q.window_label}`, q.source].filter(Boolean).join(' · ')}
        </div>
      </div>
      <StatsOverviewBody payload={payload} />

      {/* Per-game rows (2026-10-03) — NBA/NHL's "vs team" view gets the same
          filterable game log NFL/MLB's h2h already has, now that the backend
          sends a real games array for it (see StatsOverviewGame's comment in
          nspe-payloads.ts). Omitted (games: []) on a bare career overview
          with no opponent — the backend holds those back to keep payload
          size down, not a bug on this end. */}
      {games.length > 0 && (
        <div>
          <div className="font-mono text-[10px] uppercase tracking-widest mb-2" style={{ color: DIM }}>
            game log
          </div>
          <GameLogFilterBar sport={sport} games={games as unknown as Record<string, unknown>[]}>
            {(filteredGames) => <GameLogTable games={filteredGames} metaKeys={OVERVIEW_GAME_META_KEYS} />}
          </GameLogFilterBar>
        </div>
      )}
    </div>
  )
}

// Record line + threshold hit-rate badges + per-game/totals toggle + the
// TOTAL/IN WINS/IN LOSSES/season-by-season table — split out from
// StatsOverviewView above (2026-10-01) so H2hView can reuse this exact body
// under its own richer header ("{player} vs {TEAM} · home & away · window")
// instead of StatsOverviewView's plainer one, without duplicating the
// table/toggle/badge rendering. NFL/MLB's h2h card builds a StatsOverviewPayload
// client-side from its own totals+games (see buildStatsOverviewFromH2h in
// nspe-payloads.ts) specifically to reuse this component, rather than this
// component being NBA/NHL-only.
function StatsOverviewBody({ payload }: { payload: StatsOverviewPayload }) {
  const [mode, setMode] = useState<'per_game' | 'totals'>('per_game')
  const CYAN = 'oklch(0.85 0.15 195)'
  const CYAN_BRIGHT = 'oklch(0.90 0.18 195)'
  const GREEN = 'oklch(0.78 0.18 145)'
  const DIM = 'oklch(0.92 0 0)'
  const BORDER = 'oklch(0.22 0 0)'

  const cols = payload.columns
  const scopeOrder = (r: StatsOverviewRow) => (r.scope === 'total' ? 0 : r.scope === 'wins' ? 1 : r.scope === 'losses' ? 2 : 3)
  const rows = payload.rows
    .map((r, i) => ({ r, i }))
    .sort((a, b) => scopeOrder(a.r) - scopeOrder(b.r) || a.i - b.i)
    .map(({ r }) => r)
  const gridCols = `minmax(74px,1.4fr) 38px repeat(${cols.length}, minmax(42px,1fr))`
  const minWidth = 74 + 38 + cols.length * 46
  const coverageLines = cleanCoverageLines(payload.coverage)
  const games = payload.window_games ?? rows.find((r) => r.scope === 'total')?.games
  // count_line grouped by stat, in the backend's order: PTS 20+ 10/16 30+ 3/16 …
  const countGroups: Array<{ label: string; items: NonNullable<StatsOverviewPayload['count_line']> }> = []
  for (const c of payload.count_line ?? []) {
    const group = countGroups.find((g) => g.label === c.label)
    if (group) group.items.push(c)
    else countGroups.push({ label: c.label, items: [c] })
  }

  const toggleBtn = (value: 'per_game' | 'totals', label: string) => (
    <button
      type="button"
      onClick={() => setMode(value)}
      aria-pressed={mode === value}
      className="font-mono text-[11px] px-2 py-0.5 rounded border"
      style={{
        color: mode === value ? CYAN_BRIGHT : DIM,
        borderColor: mode === value ? CYAN : BORDER,
        backgroundColor: mode === value ? 'oklch(0.20 0.02 195)' : 'transparent',
      }}
    >
      {label}
    </button>
  )

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
        <span style={{ color: 'oklch(0.92 0 0)' }}>
          <span className="font-bold" style={{ color: CYAN }}>{games ?? '—'}</span> games
          {payload.record ? <span style={{ color: DIM }}>{` · record ${payload.record}`}</span> : null}
        </span>
        <span className="flex gap-1.5 ml-auto">
          {toggleBtn('per_game', 'per game')}
          {toggleBtn('totals', 'totals')}
        </span>
      </div>

      {countGroups.length > 0 && (
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-[12px]">
          {countGroups.map((g) => (
            <span key={g.label}>
              <span className="font-bold" style={{ color: CYAN }}>{g.label}</span>
              {g.items.map((it) => (
                <span key={it.min}>
                  {/* The threshold ("250+") shares PASS YDS's cyan so it
                      reads as part of that category, not as the result —
                      reported 2026-10-01 as blending into the games-met
                      count next to it when both were the same dim/white
                      shade. The count itself stays the brightest text here
                      since it's the actual answer. */}
                  <span style={{ color: CYAN }}>{`  ${it.min}+`}</span>
                  <span style={{ color: 'oklch(0.92 0 0)' }}>{` ${it.count}/${it.window_games}`}</span>
                </span>
              ))}
            </span>
          ))}
        </div>
      )}

      <div className="overflow-x-auto">
        <div style={{ minWidth }} className="text-[12px]">
          <div
            className="grid items-baseline gap-x-2 pb-1 text-[10px] uppercase tracking-widest"
            style={{ gridTemplateColumns: gridCols, color: DIM, borderBottom: `1px solid ${BORDER}` }}
          >
            <span />
            <span className="text-right">gp</span>
            {cols.map((c) => (
              <span key={c.key} className="text-right">{c.header}</span>
            ))}
          </div>
          {rows.map((r, i) => {
            const isTotal = r.scope === 'total'
            return (
              <div
                key={`${r.scope}-${r.label}-${i}`}
                className="grid items-baseline gap-x-2 py-1"
                style={{ gridTemplateColumns: gridCols, borderBottom: `1px solid ${BORDER}` }}
              >
                <span
                  className="truncate"
                  style={{ color: isTotal ? CYAN_BRIGHT : r.scope === 'wins' ? GREEN : r.scope === 'losses' ? 'oklch(0.70 0.15 25)' : 'oklch(0.80 0 0)', fontWeight: isTotal ? 700 : 400 }}
                >
                  {r.label}
                </span>
                <span className="text-right" style={{ color: DIM }}>{r.games}</span>
                {cols.map((c) => (
                  <span key={c.key} className="text-right" style={{ color: isTotal ? 'oklch(0.92 0 0)' : 'oklch(0.80 0 0)', fontWeight: isTotal ? 700 : 400 }}>
                    {fmtOverviewValue(c.key, (mode === 'totals' ? r.totals : r.per_game)[c.key], mode)}
                  </span>
                ))}
              </div>
            )
          })}
        </div>
      </div>

      {coverageLines.length > 0 && (
        <div className="space-y-0.5 text-[11px]" style={{ color: DIM }}>
          {coverageLines.map((line, i) => (
            <div key={i}>{line}</div>
          ))}
        </div>
      )}
    </>
  )
}

// ---------- MLB batting overview view (-ov) ----------
// Fixed batting line split home / away / total, plus the "multi" game counts
// (2+ hit, 2+ run, 2+ RBI, HR games) the backend sends on each split.
function MlbOverviewBattingView({ payload }: { payload: MlbOverviewBattingPayload }) {
  const CYAN = 'oklch(0.85 0.15 195)'
  const CYAN_BRIGHT = 'oklch(0.90 0.18 195)'
  const DIM = 'oklch(0.92 0 0)'
  const BORDER = 'oklch(0.22 0 0)'

  const q = payload.query
  const order: Record<string, number> = { total: 0, home: 1, away: 2 }
  const rows = [...payload.rows].sort((a, b) => (order[a.split] ?? 3) - (order[b.split] ?? 3))
  const total = rows.find((r) => r.split === 'total')
  const counting: Array<[string, keyof MlbOverviewBattingRow]> = [
    ['G', 'games'], ['AB', 'AB'], ['R', 'R'], ['H', 'H'], ['2B', '2B'], ['3B', '3B'], ['HR', 'HR'],
    ['RBI', 'RBI'], ['BB', 'BB'], ['SO', 'SO'], ['SB', 'SB'], ['TB', 'TB'],
  ]
  const rates: Array<[string, keyof MlbOverviewBattingRow]> = [['AVG', 'AVG'], ['OBP', 'OBP'], ['SLG', 'SLG'], ['OPS', 'OPS']]
  const all = [...counting, ...rates]
  const gridCols = `54px repeat(${counting.length}, minmax(34px,1fr)) repeat(${rates.length}, minmax(46px,1fr))`
  const minWidth = 54 + counting.length * 38 + rates.length * 50
  // .304 style (no leading zero) for sub-1 rates; OPS above 1 keeps its digit.
  const fmtRate = (v: number | undefined) => (v == null ? '—' : v.toFixed(3).replace(/^0(?=\.)/, ''))
  const fmtCount = (v: number | undefined) => (v == null ? '—' : String(v))
  const multi = total
    ? [
        total.G_2H != null && `2+ hit games ${total.G_2H}`,
        total.G_2R != null && `2+ run games ${total.G_2R}`,
        total.G_2RBI != null && `2+ RBI games ${total.G_2RBI}`,
        // Season totals, not "HR games" — a game count reads like a home-run
        // total and looks ~40+ off next to the HR column.
        `total bases ${total.TB.toLocaleString()}`,
        `total HR ${total.HR.toLocaleString()}`,
      ].filter(Boolean)
    : []

  return (
    <div className="space-y-3 font-mono">
      <div className="pb-2" style={{ borderBottom: `1px solid ${BORDER}` }}>
        <span className="text-[14px] font-bold" style={{ color: CYAN_BRIGHT }}>{normalizeDisplayPlayer(q.player)}</span>
        <div className="mt-1 text-[12px]" style={{ color: DIM }}>
          {payload.window_label ? `window: ${payload.window_label}` : ''}
        </div>
      </div>

      <div className="overflow-x-auto">
        <div style={{ minWidth }} className="text-[12px]">
          <div
            className="grid items-baseline gap-x-1.5 pb-1 text-[10px] uppercase tracking-widest"
            style={{ gridTemplateColumns: gridCols, color: DIM, borderBottom: `1px solid ${BORDER}` }}
          >
            <span />
            {all.map(([label]) => (
              <span key={label} className="text-right">{label}</span>
            ))}
          </div>
          {rows.map((r) => {
            const isTotal = r.split === 'total'
            return (
              <div
                key={r.split}
                className="grid items-baseline gap-x-1.5 py-1"
                style={{ gridTemplateColumns: gridCols, borderBottom: `1px solid ${BORDER}` }}
              >
                <span style={{ color: isTotal ? CYAN_BRIGHT : 'oklch(0.80 0 0)', fontWeight: isTotal ? 700 : 400 }}>{r.split}</span>
                {counting.map(([label, key]) => (
                  <span key={label} className="text-right" style={{ color: isTotal ? 'oklch(0.92 0 0)' : 'oklch(0.80 0 0)', fontWeight: isTotal ? 700 : 400 }}>
                    {fmtCount(r[key] as number | undefined)}
                  </span>
                ))}
                {rates.map(([label, key]) => (
                  <span key={label} className="text-right" style={{ color: isTotal ? CYAN : 'oklch(0.80 0 0)', fontWeight: isTotal ? 700 : 400 }}>
                    {fmtRate(r[key] as number | undefined)}
                  </span>
                ))}
              </div>
            )
          })}
        </div>
      </div>

      {multi.length > 0 && (
        <div className="text-[12px]" style={{ color: DIM }}>{multi.join(' · ')}</div>
      )}
    </div>
  )
}

// ---------- Player vs player view (PvP, any sport) ----------
// Header · record · side-by-side totals / per-game table · collapsible list of
// the shared games. Columns come from the payload (each player's `columns`),
// so it renders NFL QBs, NBA box scores, etc. without sport-specific code.
// Stats where less is better don't get the "leader" highlight flipped by the
// backend, so the few well-known ones are listed here.
const PVP_LOWER_IS_BETTER = new Set(['INT', 'TO', 'TOV', 'FUM', 'SO', 'PF'])

function formatPvpNumber(n: number | undefined): string {
  if (n == null || Number.isNaN(n)) return '—'
  return Number.isInteger(n) ? String(n) : n.toFixed(1)
}

// Fallback headline columns when the backend doesn't send `headline`: first
// few of these the player actually has, in this order.
const PVP_HEADLINE_PREFERENCE = ['PTS', 'REB', 'AST', 'YDS', 'TD', 'RTD', 'HR', 'RBI', 'H', 'G', 'SOG', 'RYD']

// Reshaped 2026-09-30 (nspe-v2-da) — a pair can carry BOTH an "opponents"
// and a "teammates" block at once (division rivals who later became
// teammates, etc.), so this renders one independently-expandable ResultRow
// per relation instead of assuming exactly one relationship exists. Each
// relation also now carries a real `combined` (summed) total per shared
// stat — new, shown as its own line below the two players' side-by-side
// comparison rather than only ever showing player A's own totals.
function PvpView({ payload }: { payload: PvpPayload }) {
  const { isExpanded, toggle } = useExpandableRows()
  const CYAN_BRIGHT = 'oklch(0.90 0.18 195)'
  const GREEN = 'oklch(0.78 0.18 145)'
  const DIM = 'oklch(0.92 0 0)'
  const BORDER = 'oklch(0.22 0 0)'

  const q = payload.query
  const relations = payload.relations ?? []
  if (relations.length === 0) return null
  const lastName = (n: string) => n.trim().split(/\s+/).slice(-1)[0]
  const gridCols = '44px 1fr 1fr 1fr 1fr'

  const topSubtitle = [
    q.window_label && `window: ${q.window_label}`,
    q.source,
    payload.shared_games_total != null
      ? `${payload.shared_games_total} shared game${payload.shared_games_total === 1 ? '' : 's'}`
      : '',
    payload.unclassified ? `${payload.unclassified} unclassified` : '',
  ].filter(Boolean).join(' · ')

  return (
    <div className="space-y-3 font-mono">
      <div className="text-[12px]" style={{ color: DIM }}>{topSubtitle}</div>

      {relations.map((rel, ri) => {
        const [a, b] = rel.players
        if (!a || !b) return null
        const columns = a.columns.length > 0 ? a.columns : b.columns
        const combinedTotals = rel.combined?.totals ?? {}
        const combinedPerGame = rel.combined?.per_game ?? {}

        // One-line summary from the combined (both players' shared) totals —
        // reads more like a matchup headline than showing just one side.
        const headlineCols = PVP_HEADLINE_PREFERENCE.filter((c) => columns.includes(c)).slice(0, 3)
        const summary = headlineCols.length > 0
          ? headlineCols
              .map((c) =>
                combinedPerGame[c] != null
                  ? `${c} ${formatPvpNumber(combinedTotals[c])} · ${formatPvpNumber(combinedPerGame[c])}/g`
                  : `${c} ${formatPvpNumber(combinedTotals[c])}`,
              )
              .join(' · ')
          : `${rel.games} games`
        const recordA = rel.record?.[a.name]

        // 1 = A leads, -1 = B leads, 0 = tie / n.a.
        const leader = (col: string): number => {
          const av = a.per_game[col]
          const bv = b.per_game[col]
          if (av == null || bv == null || av === bv) return 0
          const aHigher = av > bv
          return (PVP_LOWER_IS_BETTER.has(col) ? !aHigher : aHigher) ? 1 : -1
        }
        const cell = (value: number | undefined, isLeader: boolean, dim = false) => (
          <span
            className="text-right"
            style={{ color: isLeader ? GREEN : dim ? DIM : 'oklch(0.85 0 0)', fontWeight: isLeader ? 700 : 400 }}
          >
            {formatPvpNumber(value)}
          </span>
        )

        return (
          <ResultRow
            key={rel.relation}
            label={
              <>
                <span style={{ color: CYAN_BRIGHT }}>{a.name}</span>
                <span style={{ color: DIM }}>{' vs '}</span>
                <span style={{ color: CYAN_BRIGHT }}>{b.name}</span>
                <span style={{ color: DIM }}>{` (${rel.relation})`}</span>
                {recordA && <span style={{ color: GREEN }}>{` {${recordA}}`}</span>}
              </>
            }
            filterable={false}
            badgeHeader={isExpanded(ri) ? 'hide' : 'view'}
            badgeValue={summary}
            expanded={isExpanded(ri)}
            onToggle={() => toggle(ri)}
            ariaLabel={`Toggle ${rel.relation} matchup`}
          >
            {rel.record && (
              <div className="text-[12px]" style={{ color: 'oklch(0.92 0 0)' }}>
                {[a, b].map((p) => `${lastName(p.name)} ${rel.record?.[p.name] ?? '—'}`).join('  ·  ')}
              </div>
            )}

            {columns.length > 0 && (
              <div className="text-[12px]">
                <div
                  className="grid items-baseline gap-x-2 pb-1 text-[10px] uppercase tracking-widest"
                  style={{ gridTemplateColumns: gridCols, color: DIM, borderBottom: `1px solid ${BORDER}` }}
                >
                  <span />
                  <span className="text-right">{`${lastName(a.name)} tot`}</span>
                  <span className="text-right">/g</span>
                  <span className="text-right">{`${lastName(b.name)} tot`}</span>
                  <span className="text-right">/g</span>
                </div>
                {columns.map((col) => {
                  const lead = leader(col)
                  return (
                    <div
                      key={col}
                      className="grid items-baseline gap-x-2 py-1"
                      style={{ gridTemplateColumns: gridCols, borderBottom: `1px solid ${BORDER}` }}
                    >
                      <span style={{ color: DIM }}>{col}</span>
                      {cell(a.totals[col], false, true)}
                      {cell(a.per_game[col], lead === 1)}
                      {cell(b.totals[col], false, true)}
                      {cell(b.per_game[col], lead === -1)}
                    </div>
                  )
                })}
                {Object.keys(combinedTotals).length > 0 && (
                  <div className="mt-2 pt-1.5" style={{ borderTop: `1px solid ${BORDER}` }}>
                    <div className="text-[10px] uppercase tracking-widest mb-1" style={{ color: DIM }}>
                      combined
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                      {columns
                        .filter((c) => combinedTotals[c] != null)
                        .map((c) => (
                          <span key={c} className="text-[12px]" style={{ color: 'oklch(0.85 0 0)' }}>
                            <span style={{ color: DIM }}>{`${c} `}</span>
                            {formatPvpNumber(combinedTotals[c])}
                            {combinedPerGame[c] != null && (
                              <span style={{ color: DIM }}>{` (${formatPvpNumber(combinedPerGame[c])}/g)`}</span>
                            )}
                          </span>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {(rel.results?.length ?? 0) > 0 && (
              <div className="space-y-2 pt-1">
                <div className="text-[10px] uppercase tracking-widest" style={{ color: DIM }}>shared games</div>
                {rel.results!.map((g, j) => {
                  const line = (who: string, stats: Record<string, number>) =>
                    `${who}: ${columns.map((c) => `${formatPvpNumber(stats[c])} ${c}`).join(', ')}`
                  return (
                    <div key={g.game_id ?? j} className="font-mono text-[12px]" style={{ color: 'oklch(0.92 0 0)' }}>
                      <div>
                        <span style={{ color: 'oklch(0.92 0 0)' }}>{g.date}</span>
                        {g.result_a && (
                          <span style={{ color: g.outcome_a === 'W' ? GREEN : g.outcome_a === 'L' ? 'oklch(0.70 0.15 25)' : DIM }}>
                            {` ${lastName(a.name)} ${g.result_a}`}
                          </span>
                        )}
                      </div>
                      <div className="pl-2" style={{ color: 'oklch(0.92 0 0)' }}>{line(lastName(a.name), g.a)}</div>
                      <div className="pl-2" style={{ color: 'oklch(0.92 0 0)' }}>{line(lastName(b.name), g.b)}</div>
                    </div>
                  )
                })}
              </div>
            )}
          </ResultRow>
        )
      })}

      {payload.notes && payload.notes.length > 0 && (
        <div className="space-y-0.5 text-[11px]" style={{ color: DIM }}>
          {payload.notes.map((n, i) => (
            <div key={i}>{n}</div>
          ))}
        </div>
      )}
    </div>
  )
}

// ---------- MLB Home Run Distance view ----------

function MlbHrView({ payload }: { payload: MlbHrPayload }) {
  const { isExpanded, toggle } = useExpandableRows()

  // A zero-row response used to render as a blank panel. Say so instead.
  if (payload.results.length === 0) {
    return (
      <div className="text-center py-8 font-mono text-[13px] space-y-2" style={{ color: 'oklch(0.92 0 0)' }}>
        <div>No home runs matched</div>
        <div className="text-[11px]" style={{ color: 'oklch(0.92 0 0)' }}>
          Try a lower distance or a wider window.
        </div>
      </div>
    )
  }

  if (payload.engine === 'mlb_hr_compute') {
    const results = payload.results as MlbHrComputeResult[]
    return (
      <div className="space-y-0">
        {results.map((r, i) => (
          <ResultRow
            key={i}
            label={
              <>
                <span style={{ color: 'oklch(0.70 0.10 195)' }}>{r.team}</span>
                <span style={{ color: 'oklch(0.92 0 0)' }}>{' — '}</span>
                {normalizeDisplayPlayer(r.player)}
              </>
            }
            badgeHeader={`${r.games}gp`}
            badgeValue={`${r.hr_count}HR · ${r.total_ft?.toLocaleString()}ft`}
            accent={PITCH_GREEN}
            expanded={isExpanded(i)}
            onToggle={r.events?.length > 0 ? () => toggle(i) : undefined}
          >
            {r.events?.map((e, j) => (
              <div key={j} className="font-mono text-[12px]" style={{ color: 'oklch(0.92 0 0)' }}>
                <span style={{ color: 'oklch(0.92 0 0)' }}>{extractDateToken(e.date) ?? e.date}</span>
                {e.opponent && (
                  <>
                    <span style={{ color: 'oklch(0.92 0 0)' }}>{' vs '}</span>
                    <span style={{ color: 'oklch(0.75 0.08 220)' }}>{e.opponent}</span>
                  </>
                )}
                <span style={{ color: 'oklch(0.92 0 0)' }}>{' · '}</span>
                <span style={{ color: PITCH_GREEN }}>{e.distance_feet}ft</span>
                <span style={{ color: 'oklch(0.92 0 0)' }}> Inn {e.inning}</span>
              </div>
            ))}
          </ResultRow>
        ))}
      </div>
    )
  }

  const results = payload.results as MlbHrTrendResult[]
  return (
    <div className="space-y-0">
      {results.map((r, i) => {
        const matchList = r.matches ?? []
        const metCount = r.met_count ?? matchList.length
        const metLabel = formatMet(metCount, r.window)
        // Pick the newest match by date, not by array position — engines
        // disagree on order (NFL explosive/team-runs come newest-first, MLB
        // HR/first-PA oldest-first; verified live).
        const latest = newestMatch(matchList)
        const latestValue = latest ? `${latest.distance_feet}ft ${extractDateToken(latest.date) ?? latest.date}` : null
        return (
          <ResultRow
            key={i}
            label={
              <>
                {r.team && (
                  <>
                    <span style={{ color: 'oklch(0.70 0.10 195)' }}>{r.team}</span>
                    <span style={{ color: 'oklch(0.92 0 0)' }}>{' — '}</span>
                  </>
                )}
                {normalizeDisplayPlayer(r.player)}
              </>
            }
            badgeHeader={latestValue ? `${metLabel} · latest` : null}
            badgeValue={latestValue ?? metLabel}
            accent={PITCH_GREEN}
            expanded={isExpanded(i)}
            onToggle={() => toggle(i)}
          >
            {matchList.map((m, j) => (
              <div key={j} className="font-mono text-[12px]" style={{ color: 'oklch(0.92 0 0)' }}>
                <div>
                  <span style={{ color: 'oklch(0.92 0 0)' }}>{extractDateToken(m.date) ?? m.date}</span>
                  {m.opponent && (
                    <>
                      <span style={{ color: 'oklch(0.92 0 0)' }}>{' vs '}</span>
                      <span style={{ color: 'oklch(0.75 0.08 220)' }}>{m.opponent}</span>
                    </>
                  )}
                  <span style={{ color: 'oklch(0.92 0 0)' }}>{' · '}</span>
                  <span style={{ color: PITCH_GREEN }}>{m.distance_feet}ft</span>
                </div>
                {m.description && (
                  <div style={{ color: 'oklch(0.92 0 0)' }}>{m.description}</div>
                )}
              </div>
            ))}
          </ResultRow>
        )
      })}
    </div>
  )
}

// ---------- MLB First Plate Appearance Trend view ----------

function MlbFirstPaTrendView({ payload }: { payload: MlbFirstPaTrendPayload }) {
  const { isExpanded, toggle } = useExpandableRows()

  const results = payload.results
  return (
    <div className="space-y-0">
      {results.map((r, i) => {
        const matchList = r.matches ?? []
        const metCount = r.met_count ?? matchList.length
        const metLabel = formatMet(metCount, r.window)
        // Pick the newest match by date, not by array position — engines
        // disagree on order (NFL explosive/team-runs come newest-first, MLB
        // HR/first-PA oldest-first; verified live).
        const latest = newestMatch(matchList)
        const latestValue = latest
          ? `${latest.result}${latest.distance_feet != null ? ` (${latest.distance_feet}ft)` : ''} ${extractDateToken(latest.date) ?? latest.date}`
          : null
        return (
          <ResultRow
            key={i}
            label={
              <>
                {r.team && (
                  <>
                    <span style={{ color: 'oklch(0.70 0.10 195)' }}>{r.team}</span>
                    <span style={{ color: 'oklch(0.92 0 0)' }}>{' — '}</span>
                  </>
                )}
                {normalizeDisplayPlayer(r.player)}
              </>
            }
            badgeHeader={latestValue ? `${metLabel} · latest` : null}
            badgeValue={latestValue ?? metLabel}
            accent={PITCH_GREEN}
            expanded={isExpanded(i)}
            onToggle={() => toggle(i)}
          >
            {matchList.map((m, j) => (
              <div key={j} className="font-mono text-[12px]" style={{ color: 'oklch(0.92 0 0)' }}>
                <div>
                  <span style={{ color: 'oklch(0.92 0 0)' }}>{extractDateToken(m.date) ?? m.date}</span>
                  {m.opponent && (
                    <>
                      <span style={{ color: 'oklch(0.92 0 0)' }}>{' vs '}</span>
                      <span style={{ color: 'oklch(0.75 0.08 220)' }}>{m.opponent}</span>
                    </>
                  )}
                  <span style={{ color: 'oklch(0.92 0 0)' }}>{' · '}</span>
                  <span style={{ color: PITCH_GREEN }}>{m.result}</span>
                  {m.distance_feet != null && (
                    <span style={{ color: PITCH_LABEL }}> ({m.distance_feet}ft)</span>
                  )}
                </div>
                {m.description && (
                  <div style={{ color: 'oklch(0.92 0 0)' }}>{m.description}</div>
                )}
              </div>
            ))}
          </ResultRow>
        )
      })}
    </div>
  )
}

// ---------- MLB Team Runs For/Allowed view ----------

function MlbTeamRunsView({ payload }: { payload: MlbTeamRunsPayload }) {
  const { isExpanded, toggle } = useExpandableRows()

  if (payload.engine === 'mlb_team_runs_compute') {
    const results = payload.results as MlbTeamRunsComputeResult[]
    if (results.length === 0) {
      return (
        <div className="text-center py-8 font-mono text-[13px]" style={{ color: PITCH_LABEL }}>
          No teams matched this window
        </div>
      )
    }
    return (
      <div className="space-y-0">
        {results.map((r, i) => {
          const windowGames = r.window_games ?? []
          return (
            <ResultRow
              key={i}
              label={r.team}
              badgeHeader={`${r.games ?? '—'}gp`}
              badgeValue={`${r.total ?? '—'} total · ${r.avg ?? '—'} avg`}
              accent={PITCH_GREEN}
              expanded={isExpanded(i)}
              onToggle={windowGames.length > 0 ? () => toggle(i) : undefined}
            >
              {windowGames.map((g, j) => (
                <div key={g.game_id ?? j} className="font-mono text-[12px]" style={{ color: 'oklch(0.92 0 0)' }}>
                  <span style={{ color: 'oklch(0.92 0 0)' }}>{extractDateToken(g.date_iso) ?? g.date_iso}</span>
                  {g.opponent && (
                    <>
                      <span style={{ color: 'oklch(0.92 0 0)' }}>{' vs '}</span>
                      <span style={{ color: 'oklch(0.75 0.08 220)' }}>{g.opponent}</span>
                    </>
                  )}
                  <span style={{ color: 'oklch(0.92 0 0)' }}>{' · '}</span>
                  <span style={{ color: PITCH_GREEN }}>{`${g.runs_for}-${g.runs_allowed}`}</span>
                  {g.result && <span style={{ color: 'oklch(0.92 0 0)' }}>{` ${g.result}`}</span>}
                </div>
              ))}
            </ResultRow>
          )
        })}
      </div>
    )
  }

  const results = payload.results as MlbTeamRunsTrendResult[]
  return (
    <div className="space-y-0">
      {results.map((r, i) => {
        const matchList = r.matches ?? []
        const metCount = r.met_count ?? matchList.length
        const metLabel = formatMet(metCount, r.window)
        // Pick the newest match by date, not by array position — engines
        // disagree on order (NFL explosive/team-runs come newest-first, MLB
        // HR/first-PA oldest-first; verified live).
        const latest = newestMatch(matchList)
        const latestValue = latest
          ? `${latest.runs_for}-${latest.runs_allowed} ${extractDateToken(latest.date_iso) ?? latest.date_iso}`
          : null
        return (
          <ResultRow
            key={i}
            label={r.team}
            badgeHeader={latestValue ? `${metLabel} · latest` : null}
            badgeValue={latestValue ?? metLabel}
            accent={PITCH_GREEN}
            expanded={isExpanded(i)}
            onToggle={() => toggle(i)}
          >
            {matchList.map((m, j) => (
              <div key={j} className="font-mono text-[12px]" style={{ color: 'oklch(0.92 0 0)' }}>
                <span style={{ color: 'oklch(0.92 0 0)' }}>{extractDateToken(m.date_iso) ?? m.date_iso}</span>
                {m.opponent && (
                  <>
                    <span style={{ color: 'oklch(0.92 0 0)' }}>{' vs '}</span>
                    <span style={{ color: 'oklch(0.75 0.08 220)' }}>{m.opponent}</span>
                  </>
                )}
                <span style={{ color: 'oklch(0.92 0 0)' }}>{' · '}</span>
                <span style={{ color: PITCH_GREEN }}>{m.runs_for}</span>
                <span style={{ color: PITCH_LABEL }}> runs for</span>
                <span style={{ color: 'oklch(0.92 0 0)' }}>{' · '}</span>
                <span style={{ color: 'oklch(0.80 0.15 30)' }}>{m.runs_allowed}</span>
                <span style={{ color: PITCH_LABEL }}> allowed</span>
              </div>
            ))}
          </ResultRow>
        )
      })}
    </div>
  )
}


// Non-MLB h2h engines (e.g. "nfl-h2h") reuse the same totals/games envelope
// but with an entirely different stat set, named explicitly by
// query.display_fields rather than MLB's fixed batting line — this is the
// Field groups whose members only mean something as a set — e.g. rush_att/
// rush_yds/rush_lng/rush_td for a pure receiver, or the reverse for a pure
// rusher. The backend's display_fields list currently covers every offensive
// skill stat regardless of position, so a receiver's card would otherwise
// show a full row of "0 rush att · 0 rush yds · 0 rush lng · 0 rush td" —
// not wrong, just noise. Hiding a group only when every field in it reads
// zero across the whole totals line is a data-driven call, not a
// position-based one, so it needs no backend change: a rusher whose card
// legitimately has zero receiving in the window loses that row too, which
// reads the same "nothing here" way either direction.
const H2H_FIELD_GROUPS: string[][] = [
  ['rush_att', 'rush_yds', 'rush_lng', 'rush_td'],
  ['tgts', 'rec', 'rec_yds', 'rec_lng', 'rec_td'],
  ['pass_cmp', 'pass_att', 'pass_yds', 'pass_td', 'pass_int', 'pass_lng', 'pass_rtg'],
]

const RUSH_FIELD_GROUP = H2H_FIELD_GROUPS[0]
const REC_FIELD_GROUP = H2H_FIELD_GROUPS[1]
// qbr tags along with the passing group for ordering purposes even though
// it's its own field, not part of H2H_FIELD_GROUPS' passing list (qbr has no
// all-zero-hiding concept — a QB always has it).
const PASS_FIELD_GROUP = [...H2H_FIELD_GROUPS[2], 'qbr']

// Game-log column order — the player's own dominant category (from
// payload.pbp.category, the same field H2hView's Q1/1H columns are keyed
// to) goes first, immediately followed by its own Q1/1H splits, then the
// remaining categories. Reported 2026-10-02: the old fixed rush-then-rec-
// then-pass order put a QB's passing line (his real category) after his
// much-less-relevant rushing line, and similarly buried a WR's receiving
// line behind rushing — this instead reorders per query so whichever stat
// the player actually does lands first, with its own Q1/1H right next to it.
// A no-op for any sport whose fields aren't in these groups at all (MLB/
// NHL) — every field ties, so the original order is kept (Array#sort is
// stable).
function nflGameLogFieldOrder(category: string | undefined): string[] {
  const splits = category ? [`q1_${category}_yds`, `1h_${category}_yds`] : []
  if (category === 'pass') return [...PASS_FIELD_GROUP, ...splits, ...RUSH_FIELD_GROUP, ...REC_FIELD_GROUP]
  if (category === 'rec') return [...REC_FIELD_GROUP, ...splits, ...RUSH_FIELD_GROUP, ...PASS_FIELD_GROUP]
  // Default: rush-dominant — category === 'rush', or no pbp block at all
  // (same order this always used before Q1/1H existed).
  return [...RUSH_FIELD_GROUP, ...splits, ...REC_FIELD_GROUP, ...PASS_FIELD_GROUP]
}

function sortByFieldOrder<T>(items: T[], keyOf: (item: T) => string, order: string[]): T[] {
  const priority = new Map(order.map((f, i) => [f, i]))
  const rank = (item: T) => priority.get(keyOf(item)) ?? Number.MAX_SAFE_INTEGER
  return [...items].sort((a, b) => rank(a) - rank(b))
}

// Rebuilds a per-game record with its own keys in the same group order, so
// GameLogTable's column order (built from each game's own key insertion
// order) reads rushing-then-receiving-then-passing too, matching the totals
// card above it.
function reorderRecordByFieldOrder(rec: Record<string, unknown>, order: string[]): Record<string, unknown> {
  const result: Record<string, unknown> = {}
  for (const k of sortByFieldOrder(Object.keys(rec), (k) => k, order)) result[k] = rec[k]
  return result
}

function allZeroFieldsToHide(fields: string[], totals: Record<string, unknown>): Set<string> {
  const hidden = new Set<string>()
  for (const group of H2H_FIELD_GROUPS) {
    const present = group.filter((f) => fields.includes(f))
    if (present.length === 0) continue
    const allZero = present.every((f) => !(typeof totals[f] === 'number' && totals[f] !== 0))
    if (allZero) present.forEach((f) => hidden.add(f))
  }
  return hidden
}

// GameLogTable's `metaKeys` for MLB/NHL h2h games (see H2hView's non-NFL
// branch) — date/venue/opponent are all already shown some other way, same
// role OVERVIEW_GAME_META_KEYS plays for OverviewStatNGenericView's rows.
const H2H_GAME_LOG_META_KEYS = new Set(['date', 'date_iso', 'venue', 'opponent'])

function H2hView({ payload }: { payload: H2hPayload }) {
  const q = payload.query ?? {}
  const t = payload.totals ?? {}
  const games = payload.games ?? []
  // Per-game Q1/1H value for the player's own primary stat category (rush
  // for a back, rec for a receiver, pass for a QB — see H2hPayload.pbp's own
  // comment) — keyed by date_iso since the per-game rows carry no game_id of
  // their own. Requested 2026-10-02: once the universal-schema passing
  // columns were stripped from a skill player's game log (see the
  // displayFields filter below), replace that freed-up space with this
  // instead, rather than leaving the table shorter.
  const pbp = payload.pbp
  const q1ByDate = new Map<string, number>()
  const halfByDate = new Map<string, number>()
  for (const e of pbp?.half_splits?.q1 ?? []) q1ByDate.set(e.date_iso, e.value)
  for (const e of pbp?.half_splits?.['1h'] ?? []) halfByDate.set(e.date_iso, e.value)
  const gameLogFieldOrder = nflGameLogFieldOrder(pbp?.category)
  // engine is "{sport}-h2h"/"{sport}-week" (dash-joined) — every sport now
  // shares the same filterable game-log table (GameLogFilterBar/
  // GameLogTable), the one NBA's OverviewStatNGenericView introduced. NFL used
  // to keep its own bespoke rush/rec/pass boxed-card layout here; that's
  // gone as of the "uniform for every sport" change — its field order is
  // still football-specific (see nflGameLogFieldOrder), just rendered through
  // the shared table component now like everyone else's fields are.
  const sport = payload.engine.split('-')[0]

  // player_display is a squashed alias key ("JamesCookIii") with no
  // recoverable case/hyphen/suffix info — normalizeDisplayPlayer's regex
  // reinserts spaces before capitals but can't tell "Iii" was really "III"
  // (same root cause the chart pages had, 2026-09-30). Prefer the live
  // player index's real display name whenever there's a match, same fix
  // shape as those pages, falling back to the regex reconstruction only for
  // names the index doesn't have.
  const regexPlayerLabel = normalizeDisplayPlayer(q.player_display || q.player_query || 'player')
  const indexedPlayer = PLAYER_INDEX.find(
    (e) => e.sport === sport && normalizeNameForCuratedMatch(e.name) === normalizeNameForCuratedMatch(regexPlayerLabel),
  )
  const playerLabel = indexedPlayer?.name ?? fixNameSuffixCasing(regexPlayerLabel)
  const playerTeam = q.player_team || ''
  const opponent = q.opponent_code || ''
  const venueLabel =
    q.home_away === 'home' ? '@ home' : q.home_away === 'away' ? 'on the road' : 'home & away'
  const windowLabel = q.window_label || (q.year ? `(${q.year})` : '')
  // "-week" queries ("career week N", e.g. engine "nfl-week") have no
  // opponent/home-away concept at all — they're keyed by week number
  // instead, so the header reads "week N" rather than "vs OPP · home & away".
  const isWeekQuery = q.week != null
  const weekLabel = isWeekQuery
    ? q.week_end != null && q.week_end !== q.week
      ? `week ${q.week}-${q.week_end}`
      : `week ${q.week}`
    : ''

  // display_fields present -> a non-MLB sport's stat line (see
  // H2H_FIELD_GROUPS above); absent -> assume classic MLB batting fields,
  // exactly as this view always has — zero behavior change for every h2h
  // response that predates display_fields.
  const displayFields = q.display_fields && q.display_fields.length > 0 ? q.display_fields : null

  const formatAvg = (n?: number) => (typeof n === 'number' ? n.toFixed(3).replace(/^0+/, '') : '—')

  // Computed once here (not per group above) so each game-log row uses the
  // exact same hidden set — a field dropped from the summary shouldn't still
  // show up per game.
  const hiddenH2hFields = displayFields ? allZeroFieldsToHide(displayFields, t) : null

  // MLB's classic h2h (no display_fields) has no equivalent to NFL's own
  // field list, so its AVG/OBP/SLG/OPS slash-line stays as its own small
  // static strip above the table below — rate stats that don't toggle/sum
  // the way the table's plain counting columns do (see
  // buildStatsOverviewFromH2h's comment in nspe-payloads.ts).
  const mlbSlashLine: { label: string; value: string }[] | null = displayFields
    ? null
    : [
        { label: 'AVG', value: formatAvg(t.AVG) },
        { label: 'OBP', value: formatAvg(t.OBP) },
        { label: 'SLG', value: formatAvg(t.SLG) },
        { label: 'OPS', value: formatAvg(t.OPS) },
      ]

  // The uniform "overview" card (record line, threshold hit-rate badges, a
  // per-game/totals toggle, and TOTAL/IN WINS/IN LOSSES/season-by-season
  // rows) NBA/NHL's own dedicated engine already sends — built client-side
  // from this same totals+games payload (2026-10-01) so every sport's h2h
  // looks uniform, per the owner's call to standardize on NBA/NHL's shape.
  const overviewPayload = games.length > 0 ? buildStatsOverviewFromH2h(payload) : null

  return (
    <div className="space-y-4">
      {/* Header — "home & away"/window moved to their own line below the
          player/team/opponent line (2026-10-03): on one line, that whole
          string was wrapping mid-name on mobile (the exact "Iii" casing bug
          below made it worse, but even a correctly-cased name was wrapping
          before "home & away" on a phone-width screen). */}
      <div className="font-mono text-[13px]" style={{ color: 'oklch(0.90 0.18 195)' }}>
        <div>
          {playerTeam ? (
            <>
              <span style={{ color: 'oklch(0.70 0.10 195)' }}>{playerTeam}</span>
              <span style={{ color: 'oklch(0.92 0 0)' }}>{' — '}</span>
            </>
          ) : null}
          <span>{playerLabel}</span>
          {isWeekQuery ? (
            <>
              <span style={{ color: 'oklch(0.70 0.10 195)' }}>{` · ${weekLabel}`}</span>
              <span style={{ color: 'oklch(0.92 0 0)' }}>{windowLabel ? ` · ${windowLabel}` : ''}</span>
            </>
          ) : (
            <>
              <span style={{ color: 'oklch(0.92 0 0)' }}> vs </span>
              <span style={{ color: 'oklch(0.70 0.10 195)' }}>{opponent || '—'}</span>
            </>
          )}
        </div>
        {!isWeekQuery && (
          <div style={{ color: 'oklch(0.92 0 0)' }}>
            {venueLabel}
            {windowLabel ? ` · ${windowLabel}` : ''}
          </div>
        )}
      </div>

      {/* MLB's rate-stat slash-line — not part of the table below (see the
          comment on mlbSlashLine above). */}
      {mlbSlashLine && (
        <div
          className="rounded p-3"
          style={{ backgroundColor: 'oklch(0.18 0 0)', border: '1px solid oklch(0.28 0 0)' }}
        >
          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${mlbSlashLine.length}, minmax(0, 1fr))` }}>
            {mlbSlashLine.map((s) => (
              <div key={s.label} className="flex flex-col items-center">
                <span className="font-mono text-[10px] uppercase tracking-wider" style={{ color: 'oklch(0.92 0 0)' }}>
                  {s.label}
                </span>
                <span className="font-mono font-bold text-[15px]" style={{ color: 'oklch(0.85 0.15 145)' }}>
                  {s.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Uniform overview card — record, hit-rate badges, per-game/totals
          toggle, TOTAL/IN WINS/IN LOSSES/season rows. Same body component
          NBA/NHL's dedicated overview engine renders through (StatsOverviewBody),
          fed a payload built client-side from this h2h response above. */}
      {overviewPayload && (
        <div
          className="rounded p-3"
          style={{ backgroundColor: 'oklch(0.18 0 0)', border: '1px solid oklch(0.28 0 0)' }}
        >
          <StatsOverviewBody payload={overviewPayload} />
        </div>
      )}

      {/* Game log */}
      <div>
        <div className="font-mono text-[10px] uppercase tracking-widest mb-2" style={{ color: 'oklch(0.92 0 0)' }}>
          game log
        </div>
        {games.length === 0 ? (
          <div className="text-center py-4 font-mono text-[12px]" style={{ color: 'oklch(0.92 0 0)' }}>
            No games found in window
          </div>
        ) : (
          // Every sport shares this filterable game-log table now
          // (GameLogFilterBar/GameLogTable, the same one NBA's
          // OverviewStatNGenericView uses) — venue+opponent merged into one
          // display string up front so GameLogTable's generic `opponent`
          // lookup finds a ready-made "@ CHI"/"vs CHI" string. For NFL
          // specifically: whole-zero field groups (allZeroFieldsToHide
          // above — e.g. a pure rusher's always-empty passing line) are
          // stripped from each game's own record too, not just the totals
          // card, so a rusher/receiver's row doesn't fill up with "0 pass
          // cmp, 0 pass att, ..." for a group that never applies to them;
          // and fields are reordered with the player's own dominant category
          // first (see nflGameLogFieldOrder). Both steps are no-ops for
          // MLB/NHL, whose fields never appear in these groups at all, and
          // whose hiddenH2hFields is always null.
          <GameLogFilterBar
            sport={sport}
            displayFields={displayFields}
            category={pbp?.category}
            games={games.map((g) => {
              const merged: Record<string, unknown> = {
                ...g,
                opponent: [g.venue === 'away' ? '@' : g.venue === 'home' ? 'vs' : '', g.opponent ?? '']
                  .filter(Boolean)
                  .join(' '),
              }
              // Every per-game row carries the full universal stat schema
              // (pass_cmp, qbr, etc, zeroed out) regardless of position —
              // display_fields is the actual source of truth for which ones
              // apply to this player. Reported 2026-10-01: a RB's game-log
              // table was showing a full PASS ATT/YDS/TD/INT/LNG/RTG column
              // group of zeros because the old box-score-tail rendering
              // buried that leak in wrapped text where it went unnoticed;
              // the table surfaces it as real columns, so it needs fixing
              // at the source rather than papering over it per-view.
              if (displayFields) {
                for (const k of Object.keys(merged)) {
                  if (!OVERVIEW_GAME_META_KEYS.has(k) && !displayFields.includes(k)) delete merged[k]
                }
              }
              if (hiddenH2hFields) {
                for (const f of hiddenH2hFields) delete merged[f]
              }
              // Quarter/half-scoped yardage for this player's own category —
              // added after the universal-schema strip above so it's never
              // mistaken for one of those leaked fields. Missing for games
              // outside the pbp coverage window (shows as "—" in the table,
              // same as any other field a given game doesn't have).
              if (pbp && typeof g.date_iso === 'string') {
                const q1v = q1ByDate.get(g.date_iso)
                const hv = halfByDate.get(g.date_iso)
                if (q1v != null) merged[`q1_${pbp.category}_yds`] = q1v
                if (hv != null) merged[`1h_${pbp.category}_yds`] = hv
              }
              return reorderRecordByFieldOrder(merged, gameLogFieldOrder)
            }) as unknown as Record<string, unknown>[]}
          >
            {(filteredGames) => <GameLogTable games={filteredGames} metaKeys={H2H_GAME_LOG_META_KEYS} />}
          </GameLogFilterBar>
        )}
      </div>
    </div>
  )
}

function formatIpFromOuts(outs?: number): string {
  if (typeof outs !== 'number' || outs <= 0) return '0.0'
  const whole = Math.floor(outs / 3)
  const rem = outs % 3
  return `${whole}.${rem}`
}

// Pitcher first-pitch-velocity data isn't available right now (coming back
// soon) — every FPV/VFP surface below is gated on this instead of deleted,
// so restoring it is flipping one flag.
const SHOW_PITCHER_FPV = false

const PITCH_STAT_PILL = 'oklch(0.18 0 0)'
const PITCH_LABEL = 'oklch(0.92 0 0)'
const PITCH_VALUE = 'oklch(0.88 0 0)'
const PITCH_ACCENT = 'oklch(0.85 0.15 195)'
const PITCH_GREEN = 'oklch(0.85 0.15 145)'
const PITCH_BORDER = 'oklch(0.28 0 0)'

// Boxed game-log row shared by the pitcher h2h / first-pitch-velocity views —
// same treatment as H2hView's game boxes: date + matchup own the top row,
// stats sit beneath left to right and wrap between whole stats.
function PitchGameCard({
  date,
  matchup,
  stats,
}: {
  date: string
  matchup: string
  stats: { text: string; color?: string; wrap?: boolean }[]
}) {
  return (
    <div
      className="rounded p-3 font-mono text-[12px]"
      style={{ backgroundColor: 'oklch(0.18 0 0)', border: `1px solid ${PITCH_BORDER}` }}
    >
      <div>
        <span style={{ color: PITCH_LABEL }}>{date}</span>
        {matchup ? (
          <>
            <span style={{ color: 'oklch(0.92 0 0)' }}>{'  '}</span>
            <span style={{ color: 'oklch(0.70 0.10 195)' }}>{matchup}</span>
          </>
        ) : null}
      </div>
      {stats.length > 0 ? (
        <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5">
          {stats.map((st, i) => (
            <span
              key={`${st.text}-${i}`}
              className={st.wrap ? undefined : 'whitespace-nowrap'}
              style={{ color: st.color ?? PITCH_VALUE }}
            >
              {st.text}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function StatBox({ label, value, accent }: { label: string; value: string | number; accent?: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-2 py-1.5 rounded" style={{ backgroundColor: PITCH_STAT_PILL, border: `1px solid ${PITCH_BORDER}` }}>
      <span className="font-mono text-[9px] uppercase tracking-wider" style={{ color: PITCH_LABEL }}>{label}</span>
      <span className="font-mono font-bold text-[13px]" style={{ color: accent ?? PITCH_VALUE }}>{value}</span>
    </div>
  )
}

const OUT_TYPE_LABELS: Array<[keyof Record<string, number>, string]> = [
  ['GO', 'Ground out'],
  ['FO', 'Fly out'],
  ['LO', 'Line out'],
  ['PO', 'Pop out'],
  ['FOUL_OUT', 'Foul out'],
  ['DP', 'Double play'],
  ['SAC_FLY', 'Sac fly'],
  ['SAC_BUNT', 'Sac bunt'],
  ['BUNT_OUT', 'Bunt out'],
  ['FORCE_OUT', 'Force out'],
  ['CS', 'Caught stealing'],
  ['PICKOFF', 'Pickoff'],
  ['TP', 'Triple play'],
  ['OTHER_OUT', 'Other'],
]

function OutTypeGrid({ outTypes, totalOuts }: { outTypes: Record<string, number>; totalOuts: number }) {
  const rows = OUT_TYPE_LABELS
    .map(([key, label]) => ({ key: key as string, label, value: outTypes[key as string] ?? 0 }))
    .filter((r) => r.value > 0)
  if (rows.length === 0) return null
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-[12px]">
      {rows.map((r) => {
        const pct = totalOuts > 0 ? (r.value / totalOuts) * 100 : 0
        return (
          <div key={r.key} className="flex items-baseline justify-between">
            <span style={{ color: PITCH_VALUE }}>{r.label}</span>
            <span style={{ color: PITCH_LABEL }}>
              <span style={{ color: PITCH_VALUE }}>{r.value}</span>
              {totalOuts > 0 ? ` (${pct.toFixed(1)}%)` : ''}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function PitchArsenalBars({ counts }: { counts: Record<string, number> }) {
  const entries = Object.entries(counts)
    .filter(([, v]) => typeof v === 'number' && v > 0)
    .sort((a, b) => (b[1] as number) - (a[1] as number))
  const total = entries.reduce((sum, [, v]) => sum + (v as number), 0)
  if (total === 0) return null
  const max = entries[0][1] as number
  return (
    <div className="space-y-1 font-mono text-[12px]">
      {entries.map(([name, count]) => {
        const pct = (count / total) * 100
        const widthPct = (count / max) * 100
        return (
          <div key={name} className="flex items-center gap-2">
            <span className="w-[120px] shrink-0" style={{ color: PITCH_VALUE }}>{name}</span>
            <span className="w-[34px] text-right tabular-nums" style={{ color: PITCH_LABEL }}>{count}</span>
            <span className="w-[52px] text-right tabular-nums" style={{ color: PITCH_LABEL }}>{pct.toFixed(1)}%</span>
            <div className="flex-1 h-[8px] rounded-sm" style={{ backgroundColor: 'oklch(0.16 0 0)' }}>
              <div className="h-full rounded-sm" style={{ width: `${widthPct}%`, backgroundColor: PITCH_ACCENT }} />
            </div>
          </div>
        )
      })}
      <div className="text-[10px] mt-1" style={{ color: PITCH_LABEL }}>{total} pitches total</div>
    </div>
  )
}

function MlbPitchH2hView({ payload, query }: { payload: MlbPitchH2hPayload; query?: string }) {
  const games = payload.games ?? []
  const totals = payload.totals ?? {}
  const rates = payload.rates ?? {}
  const out_types = payload.out_types ?? {}
  const pbp = payload.pbp_tally ?? {}
  const arsenal = payload.pitch_type_counts ?? {}
  const fp = payload.first_pitch_summary ?? {}
  const updown = payload.updown
  const hasUpdown = !!updown && typeof updown.target === 'string'
  const isOutsMode = !hasUpdown && typeof query === 'string' && /(?:^|\s)-outs(?:\s|$)/i.test(query)
  const mode: 'overview' | 'outs' | 'down' = hasUpdown ? 'down' : isOutsMode ? 'outs' : 'overview'

  const playerLabel = payload.player || 'pitcher'
  const opponent = payload.opponent || 'ALL'
  const yw = payload.year_window
  const yearLabel = yw ? (yw[0] === yw[1] ? `${yw[0]}` : `${yw[0]}–${yw[1]}`) : payload.career ? 'career' : ''

  const ip = formatIpFromOuts(totals.ip_outs)
  const totalOuts = rates.total_contact_outs ?? 0

  const header = (
    <div className="font-mono text-[13px]" style={{ color: PITCH_ACCENT }}>
      <span>{playerLabel}</span>
      <span style={{ color: PITCH_LABEL }}> vs </span>
      <span style={{ color: 'oklch(0.70 0.10 195)' }}>{opponent}</span>
      <span style={{ color: PITCH_LABEL }}>{` · ${games.length} game${games.length === 1 ? '' : 's'}${yearLabel ? ` · ${yearLabel}` : ''}${mode === 'outs' ? ' · contact outs' : mode === 'down' ? ` · ${updown!.target ?? 'updown'}` : ''}`}</span>
    </div>
  )

  if (mode === 'down') {
    const matches = typeof updown!.matches === 'number' ? updown!.matches : 0
    const total = updown!.per_game?.length ?? games.length
    return (
      <div className="space-y-4">
        {header}
        <div className="rounded p-3" style={{ backgroundColor: 'oklch(0.13 0 0)', border: `1px solid ${PITCH_BORDER}` }}>
          <div className="font-mono text-[10px] uppercase tracking-widest mb-2" style={{ color: PITCH_LABEL }}>
            {`${updown!.target ?? ''} match`}
          </div>
          <div className="grid grid-cols-4 gap-2">
            <StatBox label="matches" value={matches} accent={PITCH_GREEN} />
            <StatBox label="games" value={total} />
            <StatBox label="hit %" value={total > 0 ? `${((matches / total) * 100).toFixed(1)}%` : '—'} accent={PITCH_ACCENT} />
            <StatBox label="miss" value={total - matches} />
          </div>
          {Array.isArray(updown!.per_game) && updown!.per_game.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {updown!.per_game.map((hit, i) => (
                <span
                  key={i}
                  className="inline-block w-[10px] h-[10px] rounded-sm"
                  style={{ backgroundColor: hit ? PITCH_GREEN : 'oklch(0.22 0 0)' }}
                  title={hit ? 'match' : 'miss'}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    )
  }

  if (mode === 'outs') {
    return (
      <div className="space-y-4">
        {header}
        <div className="rounded p-3" style={{ backgroundColor: 'oklch(0.18 0 0)', border: `1px solid ${PITCH_BORDER}` }}>
          <div className="font-mono text-[10px] uppercase tracking-widest mb-2" style={{ color: PITCH_LABEL }}>
            rate overview
          </div>
          <div className="grid grid-cols-4 gap-2">
            <StatBox label="K%" value={typeof rates.k_pct === 'number' ? rates.k_pct.toFixed(1) : '—'} accent={PITCH_GREEN} />
            <StatBox label="BB%" value={typeof rates.bb_pct === 'number' ? rates.bb_pct.toFixed(1) : '—'} />
            <StatBox label="HR%" value={typeof rates.hr_pct === 'number' ? rates.hr_pct.toFixed(1) : '—'} />
            <StatBox label="H%" value={typeof rates.h_pct === 'number' ? rates.h_pct.toFixed(1) : '—'} />
          </div>
        </div>
        {Object.keys(out_types).length > 0 && (
          <div className="rounded p-3" style={{ backgroundColor: 'oklch(0.13 0 0)', border: `1px solid ${PITCH_BORDER}` }}>
            <div className="font-mono text-[10px] uppercase tracking-widest mb-2" style={{ color: PITCH_LABEL }}>
              contact outs {totalOuts > 0 ? `({${totalOuts}} total)` : ''}
            </div>
            <OutTypeGrid outTypes={out_types} totalOuts={totalOuts} />
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {header}

      {/* Totals */}
      <div className="rounded p-3" style={{ backgroundColor: 'oklch(0.18 0 0)', border: `1px solid ${PITCH_BORDER}` }}>
        <div className="grid grid-cols-4 gap-2 mb-2">
          <StatBox label="G" value={totals.games ?? games.length} />
          <StatBox label="IP" value={ip} />
          <StatBox label="K" value={totals.k ?? 0} accent={PITCH_GREEN} />
          <StatBox label="ERA" value={typeof rates.era === 'number' ? rates.era.toFixed(2) : '—'} accent={PITCH_GREEN} />
          <StatBox label="BB" value={totals.bb ?? 0} />
          <StatBox label="HR" value={totals.hr ?? 0} />
          <StatBox label="H" value={totals.h ?? 0} />
          <StatBox label="P" value={totals.pitches ?? 0} />
          <StatBox label="K/9" value={typeof rates.k9 === 'number' ? rates.k9.toFixed(2) : '—'} />
          <StatBox label="BB/9" value={typeof rates.bb9 === 'number' ? rates.bb9.toFixed(2) : '—'} />
          <StatBox label="HR/9" value={typeof rates.hr9 === 'number' ? rates.hr9.toFixed(2) : '—'} />
          <StatBox label="PA" value={rates.pa ?? 0} />
        </div>
        <div className="grid grid-cols-4 gap-2 font-mono text-[11px]" style={{ color: PITCH_LABEL }}>
          <div className="flex items-baseline gap-1.5"><span>K%</span><span style={{ color: PITCH_VALUE }}>{rates.k_pct?.toFixed(1) ?? '—'}</span></div>
          <div className="flex items-baseline gap-1.5"><span>BB%</span><span style={{ color: PITCH_VALUE }}>{rates.bb_pct?.toFixed(1) ?? '—'}</span></div>
          <div className="flex items-baseline gap-1.5"><span>HR%</span><span style={{ color: PITCH_VALUE }}>{rates.hr_pct?.toFixed(1) ?? '—'}</span></div>
          <div className="flex items-baseline gap-1.5"><span>H%</span><span style={{ color: PITCH_VALUE }}>{rates.h_pct?.toFixed(1) ?? '—'}</span></div>
        </div>
      </div>

      {/* Out types + Arsenal side-by-side on wide */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {Object.keys(out_types).length > 0 && (
          <div className="rounded p-3" style={{ backgroundColor: 'oklch(0.13 0 0)', border: `1px solid ${PITCH_BORDER}` }}>
            <div className="font-mono text-[10px] uppercase tracking-widest mb-2" style={{ color: PITCH_LABEL }}>
              out types {totalOuts > 0 ? `({${totalOuts}} contact outs)` : ''}
            </div>
            <OutTypeGrid outTypes={out_types} totalOuts={totalOuts} />
          </div>
        )}
        {Object.keys(arsenal).length > 0 && (
          <div className="rounded p-3" style={{ backgroundColor: 'oklch(0.13 0 0)', border: `1px solid ${PITCH_BORDER}` }}>
            <div className="font-mono text-[10px] uppercase tracking-widest mb-2" style={{ color: PITCH_LABEL }}>
              pitch arsenal
            </div>
            <PitchArsenalBars counts={arsenal} />
          </div>
        )}
      </div>

      {/* PBP + first-pitch */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {Object.keys(pbp).length > 0 && (
          <div className="rounded p-3" style={{ backgroundColor: 'oklch(0.13 0 0)', border: `1px solid ${PITCH_BORDER}` }}>
            <div className="font-mono text-[10px] uppercase tracking-widest mb-2" style={{ color: PITCH_LABEL }}>
              plate appearances
            </div>
            <div className="grid grid-cols-3 gap-x-3 gap-y-1 font-mono text-[12px]">
              {(['K', 'BB', 'H', 'HR', 'HBP', 'OUT', 'FC', 'ROE', 'OTHER'] as const).map((k) => (
                pbp[k] ? (
                  <div key={k} className="flex items-baseline justify-between">
                    <span style={{ color: PITCH_VALUE }}>{k}</span>
                    <span style={{ color: PITCH_VALUE }}>{pbp[k]}</span>
                  </div>
                ) : null
              ))}
            </div>
          </div>
        )}
        {SHOW_PITCHER_FPV && (typeof fp.avg === 'number' || typeof fp.median === 'number') && (
          <div className="rounded p-3" style={{ backgroundColor: 'oklch(0.13 0 0)', border: `1px solid ${PITCH_BORDER}` }}>
            <div className="font-mono text-[10px] uppercase tracking-widest mb-2" style={{ color: PITCH_LABEL }}>
              first pitch
            </div>
            <div className="grid grid-cols-4 gap-2 font-mono text-[12px]">
              <StatBox label="avg" value={typeof fp.avg === 'number' ? fp.avg.toFixed(1) : '—'} accent={PITCH_ACCENT} />
              <StatBox label="med" value={typeof fp.median === 'number' ? fp.median.toFixed(1) : '—'} />
              <StatBox label="min" value={typeof fp.min === 'number' ? fp.min.toFixed(0) : '—'} />
              <StatBox label="max" value={typeof fp.max === 'number' ? fp.max.toFixed(0) : '—'} />
            </div>
            {fp.pitch_types && Object.keys(fp.pitch_types).length > 0 && (
              <div className="mt-2 font-mono text-[11px]" style={{ color: PITCH_LABEL }}>
                {Object.entries(fp.pitch_types).map(([k, v]) => `${k}: ${v}`).join(' · ')}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Game log */}
      <div>
        <div className="font-mono text-[10px] uppercase tracking-widest mb-2" style={{ color: PITCH_LABEL }}>
          game log
        </div>
        {games.length === 0 ? (
          <div className="text-center py-3 font-mono text-[12px]" style={{ color: PITCH_VALUE }}>No games found</div>
        ) : (
          <div className="space-y-2">
            {games.map((g, i) => (
              <PitchGameCard
                key={`${g.date_iso ?? g.date_display ?? i}`}
                date={g.date_display ?? g.date_iso ?? ''}
                matchup={g.opponent_team ?? ''}
                stats={[
                  { text: `${g.ip ?? ''} IP` },
                  { text: `${g.k ?? 0} K`, color: PITCH_GREEN },
                  { text: `${g.bb ?? 0} BB` },
                  { text: `${g.hr ?? 0} HR` },
                  { text: `${g.pitches ?? 0} P` },
                  ...(SHOW_PITCHER_FPV ? [{ text: `${typeof g.vfp === 'number' ? g.vfp.toFixed(1) : '—'} VFP`, color: PITCH_ACCENT }] : []),
                ]}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function MlbPitchFpvView({ payload }: { payload: MlbPitchFpvPayload }) {
  const games = payload.games ?? []
  const summary = payload.summary ?? {}
  const firstPitchTypes = summary.first_pitch_types ?? {}

  const playerLabel = payload.player || 'pitcher'
  const windowLabel = payload.window || ''
  const count = typeof summary.count === 'number' ? summary.count : games.length

  return (
    <div className="space-y-4">
      <div className="font-mono text-[13px]" style={{ color: PITCH_ACCENT }}>
        <span>{playerLabel}</span>
        <span style={{ color: PITCH_LABEL }}>{` · first-pitch velocity${windowLabel ? ` · ${windowLabel}` : ''} · ${count} game${count === 1 ? '' : 's'}`}</span>
      </div>

      {/* FPV summary */}
      <div className="rounded p-3" style={{ backgroundColor: 'oklch(0.18 0 0)', border: `1px solid ${PITCH_BORDER}` }}>
        <div className="font-mono text-[10px] uppercase tracking-widest mb-2" style={{ color: PITCH_LABEL }}>
          first pitch velocity
        </div>
        <div className="grid grid-cols-4 gap-2">
          <StatBox label="avg" value={typeof summary.avg_fpv === 'number' ? summary.avg_fpv.toFixed(1) : '—'} accent={PITCH_ACCENT} />
          <StatBox label="min" value={typeof summary.min_fpv === 'number' ? summary.min_fpv.toFixed(0) : '—'} />
          <StatBox label="max" value={typeof summary.max_fpv === 'number' ? summary.max_fpv.toFixed(0) : '—'} />
          <StatBox label="games" value={count} />
        </div>
      </div>

      {/* First-pitch type mix */}
      {Object.keys(firstPitchTypes).length > 0 && (
        <div className="rounded p-3" style={{ backgroundColor: 'oklch(0.13 0 0)', border: `1px solid ${PITCH_BORDER}` }}>
          <div className="font-mono text-[10px] uppercase tracking-widest mb-2" style={{ color: PITCH_LABEL }}>
            first pitch types
          </div>
          <PitchArsenalBars counts={firstPitchTypes} />
        </div>
      )}

      {/* Game log */}
      <div>
        <div className="font-mono text-[10px] uppercase tracking-widest mb-2" style={{ color: PITCH_LABEL }}>
          game log
        </div>
        {games.length === 0 ? (
          <div className="text-center py-3 font-mono text-[12px]" style={{ color: PITCH_VALUE }}>No games found</div>
        ) : (
          <div className="space-y-2">
            {games.map((g, i) => {
              const ha = (g.home_away || '').toUpperCase()
              const haLabel = ha === 'HOME' ? 'vs' : ha === 'AWAY' ? '@' : ha
              return (
                <PitchGameCard
                  key={`${g.date_iso ?? i}`}
                  date={extractDateToken(g.date_iso) ?? g.date_iso ?? ''}
                  matchup={[haLabel, g.opponent_team ?? ''].filter(Boolean).join(' ')}
                  stats={[
                    { text: `${typeof g.fpv === 'number' ? g.fpv.toFixed(1) : '—'} FPV`, color: PITCH_ACCENT },
                    ...(g.pitch_type ? [{ text: g.pitch_type }] : []),
                    ...(g.inning ? [{ text: `inn ${g.inning}`, color: PITCH_LABEL }] : []),
                    // Free-text play description — can be long, so it's
                    // allowed to wrap instead of forcing horizontal overflow.
                    ...(g.batter_play ? [{ text: g.batter_play, wrap: true }] : []),
                  ]}
                />
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

function MlbBatTeamView({ payload }: { payload: MlbBatTeamPayload }) {
  const rates = payload.rates ?? {}
  const out_types = payload.out_types ?? {}
  const pbp = payload.pbp_tally ?? {}
  const fp = payload.first_pitch_summary ?? {}
  const pitchers = payload.contributing_pitchers ?? []

  const team = payload.team || 'TEAM'
  const yw = payload.year_window
  const yearLabel = yw ? (yw[0] === yw[1] ? `${yw[0]} season` : `${yw[0]}–${yw[1]}`) : payload.career ? 'career' : ''
  const totalOuts = rates.total_contact_outs ?? 0

  return (
    <div className="space-y-4">
      <div className="font-mono text-[13px]" style={{ color: PITCH_ACCENT }}>
        <span style={{ color: 'oklch(0.70 0.10 195)' }}>{team}</span>
        <span> batters</span>
        <span style={{ color: PITCH_LABEL }}>{` · ${payload.games ?? 0} game${payload.games === 1 ? '' : 's'}${yearLabel ? ` · ${yearLabel}` : ''} · ${rates.pa ?? 0} PA`}</span>
      </div>

      <div className="rounded p-3" style={{ backgroundColor: 'oklch(0.18 0 0)', border: `1px solid ${PITCH_BORDER}` }}>
        <div className="grid grid-cols-4 gap-2">
          <StatBox label="K%" value={rates.k_pct?.toFixed(1) ?? '—'} accent={PITCH_GREEN} />
          <StatBox label="BB%" value={rates.bb_pct?.toFixed(1) ?? '—'} />
          <StatBox label="HR%" value={rates.hr_pct?.toFixed(1) ?? '—'} />
          <StatBox label="H%" value={rates.h_pct?.toFixed(1) ?? '—'} />
          <StatBox label="K" value={pbp.K ?? 0} />
          <StatBox label="BB" value={pbp.BB ?? 0} />
          <StatBox label="HR" value={pbp.HR ?? 0} />
          <StatBox label="H" value={pbp.H ?? 0} />
          <StatBox label="ERA" value={typeof rates.era === 'number' ? rates.era.toFixed(2) : '—'} />
          <StatBox label="K/9" value={typeof rates.k9 === 'number' ? rates.k9.toFixed(2) : '—'} />
          <StatBox label="BB/9" value={typeof rates.bb9 === 'number' ? rates.bb9.toFixed(2) : '—'} />
          <StatBox label="HR/9" value={typeof rates.hr9 === 'number' ? rates.hr9.toFixed(2) : '—'} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {Object.keys(out_types).length > 0 && (
          <div className="rounded p-3" style={{ backgroundColor: 'oklch(0.13 0 0)', border: `1px solid ${PITCH_BORDER}` }}>
            <div className="font-mono text-[10px] uppercase tracking-widest mb-2" style={{ color: PITCH_LABEL }}>
              out types {totalOuts > 0 ? `({${totalOuts}} contact outs)` : ''}
            </div>
            <OutTypeGrid outTypes={out_types} totalOuts={totalOuts} />
          </div>
        )}
        {SHOW_PITCHER_FPV && (typeof fp.avg === 'number' || typeof fp.median === 'number') && (
          <div className="rounded p-3" style={{ backgroundColor: 'oklch(0.13 0 0)', border: `1px solid ${PITCH_BORDER}` }}>
            <div className="font-mono text-[10px] uppercase tracking-widest mb-2" style={{ color: PITCH_LABEL }}>
              first pitch (opposing)
            </div>
            <div className="grid grid-cols-4 gap-2">
              <StatBox label="avg" value={typeof fp.avg === 'number' ? fp.avg.toFixed(1) : '—'} accent={PITCH_ACCENT} />
              <StatBox label="med" value={typeof fp.median === 'number' ? fp.median.toFixed(1) : '—'} />
              <StatBox label="min" value={typeof fp.min === 'number' ? fp.min.toFixed(0) : '—'} />
              <StatBox label="max" value={typeof fp.max === 'number' ? fp.max.toFixed(0) : '—'} />
            </div>
          </div>
        )}
      </div>

      {pitchers.length > 0 && (
        <div>
          <div className="font-mono text-[10px] uppercase tracking-widest mb-2" style={{ color: PITCH_LABEL }}>
            opposing pitchers in window
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-1 font-mono text-[12px]">
            {pitchers.slice(0, 24).map((p) => (
              <div key={p.name} className="flex items-baseline justify-between">
                <span style={{ color: PITCH_VALUE }}>{p.name}</span>
                <span style={{ color: PITCH_LABEL }}>{p.games} g</span>
              </div>
            ))}
          </div>
          {pitchers.length > 24 && (
            <div className="mt-1 font-mono text-[11px]" style={{ color: PITCH_LABEL }}>
              +{pitchers.length - 24} more
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// mlb-bvp-pitcher — a batter's lifetime line against one pitcher ("mlb
// <batter> vs <pitcher> -career"). Single totals row, no game log at all
// (this engine doesn't carry one) — same classic-MLB slash-line + counting
// stat treatment H2hView's own no-display_fields branch uses, just via
// StatBox blocks since there's no game-log section underneath it to share a
// layout with.
function MlbBvpPitcherView({ payload }: { payload: MlbBvpPitcherPayload }) {
  const r = payload.row
  const formatAvg = (n?: number) => (typeof n === 'number' ? n.toFixed(3).replace(/^0+/, '') : '—')

  return (
    <div className="space-y-4">
      <div className="font-mono text-[13px]" style={{ color: PITCH_ACCENT }}>
        <span style={{ color: 'oklch(0.90 0.18 195)' }}>{r.batter}</span>
        <span style={{ color: 'oklch(0.92 0 0)' }}> vs </span>
        <span style={{ color: 'oklch(0.70 0.10 195)' }}>{r.pitcher}</span>
        {r.team && <span style={{ color: PITCH_LABEL }}>{` · ${r.team}`}</span>}
        <span style={{ color: PITCH_LABEL }}>{' · career'}</span>
      </div>

      <div className="rounded p-3" style={{ backgroundColor: 'oklch(0.18 0 0)', border: `1px solid ${PITCH_BORDER}` }}>
        <div className="grid grid-cols-4 gap-2 mb-3">
          <StatBox label="AVG" value={formatAvg(r.AVG)} accent={PITCH_GREEN} />
          <StatBox label="OBP" value={formatAvg(r.OBP)} />
          <StatBox label="SLG" value={formatAvg(r.SLG)} />
          <StatBox label="OPS" value={formatAvg(r.OPS)} />
        </div>
        <div className="grid grid-cols-4 gap-2">
          <StatBox label="AB" value={r.AB} />
          <StatBox label="H" value={r.H} />
          <StatBox label="2B" value={r['2B']} />
          <StatBox label="3B" value={r['3B']} />
          <StatBox label="HR" value={r.HR} />
          <StatBox label="RBI" value={r.RBI} />
          <StatBox label="BB" value={r.BB} />
          <StatBox label="K" value={r.K} />
        </div>
      </div>
    </div>
  )
}

// nfl-ref / cfb-ref — every game meeting a win/loss (+ optional min-margin)
// filter, in career or a windowed scope. Flat chronological list, not a
// trend/threshold shape — each game's own real result is the whole point,
// not a met-count against a window.
function RefView({ payload }: { payload: RefPayload }) {
  const q = payload.query
  const player = normalizeDisplayPlayer(q.player_display || q.player_query || 'player')
  const outcomeLabel = q.outcome === 'W' ? 'wins' : q.outcome === 'L' ? 'losses' : q.outcome ? `${q.outcome} games` : 'games'
  const games = payload.games ?? []
  const count = payload.count ?? games.length

  return (
    <div className="space-y-3">
      <div className="font-mono text-[13px]" style={{ color: 'oklch(0.90 0.18 195)' }}>
        <span>{player}</span>
        {q.player_team && <span style={{ color: 'oklch(0.70 0.10 195)' }}>{` · ${q.player_team}`}</span>}
        <span style={{ color: 'oklch(0.92 0 0)' }}>
          {` · ${outcomeLabel}${q.min_margin ? ` by ${q.min_margin}+` : ''}${q.window_label ? ` · ${q.window_label}` : ''}`}
        </span>
      </div>
      <div className="font-mono text-[11px]" style={{ color: 'oklch(0.92 0 0)' }}>
        {count} game{count === 1 ? '' : 's'}
      </div>
      <div className="space-y-1.5">
        {games.map((g, i) => {
          const won = g.result?.startsWith('W')
          const lost = g.result?.startsWith('L')
          return (
            <div key={`${g.date_iso ?? g.date}-${i}`} className="font-mono text-[12px]" style={{ color: 'oklch(0.92 0 0)' }}>
              <span style={{ color: 'oklch(0.92 0 0)' }}>{extractDateToken(g.date_iso ?? g.date) ?? g.date}</span>
              {g.opponent && (
                <>
                  <span style={{ color: 'oklch(0.92 0 0)' }}>{'  '}</span>
                  <span style={{ color: 'oklch(0.75 0.08 220)' }}>{g.opponent}</span>
                </>
              )}
              <span style={{ color: 'oklch(0.92 0 0)' }}>{' · '}</span>
              <span style={{ color: won ? 'oklch(0.78 0.18 145)' : lost ? 'oklch(0.70 0.15 25)' : 'oklch(0.85 0 0)' }}>
                {g.result}
              </span>
              {typeof g.margin === 'number' && (
                <span style={{ color: 'oklch(0.92 0 0)' }}>{` (${g.margin > 0 ? '+' : ''}${g.margin})`}</span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// nfl_team_leaders — one metric, ranked across teams, for/against per-game
// averages plus season totals. Distinct from the {rankings} page's own
// composite power-rankings feed (a z-scored blend of many stats) — this is
// a single stat leaderboard, not a power score.
function NflTeamLeadersView({ payload }: { payload: NflTeamLeadersPayload }) {
  const q = payload.query
  const rows = payload.rows ?? []
  const metricLabel = q.metric ? q.metric.toUpperCase() : 'metric'
  const sideLabel = q.side === 'against' ? 'allowed' : 'for'

  return (
    <div className="space-y-3">
      <div className="font-mono text-[13px]" style={{ color: 'oklch(0.90 0.18 195)' }}>
        <span>{`${metricLabel} ${sideLabel} leaders`}</span>
        <span style={{ color: 'oklch(0.92 0 0)' }}>
          {`${q.window ? ` · ${q.window}` : ''}${q.last_n ? ` · last ${q.last_n}` : ''}`}
        </span>
      </div>
      <div className="space-y-0">
        {rows.map((r) => (
          <div
            key={r.team}
            className="flex items-center justify-between py-1.5 border-b"
            style={{ borderColor: PITCH_BORDER }}
          >
            <span className="font-mono text-[13px]" style={{ color: PITCH_ACCENT }}>
              <span style={{ color: 'oklch(0.92 0 0)' }}>{`#${r.rank} `}</span>
              {r.team}
              <span style={{ color: 'oklch(0.92 0 0)' }}>{` · ${r.games}gp`}</span>
            </span>
            <span className="font-mono text-[12px] flex items-center gap-3">
              <span style={{ color: PITCH_GREEN }}>{`${Number(r.for).toFixed(1)} for`}</span>
              <span style={{ color: 'oklch(0.70 0.15 25)' }}>{`${Number(r.against).toFixed(1)} agst`}</span>
              <span style={{ color: 'oklch(0.92 0 0)' }}>{`${r.for_total} / ${r.against_total} tot`}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// nfl_teammate_split — "how does X do with/without Y", two rows side by
// side. `totals` is a flat, category-dependent bag (pass/rush/rec fields
// differ), so this just walks its own keys rather than a fixed column list.
function NflTeammateSplitView({ payload }: { payload: NflTeammateSplitPayload }) {
  const q = payload.query
  const rows = payload.rows ?? []

  return (
    <div className="space-y-4">
      <div className="font-mono text-[13px]" style={{ color: 'oklch(0.90 0.18 195)' }}>
        <span>{normalizeDisplayPlayer(q.player || 'player')}</span>
        <span style={{ color: 'oklch(0.92 0 0)' }}>{' with/without '}</span>
        <span style={{ color: 'oklch(0.70 0.10 195)' }}>{normalizeDisplayPlayer(q.teammate || 'teammate')}</span>
        <span style={{ color: 'oklch(0.92 0 0)' }}>{q.window_label ? ` · ${q.window_label}` : ''}</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {rows.map((r) => {
          const entries = Object.entries(r.totals ?? {})
          return (
            <div key={r.split} className="rounded p-3" style={{ backgroundColor: 'oklch(0.18 0 0)', border: `1px solid ${PITCH_BORDER}` }}>
              <div className="font-mono text-[11px] uppercase tracking-widest mb-2" style={{ color: PITCH_LABEL }}>
                {r.label}
                <span style={{ color: 'oklch(0.92 0 0)' }}>{` · ${r.games}gp`}</span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {entries.map(([k, v]) => (
                  <StatBox key={k} label={k} value={v} />
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// nfl_team_yards (nfl team -ryf|-pyf|-rya|-pya) — flat, full-league
// leaderboard sorted by total, one stat/direction per query. Backend's
// richer shape (query.label/direction/window_label, teams, focus, and
// per-row rank/rank_avg) is still in their working tree as of 2026-10-04,
// not yet deployed — every field below is read defensively with a
// client-side fallback so this renders correctly against *today's*
// production response (just team/total/games/avg, no label/rank/focus) and
// automatically picks up the richer fields with no further change once
// backend pushes them.
const NFL_TEAM_YARDS_LABELS: Record<string, string> = {
  ryf: 'Rush Yards For',
  pyf: 'Pass Yards For',
  rya: 'Rush Yards Against',
  pya: 'Pass Yards Against',
}

function NflTeamYardsView({ payload }: { payload: NflTeamYardsPayload }) {
  const q = payload.query
  const results = payload.results ?? []
  const label = q.label ?? NFL_TEAM_YARDS_LABELS[q.stat] ?? q.stat.toUpperCase()
  const windowLabel = q.window_label ?? (Array.isArray(q.season_year) ? 'career' : q.season_year ? String(q.season_year) : '')
  const isAgainst = q.direction === 'against' || (!q.direction && (q.stat === 'rya' || q.stat === 'pya'))
  const focus = payload.focus

  // `results` already arrives sorted by total desc, so index+1 covers `rank`
  // whenever the backend hasn't sent its own yet; `rank_avg` needs its own
  // sort since per-game average doesn't track the total-sort order once
  // teams have played different numbers of games.
  const rankAvgByTeam = useMemo(() => {
    const byAvgDesc = [...results].sort((a, b) => b.avg - a.avg)
    const m = new Map<string, number>()
    byAvgDesc.forEach((r, i) => m.set(r.team, i + 1))
    return m
  }, [results])

  return (
    <div className="space-y-3">
      <div className="font-mono text-[13px]" style={{ color: 'oklch(0.90 0.18 195)' }}>
        <span>{`NFL ${label}`}</span>
        {windowLabel && <span style={{ color: 'oklch(0.92 0 0)' }}>{` · ${windowLabel}`}</span>}
      </div>
      {focus && (
        <div
          className="font-mono text-[12px] rounded px-3 py-2"
          style={{ backgroundColor: 'oklch(0.16 0 0)', border: `1px solid ${PITCH_BORDER}`, color: 'oklch(0.92 0 0)' }}
        >
          <span style={{ color: PITCH_ACCENT, fontWeight: 700 }}>{focus.team}</span>
          <span>{`: ${focus.total} yds, ${focus.avg}/g — `}</span>
          <span style={{ color: PITCH_GREEN }}>{`#${focus.rank ?? '—'} of ${payload.teams ?? results.length} by total`}</span>
          <span>{', '}</span>
          <span style={{ color: PITCH_GREEN }}>{`#${focus.rank_avg ?? rankAvgByTeam.get(focus.team) ?? '—'} by avg`}</span>
        </div>
      )}
      <div className="space-y-0">
        {results.map((r, i) => {
          const rank = r.rank ?? i + 1
          const rankAvg = r.rank_avg ?? rankAvgByTeam.get(r.team)
          const isFocusRow = focus?.team === r.team
          return (
            <div
              key={r.team}
              className="flex items-center justify-between py-1.5 border-b"
              style={{ borderColor: PITCH_BORDER, backgroundColor: isFocusRow ? 'oklch(0.18 0 0)' : 'transparent' }}
            >
              <span className="font-mono text-[13px]" style={{ color: isFocusRow ? PITCH_ACCENT : 'oklch(0.92 0 0)' }}>
                <span style={{ color: PITCH_LABEL }}>{`#${rank} `}</span>
                {r.team}
              </span>
              <span className="font-mono text-[12px] flex items-center gap-3">
                <span style={{ color: isAgainst ? 'oklch(0.70 0.15 25)' : PITCH_GREEN }}>{`${r.total} tot`}</span>
                <span style={{ color: 'oklch(0.92 0 0)' }}>{`${r.avg}/g`}</span>
                {rankAvg && <span style={{ color: PITCH_LABEL }}>{`#${rankAvg} avg`}</span>}
                <span style={{ color: PITCH_LABEL }}>{`${r.games}gp`}</span>
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// nba_player_vs_every_team_leaderboard — one player, one row per opponent
// faced, ranked by avg points against them (confirmed live: results arrive
// pre-sorted desc by avg_pts). Same visual shape as NflTeamYardsView just
// above (rank/team/numbers), new component rather than reusing that one
// since the row fields and the "what rank means" are different enough
// (total_pts/avg_pts/high here, no focus-team highlight concept).
function NbaVsEveryTeamView({ payload }: { payload: NbaVsEveryTeamPayload }) {
  const results = payload.results ?? []
  return (
    <div className="space-y-3">
      <div className="font-mono text-[13px]" style={{ color: 'oklch(0.90 0.18 195)' }}>
        <span>{normalizeDisplayPlayer(payload.player)}</span>
        <span style={{ color: 'oklch(0.92 0 0)' }}>{' vs every team'}</span>
        {payload.window && <span style={{ color: 'oklch(0.92 0 0)' }}>{` · ${payload.window}`}</span>}
      </div>
      <div className="space-y-0">
        {results.map((r, i) => (
          <div
            key={r.team}
            className="flex items-center justify-between py-1.5 border-b"
            style={{ borderColor: PITCH_BORDER }}
          >
            <span className="font-mono text-[13px]" style={{ color: 'oklch(0.92 0 0)' }}>
              <span style={{ color: PITCH_LABEL }}>{`#${i + 1} `}</span>
              {`vs ${r.team}`}
            </span>
            <span className="font-mono text-[12px] flex items-center gap-3">
              <span style={{ color: PITCH_GREEN }}>{`${r.avg_pts}/g`}</span>
              <span style={{ color: 'oklch(0.92 0 0)' }}>{`${r.total_pts} tot`}</span>
              <span style={{ color: PITCH_LABEL }}>{`${r.high} high`}</span>
              <span style={{ color: PITCH_LABEL }}>{`${r.games}gp`}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// nhl-vs-goalie-pairing — single row, no array to map over (see the
// extractor's comment for why that's a distinct render gap from
// NbaVsEveryTeamView's). "this season" in the label, deliberately, not
// "career" — the underlying dataset is season-to-date only as of 2026-10-16.
function NhlVsGoaliePairingView({ payload }: { payload: NhlVsGoaliePairingPayload }) {
  const r = payload.row
  return (
    <div className="space-y-3">
      <div className="font-mono text-[13px]" style={{ color: 'oklch(0.90 0.18 195)' }}>
        <span>{normalizeDisplayPlayer(r.skater)}</span>
        <span style={{ color: 'oklch(0.92 0 0)' }}>{' vs '}</span>
        <span>{normalizeDisplayPlayer(r.goalie)}</span>
        <span style={{ color: 'oklch(0.92 0 0)' }}>{` (${r.team}) · this season`}</span>
      </div>
      <div className="rounded p-3" style={{ backgroundColor: 'oklch(0.18 0 0)', border: `1px solid ${PITCH_BORDER}` }}>
        <div className="grid grid-cols-4 gap-2">
          <StatBox label="GP" value={r.GP} />
          <StatBox label="G" value={r.G} />
          <StatBox label="A" value={r.A} />
          <StatBox label="PTS" value={r.PTS} />
          <StatBox label="SOG" value={r.SOG} />
          <StatBox label="PPG" value={r.PPG} />
          <StatBox label="GWG" value={r.GWG} />
        </div>
      </div>
    </div>
  )
}

// nfl-team-overview (`nfl team <code> -ov`) — this team's own points for/
// against, power-rankings standing (null for a window with no single-season
// rank, e.g. -career), per-category league ranks, and "notable" opponent
// performances against them (same pct/count/games shape team.metrics'
// `allows` uses, plus the single best qualifying opponent via `top`).
function NflTeamOverviewView({ payload }: { payload: NflTeamOverviewPayload }) {
  const rankEntries = Object.entries(payload.ranks ?? {})
  const notableEntries = Object.entries(payload.notable ?? {})
  return (
    <div className="space-y-4">
      <div className="font-mono text-[13px]" style={{ color: 'oklch(0.90 0.18 195)' }}>
        <span>{payload.team}</span>
        <span style={{ color: 'oklch(0.92 0 0)' }}>{` · ${payload.window.label} · ${payload.games}gm`}</span>
      </div>

      <div className="rounded p-3 flex items-center gap-5" style={{ backgroundColor: 'oklch(0.18 0 0)', border: `1px solid ${PITCH_BORDER}` }}>
        <StatBox label="points for" value={payload.points.for} />
        <StatBox label="points against" value={payload.points.against} />
        {payload.record ? (
          <>
            <div className="font-mono text-[13px]" style={{ color: 'oklch(0.92 0 0)' }}>{payload.record.record}</div>
            <div className="font-mono text-[12px]" style={{ color: PITCH_GREEN }}>
              {`power #${payload.record.power_rank} of ${payload.record.of}`}
            </div>
          </>
        ) : (
          <div className="font-mono text-[11px] italic" style={{ color: 'oklch(0.70 0 0)' }}>no single-season power rank for this window</div>
        )}
      </div>

      {rankEntries.length > 0 && (
        <div className="space-y-0">
          {rankEntries.map(([key, r]) => (
            <div key={key} className="flex items-center justify-between py-1.5 border-b" style={{ borderColor: PITCH_BORDER }}>
              <span className="font-mono text-[12px]" style={{ color: 'oklch(0.92 0 0)' }}>{r.label}</span>
              <span className="font-mono text-[12px] flex items-center gap-3">
                <span style={{ color: PITCH_GREEN }}>{r.value}</span>
                <span style={{ color: PITCH_LABEL }}>{`#${r.rank} of ${r.of}`}</span>
              </span>
            </div>
          ))}
        </div>
      )}

      {notableEntries.length > 0 && (
        <div>
          <div className="font-mono text-[9px] uppercase tracking-widest mb-1.5" style={{ color: 'oklch(0.92 0 0)' }}>
            notable opponent performances allowed
          </div>
          <div className="flex flex-wrap gap-2">
            {notableEntries.map(([key, n]) => (
              <div key={key} className="rounded px-2.5 py-1.5" style={{ backgroundColor: 'oklch(0.18 0 0)', border: `1px solid ${PITCH_BORDER}` }}>
                <div className="font-mono text-[11px]" style={{ color: 'oklch(0.92 0 0)' }}>{n.label}</div>
                <div className="font-mono text-[13px] font-bold" style={{ color: PITCH_GREEN }}>
                  {n.pct}% <span className="font-normal text-[10px]" style={{ color: PITCH_LABEL }}>({n.count}/{n.games})</span>
                </div>
                {n.top && (
                  <div className="font-mono text-[10px] mt-0.5" style={{ color: PITCH_LABEL }}>
                    {`${normalizeDisplayPlayer(n.top.name)} · ${n.top.value} · ${n.top.date}`}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {payload.notes.length > 0 && (
        <div className="space-y-1">
          {payload.notes.map((note, i) => (
            <div key={i} className="font-mono text-[10px] italic" style={{ color: 'oklch(0.70 0 0)' }}>{note}</div>
          ))}
        </div>
      )}
    </div>
  )
}

// <league>-power-rankings (`<league> team -rankings {YYYY}`) — one shared
// view across all 4 sports since the shape's uniform (confirmed by backend):
// rank/team/record/power_score plus a loose bag of per-sport raw category
// fields the `_z_*`-prefixed keys feed into. Only the handful typed on
// PowerRankingsRow render here (point_margin/pts_for/pts_allowed) rather
// than every possible per-sport field — enough to be useful without trying
// to build a different column set per sport for a syntax-query result.
function PowerRankingsView({ payload }: { payload: PowerRankingsPayload }) {
  const results = [...(payload.results ?? [])].sort((a, b) => a.rank - b.rank)
  return (
    <div className="space-y-3">
      <div className="font-mono text-[13px]" style={{ color: 'oklch(0.90 0.18 195)' }}>
        <span>{payload.engine.replace(/[-_]/g, ' ')}</span>
        <span style={{ color: 'oklch(0.92 0 0)' }}>{` · ${payload.query.season}`}</span>
      </div>
      <div className="space-y-0">
        {results.map((r) => (
          <div key={r.team} className="flex items-center justify-between py-1.5 border-b" style={{ borderColor: PITCH_BORDER }}>
            <span className="font-mono text-[12px]" style={{ color: 'oklch(0.92 0 0)' }}>
              <span style={{ color: PITCH_LABEL }}>{`#${r.rank} `}</span>
              {r.team}
              <span style={{ color: PITCH_LABEL }}>{`  ${r.wins}-${r.losses}${r.ties ? `-${r.ties}` : ''}`}</span>
            </span>
            <span className="font-mono text-[12px] flex items-center gap-3">
              {typeof r.point_margin === 'number' && (
                <span style={{ color: r.point_margin >= 0 ? PITCH_GREEN : 'oklch(0.75 0.15 30)' }}>
                  {r.point_margin >= 0 ? `+${r.point_margin}` : r.point_margin}
                </span>
              )}
              <span style={{ color: PITCH_GREEN }}>{`${r.power_score} pwr`}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// nfl_team_pts_leaderboard (`nfl team -pts -leaderboard`) — results arrive
// pre-sorted descending by `total` already, rank is just position in the
// array. `query.stat` names the direction ("pts_for"/"pts_against", per
// -allows' own for/against convention elsewhere) — titleized rather than
// hardcoding a 2-way label, so a stat this engine adds later doesn't need a
// frontend change to read sensibly.
function NflTeamPtsLeaderboardView({ payload }: { payload: NflTeamPtsLeaderboardPayload }) {
  const results = payload.results ?? []
  const statLabel = payload.query.stat.replace(/_/g, ' ')
  return (
    <div className="space-y-3">
      <div className="font-mono text-[13px]" style={{ color: 'oklch(0.90 0.18 195)' }}>
        <span>{statLabel}</span>
        <span style={{ color: 'oklch(0.92 0 0)' }}>{` · ${payload.query.window_label}`}</span>
      </div>
      <div className="space-y-0">
        {results.map((r, i) => (
          <div key={r.team} className="flex items-center justify-between py-1.5 border-b" style={{ borderColor: PITCH_BORDER }}>
            <span className="font-mono text-[12px]" style={{ color: 'oklch(0.92 0 0)' }}>
              <span style={{ color: PITCH_LABEL }}>{`#${i + 1} `}</span>
              {r.team}
            </span>
            <span className="font-mono text-[12px] flex items-center gap-3">
              <span style={{ color: PITCH_GREEN }}>{`${r.avg}/g`}</span>
              <span style={{ color: 'oklch(0.92 0 0)' }}>{`${r.total} tot`}</span>
              <span style={{ color: PITCH_LABEL }}>{`${r.games}gp`}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// <league>_team_h2h (`<league> team <A> vs <B>`) — full series history,
// record + expandable per-meeting box-score detail. One shared view across
// all 4 sports since the envelope shape is identical (backend's own
// design); `a_stats`/`b_stats` are a different field set per sport, walked
// generically via Object.entries rather than 4 separate per-sport layouts.
function TeamH2hView({ payload }: { payload: TeamH2hPayload }) {
  const { isExpanded, toggle } = useExpandableRows()
  const { team_a, team_b, window_label } = payload.query
  const r = payload.record
  const results = payload.results ?? []

  return (
    <div className="space-y-3">
      <div className="font-mono text-[13px]" style={{ color: 'oklch(0.90 0.18 195)' }}>
        <span>{team_a}</span>
        <span style={{ color: 'oklch(0.92 0 0)' }}>{' vs '}</span>
        <span>{team_b}</span>
        <span style={{ color: 'oklch(0.92 0 0)' }}>{` · ${window_label}`}</span>
      </div>

      <div className="font-mono text-[12px]" style={{ color: 'oklch(0.92 0 0)' }}>
        <span style={{ color: PITCH_GREEN }}>{`${r.wins}-${r.losses}`}</span>
        {typeof r.otl === 'number' && <span>{`-${r.otl} OTL`}</span>}
        {typeof r.ties === 'number' && r.ties > 0 && <span>{`-${r.ties} T`}</span>}
        <span style={{ color: PITCH_LABEL }}>{` (${team_a}'s record)`}</span>
      </div>

      <div className="space-y-0">
        {results.map((g, i) => {
          const statEntries = [
            ...Object.entries(g.a_stats ?? {}).map(([k, v]) => [`${team_a} ${k}`, v] as const),
            ...Object.entries(g.b_stats ?? {}).map(([k, v]) => [`${team_b} ${k}`, v] as const),
          ]
          const outcomeColor = g.outcome === 'W' ? PITCH_GREEN : g.outcome === 'L' ? 'oklch(0.75 0.15 30)' : PITCH_LABEL
          return (
            <div key={`${g.date_iso}-${i}`} className="border-b" style={{ borderColor: PITCH_BORDER }}>
              <button
                type="button"
                onClick={() => toggle(i)}
                className="w-full flex items-center justify-between py-1.5 text-left hover:opacity-80 transition-opacity"
              >
                <span className="font-mono text-[12px]" style={{ color: 'oklch(0.92 0 0)' }}>
                  <span style={{ color: outcomeColor }}>{`${g.outcome} `}</span>
                  {g.date_iso}
                  {g.season_type && g.season_type !== 'regular' && (
                    <span style={{ color: PITCH_LABEL }}>{` · ${g.season_type}`}</span>
                  )}
                </span>
                <span className="font-mono text-[12px]" style={{ color: 'oklch(0.92 0 0)' }}>
                  {`${g.pts_for}-${g.pts_allowed}`}
                </span>
              </button>
              {isExpanded(i) && statEntries.length > 0 && (
                <div className="pb-2 flex flex-wrap gap-x-4 gap-y-1">
                  {statEntries.map(([label, value]) => (
                    <span key={label} className="font-mono text-[11px]" style={{ color: PITCH_LABEL }}>
                      {label}: <span style={{ color: 'oklch(0.92 0 0)' }}>{value}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// nfl-quarter-h2h / nfl-quarter-week — single player, quarter/half-scoped,
// vs one opponent or one week#. totals keys are scope-specific (q1_pass_td,
// 1h_pass_yds, ...) so this walks them generically rather than a fixed
// field-label map the way H2hView's classic branch does.
function NflQuarterMatchupView({ payload }: { payload: NflQuarterMatchupPayload }) {
  const q = payload.query
  const totals = payload.totals ?? {}
  const games = payload.games ?? []
  const isWeekQuery = q.week != null
  const scopeLabel = q.scope ? q.scope.toUpperCase() : ''

  return (
    <div className="space-y-4">
      <div className="font-mono text-[13px]" style={{ color: 'oklch(0.90 0.18 195)' }}>
        <span>{normalizeDisplayPlayer(q.player || 'player')}</span>
        {q.player_team && <span style={{ color: 'oklch(0.70 0.10 195)' }}>{` · ${q.player_team}`}</span>}
        {isWeekQuery ? (
          <span style={{ color: 'oklch(0.92 0 0)' }}>{` · week ${q.week}${q.week_end && q.week_end !== q.week ? `-${q.week_end}` : ''}`}</span>
        ) : (
          <>
            <span style={{ color: 'oklch(0.92 0 0)' }}> vs </span>
            <span style={{ color: 'oklch(0.70 0.10 195)' }}>{q.opponent_code || '—'}</span>
          </>
        )}
        <span style={{ color: 'oklch(0.92 0 0)' }}>
          {` · ${scopeLabel}${q.category ? ` ${q.category}` : ''}${q.window_label ? ` · ${q.window_label}` : ''}`}
        </span>
      </div>

      <div className="rounded p-3" style={{ backgroundColor: 'oklch(0.18 0 0)', border: `1px solid ${PITCH_BORDER}` }}>
        <div className="grid grid-cols-4 gap-2">
          {Object.entries(totals).map(([k, v]) => (
            <StatBox key={k} label={k.replace(/_/g, ' ')} value={v} />
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        {games.map((g, i) => (
          <div key={`${g.date_iso}-${i}`} className="font-mono text-[12px]" style={{ color: 'oklch(0.92 0 0)' }}>
            <span style={{ color: 'oklch(0.92 0 0)' }}>{extractDateToken(g.date_iso) ?? g.date_iso}</span>
            {g.opponent && (
              <>
                <span style={{ color: 'oklch(0.92 0 0)' }}>{'  '}</span>
                <span style={{ color: 'oklch(0.75 0.08 220)' }}>{g.opponent}</span>
              </>
            )}
            {typeof g.value === 'number' && (
              <>
                <span style={{ color: 'oklch(0.92 0 0)' }}>{' · '}</span>
                <span style={{ color: PITCH_GREEN }}>{`${g.value} ${scopeLabel}`}</span>
              </>
            )}
            {typeof g.h1_value === 'number' && (
              <span style={{ color: 'oklch(0.92 0 0)' }}>{` · ${g.h1_value} 1H`}</span>
            )}
            {typeof g.td === 'number' && g.td > 0 && (
              <span style={{ color: PITCH_GREEN }}>{` · ${g.td} td`}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

// nfl_quarter_compute / nfl_quarter_trend / nfl_quarter_team_allowed —
// league-wide quarter/half-scoped lists, grouped into one view since they
// only differ in which fields each result row carries.
function NflQuarterLeagueView({ payload }: { payload: NflQuarterLeaguePayload }) {
  const { isExpanded, toggle } = useExpandableRows()
  const q = payload.query
  const scopeLabel = q.scope ? q.scope.toUpperCase() : ''
  const header = (
    <div className="font-mono text-[13px] mb-3" style={{ color: 'oklch(0.90 0.18 195)' }}>
      <span>{`${scopeLabel}${q.category ? ` ${q.category}` : ''}`}</span>
      <span style={{ color: 'oklch(0.92 0 0)' }}>{q.window_label ? ` · ${q.window_label}` : ''}</span>
    </div>
  )

  if (payload.engine === 'nfl_quarter_team_allowed') {
    const results = payload.results as NflQuarterTeamAllowedRow[]
    return (
      <div className="space-y-0">
        {header}
        {results.map((r, i) => (
          <div key={r.team} className="flex items-center justify-between py-1.5 border-b" style={{ borderColor: PITCH_BORDER }}>
            <span className="font-mono text-[13px]" style={{ color: PITCH_ACCENT }}>
              <span style={{ color: 'oklch(0.92 0 0)' }}>{`#${i + 1} `}</span>
              {r.team}
            </span>
            <span className="font-mono text-[12px]" style={{ color: 'oklch(0.85 0 0)' }}>
              {`${r.avg} avg · ${r.total} tot · ${r.games}gp`}
            </span>
          </div>
        ))}
      </div>
    )
  }

  if (payload.engine === 'nfl_quarter_compute') {
    const results = payload.results as NflQuarterComputeRow[]
    return (
      <div className="space-y-0">
        {header}
        {results.map((r, i) => (
          <ResultRow
            key={i}
            label={<><span>{normalizeDisplayPlayer(r.player)}</span><span style={{ color: 'oklch(0.92 0 0)' }}>{` ${r.team}`}</span></>}
            badgeHeader={`${r.games}gp`}
            badgeValue={String(r.total)}
            accent={PITCH_GREEN}
          />
        ))}
      </div>
    )
  }

  const results = payload.results as NflQuarterTrendRow[]
  return (
    <div className="space-y-0">
      {header}
      {results.map((r, i) => {
        const metLabel = formatMet(r.met_count, r.window)
        const latest = newestMatch(r.matches)
        const latestValue = latest ? `${latest.value ?? '—'} ${extractDateToken(latest.date_iso) ?? latest.date_iso}` : null
        return (
          <ResultRow
            key={i}
            label={<><span>{normalizeDisplayPlayer(r.player)}</span><span style={{ color: 'oklch(0.92 0 0)' }}>{` ${r.team}`}</span></>}
            badgeHeader={latestValue ? `${metLabel} · latest` : null}
            badgeValue={latestValue ?? metLabel}
            accent={PITCH_GREEN}
            expanded={isExpanded(i)}
            onToggle={() => toggle(i)}
          >
            {r.matches.map((m, j) => (
              <div key={m.game_id ?? j} className="font-mono text-[12px]" style={{ color: 'oklch(0.92 0 0)' }}>
                <span style={{ color: 'oklch(0.92 0 0)' }}>{extractDateToken(m.date_iso) ?? m.date_iso}</span>
                {m.opponent && (
                  <>
                    <span style={{ color: 'oklch(0.92 0 0)' }}>{' vs '}</span>
                    <span style={{ color: 'oklch(0.75 0.08 220)' }}>{m.opponent}</span>
                  </>
                )}
                {typeof m.value === 'number' && (
                  <>
                    <span style={{ color: 'oklch(0.92 0 0)' }}>{' · '}</span>
                    <span style={{ color: PITCH_GREEN }}>{m.value}</span>
                  </>
                )}
              </div>
            ))}
          </ResultRow>
        )
      })}
    </div>
  )
}

// mlb-h2h-date / nfl-h2h-date — one specific calendar date, not a window.
// NFL's carries an extra `pbp` sub-object (explosive bands + half splits)
// the MLB shape doesn't — shown only when present.
function DateBoxScoreView({ payload }: { payload: DateBoxScorePayload }) {
  const q = payload.query
  const totals = payload.totals ?? {}
  const pbp = payload.pbp
  const games = payload.games ?? []

  return (
    <div className="space-y-4">
      <div className="font-mono text-[13px]" style={{ color: 'oklch(0.90 0.18 195)' }}>
        <span>{normalizeDisplayPlayer(q.player_display || q.player_query || 'player')}</span>
        {q.player_team && <span style={{ color: 'oklch(0.70 0.10 195)' }}>{` · ${q.player_team}`}</span>}
        <span style={{ color: 'oklch(0.92 0 0)' }}> vs </span>
        <span style={{ color: 'oklch(0.70 0.10 195)' }}>{q.opponent_code || '—'}</span>
        <span style={{ color: 'oklch(0.92 0 0)' }}>{q.window_label ? ` · ${q.window_label}` : ''}</span>
      </div>

      <div className="rounded p-3" style={{ backgroundColor: 'oklch(0.18 0 0)', border: `1px solid ${PITCH_BORDER}` }}>
        <div className="grid grid-cols-4 gap-2">
          {Object.entries(totals)
            .filter(([k]) => k !== 'games')
            .map(([k, v]) => (
              <StatBox key={k} label={k.replace(/_/g, ' ')} value={v} />
            ))}
        </div>
      </div>

      {pbp && (
        <div className="rounded p-3" style={{ backgroundColor: 'oklch(0.13 0 0)', border: `1px solid ${PITCH_BORDER}` }}>
          <div className="font-mono text-[10px] uppercase tracking-widest mb-2" style={{ color: PITCH_LABEL }}>
            {`explosive ${pbp.category ?? ''} plays${typeof pbp.explosive_total === 'number' ? ` · ${pbp.explosive_total} total` : ''}`}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {Object.entries(pbp.explosive_bands ?? {}).map(([band, count]) => (
              <StatBox key={band} label={band} value={count} />
            ))}
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        {games.map((g, i) => (
          <div key={i} className="font-mono text-[12px]" style={{ color: 'oklch(0.92 0 0)' }}>
            {typeof g.result === 'string' && <span style={{ color: 'oklch(0.85 0 0)' }}>{`${g.result} · `}</span>}
            {Object.entries(g)
              .filter(([k]) => !['date', 'date_iso', 'venue', 'opponent', 'result'].includes(k) && typeof g[k] === 'number')
              .map(([k, v]) => `${v} ${k.replace(/_/g, ' ')}`)
              .join(', ')}
          </div>
        ))}
      </div>
    </div>
  )
}

// nfl-week-team — team-scoped (not player), every occurrence of one week#
// across career or a window, with the team's W/L + pts for/against record.
function NflWeekTeamView({ payload }: { payload: NflWeekTeamPayload }) {
  const q = payload.query
  const t = payload.totals
  const games = payload.games ?? []

  return (
    <div className="space-y-4">
      <div className="font-mono text-[13px]" style={{ color: 'oklch(0.90 0.18 195)' }}>
        <span style={{ color: 'oklch(0.70 0.10 195)' }}>{q.team || 'TEAM'}</span>
        <span style={{ color: 'oklch(0.92 0 0)' }}>
          {` · week ${q.week}${q.week_end && q.week_end !== q.week ? `-${q.week_end}` : ''}${q.window_label ? ` · ${q.window_label}` : ''}`}
        </span>
      </div>

      <div className="rounded p-3" style={{ backgroundColor: 'oklch(0.18 0 0)', border: `1px solid ${PITCH_BORDER}` }}>
        <div className="grid grid-cols-4 gap-2">
          <StatBox label="record" value={`${t.wins}-${t.losses}${t.ties ? `-${t.ties}` : ''}`} accent={PITCH_GREEN} />
          <StatBox label="games" value={t.games} />
          <StatBox label="pts for" value={t.pts_for} />
          <StatBox label="pts allowed" value={t.pts_allowed} />
        </div>
      </div>

      <div className="space-y-1.5">
        {games.map((g, i) => (
          <div key={i} className="font-mono text-[12px]" style={{ color: 'oklch(0.92 0 0)' }}>
            <span style={{ color: 'oklch(0.92 0 0)' }}>{extractDateToken(g.date_iso) ?? g.date_iso}</span>
            {g.season && <span style={{ color: 'oklch(0.92 0 0)' }}>{` (${g.season})`}</span>}
            {g.opponent && (
              <>
                <span style={{ color: 'oklch(0.92 0 0)' }}>{'  '}</span>
                <span style={{ color: 'oklch(0.75 0.08 220)' }}>{`${g.venue === 'away' ? '@' : 'vs'} ${g.opponent}`}</span>
              </>
            )}
            <span style={{ color: 'oklch(0.92 0 0)' }}>{' · '}</span>
            <span style={{ color: g.outcome === 'W' ? 'oklch(0.78 0.18 145)' : g.outcome === 'L' ? 'oklch(0.70 0.15 25)' : 'oklch(0.85 0 0)' }}>
              {`${g.outcome ?? ''} ${g.pts_for}-${g.pts_allowed}`}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function MlbTeamOverviewView({ payload }: { payload: MlbTeamOverviewPayload }) {
  const team = payload.team || 'TEAM'
  const season = payload.season
  const processed = payload.games_processed ?? 0
  const completeness = typeof payload.completeness_pct === 'number' ? payload.completeness_pct : null
  const down3 = payload['3down'] ?? 0
  const down6 = payload['6down'] ?? 0
  const down9 = payload['9down'] ?? 0
  const avgFirstBR = payload.avg_first_baserunner_inning
  const kTotal = payload.team_k_total ?? 0
  const bbTotal = payload.team_bb_total ?? 0
  const outTypes = payload.out_type_pct ?? {}
  const hitsPerInning = payload.hits_per_inning_avg ?? {}

  // Sort out types by pct desc, drop zero rows
  const outTypeRows = Object.entries(outTypes)
    .filter(([, v]) => typeof v === 'number' && v > 0)
    .sort((a, b) => (b[1] as number) - (a[1] as number))
  const outTypeTotal = outTypeRows.reduce((s, [, v]) => s + (v as number), 0) || 1

  const inningEntries = Object.entries(hitsPerInning)
    .map(([k, v]) => [Number(k), v as number] as const)
    .filter(([n]) => Number.isFinite(n))
    .sort((a, b) => a[0] - b[0])
  const maxInningHits = inningEntries.reduce((m, [, v]) => Math.max(m, v), 0)

  return (
    <div className="space-y-4">
      <div className="font-mono text-[13px]" style={{ color: PITCH_ACCENT }}>
        <span>{team}</span>
        <span style={{ color: PITCH_LABEL }}>{` · team overview${season ? ` · ${season} season` : ''} · ${processed} game${processed === 1 ? '' : 's'}`}</span>
      </div>

      {/* Headline totals */}
      <div className="rounded p-3" style={{ backgroundColor: 'oklch(0.18 0 0)', border: `1px solid ${PITCH_BORDER}` }}>
        <div className="grid grid-cols-4 gap-2">
          <StatBox label="K" value={kTotal} accent={PITCH_GREEN} />
          <StatBox label="BB" value={bbTotal} />
          <StatBox label="1-2-3" value={down3} accent={PITCH_ACCENT} />
          <StatBox label="6 UP" value={down6} accent={PITCH_ACCENT} />
          <StatBox label="9 UP" value={down9} accent={PITCH_ACCENT} />
          <StatBox label="1st BR inn" value={typeof avgFirstBR === 'number' ? avgFirstBR.toFixed(2) : '—'} />
          <StatBox label="games" value={processed} />
          <StatBox label="data %" value={completeness !== null ? `${completeness.toFixed(1)}%` : '—'} />
        </div>
      </div>

      {/* Out type mix + Hits per inning */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {outTypeRows.length > 0 && (
          <div className="rounded p-3" style={{ backgroundColor: 'oklch(0.13 0 0)', border: `1px solid ${PITCH_BORDER}` }}>
            <div className="font-mono text-[10px] uppercase tracking-widest mb-2" style={{ color: PITCH_LABEL }}>
              out types
            </div>
            <div className="space-y-1">
              {outTypeRows.map(([k, pct]) => {
                const widthPct = Math.min(100, ((pct as number) / outTypeTotal) * 100)
                return (
                  <div key={k} className="flex items-center gap-2 font-mono text-[11px]">
                    <span className="w-[80px] shrink-0" style={{ color: PITCH_VALUE }}>{k}</span>
                    <span className="w-[48px] text-right tabular-nums" style={{ color: PITCH_LABEL }}>{(pct as number).toFixed(2)}%</span>
                    <div className="flex-1 h-[6px] rounded-sm overflow-hidden" style={{ backgroundColor: 'oklch(0.18 0 0)' }}>
                      <div className="h-full rounded-sm" style={{ width: `${widthPct}%`, backgroundColor: PITCH_ACCENT }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
        {inningEntries.length > 0 && (
          <div className="rounded p-3" style={{ backgroundColor: 'oklch(0.13 0 0)', border: `1px solid ${PITCH_BORDER}` }}>
            <div className="font-mono text-[10px] uppercase tracking-widest mb-2" style={{ color: PITCH_LABEL }}>
              avg hits / inning
            </div>
            <div className="space-y-1">
              {inningEntries.map(([n, v]) => {
                const widthPct = maxInningHits > 0 ? (v / maxInningHits) * 100 : 0
                return (
                  <div key={n} className="flex items-center gap-2 font-mono text-[11px]">
                    <span className="w-[24px] shrink-0 text-right tabular-nums" style={{ color: PITCH_LABEL }}>{n}</span>
                    <span className="w-[44px] text-right tabular-nums" style={{ color: PITCH_VALUE }}>{v.toFixed(2)}</span>
                    <div className="flex-1 h-[6px] rounded-sm overflow-hidden" style={{ backgroundColor: 'oklch(0.18 0 0)' }}>
                      <div className="h-full rounded-sm" style={{ width: `${widthPct}%`, backgroundColor: PITCH_GREEN }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ---------- Grade helpers ----------

function gradeColor(grade: string): string {
  switch (grade) {
    case 'A++': return 'oklch(0.78 0.18 145)'
    case 'A+':  return 'oklch(0.82 0.16 155)'
    case 'A':   return 'oklch(0.85 0.16 165)'
    case 'B':   return 'oklch(0.85 0.20 100)'
    case 'C':   return 'oklch(0.80 0.20 60)'
    case 'D':   return 'oklch(0.72 0.18 35)'
    default:    return 'oklch(0.60 0.15 20)'
  }
}

function GradeBadge({ grade }: { grade: string }) {
  return (
    <span
      className="font-mono font-bold text-[11px] px-1.5 py-0.5 rounded"
      style={{
        backgroundColor: 'oklch(0.16 0 0)',
        color: gradeColor(grade),
        border: `1px solid ${gradeColor(grade)}`,
        letterSpacing: '0.04em',
      }}
    >
      {grade}
    </span>
  )
}

// ---------- MLB Report Leaderboard View ----------

function MlbReportLeaderboardView({ payload }: { payload: MlbReportLeaderboardPayload }) {
  const rows = payload.rows ?? []
  const q = payload.query ?? {}
  const windowLabel = q.is_season ? 'season' : `last ${q.window}`
  const generatedDate = payload.generated_at ? formatLeaderboardDate(payload.generated_at) : ''

  return (
    <div className="space-y-3">
      <div className="font-mono text-[13px]" style={{ color: PITCH_ACCENT }}>
        <span>MLB Batter Report</span>
        <span style={{ color: PITCH_LABEL }}>{` · ${windowLabel} · top ${rows.length}`}</span>
        {generatedDate && (
          <span style={{ color: 'oklch(0.92 0 0)' }}>{` · ${generatedDate}`}</span>
        )}
      </div>

      {/* Header row */}
      <div
        className="grid font-mono text-[10px] uppercase tracking-widest px-2 py-1"
        style={{
          gridTemplateColumns: '24px 1fr 36px 44px 52px',
          gap: '8px',
          color: PITCH_LABEL,
          borderBottom: `1px solid ${PITCH_BORDER}`,
        }}
      >
        <span>#</span>
        <span>player</span>
        <span>tm</span>
        <span>grade</span>
        <span className="text-right">score</span>
      </div>

      {/* Rows */}
      {rows.map((row, idx) => {
        const rank = String(idx + 1).padStart(2, '0')
        return (
          <div
            key={`${row.player_key}-${idx}`}
            className="grid font-mono text-[12px] px-2 py-1.5 items-center"
            style={{
              gridTemplateColumns: '24px 1fr 36px 44px 52px',
              gap: '8px',
              borderBottom: idx < rows.length - 1 ? '1px solid oklch(0.18 0 0)' : 'none',
            }}
          >
            <span style={{ color: PITCH_LABEL }}>{rank}</span>
            <span className="truncate" style={{ color: PITCH_VALUE }}>{row.player}</span>
            <span style={{ color: 'oklch(0.70 0.10 195)' }}>{row.team}</span>
            <span><GradeBadge grade={row.grade} /></span>
            <span
              className="text-right tabular-nums"
              style={{ color: 'oklch(0.78 0.18 145)', fontWeight: 600 }}
            >
              {Math.round(row.score * 1.5)}
            </span>
          </div>
        )
      })}
    </div>
  )
}

// ---------- MLB Player Report View ----------

function MlbPlayerReportView({ payload }: { payload: MlbPlayerReportPayload }) {
  const report = payload.report
  if (!report) {
    return (
      <div className="font-mono text-[13px]" style={{ color: PITCH_LABEL }}>
        No report data available
      </div>
    )
  }

  const windowLabel = report.is_season ? 'season' : `last ${report.window}`
  const dateRange =
    report.first_game && report.last_game
      ? `${report.first_game} — ${report.last_game}`
      : ''
  const t = report.totals ?? {}
  const breakdown = report.breakdown ?? []

  const absStats = [
    { label: 'PA', value: t.PA ?? 0 },
    { label: 'AB', value: t.AB ?? 0 },
    { label: 'H', value: t.H ?? 0 },
    { label: 'TB', value: t.TB ?? 0 },
    { label: 'BB', value: t.BB ?? 0 },
    { label: 'HBP', value: t.HBP ?? 0 },
    { label: 'SO', value: t.SO ?? 0 },
  ]

  const gameStats = [
    { label: 'G/Hit', value: t.games_with_hit ?? 0 },
    { label: 'G/RBI', value: t.games_with_rbi ?? 0 },
    { label: 'G/Run', value: t.games_with_run ?? 0 },
    { label: 'G/HR', value: t.games_with_hr ?? 0 },
    { label: 'G/SB', value: t.games_with_sb ?? 0 },
    { label: 'G/2TB', value: t.games_with_2tb ?? 0 },
    { label: 'G/3K', value: t.games_with_3k ?? 0 },
  ]

  const totalPoints = breakdown.reduce((sum, b) => sum + b.points, 0)

  const formatRate = (b: MlbPlayerReportBreakdown): string => {
    // For percentage-style rates, show as %
    const lbl = b.label.toLowerCase()
    if (lbl.includes('%') || lbl.includes('pct')) {
      return `${(b.rate * 100).toFixed(1)}%`
    }
    return b.rate.toFixed(4).replace(/\.?0+$/, '') || '0'
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-2">
        <div className="font-mono text-[13px]" style={{ color: PITCH_ACCENT }}>
          {payload.team ? (
            <>
              <span style={{ color: 'oklch(0.70 0.10 195)' }}>{payload.team}</span>
              <span style={{ color: PITCH_LABEL }}>{' — '}</span>
            </>
          ) : null}
          <span>{payload.player}</span>
          <span style={{ color: PITCH_LABEL }}>{` · ${windowLabel}`}</span>
          {dateRange && (
            <span style={{ color: 'oklch(0.92 0 0)' }}>{` · ${dateRange}`}</span>
          )}
        </div>
        <div className="flex items-center gap-2 font-mono shrink-0">
          <GradeBadge grade={report.grade} />
          <span style={{ color: 'oklch(0.78 0.18 145)', fontWeight: 700, fontSize: '15px' }}>
            {Math.round(report.score * 1.5)}
          </span>
          <span style={{ color: PITCH_LABEL, fontSize: '11px' }}>{`${report.games}g`}</span>
        </div>
      </div>

      {/* Counting stats */}
      <div
        className="rounded p-3"
        style={{ backgroundColor: 'oklch(0.18 0 0)', border: `1px solid ${PITCH_BORDER}` }}
      >
        <div className="grid grid-cols-7 gap-2 mb-3">
          {absStats.map((s) => (
            <div key={s.label} className="flex flex-col items-center">
              <span
                className="font-mono text-[9px] uppercase tracking-wider"
                style={{ color: PITCH_LABEL }}
              >
                {s.label}
              </span>
              <span className="font-mono text-[13px]" style={{ color: PITCH_VALUE }}>
                {s.value}
              </span>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-2">
          {gameStats.map((s) => (
            <div key={s.label} className="flex flex-col items-center">
              <span
                className="font-mono text-[9px] uppercase tracking-wider whitespace-nowrap"
                style={{ color: PITCH_LABEL }}
              >
                {s.label}
              </span>
              <span
                className="font-mono text-[13px]"
                style={{ color: s.value > 0 ? PITCH_ACCENT : PITCH_VALUE }}
              >
                {s.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Score breakdown */}
      <div
        className="rounded p-3"
        style={{ backgroundColor: 'oklch(0.13 0 0)', border: `1px solid ${PITCH_BORDER}` }}
      >
        <div
          className="font-mono text-[10px] uppercase tracking-widest mb-2"
          style={{ color: PITCH_LABEL }}
        >
          score breakdown
        </div>
        <div className="space-y-0.5">
          {/* Column headers */}
          <div
            className="grid font-mono text-[9px] uppercase tracking-widest pb-1 mb-1"
            style={{
              gridTemplateColumns: '1fr 64px 44px 48px',
              gap: '8px',
              color: 'oklch(0.92 0 0)',
              borderBottom: '1px solid oklch(0.20 0 0)',
            }}
          >
            <span>metric</span>
            <span className="text-right">rate</span>
            <span className="text-right">wt</span>
            <span className="text-right">pts</span>
          </div>
          {breakdown.map((b, i) => {
            const isNeg = b.weight < 0
            const pts = b.points * 1.5
            const ptsColor =
              Math.abs(pts) < 0.01
                ? PITCH_LABEL
                : pts > 0
                ? 'oklch(0.78 0.18 145)'
                : 'oklch(0.68 0.18 25)'
            return (
              <div
                key={i}
                className="grid font-mono text-[11px] py-0.5"
                style={{ gridTemplateColumns: '1fr 64px 44px 48px', gap: '8px' }}
              >
                <span style={{ color: PITCH_VALUE }}>{b.label}</span>
                <span
                  className="text-right tabular-nums"
                  style={{ color: PITCH_LABEL }}
                >
                  {formatRate(b)}
                </span>
                <span
                  className="text-right tabular-nums"
                  style={{ color: isNeg ? 'oklch(0.68 0.18 25)' : PITCH_LABEL }}
                >
                  {isNeg ? b.weight.toFixed(1) : `+${b.weight.toFixed(1)}`}
                </span>
                <span
                  className="text-right tabular-nums font-bold"
                  style={{ color: ptsColor }}
                >
                  {pts >= 0 ? `+${Math.round(pts * 100) / 100}` : `${Math.round(pts * 100) / 100}`}
                </span>
              </div>
            )
          })}
          {/* Total row */}
          <div
            className="grid font-mono text-[12px] pt-1.5 mt-1"
            style={{
              gridTemplateColumns: '1fr 64px 44px 48px',
              gap: '8px',
              borderTop: '1px solid oklch(0.24 0 0)',
            }}
          >
            <span style={{ color: PITCH_VALUE, fontWeight: 600 }}>total</span>
            <span />
            <span />
            <span
              className="text-right tabular-nums font-bold"
              style={{ color: 'oklch(0.78 0.18 145)', fontSize: '13px' }}
            >
              {Math.round(totalPoints * 1.5)}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

// Distinguishes "typing a player name" from "typing an nspe command" in the
// same free-text input, so the CLI can double as the player search without a
// separate input. Real nspe queries always open with a sport token and/or
// contain a hyphenated flag (`-yds300`) very early on — a bare word or two
// with no hyphen and no leading sport keyword is what a name search looks
// like instead. Checked before running `searchPlayers`, which is the actual
// arbiter of whether anything matches.
// Static neon glow on the {search} button — same cyan as its text, two
// layers (tight+bright, wide+soft) rather than an animated pulse, so it
// reads as "the button that matters" without being distracting.
const SEARCH_GLOW = '0 0 8px 1px oklch(0.90 0.18 195 / 0.55), 0 0 20px 4px oklch(0.90 0.18 195 / 0.25)'

// Same two-layer treatment as SEARCH_GLOW, in the mic's own "listening" red
// — put on the CLI search bar itself while voice dictation is live.
const MIC_LISTENING_GLOW = '0 0 8px 1px oklch(0.70 0.18 25 / 0.55), 0 0 20px 4px oklch(0.70 0.18 25 / 0.25)'

// Every command family in nspecommand_map.json (the CLI's own dispatch
// catalog) opens with one of these tokens — a league name, 'ncaaf' (a pure
// input alias for 'cfb'), the 'plus' batch-runner meta-command, 'help', or
// the literal CLI program name 'nspe' itself (so predictive syntax starts
// the moment someone types "nspe", before they've even picked a sport, per
// the explicit request not to wait for "nspe <sport>"). Anything else with
// no hyphen and no leading token from this list is treated as a player-name
// search instead of a malformed command.
// Sport names plus every bare mode/category keyword that can start a real
// command on its own (streak/team/first/long/h2h/week/1h/q1/pass/rush/rec/any)
// — without these, typing e.g. "streak" alone has no "-" and isn't a sport,
// so looksLikePlayerSearch treated it as a player-name search and syntax
// matching never even ran, even though "-streak" commands are literally in
// the catalog.
const NSPE_COMMAND_TOKENS = [
  'nspe', 'mlb', 'nfl', 'nba', 'nhl', 'cfb', 'ncaaf', 'plus', 'help',
  'streak', 'team', 'first', 'long', 'h2h', 'week', '1h', 'q1',
  'pass', 'rush', 'rec', 'any', 'parlay',
]
function looksLikePlayerSearch(value: string): boolean {
  const trimmed = value.trim().toLowerCase()
  if (!trimmed || trimmed.includes('-')) return false
  const firstToken = trimmed.split(/\s+/)[0]
  if (NSPE_COMMAND_TOKENS.includes(firstToken)) return false
  return true
}

// Once someone's clearly mid-way through typing a full NL question, the
// {psc}/player-search dropdowns stop being useful and just compete for
// attention with the "just ask it" affordance (flagged live 2026-10-15 —
// typing a whole sentence still left both dropdowns open the entire time).
// Deliberately conservative — a bare name or a short, genuinely ambiguous
// fragment ("derrick henry", "nfl pass") must keep its suggestions, so this
// only fires once there's BOTH real length (4+ words) AND a recognizable
// question marker (a lead word, or a trailing "?"), never on length alone.
// Reuses nspe-api.ts's QUESTION_LEAD_WORDS (the same list /run's own NL-vs-
// syntax routing already trusts) rather than inventing a second word list
// that could quietly drift from it.
function looksLikeNlInProgress(value: string): boolean {
  const trimmed = value.trim()
  if (!trimmed) return false
  const words = trimmed.toLowerCase().split(/\s+/)
  if (words.length < 4) return false
  if (trimmed.endsWith('?')) return true
  return words.some((w) => QUESTION_LEAD_WORDS.has(w))
}

const SPORT_TOKENS = ['mlb', 'nfl', 'nba', 'nhl', 'cfb', 'ncaaf']

// Strips a leading "nspe"/sport prefix so "nspe nfl saquon" can still
// resolve "saquon" as a player-name search on its own — without this,
// looksLikePlayerSearch(the whole string) sees the leading "nspe"/"nfl"
// tokens and routes the entire thing to command-syntax mode instead, so
// searchPlayers() never even gets to see the name portion (the exact
// "{nspe nfl saquon} makes every {psc} suggestion disappear" bug: no
// player match means playerSpotlightMatches never runs, and no catalog
// command literally starts with "saquon" either, so syntaxMatches comes up
// empty too). Reuses looksLikePlayerSearch on the remainder (not a fresh
// check) so reserved mode keywords ("long"/"pass"/"streak"/...) still
// correctly stay out of player-search mode — otherwise a real player
// surnamed e.g. "Long" would hijack the "long" explosive-plays category the
// moment someone typed "nspe nfl long".
function stripSportPrefix(value: string): { sport?: string; rest: string } {
  const tokens = value.trim().toLowerCase().split(/[\s/]+/).filter(Boolean)
  let i = 0
  if (tokens[i] === 'nspe') i++
  let sport: string | undefined
  if (tokens[i] && SPORT_TOKENS.includes(tokens[i])) {
    sport = tokens[i] === 'ncaaf' ? 'cfb' : tokens[i]
    i++
  }
  return { sport, rest: tokens.slice(i).join(' ') }
}

const resultCountText = (n: number) => `${n} result${n === 1 ? '' : 's'}`

// Results-pane header for "-ov" overview-statn commands (NflOverviewStatNView
// / OverviewStatNGenericView) — reported 2026-10-01: showing the raw typed
// query plus an appended "— overview" suffix was doubly redundant with the
// command's own "-ov" flag, and the trailing window flag (-career/-season)
// is already restated in the card body below, so the header just needs the
// command's identity, not its full flag list. Prepends "nspe" since the
// typed/built query itself doesn't always include it, and this header is
// meant to read as a real, pasteable command.
function formatOverviewHeaderQuery(query: string): string {
  const trimmed = query.trim().replace(/\s+-(career|season|last\d+(?:\/\d+)?)\s*$/i, '')
  return /^nspe\b/i.test(trimmed) ? trimmed : `nspe ${trimmed}`
}

// SHELVED (2026-09-29, per owner via nspe-v2-da): a normal command errored
// then worked a few retries later; disambiguation (backend) and follow-ups
// (this, entirely client-side) were the two suspects, both pulled completely
// while that's investigated. The single gate for the whole follow-up
// mechanism (see lastNlContext/followupSummary/runQuery below) — flip back
// to true to re-enable, no other code changes needed. Confirmed via code
// read (not just belief) that this file's "never update lastContext from an
// error or disambiguation response" guardrail was in fact being honored —
// runQuery's catch block never touches lastNlContext at all, and the one
// place that clears it is gated on `!hasPendingDisambiguation(payload) &&
// !getPayloadError(payload)`.
const FOLLOWUP_QUESTIONS_ENABLED = false

const MINI_DEFAULT_W = 720
const MINI_MIN_W = 420
const MINI_MIN_H = 240
// Reserves room at the bottom of the viewport so the results window's
// initial position clears the {hitlist} ticker (absolute bottom-0 of the
// page) instead of centering against the full window height and letting the
// panel's bottom edge land underneath it.
const RESULTS_BOTTOM_SAFE = 56

function App() {
  const [stars, setStars] = useState<Star[]>([])
  const [searchValue, setSearchValue] = useState('')
  // Highlights the CLI search bar itself while voice dictation is live
  // (owner ask, 2026-10-18) — the mic icon turning red already signals this,
  // but the bar not expanding for long dictated commands (unlike the chat
  // input) makes a clearer "this is actively listening" cue on the field
  // worth having too.
  const [isSearchMicListening, setIsSearchMicListening] = useState(false)
  const [isMiniOpen, setIsMiniOpen] = useState(false)
  const [isSampleMenuOpen, setIsSampleMenuOpen] = useState(false)
  const [isTutorialOpen, setIsTutorialOpen] = useState(false)
  const [isSampleDemoOpen, setIsSampleDemoOpen] = useState(false)
  const [isSampleQueriesOpen, setIsSampleQueriesOpen] = useState(false)
  const [isLearnOpen, setIsLearnOpen] = useState(false)
  const [isSiteTourOpen, setIsSiteTourOpen] = useState(false)
  // Desktop results window: default is a little larger than it used to be
  // (720 wide, up to 74vh tall) and the bottom-right grip resizes it. height
  // stays null until the user drags, so it auto-sizes to its content.
  const [miniSize, setMiniSize] = useState<{ w: number; h: number | null }>(() => {
    try {
      const raw = window.localStorage.getItem('nspe.resultsWindowSize')
      if (raw) {
        const parsed = JSON.parse(raw) as { w?: unknown; h?: unknown }
        if (typeof parsed.w === 'number' && (parsed.h === null || typeof parsed.h === 'number')) {
          return {
            w: Math.min(Math.max(parsed.w, MINI_MIN_W), window.innerWidth - 16),
            h: parsed.h === null ? null : Math.min(Math.max(parsed.h as number, MINI_MIN_H), window.innerHeight - 16),
          }
        }
      }
    } catch {
      // storage unavailable — fall through to the default
    }
    return { w: MINI_DEFAULT_W, h: null }
  })
  const [miniPosition, setMiniPosition] = useState({
    x: Math.max(8, window.innerWidth / 2 - miniSize.w / 2),
    // Centered within the space actually above the {hitlist} ticker, using
    // the panel's real starting height (a resized-and-persisted miniSize.h
    // if there is one, else the 74vh cap it opens at otherwise) rather than
    // a flat 74vh assumption — that mismatch is what let the panel's bottom
    // edge drift down onto the ticker on reload. Nudged another 24px above
    // dead-center per request ("appear slightly higher").
    y: Math.max(
      24,
      Math.floor((window.innerHeight - RESULTS_BOTTOM_SAFE - (miniSize.h ?? window.innerHeight * 0.74)) / 2) - 24,
    ),
  })
  // Mobile results window position — null until the user first drags the
  // header, meaning "use the default docked spot" (8px from the top/sides,
  // matching the old fixed inset-x-2 top-2 layout exactly). Session-only,
  // like desktop's miniPosition; only miniSize (dimensions) persists.
  const [mobileMiniPosition, setMobileMiniPosition] = useState<{ x: number; y: number } | null>(null)
  const [isMobileDragging, setIsMobileDragging] = useState(false)
  const mobileDragOffsetRef = useRef({ x: 0, y: 0 })
  const [isResizing, setIsResizing] = useState(false)
  const resizeStartRef = useRef({ x: 0, y: 0, w: 0, h: 0 })
  // Results filter box (player / team text) + "shown of total" counts read
  // back from the rendered rows.
  const [resultsFilter, setResultsFilter] = useState('')
  const [rowCounts, setRowCounts] = useState({ shown: 0, total: 0 })
  const resultsScrollRef = useRef<HTMLDivElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  const [queryResults, setQueryResults] = useState<QueryResult[] | null>(null)
  // Unit label for the generic path's bare compute totals (e.g. "yds"),
  // derived from the query itself — App.tsx only gets a command string back
  // from QueryBuilder, not typed sport/stat state, so this is resolved fresh
  // per query the same way extractMatchDetails resolves match statLabels.
  const [queryResultsStatLabel, setQueryResultsStatLabel] = useState('')
  const [h2hResult, setH2hResult] = useState<H2hPayload | null>(null)
  const [matchupResult, setMatchupResult] = useState<MatchupInsightPayload | null>(null)
  const [isMatchupOpen, setIsMatchupOpen] = useState(false)
  const [pitchResult, setPitchResult] = useState<MlbPitchH2hPayload | null>(null)
  const [fpvResult, setFpvResult] = useState<MlbPitchFpvPayload | null>(null)
  const [batTeamResult, setBatTeamResult] = useState<MlbBatTeamPayload | null>(null)
  const [bvpResult, setBvpResult] = useState<MlbBvpPitcherPayload | null>(null)
  const [refResult, setRefResult] = useState<RefPayload | null>(null)
  const [teamLeadersResult, setTeamLeadersResult] = useState<NflTeamLeadersPayload | null>(null)
  const [teammateSplitResult, setTeammateSplitResult] = useState<NflTeammateSplitPayload | null>(null)
  const [quarterMatchupResult, setQuarterMatchupResult] = useState<NflQuarterMatchupPayload | null>(null)
  const [quarterLeagueResult, setQuarterLeagueResult] = useState<NflQuarterLeaguePayload | null>(null)
  const [dateBoxScoreResult, setDateBoxScoreResult] = useState<DateBoxScorePayload | null>(null)
  const [weekTeamResult, setWeekTeamResult] = useState<NflWeekTeamPayload | null>(null)
  const [teamOverviewResult, setTeamOverviewResult] = useState<MlbTeamOverviewPayload | null>(null)
  const [reportLeaderboardResult, setReportLeaderboardResult] = useState<MlbReportLeaderboardPayload | null>(null)
  const [playerReportResult, setPlayerReportResult] = useState<MlbPlayerReportPayload | null>(null)
  const [nflExplosiveResult, setNflExplosiveResult] = useState<NflExplosivePayload | null>(null)
  // Pockets — the last /run payload (raw, so it can be saved and replayed
  // through applyPayload), whether the panel is currently showing a saved
  // snapshot rather than a live result, and the {pocket} button's status.
  const [lastPayload, setLastPayload] = useState<ApiPayload | null>(null)
  const [pocketSnapshot, setPocketSnapshot] = useState<{ savedAt: string } | null>(null)
  const [isPocketsOpen, setIsPocketsOpen] = useState(false)
  const [pocketsRefreshKey, setPocketsRefreshKey] = useState(0)
  const [pocketNote, setPocketNote] = useState<{ text: string; ok: boolean } | null>(null)
  const [isSavingPocket, setIsSavingPocket] = useState(false)
  const { id: sharedPocketId } = useParams<{ id: string }>()
  const [explosiveOverviewResult, setExplosiveOverviewResult] = useState<ExplosiveOverviewPayload | null>(null)
  const [parlayResult, setParlayResult] = useState<NflParlayPayload | null>(null)
  const [playerLegsResult, setPlayerLegsResult] = useState<NflPlayerLegsPayload | null>(null)
  const [playerSlotsResult, setPlayerSlotsResult] = useState<NflPlayerSlotsPayload | null>(null)
  const [teamSlotsResult, setTeamSlotsResult] = useState<NflTeamSlotsPayload | null>(null)
  const [overviewScopesResult, setOverviewScopesResult] = useState<NflOverviewScopesPayload | null>(null)
  const [overviewStatNResult, setOverviewStatNResult] = useState<NflOverviewStatNPayload | null>(null)
  const [overviewStatNGenericResult, setOverviewStatNGenericResult] = useState<OverviewStatNPayload | null>(null)
  const [pvpResult, setPvpResult] = useState<PvpPayload | null>(null)
  const [statsOverviewResult, setStatsOverviewResult] = useState<StatsOverviewPayload | null>(null)
  const [mlbOverviewResult, setMlbOverviewResult] = useState<MlbOverviewBattingPayload | null>(null)
  const [hrResult, setHrResult] = useState<MlbHrPayload | null>(null)
  const [firstPaResult, setFirstPaResult] = useState<MlbFirstPaTrendPayload | null>(null)
  const [teamRunsResult, setTeamRunsResult] = useState<MlbTeamRunsPayload | null>(null)
  const [nflTeamYardsResult, setNflTeamYardsResult] = useState<NflTeamYardsPayload | null>(null)
  const [nbaVsEveryTeamResult, setNbaVsEveryTeamResult] = useState<NbaVsEveryTeamPayload | null>(null)
  const [nhlVsGoaliePairingResult, setNhlVsGoaliePairingResult] = useState<NhlVsGoaliePairingPayload | null>(null)
  const [nflTeamOverviewResult, setNflTeamOverviewResult] = useState<NflTeamOverviewPayload | null>(null)
  const [powerRankingsResult, setPowerRankingsResult] = useState<PowerRankingsPayload | null>(null)
  const [nflTeamPtsLeaderboardResult, setNflTeamPtsLeaderboardResult] = useState<NflTeamPtsLeaderboardPayload | null>(null)
  const [teamH2hResult, setTeamH2hResult] = useState<TeamH2hPayload | null>(null)
  // A live conversation is a stack of turns, not a single result — the real
  // follow-up chat (owner ask, 2026-10-16: point this at /agent + history
  // instead of /run's one-shot-only answers, see runQuery/askFollowup below)
  // appends to this array; a brand-new top-level question from the main
  // search bar (or a pocket replay) resets it to a single-element array.
  const [agentChatTurns, setAgentChatTurns] = useState<AgentChatResult[]>([])
  const [isFollowupLoading, setIsFollowupLoading] = useState(false)
  // Owner report, 2026-10-16: clicking a "run it yourself" chip from inside
  // a conversation replaced the whole chat with that command's result (or
  // its error, for a render gap like the screenshot that prompted this) with
  // no way back short of closing the panel and retyping the question from
  // scratch. resetResultState parks the current conversation here instead
  // of just discarding it whenever one exists; a "{return to chat}" control
  // in the results header (shown whenever this is non-empty and no chat is
  // currently showing) swaps it back into agentChatTurns with no re-fetch.
  // One level of undo, not a stack — a second navigation-away before
  // returning just replaces whatever was parked.
  const [parkedChatTurns, setParkedChatTurns] = useState<AgentChatResult[] | null>(null)
  // {chat} (owner ask, 2026-10-18): true only in the window between opening
  // the panel via the {chat} button and either the first message landing
  // (agentChatTurns.length becomes > 0, which alone is enough to keep
  // AgentChatView rendered from then on — this flag stops mattering, though
  // resetResultState still clears it for cleanliness) or the panel closing
  // again unused. Needed because AgentChatView otherwise only ever renders
  // once there's at least one real turn — this is the one case where it
  // needs to show with zero turns, just its composer input, so a first
  // question can be typed/dictated into the same roomy auto-growing box the
  // chat already uses for follow-ups, instead of the homepage's single-line
  // CLI bar.
  const [isComposingChat, setIsComposingChat] = useState(false)
  const [lastQuery, setLastQuery] = useState('')
  // Conversational follow-ups ("what about receiving?") — client-side only,
  // per the backend's spec (docs/frontend_spec_followup_questions_2026-09-27.md
  // in nspe-v2). SHELVED as of 2026-09-29 (see FOLLOWUP_QUESTIONS_ENABLED
  // near the top of this file) — lastNlContext survives across queries
  // (deliberately not cleared in resetResultState — an error/disambiguation
  // shouldn't cost the conversation its only usable topic); followupSummary
  // is tied to whatever result is currently shown, so it resets with
  // everything else.
  const [lastNlContext, setLastNlContext] = useState<LastNlContext | null>(null)
  const [followupSummary, setFollowupSummary] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [queryError, setQueryError] = useState<string | null>(null)
  // The /run allowance gate (401 not logged in, 402 allowance used up) — kept
  // separate from queryError so it renders as a sign-up/refill prompt instead
  // of plain error text.
  const [queryGate, setQueryGate] = useState<QueryGateState | null>(null)
  // The guest quota's remaining-count warning (25 free queries, no account
  // needed) — updated from a response header on every successful query, so
  // it appears before the wall (queryGate above), not just after it. null =
  // not applicable (logged in, or the header hasn't arrived) — nothing shown.
  const [guestQueriesRemaining, setGuestQueriesRemaining] = useState<number | null>(null)
  const [expandedPlayers, setExpandedPlayers] = useState<Record<string, boolean>>({})
  const [hitlistEntries, setHitlistEntries] = useState<HitlistEntry[]>(hitlistData as HitlistEntry[])
  // Live swap for the ticker, same "bundled paints first, live replaces it"
  // call as the leaderboard effect further down — see fetchHitlist's own
  // comment in databaseApi.ts. Backend's live file is `.rows` (an envelope),
  // not the bare array the bundled hitlist.json is, hence the unwrap here.
  useEffect(() => {
    if (SITE_UNDER_CONSTRUCTION) return
    let cancelled = false
    fetchHitlist()
      .then((data) => {
        if (!cancelled) setHitlistEntries(data.rows as HitlistEntry[])
      })
      .catch((err) => console.error('Failed to load live hitlist.json, keeping bundled snapshot:', err))
    return () => { cancelled = true }
  }, [])
  const [isBuilderOpen, setIsBuilderOpen] = useState(false)
  const [builderPosition, setBuilderPosition] = useState({
    x: Math.max(16, Math.floor(window.innerWidth / 2 - 320)),
    // ~10% down from the top — centered on screen but sitting a little
    // higher than dead-center rather than hugging the very top edge. Safe to
    // push down because the panel's own maxHeight (below) actually accounts
    // for this offset instead of assuming the panel starts at y=0.
    y: Math.max(32, Math.floor(window.innerHeight * 0.10)),
  })
  const [isBuilderDragging, setIsBuilderDragging] = useState(false)
  const [builderDragOffset, setBuilderDragOffset] = useState({ x: 0, y: 0 })
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(true)
  const [isMobileLeaderboardOpen, setIsMobileLeaderboardOpen] = useState(false)
  // Full-screen takeover (see the modal below) locks background scroll while
  // open — without this, dragging through the leaderboard's own scroll area
  // could still hand the gesture off to the homepage underneath once the
  // list hit its top/bottom, scrolling the page behind the modal.
  useEffect(() => {
    if (!isMobileLeaderboardOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [isMobileLeaderboardOpen])
  // Score is hidden inline on the mobile leaderboard (no room for it next to
  // a full player name on a phone width) — tapping a row reveals it instead.
  const mobileLeaderboardRows = useExpandableRows()
  const [isGlossaryOpen, setIsGlossaryOpen] = useState(false)
  const [isH2hStaffOpen, setIsH2hStaffOpen] = useState(false)
  // Bundled snapshot paints immediately (leaderboard.json / hitlist.json,
  // last re-copied by hand/rebuild only — drifted stale, flagged live
  // 2026-10-14), swapped for backend's live, daily-refreshed
  // /api/data/output/{nfl_leaderboard_heat,hitlist}.json the moment the fetch
  // resolves. A failure just leaves the bundled snapshot showing (logged,
  // not surfaced) rather than breaking the homepage widgets outright — same
  // "stale beats broken" call as the bundled fallback itself already made.
  const [leaderboard, setLeaderboard] = useState<LeaderboardPayload>(leaderboardData as unknown as LeaderboardPayload)
  useEffect(() => {
    if (!SHOW_HOMEPAGE_LEADERBOARD) return
    let cancelled = false
    fetchNflLeaderboardHeat()
      .then((data) => {
        if (!cancelled) setLeaderboard(data as unknown as LeaderboardPayload)
      })
      .catch((err) => console.error('Failed to load live nfl_leaderboard_heat.json, keeping bundled snapshot:', err))
    return () => { cancelled = true }
  }, [])
  // Mobile leaderboard: the season-stat column (owner refinement, 2026-10-19
  // — the streak column became this rather than being dropped outright) is
  // sized to its longest actual value, same approach the streak column this
  // replaced used, just measuring "1,504 · #7"-style text instead of a
  // streak tag.
  const mobileSeasonColPx = Math.ceil(
    Math.max(6, ...(leaderboard?.rows ?? []).map((r) => (leaderboardSeasonCellCompact(r) ?? '').length)) * 7.2,
  ) + 2
  // NFL h2h's "popular players" list — the leaderboard.json shape above is
  // MLB's stat-threshold format; the NFL leaderboard is a different "heat"
  // shape (rows keyed by streak/heater score, not a stat threshold), but all
  // h2h needs from either one is player+team, which both carry.
  const nflPopularPlayers = ((nflLeaderboardData as { rows?: { player: string; team: string }[] }).rows ?? [])
    .slice(0, 20)
    .map((r) => ({ player: r.player, team: r.team }))
  const isMobile = useIsMobile()
  const navigate = useNavigate()
  // Top-right nav shows the signed-in user's handle instead of
  // {sign-up}/{log-in} once there's a session — this page never checked
  // auth state before, so it kept showing both buttons even while signed in.
  const { user } = useAuth()
  const { username } = useUsername()
  // Player-search dropdown, doubled up on the same input as the CLI (see
  // looksLikePlayerSearch above) — {database} has no static nav entry point,
  // this is the only way to reach a player's page short of a direct URL.
  const [playerSearchActiveIndex, setPlayerSearchActiveIndex] = useState(0)
  // PLAYER_INDEX now loads from a live fetch (GET /database/index) instead
  // of a build-time glob, so it's empty on first render — bump this once
  // loadPlayerIndex() resolves so playerMatches recomputes even if the user
  // already finished typing before the fetch came back.
  const [isPlayerIndexReady, setIsPlayerIndexReady] = useState(false)

  // NBA has no leaderboard file to pull from, so h2h's "popular" chips are a
  // curated set of stars, kept only if they have a profile in the live player
  // index (which also supplies the team code shown on the chip).
  const NBA_POPULAR_NAMES = [
    'Stephen Curry', 'LeBron James', 'Kevin Durant', 'Nikola Jokic', 'Giannis Antetokounmpo',
    'Luka Doncic', 'Jayson Tatum', 'Joel Embiid', 'Anthony Edwards', 'Shai Gilgeous-Alexander',
    'Victor Wembanyama', 'Devin Booker', 'Jalen Brunson', 'Tyrese Haliburton', 'Donovan Mitchell',
    'Jimmy Butler', 'Anthony Davis', 'Damian Lillard', 'Kawhi Leonard', 'Trae Young',
  ]
  const nbaPopularPlayers = useMemo(
    () =>
      NBA_POPULAR_NAMES.flatMap((name) => {
        const key = normalizeNameForCuratedMatch(name)
        const hit = PLAYER_INDEX.find((e) => e.sport === 'nba' && normalizeNameForCuratedMatch(e.name).startsWith(key))
        return hit ? [{ player: hit.name, team: hit.team }] : []
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isPlayerIndexReady],
  )

  // MLB h2h's "popular players" list — deliberately decoupled from the
  // `leaderboard` state on purpose, same reasoning as nflPopularPlayers
  // above: leaderboard.json now holds NFL rows (2026-09-30, the owner's own
  // leaderboard swap), so reusing `leaderboard.rows` here would surface NFL
  // names in MLB's own h2h picker — which is exactly the bug this replaces.
  // Same fix shape as NBA above: a curated list of current stars, resolved
  // against the live player index for team codes, rather than a live
  // "who's hot" feed — needs occasional manual upkeep as stars change, but
  // needed no backend/data dependency to fix immediately.
  const MLB_POPULAR_NAMES = [
    'Shohei Ohtani', 'Aaron Judge', 'Juan Soto', 'Mookie Betts', 'Ronald Acuna Jr.',
    'Bobby Witt Jr.', 'Jose Ramirez', 'Freddie Freeman', 'Gunnar Henderson', 'Corbin Carroll',
    'Yordan Alvarez', 'Vladimir Guerrero Jr.', 'Julio Rodriguez', 'Fernando Tatis Jr.', 'Francisco Lindor',
    'Pete Alonso', 'Kyle Tucker', 'Elly De La Cruz', 'Paul Skenes', 'Bryce Harper',
  ]
  const mlbPopularPlayers = useMemo(
    () =>
      MLB_POPULAR_NAMES.flatMap((name) => {
        const key = normalizeNameForCuratedMatch(name)
        const hit = PLAYER_INDEX.find((e) => e.sport === 'mlb' && normalizeNameForCuratedMatch(e.name).startsWith(key))
        return hit ? [{ player: hit.name, team: hit.team }] : []
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isPlayerIndexReady],
  )

  // NHL h2h's "popular players" list — same curated-stars-against-the-live-
  // index shape as NBA/MLB above (2026-10-01, NHL joining h2h). Checked each
  // name's team/position against the live index before including it. Auston
  // Matthews/Igor Shesterkin/Matthew Tkachuk have no profile in the index
  // (confirmed with backend 2026-10-01: the index is an owner-curated
  // skater whitelist, not everyone on file — Matthews is a pending add,
  // Shesterkin's a goalie and goalie profiles aren't built yet, Matthew
  // Tkachuk has a career-backfill gap) — dropped silently by the flatMap
  // below anyway, but left off here too. Quinn Hughes (MIN) and Brady
  // Tkachuk (FLA) looked like data bugs at first glance but aren't — both
  // were actually traded, and the index correctly derives team from each
  // player's most recent game on file rather than a hardcoded roster.
  const NHL_POPULAR_NAMES = [
    'Connor McDavid', 'Nathan MacKinnon', 'Nikita Kucherov', 'Leon Draisaitl', 'Kirill Kaprizov',
    'Jack Hughes', 'Quinn Hughes', 'David Pastrnak', 'Jason Robertson', 'Mikko Rantanen',
    'Cale Makar', 'Sidney Crosby', 'Mitch Marner', 'William Nylander', 'Kyle Connor',
    'Alex Ovechkin', 'Jack Eichel', 'Sam Reinhart', 'Dylan Larkin', 'Rasmus Dahlin',
    'Seth Jarvis', 'Brady Tkachuk',
  ]
  const nhlPopularPlayers = useMemo(
    () =>
      NHL_POPULAR_NAMES.flatMap((name) => {
        const key = normalizeNameForCuratedMatch(name)
        const hit = PLAYER_INDEX.find((e) => e.sport === 'nhl' && normalizeNameForCuratedMatch(e.name).startsWith(key))
        return hit ? [{ player: hit.name, team: hit.team }] : []
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isPlayerIndexReady],
  )
  useEffect(() => {
    loadPlayerIndex().then(() => setIsPlayerIndexReady(true))
  }, [])
  // Strict: the typed text (or the part after "nspe {sport}") really does
  // look like just a player's name — no flags, no extra "vs TEAM" tokens.
  // This alone drives Enter's "go straight to the profile" behavior below;
  // it must NOT include the loose fallback, or typing a full command that
  // merely CONTAINS a player's name (e.g. "james wood vs det") would hijack
  // Enter into navigating away instead of running that command.
  const strictPlayerMatches = useMemo(() => {
    let matches: ReturnType<typeof searchPlayers> = []
    const { sport, rest } = stripSportPrefix(searchValue)
    if (looksLikePlayerSearch(searchValue)) matches = searchPlayers(searchValue, 8)
    // Sport already typed ("nspe nfl saquon") — see stripSportPrefix's
    // comment for why the whole-string check above misses this case.
    else if (rest && looksLikePlayerSearch(rest)) matches = searchPlayers(rest, 8)
    const filtered = sport ? matches.filter((m) => !m.entry.sport || m.entry.sport === sport) : matches
    // This dropdown selects straight into /database/{slug} — cfb/cbb have
    // no profile page yet (reported 2026-10-26: selecting Arch Manning
    // 404'd), so they're excluded here even though they're in the index now
    // for sap.zilla's sake.
    return filtered.filter((m) => hasProfilePage(m.entry))
  }, [searchValue, isPlayerIndexReady])
  // Loose: falls back to searchPlayersLoose (junk-tolerant) only when the
  // strict search above found nothing — this is what actually renders the
  // cyan profile dropdown, so it still surfaces a player's profile as a
  // selectable option even inside a full command like "... vs det" or
  // "derrick henry -slots -ov -career". Selecting it (click, or arrow +
  // Enter) still navigates — only the bare, no-navigation Enter keypress
  // treats a loose-only match as "not a deliberate profile request."
  const playerMatches = useMemo(() => {
    if (strictPlayerMatches.length > 0) return strictPlayerMatches
    const { sport, rest } = stripSportPrefix(searchValue)
    const loose = searchPlayersLoose(rest, 8).filter((m) => hasProfilePage(m.entry))
    if (loose.length > 0) return sport ? loose.filter((m) => !m.entry.sport || m.entry.sport === sport) : loose
    // Typo tolerance, tried last — only reached when both the strict and
    // junk-tolerant prefix searches above found nothing at all (see
    // searchPlayersFuzzy's own comment for why it's safe to be more
    // generous here specifically). This is what makes "saqoun vs chi"
    // surface Saquon Barkley's own {psc} templates instead of falling back
    // to a generic, unsubstituted catalog example.
    const fuzzy = searchPlayersFuzzy(rest, 8).filter((m) => hasProfilePage(m.entry))
    return sport ? fuzzy.filter((m) => !m.entry.sport || m.entry.sport === sport) : fuzzy
  }, [searchValue, strictPlayerMatches, isPlayerIndexReady])
  // True only once the user has actually pressed an arrow key to browse the
  // player dropdown — a deliberate "I want to pick from this list" signal,
  // as opposed to Enter being pressed the instant a loose match happens to
  // exist. Reset to false on every real keystroke (see the input onChange
  // handlers) and on any programmatic fill.
  const [playerNavTouched, setPlayerNavTouched] = useState(false)
  // Same "deliberate keyboard browsing" gate as playerNavTouched, for the
  // green {psc} dropdown — Enter only ever fills/selects a suggestion when
  // the user actually arrowed to it; a bare Enter always runs whatever is
  // literally typed, the same as clicking {search}. This is what used to be
  // missing: a full, self-typed command that also happened to keyword-match
  // the catalog would get silently replaced by the top suggestion on Enter
  // instead of running.
  const [syntaxNavTouched, setSyntaxNavTouched] = useState(false)
  // Any curated commands that showcase one of the currently-matched players
  // (e.g. typing "mahomes" surfaces "nspe nfl long mahomes -ov" alongside
  // his profile match) — shown as a second, stacked dropdown beneath the
  // player matches rather than replacing them, since the two are answering
  // different questions ("here's his profile" vs "here's a popular query
  // that uses him").
  const playerSpotlightMatches = useMemo(
    () =>
      playerMatches.length > 0
        ? rankByKeywords(
            findPlayerSpotlightCommands(
              playerMatches[0].entry.name,
              playerMatches[0].entry.sport,
              playerMatches[0].entry.team,
              playerMatches[0].entry.position,
              searchValue,
            ),
            searchValue,
          )
        : [],
    [playerMatches, searchValue],
  )
  // Predictive command-syntax suggestions (Option B: curated templates,
  // filtered by prefix/substring — see syntaxSuggestions.ts) — the exact
  // inverse trigger of playerMatches, since a query only ever looks like one
  // or the other, never both. Selecting one fills the input for editing, it
  // never runs/navigates on its own.
  const [syntaxActiveIndex, setSyntaxActiveIndex] = useState(0)
  // Selecting a suggestion fills the input with that exact command, which
  // would otherwise still self-match on the very next render (the dropdown
  // never actually closes, blocking the search button underneath it on
  // mobile). This suppresses matching right after a selection; any real
  // keystroke afterward (the input's onChange) clears it again.
  const [suppressSyntaxDropdown, setSuppressSyntaxDropdown] = useState(false)
  // {psc} on/off — the green syntax-suggestion dropdown only. Player-name
  // search (the cyan dropdown) is unaffected, so with this off, Enter just
  // runs whatever was typed. Set from the account settings page (the same
  // 'nspe.psc' localStorage key), read once here.
  const [isPscEnabled] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('nspe.psc') !== 'off'
    } catch {
      return true
    }
  })
  const syntaxMatches = useMemo(
    () =>
      searchValue.trim() && !looksLikePlayerSearch(searchValue) && !suppressSyntaxDropdown
        ? searchSyntax(searchValue)
        : [],
    [searchValue, suppressSyntaxDropdown],
  )
  // This week's real matchup slate (dynamic — derived from schedule data,
  // not a static catalog entry) — checked independently of
  // looksLikePlayerSearch entirely, so it surfaces regardless of which mode
  // the rest of the dropdown is in: alongside player matches for "ma" (a
  // real prefix of both "matchup" and player names like Mahomes), or on its
  // own for "matc"/"matchup" where no player happens to match.
  const matchupSuggestions = useMemo(() => getMatchupSuggestions(searchValue), [searchValue])
  // The single green-dropdown payload, covering all three cases: player
  // matches exist (their spotlight commands + the matchup slate, stacked
  // beneath the cyan player dropdown), real syntax matches exist (those,
  // matchup slate not needed since a real command match already won), or
  // neither (falls back to just the matchup slate, e.g. "matc").
  // Keyword pass: every word in every catalog command is a keyword, and
  // anything unrecognized in what was typed is ignored — so "axc derrick" or
  // "how many tds does derrick henry have this season" still surface commands
  // containing the words we DO recognize. Only used when the strict
  // prefix/substring match found nothing, or (below) to append related
  // generic commands after a matched player's own.
  // Native-sport preference: when the query names a sport explicitly
  // ("nspe mlb ..."), keyword suggestions stay MLB-first (only spilling
  // into other sports if MLB truly has nothing) — same idea whether or not
  // a player also matched, so the sport comes from whichever is relevant:
  // the matched player's own sport when one exists, otherwise whatever the
  // user typed.
  const typedSport = stripSportPrefix(searchValue).sport
  const keywordMatches = useMemo(
    () =>
      searchValue.trim() && !suppressSyntaxDropdown
        ? searchKeywords(searchValue, playerMatches[0]?.entry.sport ?? typedSport)
        : [],
    [searchValue, suppressSyntaxDropdown, playerMatches, typedSport],
  )
  const greenMatches = suppressSyntaxDropdown || !isPscEnabled
    ? []
    : playerMatches.length > 0
    ? [
        ...playerSpotlightMatches,
        ...keywordMatches
          .filter((k) => !playerSpotlightMatches.some((p) => p.displayCommand === k.displayCommand))
          .slice(0, 8),
        ...matchupSuggestions,
      ]
    : syntaxMatches.length > 0
    ? syntaxMatches
    : keywordMatches.length > 0
    ? keywordMatches
    : matchupSuggestions
  // See looksLikeNlInProgress's own comment — gates both dropdowns' render,
  // not their underlying match computation above, so Enter-to-navigate and
  // every other consumer of playerMatches/greenMatches elsewhere keeps
  // working exactly as before; this only hides the visual suggestion panel.
  const isNlInProgress = useMemo(() => looksLikeNlInProgress(searchValue), [searchValue])
  const searchInputRef = useRef<HTMLInputElement>(null)
  // Mobile only — tapping outside the search input/dropdown dismisses
  // whichever dropdown is open. Separate from suppressSyntaxDropdown above
  // (which only ever targets the syntax dropdown, right after a selection):
  // this also covers the player-search dropdown, and resets on refocus (not
  // just on typing), so tapping back into the input with the same text
  // still-typed repopulates the dropdown normally rather than requiring the
  // user to retype something to bring it back.
  const [isMobileDropdownDismissed, setIsMobileDropdownDismissed] = useState(false)
  const mobileSearchContainerRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      if (mobileSearchContainerRef.current && !mobileSearchContainerRef.current.contains(e.target as Node)) {
        setIsMobileDropdownDismissed(true)
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [])
  // Desktop equivalent — the dropdown previously had no outside-click
  // dismissal at all on desktop, so clicking anywhere else on the page left
  // it sitting open.
  const [isDesktopDropdownDismissed, setIsDesktopDropdownDismissed] = useState(false)
  const desktopSearchContainerRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      if (desktopSearchContainerRef.current && !desktopSearchContainerRef.current.contains(e.target as Node)) {
        setIsDesktopDropdownDismissed(true)
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [])
  const sampleMenuRef = useRef<HTMLDivElement>(null)
  const miniRef = useRef<HTMLDivElement>(null)
  const builderRef = useRef<HTMLDivElement>(null)
  const tickerRef = useRef<HTMLDivElement>(null)
  // Click-to-pause — a ref (not just the state below) since the rAF loop's
  // `tick` closure is only re-created when tickerText changes, so it would
  // otherwise keep seeing the isTickerPaused value from whenever that
  // closure was last built, not the current one.
  const [isTickerPaused, setIsTickerPaused] = useState(false)
  const tickerPausedRef = useRef(false)
  useEffect(() => {
    tickerPausedRef.current = isTickerPaused
  }, [isTickerPaused])

  // Under construction (see SITE_UNDER_CONSTRUCTION): the strip scrolls the
  // {under.construction} notice instead of {hitlist} rows — with the backend
  // down the only rows available are the bundled 9/27 snapshot, and stale
  // player lines read as current. Repeated 12x so one copy is still wider
  // than any real viewport, which the seamless 3-copy wrap below relies on.
  // The hitlist state/fetch/formatter are untouched and come back with the
  // flag.
  const tickerText = SITE_UNDER_CONSTRUCTION
    ? Array(12).fill('{under.construction}').join('    ★    ')
    : hitlistEntries
      .map(formatTickerEntry)
      .join('    ★    ')

  // Continuous ticker scroll driven by requestAnimationFrame.
  // 3 copies are rendered; we translate by exactly one copy's width then wrap modulo,
  // so the strip never restarts visibly. Speed is constant pixels-per-second.
  useEffect(() => {
    const el = tickerRef.current
    if (!el) return

    const PIXELS_PER_SECOND = 70
    let offset = 0
    let lastTime = performance.now()
    let rafId = 0

    const tick = (now: number) => {
      const dt = (now - lastTime) / 1000
      lastTime = now
      // Still advances `lastTime` every frame while paused, so dt doesn't
      // balloon into one huge jump the instant it's unpaused.
      if (!tickerPausedRef.current) {
        const copyWidth = el.scrollWidth / 3
        if (copyWidth > 0) {
          offset = (offset + PIXELS_PER_SECOND * dt) % copyWidth
          el.style.transform = `translateX(${-offset}px)`
        }
      }
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [tickerText])

  // Clears every result view's state — a fresh query, or opening a saved
  // pocket, starts from nothing so two views can never render at once.
  const resetResultState = () => {
    setResultsFilter('')
    setQueryGate(null)
    setFollowupSummary(null)
    setExpandedPlayers({})
    setIsH2hStaffOpen(false)
    setH2hResult(null)
    setIsMatchupOpen(false)
    setMatchupResult(null)
    setPitchResult(null)
    setFpvResult(null)
    setBatTeamResult(null)
    setBvpResult(null)
    setRefResult(null)
    setTeamLeadersResult(null)
    setTeammateSplitResult(null)
    setQuarterMatchupResult(null)
    setQuarterLeagueResult(null)
    setDateBoxScoreResult(null)
    setWeekTeamResult(null)
    setTeamOverviewResult(null)
    setReportLeaderboardResult(null)
    setPlayerReportResult(null)
    setNflExplosiveResult(null)
    setExplosiveOverviewResult(null)
    setParlayResult(null)
    setPlayerLegsResult(null)
    setPlayerSlotsResult(null)
    setTeamSlotsResult(null)
    setOverviewScopesResult(null)
    setOverviewStatNResult(null)
    setOverviewStatNGenericResult(null)
    setPvpResult(null)
    setStatsOverviewResult(null)
    setMlbOverviewResult(null)
    setHrResult(null)
    setFirstPaResult(null)
    setTeamRunsResult(null)
    setNflTeamYardsResult(null)
    setNbaVsEveryTeamResult(null)
    setNhlVsGoaliePairingResult(null)
    setNflTeamOverviewResult(null)
    setPowerRankingsResult(null)
    setNflTeamPtsLeaderboardResult(null)
    setTeamH2hResult(null)
    // Park, don't discard — see parkedChatTurns' own comment above. Only
    // parks a real conversation (never overwrites a park with an empty
    // array), and only when there's something to park at all.
    if (agentChatTurns.length > 0) setParkedChatTurns(agentChatTurns)
    setAgentChatTurns([])
    setIsComposingChat(false)
  }

  // {chat} button handler — opens the panel straight into its empty
  // composer (see isComposingChat's own comment) rather than whatever the
  // panel would otherwise show, which is correct here since this only ever
  // runs when there's nothing to show yet (lastPayload is null — see the
  // button's own render condition).
  const openChatComposer = () => {
    setIsComposingChat(true)
    setIsMiniOpen(true)
  }

  // Routes the chat composer/follow-up box's submit to whichever of the two
  // real request paths actually applies: the very first message in a fresh
  // {chat}-opened conversation is, for every purpose that matters (setting
  // lastQuery/lastPayload so {resume} and {pocket} work afterward, resetting
  // whatever other result state might be sitting around), identical to
  // typing that same question into the homepage search bar — so it just
  // *is* runQuery, not a special case of it. Every turn after the first
  // goes through askFollowup exactly as it always has. Safe to use
  // unconditionally everywhere AgentChatView appears: outside the composer,
  // agentChatTurns is never empty when the chat view is even showing, so
  // this always resolves to askFollowup there, unchanged.
  const submitChatMessage = (text: string) => {
    if (agentChatTurns.length === 0) void runQuery(text)
    else void askFollowup(text)
  }

  // Swaps a parked conversation back into view — no re-fetch, the turns are
  // still sitting right there in state. agentChatTurns.length > 0 is checked
  // first in the render chain (ahead of every other result view), so this
  // alone is enough to bring the chat back regardless of whatever other
  // per-view result state is still sitting around unviewed underneath it.
  const returnToChat = () => {
    if (!parkedChatTurns) return
    setAgentChatTurns(parkedChatTurns)
    setParkedChatTurns(null)
  }

  // Routes a parsed /run payload to whichever result view it belongs to.
  // Split out of runQuery so a saved pocket (a stored payload) replays
  // through exactly the same routing as a live query.
  const applyPayload = (payload: ApiPayload, sanitizedQuery: string) => {
    // Plain-English chat (2026-10-12) — checked first since `agent` being a
    // non-null object is the authoritative, structure-independent signal the
    // backend itself uses to route /run; every other extractor below keys
    // off `engine`/shape fields that only exist on syntax responses, where
    // `agent` is always null, so this can't collide with any of them.
    // Only reachable via a replayed pocket/share-link now that live NL
    // questions go straight to /agent (see runQuery) rather than through
    // /run — a pocket is a frozen single-turn snapshot regardless, so a
    // one-element array is the right shape here, not a live conversation.
    //
    // Real bug found 2026-10-17 (owner report): a pocket saved from a live
    // NL answer saves `lastPayload` as-is, and since that switch to /agent,
    // `lastPayload` for an NL turn is /agent's own FLAT response shape
    // (`answer` at top level), not /run's nested `{output, agent: {...}}`
    // envelope this first check alone recognizes. Replaying such a pocket
    // matched nothing here, fell through every other engine-specific
    // extractor below (none of which recognize a flat /agent shape either),
    // and landed on "No results found" despite a perfectly good saved
    // answer sitting right there — exactly why "re-run live" worked (that
    // goes through runQuery's own /agent path fresh, cache-hit-fast) while
    // the raw saved snapshot replay silently didn't. Falling back to
    // extractAgentTurnPayload fixes this for every pocket saved from here
    // on; a pocket saved BEFORE this fix still replays fine too, since
    // extractAgentChatPayload (tried first) still recognizes its old
    // nested shape unchanged.
    const agentChatPayload = extractAgentChatPayload(payload) ?? extractAgentTurnPayload(payload)
    if (agentChatPayload) {
      setAgentChatTurns([{
        question: sanitizedQuery,
        output: agentChatPayload.output,
        agent: agentChatPayload.agent,
        quota: extractAgentQuota(payload),
      }])
      setQueryResults([])
      return
    }

    const h2hPayload = extractH2hPayload(payload)
    if (h2hPayload) {
      setH2hResult(h2hPayload)
      setQueryResults([])
      // -staff carries a real table's worth of extra data (a pitcher-by-
      // pitcher breakdown) that doesn't fit the compact floating results
      // panel — escalate to the full-screen overlay instead. Plain h2h
      // (no staff_breakdown) keeps using the panel unchanged, since it
      // already reads fine there.
      if (h2hPayload.staff_breakdown) {
        setIsMiniOpen(false)
        setIsH2hStaffOpen(true)
      }
      return
    }

    // <league>_team_h2h — team vs. team, not player vs. player, hence a
    // separate extractor/view from H2hPayload's above rather than a branch
    // inside it (no `totals`/`games` keys H2hPayload's own check requires,
    // and the underscore-suffixed engine name can't collide with that
    // check's hyphen-suffix test regardless).
    const teamH2hPayload = extractTeamH2hPayload(payload)
    if (teamH2hPayload) {
      setTeamH2hResult(teamH2hPayload)
      setQueryResults([])
      return
    }

    const matchupPayload = extractMatchupInsightPayload(payload)
    if (matchupPayload) {
      setMatchupResult(matchupPayload)
      setQueryResults([])
      setIsMiniOpen(false)
      setIsMatchupOpen(true)
      return
    }

    const pitchPayload = extractMlbPitchH2hPayload(payload)
    if (pitchPayload) {
      setPitchResult(pitchPayload)
      setQueryResults([])
      return
    }

    const fpvPayload = extractMlbPitchFpvPayload(payload)
    if (fpvPayload) {
      setFpvResult(fpvPayload)
      setQueryResults([])
      return
    }

    const batTeamPayload = extractMlbBatTeamPayload(payload)
    if (batTeamPayload) {
      setBatTeamResult(batTeamPayload)
      setQueryResults([])
      return
    }

    // MLB batter-vs-pitcher career line (`mlb <batter> vs <pitcher> -career`)
    const bvpPayload = extractMlbBvpPitcherPayload(payload)
    if (bvpPayload) {
      setBvpResult(bvpPayload)
      setQueryResults([])
      return
    }

    // NFL/CFB player reference — win/loss game list (`nfl ref <player> -wins -career`)
    const refPayload = extractRefPayload(payload)
    if (refPayload) {
      setRefResult(refPayload)
      setQueryResults([])
      return
    }

    // NFL team leaders (`nfl team -yds -leaders -top5`)
    const teamLeadersPayload = extractNflTeamLeadersPayload(payload)
    if (teamLeadersPayload) {
      setTeamLeadersResult(teamLeadersPayload)
      setQueryResults([])
      return
    }

    // NFL teammate split (`nfl <player> with <teammate> -career`)
    const teammateSplitPayload = extractNflTeammateSplitPayload(payload)
    if (teammateSplitPayload) {
      setTeammateSplitResult(teammateSplitPayload)
      setQueryResults([])
      return
    }

    // NFL quarter/half-scope matchup (`nfl q1 <player> vs <team>`/`-week1`)
    const quarterMatchupPayload = extractNflQuarterMatchupPayload(payload)
    if (quarterMatchupPayload) {
      setQuarterMatchupResult(quarterMatchupPayload)
      setQueryResults([])
      return
    }

    // NFL quarter/half-scope league-wide (compute/trend/team-allowed)
    const quarterLeaguePayload = extractNflQuarterLeaguePayload(payload)
    if (quarterLeaguePayload) {
      setQuarterLeagueResult(quarterLeaguePayload)
      setQueryResults([])
      return
    }

    // NFL/MLB specific-date box score (`nfl mahomes 9/14/26`)
    const dateBoxScorePayload = extractDateBoxScorePayload(payload)
    if (dateBoxScorePayload) {
      setDateBoxScoreResult(dateBoxScorePayload)
      setQueryResults([])
      return
    }

    // NFL team, single week, career/window (`nfl kc -week1 -career`)
    const weekTeamPayload = extractNflWeekTeamPayload(payload)
    if (weekTeamPayload) {
      setWeekTeamResult(weekTeamPayload)
      setQueryResults([])
      return
    }

    const teamOverviewPayload = extractMlbTeamOverviewPayload(payload)
    if (teamOverviewPayload) {
      setTeamOverviewResult(teamOverviewPayload)
      setQueryResults([])
      return
    }

    const reportLeaderboardPayload = extractMlbReportLeaderboardPayload(payload)
    if (reportLeaderboardPayload) {
      setReportLeaderboardResult(reportLeaderboardPayload)
      setQueryResults([])
      return
    }

    const playerReportPayload = extractMlbPlayerReportPayload(payload)
    if (playerReportPayload) {
      setPlayerReportResult(playerReportPayload)
      setQueryResults([])
      return
    }

    const hrPayload = extractMlbHrPayload(payload)
    if (hrPayload) {
      setHrResult(hrPayload)
      setQueryResults([])
      return
    }

    const firstPaPayload = extractMlbFirstPaTrendPayload(payload)
    if (firstPaPayload) {
      setFirstPaResult(firstPaPayload)
      setQueryResults([])
      return
    }

    const teamRunsPayload = extractMlbTeamRunsPayload(payload)
    if (teamRunsPayload) {
      setTeamRunsResult(teamRunsPayload)
      setQueryResults([])
      return
    }

    const nflTeamYardsPayload = extractNflTeamYardsPayload(payload)
    if (nflTeamYardsPayload) {
      setNflTeamYardsResult(nflTeamYardsPayload)
      setQueryResults([])
      return
    }

    const nbaVsEveryTeamPayload = extractNbaVsEveryTeamPayload(payload)
    if (nbaVsEveryTeamPayload) {
      setNbaVsEveryTeamResult(nbaVsEveryTeamPayload)
      setQueryResults([])
      return
    }

    const nhlVsGoaliePairingPayload = extractNhlVsGoaliePairingPayload(payload)
    if (nhlVsGoaliePairingPayload) {
      setNhlVsGoaliePairingResult(nhlVsGoaliePairingPayload)
      setQueryResults([])
      return
    }

    const nflTeamOverviewPayload = extractNflTeamOverviewPayload(payload)
    if (nflTeamOverviewPayload) {
      setNflTeamOverviewResult(nflTeamOverviewPayload)
      setQueryResults([])
      return
    }

    const nflTeamPtsLeaderboardPayload = extractNflTeamPtsLeaderboardPayload(payload)
    if (nflTeamPtsLeaderboardPayload) {
      setNflTeamPtsLeaderboardResult(nflTeamPtsLeaderboardPayload)
      setQueryResults([])
      return
    }

    // Checked after every sport-specific/single-purpose extractor above —
    // isPowerRankingsPayload's `engine` test (/power[_-]rankings$/i) is
    // broad by design (matches all 4 sports' <league>-power-rankings engines
    // in one extractor) but that breadth is also why it has to go last: a
    // more specific shape earlier in this chain should always win if one
    // ever matched both (none currently do, but order still matters here).
    const powerRankingsPayload = extractPowerRankingsPayload(payload)
    if (powerRankingsPayload) {
      setPowerRankingsResult(powerRankingsPayload)
      setQueryResults([])
      return
    }

    // NFL explosive (play-by-play long plays)
    const nflExplosivePayload = extractNflExplosivePayload(payload)
    if (nflExplosivePayload) {
      setNflExplosiveResult(nflExplosivePayload)
      setQueryResults([])
      return
    }

    // NFL parlay builder / single-player legs
    const parlayPayload = extractNflParlayPayload(payload)
    if (parlayPayload) {
      setParlayResult(parlayPayload)
      setQueryResults([])
      return
    }
    const playerLegsPayload = extractNflPlayerLegsPayload(payload)
    if (playerLegsPayload) {
      setPlayerLegsResult(playerLegsPayload)
      setQueryResults([])
      return
    }

    // NFL primetime slots (player table / team record)
    const playerSlotsPayload = extractNflPlayerSlotsPayload(payload)
    if (playerSlotsPayload) {
      setPlayerSlotsResult(playerSlotsPayload)
      setQueryResults([])
      return
    }
    const teamSlotsPayload = extractNflTeamSlotsPayload(payload)
    if (teamSlotsPayload) {
      setTeamSlotsResult(teamSlotsPayload)
      setQueryResults([])
      return
    }

    // NFL explosive-play overview (single player, distance-bucketed bar chart)
    const explosiveOverviewPayload = extractExplosiveOverviewPayload(payload)
    if (explosiveOverviewPayload) {
      setExplosiveOverviewResult(explosiveOverviewPayload)
      setQueryResults([])
      return
    }

    // NFL q1/1h overview (flat per-game totals, no distance buckets — see
    // nspe-payloads.ts's comment on why this isn't part of the engine
    // family above despite sharing the "-ov" command suffix)
    const overviewScopesPayload = extractNflOverviewScopesPayload(payload)
    if (overviewScopesPayload) {
      setOverviewScopesResult(overviewScopesPayload)
      setQueryResults([])
      return
    }

    // NFL -statN overview (e.g. "nfl dak 1h -yds150 -ov -career") — a
    // third -ov shape, single player/threshold with its own match list,
    // not a generic trend row (see nspe-payloads.ts's comment)
    const overviewStatNPayload = extractNflOverviewStatNPayload(payload)
    if (overviewStatNPayload) {
      setOverviewStatNResult(overviewStatNPayload)
      setQueryResults([])
      return
    }

    // MLB -statN overview (e.g. "mlb yordan -dub1 -ov 2020-2026")
    const mlbOverviewStatNPayload = extractOverviewStatNPayload(payload)
    if (mlbOverviewStatNPayload) {
      setOverviewStatNGenericResult(mlbOverviewStatNPayload)
      setQueryResults([])
      return
    }

    // Player vs player (any sport), e.g. "nfl lamar vs allen -career"
    const pvpPayload = extractPvpPayload(payload)
    if (pvpPayload) {
      setPvpResult(pvpPayload)
      setQueryResults([])
      return
    }

    // Player overview (-ov type 1) for NBA/NHL and MLB
    const statsOverviewPayload = extractStatsOverviewPayload(payload)
    if (statsOverviewPayload) {
      setStatsOverviewResult(statsOverviewPayload)
      setQueryResults([])
      return
    }
    const mlbOverviewPayload = extractMlbOverviewBattingPayload(payload)
    if (mlbOverviewPayload) {
      setMlbOverviewResult(mlbOverviewPayload)
      setQueryResults([])
      return
    }

    // Block non-explosive NFL queries that the REST API routes to the wrong
    // handler. The response arrives as {exit_code, output: "json_string"} where
    // the inner JSON has an array query without "long" and threshold: 0 for all
    // results. Intercept before normalizeQueryResults shows garbage players.
    if (!Array.isArray(payload) && payload && typeof payload === 'object') {
      const outputStr = (payload as Record<string, unknown>).output
      if (typeof outputStr === 'string') {
        try {
          const inner = JSON.parse(outputStr) as Record<string, unknown>
          const _inner = inner // reserved for future envelope checks
          void _inner
        } catch { /* output is not JSON */ }
      }
    }

    const normalized = normalizeQueryResults(payload, sanitizedQuery)
    const enriched = normalized.map((r) =>
      r.team ? r : { ...r, team: resolvePlayerTeam(r.player) }
    )
    const payloadError = getPayloadError(payload)
    const statCtx = detectStatContext(payload, sanitizedQuery)
    setQueryResultsStatLabel(statCtx ? statCtx.unitLabel ?? statDisplayLabel(statCtx.sport, statCtx.stat) : '')
    setQueryResults(enriched)

    if (payloadError) {
      setQueryError(payloadError)
    } else if (normalized.length === 0) {
      // If backend returned plain stdout with no structured envelope, surface it.
      const rec = (payload && typeof payload === 'object' && !Array.isArray(payload))
        ? (payload as Record<string, unknown>)
        : null
      const stdout = rec && typeof rec.output === 'string' ? rec.output.trim() : ''
      setQueryError(stdout || 'Connected to API, but response contained no recognizable result rows.')
    }
  }

  const flashPocketNote = (text: string, ok: boolean) => {
    setPocketNote({ text, ok })
    window.setTimeout(() => setPocketNote(null), 2600)
  }

  // {pocket}/{pockets} need an account — logged-out users get sent to log in
  // (and back here) instead of a dead click.
  const requireLoginForPockets = () => {
    if (user) return true
    navigate('/login?redirect=%2F')
    return false
  }

  const openPockets = () => {
    if (requireLoginForPockets()) setIsPocketsOpen(true)
  }

  const handleSavePocket = async () => {
    if (!requireLoginForPockets() || !lastPayload || !lastQuery) return
    setIsSavingPocket(true)
    try {
      await savePocket(lastQuery, lastPayload)
      setPocketsRefreshKey((k) => k + 1)
      flashPocketNote('saved ✓', true)
    } catch (e) {
      flashPocketNote(e instanceof PocketError ? e.message : 'Could not save.', false)
    } finally {
      setIsSavingPocket(false)
    }
  }

  // Replays a saved snapshot through the same routing a live query uses.
  // Only ever called with a regular query-result pocket (ApiPayload) — a
  // single-stat team.metrics pocket (kind: 'team_metrics_stat') isn't
  // shaped like one and gets its own share page instead (see below and
  // PocketsModal's handleOpen, which routes those away before they'd ever
  // reach here).
  const openPocketSnapshot = (pocket: Pocket) => {
    const payload = pocket.payload as ApiPayload
    resetResultState()
    setQueryError(null)
    setIsLoading(false)
    setLastQuery(pocket.command)
    setLastPayload(payload)
    setPocketSnapshot({ savedAt: pocket.created_at })
    applyPayload(payload, sanitizeQueryForApi(pocket.command))
    setIsMiniOpen(true)
  }

  // /p/:id share links — load the pocket once and show it. A stat-kind
  // pocket shared/typed in here (rather than via its own /p/stat/:id link)
  // gets redirected there instead of misrendered through the query-results
  // path above.
  useEffect(() => {
    if (!sharedPocketId) return
    let active = true
    getPocket(sharedPocketId)
      .then((pocket) => {
        if (!active) return
        if (pocket && pocket.kind === 'team_metrics_stat') {
          navigate(`/p/stat/${sharedPocketId}`, { replace: true })
        } else if (pocket) {
          openPocketSnapshot(pocket)
        } else {
          resetResultState()
          setQueryResults([])
          setQueryError("That pocket doesn't exist or isn't shared.")
          setIsMiniOpen(true)
        }
      })
      .catch(() => {
        if (!active) return
        resetResultState()
        setQueryResults([])
        setQueryError("Couldn't load that pocket.")
        setIsMiniOpen(true)
      })
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sharedPocketId])

  const runQuery = async (query: string) => {
    const sanitizedQuery = sanitizeQueryForApi(query)

    // Conversational follow-up check — a match rewrites the fragment into a
    // full sentence merging it with lastNlContext (see followupQuery.ts);
    // that rewritten sentence, never the raw fragment, is what actually gets
    // sent. A miss (including anything that names its own player) falls
    // through unchanged, identical to before this feature existed. SHELVED
    // (FOLLOWUP_QUESTIONS_ENABLED) — always null while off, so every query
    // sends exactly as typed, same as before this feature ever existed.
    const followup = FOLLOWUP_QUESTIONS_ENABLED ? detectFollowup(sanitizedQuery, lastNlContext) : null
    const effectiveQuery = followup ? followup.sentence : sanitizedQuery

    setIsLoading(true)
    // Showing the rewritten sentence here — the same header every result
    // card already displays — doubles as the required "never merge
    // silently" transparency: what's shown is exactly what was asked on the
    // person's behalf, not the shorthand they actually typed.
    setLastQuery(effectiveQuery || query.trim())
    setQueryError(null)
    resetResultState()
    setFollowupSummary(followup?.summary ?? null)

    if (!effectiveQuery) {
      setQueryResults([])
      setQueryError('Enter a valid query.')
      setIsLoading(false)
      return
    }

    // A plain-English question goes straight to /agent now, not /run — /run
    // has no history field at all and isn't getting one (confirmed by
    // backend, 2026-10-16), so this is also what makes a real follow-up
    // conversation possible at all (see askFollowup below, which hits the
    // same endpoint with the growing turn history this starts). Ordinary
    // nspe syntax (including every "run it yourself"/clarification chip
    // click, which always reruns raw syntax) is completely unchanged — still
    // /run, still applyPayload's full engine-dispatch chain.
    const isNlQuestion = !looksLikeNspeSyntax(effectiveQuery)

    try {
      if (isNlQuestion) {
        const { response } = await fetchFirstSuccessful(
          AGENT_ENDPOINTS,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...authHeader(),
              ...guestTokenHeader(),
            },
            body: JSON.stringify({ question: effectiveQuery, history: [] }),
          },
          queryTimeoutMs(effectiveQuery),
        )

        const payload = await parseApiPayload(response)
        console.log('Agent response (turn 1):', payload)

        const guestQuota = readGuestQuota(payload)
        if (guestQuota) {
          setGuestQueriesRemaining(guestQuota.remaining)
          setGuestToken(guestQuota.token)
        } else if (isAuthenticatedQuotaKind(payload)) {
          setGuestQueriesRemaining(null)
        }

        setLastPayload(payload)
        setPocketSnapshot(null)

        const turn = extractAgentTurnPayload(payload)
        if (turn) {
          setAgentChatTurns([{
            question: effectiveQuery,
            output: turn.output,
            agent: turn.agent,
            quota: extractAgentQuota(payload),
          }])
          setQueryResults([])
        } else {
          setQueryResults([])
          setQueryError('Unrecognized response from the assistant.')
        }
        return
      }

      const { response, url } = await fetchFirstSuccessful(
        RUN_ENDPOINTS,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            // Attach the Supabase JWT when the user is signed in. Anonymous
            // requests still go through with no header — the backend's /run
            // gate allows a guest allowance before requiring login (see the
            // QueryGateError handling below for what happens once that runs
            // out, for either a guest or a signed-in user). guestTokenHeader
            // is this browser's own rollover token (empty until the first
            // guest response hands one back) — see guestToken.ts.
            ...authHeader(),
            ...guestTokenHeader(),
          },
          body: JSON.stringify({ query: effectiveQuery }),
        },
        // See queryTimeoutMs (nspe-api.ts) — -parlay/-legs get their own long
        // ceiling, ordinary syntax is well under a second.
        queryTimeoutMs(effectiveQuery),
      )

      const payload = await parseApiPayload(response)

      console.log('Query response:', payload, 'via', url)

      // Remember this turn's topic for the next follow-up. SHELVED
      // (FOLLOWUP_QUESTIONS_ENABLED) along with the rest of the client-side
      // sentence-rewrite mechanism this fed — retired 2026-10-16 in favor of
      // /agent's own real history, which resolves an implicit subject
      // ("dak" -> the prior turn's player) server-side instead of this
      // file guessing at it. Left in place, still off, rather than torn out,
      // in case any of this ever needs resurrecting for a reason unrelated
      // to why it was shelved.
      if (FOLLOWUP_QUESTIONS_ENABLED) {
        const newContext = contextFromResponse(payload)
        if (newContext) {
          setLastNlContext(newContext)
        } else if (!hasPendingDisambiguation(payload) && !getPayloadError(payload)) {
          setLastNlContext(null)
        }
      }

      // The guest-quota block rides in the body now (confirmed spec), not a
      // header — {kind:"guest", remaining, limit, token} anonymous,
      // {kind:"credits"|"subscriber", ...} once signed in. Sync both the
      // banner's count and this browser's rollover token from it; only clear
      // the banner on a definitive "you're authenticated" answer, not on
      // silence (some responses may not carry the block at all yet).
      const guestQuota = readGuestQuota(payload)
      if (guestQuota) {
        setGuestQueriesRemaining(guestQuota.remaining)
        setGuestToken(guestQuota.token)
      } else if (isAuthenticatedQuotaKind(payload)) {
        setGuestQueriesRemaining(null)
      }

      setLastPayload(payload)
      setPocketSnapshot(null)
      applyPayload(payload, effectiveQuery)
    } catch (error) {
      console.error('Query error:', error)
      setQueryResults([])
      // A real "you're gated" answer from the backend — a sign-up/refill
      // prompt, not the generic connection-error text (which would make a
      // working backend look like it's down).
      if (error instanceof QueryGateError) {
        setQueryGate({ status: error.status, detail: error.detail, retryAfterSeconds: error.retryAfterSeconds })
      } else {
        setQueryError(formatQueryError(error))
      }
    } finally {
      setIsLoading(false)
    }
  }

  // In-card follow-up — a genuinely separate action from runQuery (the main
  // search bar): appends to the current conversation instead of replacing
  // it, never touches resetResultState/lastQuery/the page-level isLoading,
  // and renders its own errors as a synthesized turn (reusing
  // AgentChatView's existing agent.unavailable handling) rather than the
  // page-level queryError banner, since the rest of the conversation above
  // it should stay visible and intact either way.
  const askFollowup = async (question: string) => {
    const trimmed = question.trim()
    if (!trimmed || isFollowupLoading) return

    setIsFollowupLoading(true)
    const history = buildAgentHistory(agentChatTurns)

    try {
      const { response } = await fetchFirstSuccessful(
        AGENT_ENDPOINTS,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...authHeader(),
            ...guestTokenHeader(),
          },
          body: JSON.stringify({ question: trimmed, history }),
        },
        queryTimeoutMs(trimmed),
      )

      const payload = await parseApiPayload(response)
      console.log('Agent response (follow-up):', payload)

      const guestQuota = readGuestQuota(payload)
      if (guestQuota) {
        setGuestQueriesRemaining(guestQuota.remaining)
        setGuestToken(guestQuota.token)
      } else if (isAuthenticatedQuotaKind(payload)) {
        setGuestQueriesRemaining(null)
      }

      const turn = extractAgentTurnPayload(payload)
      if (turn) {
        setAgentChatTurns((prev) => [...prev, {
          question: trimmed,
          output: turn.output,
          agent: turn.agent,
          quota: extractAgentQuota(payload),
        }])
      } else {
        setAgentChatTurns((prev) => [...prev, {
          question: trimmed,
          output: 'Unrecognized response from the assistant.',
          agent: { ...EMPTY_AGENT_BLOCK, unavailable: true },
          quota: null,
        }])
      }
    } catch (error) {
      console.error('Follow-up error:', error)
      const message = error instanceof QueryGateError ? (error.detail || error.message) : formatQueryError(error)
      const reason = error instanceof QueryGateError && error.status === 401 ? 'sign_in' : null
      setAgentChatTurns((prev) => [...prev, {
        question: trimmed,
        output: message,
        agent: { ...EMPTY_AGENT_BLOCK, unavailable: true, reason },
        quota: null,
      }])
    } finally {
      setIsFollowupLoading(false)
    }
  }

  useEffect(() => {
    const generateStars = () => {
      const newStars: Star[] = []
      const density = 217
      
      for (let i = 0; i < density; i++) {
        newStars.push({
          char: STARFIELD_CHARS[Math.floor(Math.random() * STARFIELD_CHARS.length)],
          x: Math.random() * 100,
          y: Math.random() * 100,
          color: TERMINAL_COLORS[Math.floor(Math.random() * TERMINAL_COLORS.length)],
          opacity: 0.3 + Math.random() * 0.5,
        })
      }
      
      setStars(newStars)
    }

    generateStars()
  }, [])

  const handleMouseDown = (e: React.MouseEvent) => {
    if (miniRef.current && e.target === e.currentTarget) {
      setIsDragging(true)
      setDragOffset({
        x: e.clientX - miniPosition.x,
        y: e.clientY - miniPosition.y,
      })
    }
  }

  const handleMouseMove = (e: MouseEvent) => {
    if (isDragging) {
      setMiniPosition({
        x: e.clientX - dragOffset.x,
        y: e.clientY - dragOffset.y,
      })
    }
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove)
      window.addEventListener('mouseup', handleMouseUp)
      return () => {
        window.removeEventListener('mousemove', handleMouseMove)
        window.removeEventListener('mouseup', handleMouseUp)
      }
    }
  }, [isDragging, dragOffset])

  // Mobile results window drag — same "grab the header, not a button inside
  // it" gate as desktop's handleMouseDown, just on touch events instead of
  // mouse ones (mobile has no mousedown from a finger). Position is a plain
  // {x, y} rather than desktop's offset-from-parent math since the panel is
  // `fixed` on mobile with no positioned ancestor.
  const MOBILE_MINI_MARGIN = 4
  const handleMobileHeaderTouchStart = (e: React.TouchEvent) => {
    if (e.target !== e.currentTarget) return
    const touch = e.touches[0]
    if (!touch || !miniRef.current) return
    const rect = miniRef.current.getBoundingClientRect()
    mobileDragOffsetRef.current = { x: touch.clientX - rect.left, y: touch.clientY - rect.top }
    setIsMobileDragging(true)
  }

  useEffect(() => {
    if (!isMobileDragging) return
    const onMove = (e: TouchEvent) => {
      const touch = e.touches[0]
      if (!touch || !miniRef.current) return
      e.preventDefault() // don't let the page scroll behind the drag
      const { width, height } = miniRef.current.getBoundingClientRect()
      const x = Math.max(
        MOBILE_MINI_MARGIN,
        Math.min(window.innerWidth - width - MOBILE_MINI_MARGIN, touch.clientX - mobileDragOffsetRef.current.x),
      )
      const y = Math.max(
        MOBILE_MINI_MARGIN,
        Math.min(window.innerHeight - height - MOBILE_MINI_MARGIN, touch.clientY - mobileDragOffsetRef.current.y),
      )
      setMobileMiniPosition({ x, y })
    }
    const onEnd = () => setIsMobileDragging(false)
    window.addEventListener('touchmove', onMove, { passive: false })
    window.addEventListener('touchend', onEnd)
    window.addEventListener('touchcancel', onEnd)
    return () => {
      window.removeEventListener('touchmove', onMove)
      window.removeEventListener('touchend', onEnd)
      window.removeEventListener('touchcancel', onEnd)
    }
  }, [isMobileDragging])

  const handleResizeMouseDown = (e: React.MouseEvent) => {
    if (!miniRef.current) return
    e.preventDefault()
    e.stopPropagation()
    const rect = miniRef.current.getBoundingClientRect()
    resizeStartRef.current = { x: e.clientX, y: e.clientY, w: rect.width, h: rect.height }
    setIsResizing(true)
  }

  useEffect(() => {
    if (!isResizing) return
    const onMove = (e: MouseEvent) => {
      const start = resizeStartRef.current
      setMiniSize({
        w: Math.min(Math.max(start.w + (e.clientX - start.x), MINI_MIN_W), window.innerWidth - miniPosition.x - 8),
        h: Math.min(Math.max(start.h + (e.clientY - start.y), MINI_MIN_H), window.innerHeight - miniPosition.y - 8),
      })
    }
    const onUp = () => setIsResizing(false)
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [isResizing, miniPosition.x, miniPosition.y])

  // Remember the chosen size across visits (per-viewer convenience only).
  useEffect(() => {
    if (isResizing) return
    try {
      window.localStorage.setItem('nspe.resultsWindowSize', JSON.stringify(miniSize))
    } catch {
      // ignore
    }
  }, [miniSize, isResizing])

  // Count rendered rows (shown vs filtered out) for the filter box. Runs
  // after every render but only sets state when the numbers change.
  // Owner report, 2026-10-18: chat "a lil loose... tricky to scroll
  // sometimes" on mobile, compared against {sample-queries}'s own smoother
  // full-screen scroll. AgentChatView never renders a single `data-result-
  // row` element (it's not a row-filterable result view at all), so for the
  // entire time someone's chatting this ran two full querySelectorAll
  // passes over the results panel's DOM after literally every render —
  // including every keystroke in the composer and every interim speech
  // recognition update while dictating, both of which re-render this
  // component. None of that work was ever used for anything in chat. Skips
  // it outright whenever chat is what's actually showing.
  useLayoutEffect(() => {
    const root = resultsScrollRef.current
    if (!root || agentChatTurns.length > 0 || isComposingChat) return
    const shown = root.querySelectorAll('[data-result-row="shown"]').length
    const total = shown + root.querySelectorAll('[data-result-row="hidden"]').length
    setRowCounts((prev) => (prev.shown === shown && prev.total === total ? prev : { shown, total }))
  })

  const handleBuilderMouseDown = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      setIsBuilderDragging(true)
      setBuilderDragOffset({
        x: e.clientX - builderPosition.x,
        y: e.clientY - builderPosition.y,
      })
    }
  }

  useEffect(() => {
    if (!isBuilderDragging) return

    const move = (e: MouseEvent) => {
      const x = Math.max(0, Math.min(window.innerWidth - 240, e.clientX - builderDragOffset.x))
      const y = Math.max(0, Math.min(window.innerHeight - 60, e.clientY - builderDragOffset.y))
      setBuilderPosition({ x, y })
    }
    const up = () => setIsBuilderDragging(false)
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
    return () => {
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mouseup', up)
    }
  }, [isBuilderDragging, builderDragOffset])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setIsMiniOpen((prev) => !prev)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (sampleMenuRef.current && !sampleMenuRef.current.contains(e.target as Node)) {
        setIsSampleMenuOpen(false)
      }
    }

    window.addEventListener('mousedown', handleClickOutside)
    return () => window.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const runSearchFromInput = () => {
    if (!searchValue.trim()) {
      return
    }

    const trimmedQuery = searchValue.trim().toLowerCase()

    if (trimmedQuery === 'help') {
      setQueryResults(null)
      setH2hResult(null)
      setIsMatchupOpen(false)
      setMatchupResult(null)
      setPitchResult(null)
      setBatTeamResult(null)
      setLastQuery('')
      setQueryError(null)
      setIsMiniOpen(true)
    } else {
      runQuery(searchValue.trim())
      setIsMiniOpen(true)
    }
  }

  const handleRunFromBuilder = (query: string) => {
    setSearchValue('')
    setIsBuilderOpen(false)
    runQuery(query)
    setIsMiniOpen(true)
  }

  const goToPlayerProfile = (slug: string) => {
    setSearchValue('')
    setPlayerNavTouched(false)
    setSyntaxNavTouched(false)
    navigate(`/database/${slug}`)
  }

  // Fills the input for editing (statN/lastN/N/minN values, etc.) — never
  // runs or navigates on its own, per the explicit design call: users must
  // still hit search themselves after customizing the template's values.
  const selectSyntaxSuggestion = (command: string) => {
    setSearchValue(command)
    setSyntaxActiveIndex(0)
    setPlayerSearchActiveIndex(0)
    setPlayerNavTouched(false)
    setSyntaxNavTouched(false)
    setSuppressSyntaxDropdown(true)
    // Close BOTH dropdowns immediately, not just the green one — the filled
    // command text often still loosely matches a player (e.g. "... vs det"
    // still finds that player), which used to leave the cyan profile
    // dropdown sitting open after a selection. Cleared again by the next
    // real keystroke, same as the outside-click dismissal.
    setIsMobileDropdownDismissed(true)
    setIsDesktopDropdownDismissed(true)
    searchInputRef.current?.focus()
  }

  const handleSearchSubmit = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (playerMatches.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setPlayerNavTouched(true)
        setPlayerSearchActiveIndex((i) => (i + 1) % playerMatches.length)
        return
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setPlayerNavTouched(true)
        setPlayerSearchActiveIndex((i) => (i - 1 + playerMatches.length) % playerMatches.length)
        return
      }
      if (e.key === 'Enter') {
        // Only treat Enter as "go to the profile" when that's a deliberate
        // choice — a strict, name-only match (the classic "type a name, hit
        // enter" flow), or the user has actually arrowed through this list.
        // A loose-only match (the typed text is a fuller command that merely
        // contains a player's name, e.g. "james wood vs det" or "derrick
        // henry -slots -ov -career") falls through to run the typed command
        // instead, same as clicking {search} — the whole point of that
        // command was never "show me the profile."
        if (strictPlayerMatches.length > 0 || playerNavTouched) {
          e.preventDefault()
          const match = playerMatches[playerSearchActiveIndex] ?? playerMatches[0]
          goToPlayerProfile(match.entry.slug)
          return
        }
      }
      if (e.key === 'Escape') {
        setSearchValue('')
        return
      }
    }
    if (playerMatches.length === 0 && greenMatches.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSyntaxNavTouched(true)
        setSyntaxActiveIndex((i) => (i + 1) % greenMatches.length)
        return
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSyntaxNavTouched(true)
        setSyntaxActiveIndex((i) => (i - 1 + greenMatches.length) % greenMatches.length)
        return
      }
      if (e.key === 'Enter' && syntaxNavTouched) {
        // Only fires once the user has actually arrowed to a suggestion —
        // a bare Enter with no navigation falls through below and runs
        // whatever is literally typed, same as clicking {search}.
        e.preventDefault()
        const match = greenMatches[syntaxActiveIndex] ?? greenMatches[0]
        selectSyntaxSuggestion(match.displayCommand)
        return
      }
      if (e.key === 'Escape') {
        setSearchValue('')
        return
      }
    }
    if (e.key === 'Enter') {
      e.preventDefault()
      runSearchFromInput()
    }
  }

  const handleSampleCommandSelect = (command: string) => {
    setIsSampleMenuOpen(false)

    if (isMobile) {
      if (!command.trim()) {
        return
      }

      setSearchValue(command)
      runQuery(command)
      setIsMiniOpen(true)
      return
    }

    setSearchValue(command)

    window.requestAnimationFrame(() => {
      if (!searchInputRef.current) {
        return
      }

      searchInputRef.current.focus()
      const cursorPosition = command.length
      searchInputRef.current.setSelectionRange(cursorPosition, cursorPosition)
    })
  }

  const togglePlayerExpanded = (player: string) => {
    setExpandedPlayers((prev) => ({
      ...prev,
      [player]: !prev[player],
    }))
  }

  return (
    <div className="relative w-screen h-screen bg-background overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        {stars.map((star, index) => (
          <span
            key={index}
            className="absolute text-[12px] font-mono select-none"
            style={{
              left: `${star.x}%`,
              top: `${star.y}%`,
              color: star.color,
              opacity: star.opacity,
            }}
          >
            {star.char}
          </span>
        ))}
      </div>

      <div
        className={
          isMobile
            ? 'absolute top-2 left-3 z-20 flex flex-col items-start gap-1 font-mono text-[13px]'
            : 'absolute top-6 left-6 z-20 flex flex-col items-start gap-1 font-mono text-[17px]'
        }
      >
        {/* {preview} dropped — no longer needed. Bordered like the power-
            rankings team-code box (RankingTile in WorldCupApp.tsx), same
            shape, terminal green instead of that box's cyan. Now the site's
            uniform home link/logo (see HomeLogoLink) — this is already the
            homepage, so clicking it is a no-op, but it stays the same
            component (glow included) rather than a special-cased plain
            span, so there's exactly one "what does our logo look like"
            definition site-wide. */}
        <HomeLogoLink />
        {/* {sample-queries} moved to above the search bar's left edge on
            mobile (mirrors {pocket} on the right) — see the search block
            below. {pocket} moved there too, on both platforms. */}
        {/* {tutorial} moved into the query builder panel's own header — it
            walks through the query builder specifically, not the site as a
            whole, so it belongs on that panel rather than up here (a
            site-wide tutorial is a separate, future thing). */}
      </div>

      {/* {under.construction} tag — top center, between the logo and
          {log-in} (see SITE_UNDER_CONSTRUCTION). Amber rather than the
          site's cyan/green so it reads as a status notice, not a link. */}
      {SITE_UNDER_CONSTRUCTION && (
        <div
          role="status"
          className={`absolute left-1/2 -translate-x-1/2 z-20 rounded border font-mono font-bold whitespace-nowrap select-none ${
            isMobile ? 'top-[26px] px-2 py-0.5 text-[11px]' : 'top-6 px-3 py-1 text-[13px]'
          }`}
          style={{
            color: 'oklch(0.86 0.16 85)',
            borderColor: 'oklch(0.86 0.16 85 / 0.55)',
            backgroundColor: 'oklch(0.86 0.16 85 / 0.08)',
          }}
        >
          {'{under.construction}'}
        </div>
      )}

      <div
        className={
          isMobile
            ? 'absolute top-6 right-3 z-20 flex items-center gap-2 whitespace-nowrap'
            : 'absolute top-6 right-6 z-20 flex items-center gap-3'
        }
        ref={sampleMenuRef}
      >
        {/* {tutorial} and {sample-queries} moved down next to {glossary} —
            see the bottom-row group near the leaderboard panel. Desktop
            {charts}/{nfl.season} now sit in that bottom row too, and
            {pocket} sits above the search bar's right edge (see below).
            Mobile's {charts} moved off the homepage entirely — it's now the
            top-right link on the power-rankings page instead (WorldCupApp.tsx),
            replacing {nfl.playoffs} there for now. */}

        {/* Mobile drops {sign-up} — {log-in} leads to the same place ("don't
            have an account? sign up") — this slot used to also hold {charts}
            on mobile, now moved (see above). */}
        {!isMobile && !user && (
          <a
            href={SITE_UNDER_CONSTRUCTION ? undefined : '/signup'}
            aria-disabled={SITE_UNDER_CONSTRUCTION || undefined}
            title={SITE_UNDER_CONSTRUCTION ? UC_TITLE : undefined}
            className="font-mono font-bold text-[14px] underline hover:opacity-80 transition-opacity whitespace-nowrap"
            style={ucStyle({ color: 'oklch(0.85 0.15 195)' })}
          >
            {'{sign-up}'}
          </a>
        )}

        {/* Signed in -> the user's handle (falls back to "account" until the
            username load resolves, or if one hasn't been set yet) linking to
            /account, replacing {log-in} — this page never checked auth state
            before, so both buttons stayed up even mid-session. */}
        <a
          href={user ? '/account' : '/login'}
          className="font-mono font-bold text-[14px] underline hover:opacity-80 transition-opacity whitespace-nowrap"
          style={{ color: 'oklch(0.85 0.15 195)' }}
        >
          {user ? `{${username ?? 'account'}}` : '{log-in}'}
        </a>
      </div>

      <PocketsModal
        open={isPocketsOpen}
        onClose={() => setIsPocketsOpen(false)}
        onOpenPocket={openPocketSnapshot}
        refreshKey={pocketsRefreshKey}
      />
      <QueryBuilderTutorial
        open={isTutorialOpen}
        onClose={() => setIsTutorialOpen(false)}
        openBuilder={() => setIsBuilderOpen(true)}
        closeBuilder={() => setIsBuilderOpen(false)}
        resetBuilder={clearPersistedBuilderState}
      />
      <SampleQueriesModal open={isSampleQueriesOpen} onClose={() => setIsSampleQueriesOpen(false)} />
      <LearnNspeModal
        open={isLearnOpen}
        onClose={() => setIsLearnOpen(false)}
        onStartTour={() => setIsSiteTourOpen(true)}
      />
      <SiteTour open={isSiteTourOpen} onClose={() => setIsSiteTourOpen(false)} />
      <H2hStaffOverlay open={isH2hStaffOpen} onClose={() => setIsH2hStaffOpen(false)} payload={h2hResult} />
      <MatchupInsightOverlay open={isMatchupOpen} onClose={() => setIsMatchupOpen(false)} payload={matchupResult} />
      {/* {sample-commands}'s scripted-typing demo is shelved (not deleted) in
          favor of {sample-queries} above — no entry point triggers this open
          anymore, kept mounted only so it's easy to revisit later. */}
      <AutoDemo
        open={isSampleDemoOpen}
        onClose={() => setIsSampleDemoOpen(false)}
        renderResults={(results, command) => {
          const sanitized = sanitizeQueryForApi(command)
          const sport = sanitized.split(/\s+/)[0]
          const payload = { sport, query: sanitized, results } as Record<string, unknown>
          const MAX_DEMO_ROWS = 7

          // NFL explosive trend (contains 'long') — or NFL compute with value/games shape
          const firstR = results[0] as Record<string, unknown> | undefined
          const isNflCompute = sport === 'nfl' && firstR?.value != null && firstR?.games != null
          if (isNflExplosivePayload(payload) || isNflCompute) {
            return <NflExplosiveView payload={payload as NflExplosivePayload} />
          }

          // Shape B: matches array contains full game-stat objects (no 'val' shortcut)
          const firstMatch = Array.isArray(firstR?.matches) && (firstR!.matches as unknown[]).length > 0
            ? (firstR!.matches as Record<string, unknown>[])[0]
            : null
          const isFullGameStats = firstMatch != null && !('val' in firstMatch) && !('yards' in firstMatch)
          if (isFullGameStats) {
            const rows = results.slice(0, MAX_DEMO_ROWS)
            const overflow = results.length - MAX_DEMO_ROWS
            return (
              <div>
                {rows.map((row, i) => {
                  if (!row || typeof row !== 'object') return null
                  const r = row as Record<string, unknown>
                  const player = normalizeDisplayPlayer(String(r.player ?? ''))
                  const met = Number(r.met_count ?? r.met ?? 0)
                  const matches = Array.isArray(r.matches) ? (r.matches as Record<string, unknown>[]) : []
                  const matchLine = matches.slice(0, 3)
                    .map((m) => {
                      const v = demoMatchValue(m, sanitized)
                      const d = demoMatchDate(m)
                      return v != null && d ? `${v} ${d}` : null
                    })
                    .filter(Boolean)
                    .join('  ·  ')
                  return (
                    <div key={i} className="py-1.5 border-b" style={{ borderColor: 'oklch(0.22 0 0)' }}>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[13px]" style={{ color: 'oklch(0.90 0.18 195)' }}>{player}</span>
                        <span className="font-mono text-[13px]">
                          <span className="font-bold" style={{ color: 'oklch(0.85 0.15 145)' }}>met={met}</span>
                        </span>
                      </div>
                      {matchLine && (
                        <div className="mt-0.5 pl-2 font-mono text-[11px]" style={{ color: 'oklch(0.92 0 0)' }}>
                          {matchLine}
                        </div>
                      )}
                    </div>
                  )
                })}
                {overflow > 0 && <div className="pt-1.5 font-mono text-[11px]" style={{ color: 'oklch(0.92 0 0)' }}>+ {overflow} more</div>}
              </div>
            )
          }

          // Standard (NBA / MLB / NHL / NFL per-game) — simplified {val,date} match shape
          const normalized = normalizeQueryResults(payload, sanitized).slice(0, MAX_DEMO_ROWS)
          const overflow = results.length - MAX_DEMO_ROWS
          if (normalized.length === 0) {
            return <div className="font-mono text-[12px]" style={{ color: 'oklch(0.92 0 0)' }}>no results</div>
          }
          const demoStatCtx = detectStatContext(payload, sanitized)
          const demoStatLabel = demoStatCtx ? demoStatCtx.unitLabel ?? statDisplayLabel(demoStatCtx.sport, demoStatCtx.stat) : ''
          return (
            <div>
              {normalized.map((result, i) => {
                const isTrendRow = result.hasMatchArray ?? Boolean(result.matchDetails && result.matchDetails.length > 0)
                const isSingleDayWindow = isTrendRow && result.windowSize === 1 && result.matchDetails?.length === 1
                const badge = isSingleDayWindow
                  ? `${result.matchDetails![0].value}${result.matchDetails![0].statLabel} ${result.matchDetails![0].date}`
                  : isTrendRow
                  ? `met=${result.total}`
                  : demoStatLabel
                  ? `${result.total}${demoStatLabel}`
                  : result.total
                return (
                <div key={i} className="py-1.5 border-b" style={{ borderColor: 'oklch(0.22 0 0)' }}>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[13px]" style={{ color: 'oklch(0.90 0.18 195)' }}>
                      {result.player}
                    </span>
                    <span
                      className="font-mono font-bold text-[13px] ml-4 shrink-0 px-2 py-0.5 rounded"
                      style={{ backgroundColor: 'oklch(0.22 0 0)', color: 'oklch(0.85 0.15 145)' }}
                    >
                      {badge}
                    </span>
                  </div>
                  {result.matchDetails && result.matchDetails.length > 0 && (
                    <div className="mt-0.5 pl-2 font-mono text-[11px]" style={{ color: 'oklch(0.92 0 0)' }}>
                      {result.matchDetails.map((m) => `${m.value}${m.statLabel} ${m.date}`).join('  ·  ')}
                    </div>
                  )}
                </div>
                )
              })}
              {overflow > 0 && (
                <div className="pt-1.5 font-mono text-[11px]" style={{ color: 'oklch(0.92 0 0)' }}>
                  + {overflow} more
                </div>
              )}
            </div>
          )
        }}
      />

      {false && isMobile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(0,0,0,0.78)', whiteSpace: 'normal' }}
          role="dialog"
          aria-modal="true"
          aria-label="Sample commands"
        >
          <div
            className="w-full max-w-[640px] max-h-[92vh] overflow-y-auto rounded-lg"
            style={{
              backgroundColor: 'oklch(0.12 0 0)',
              border: '1px solid oklch(0.28 0 0)',
              color: 'oklch(0.88 0 0)',
              fontFamily: 'monospace',
              whiteSpace: 'normal',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-center justify-between px-5 py-3 sticky top-0"
              style={{
                backgroundColor: 'oklch(0.18 0 0)',
                borderBottom: '1px solid oklch(0.28 0 0)',
              }}
            >
              <span
                className="font-mono font-bold text-[14px]"
                style={{ color: 'oklch(0.85 0.15 195)' }}
              >
                {'{sample-commands}'}
              </span>
              <button
                type="button"
                onClick={() => setIsSampleMenuOpen(false)}
                className="font-mono text-[14px] hover:opacity-70 transition-opacity"
                style={{ color: 'oklch(0.85 0.15 195)' }}
                aria-label="Close sample commands"
              >
                ✕
              </button>
            </div>
            <div className="p-5">
              <div
                className="text-[11px] leading-relaxed mb-3"
                style={{ color: 'oklch(0.92 0 0)' }}
              >
                Tap a command to prefill the search bar.
              </div>
              <div className="flex flex-col gap-1">
                {SAMPLE_COMMANDS.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => !sample.comingSoon && handleSampleCommandSelect(sample.command)}
                    disabled={Boolean(sample.comingSoon)}
                    className="block w-full rounded px-3 py-3 text-left font-mono text-[13px] transition-opacity"
                    style={{
                      color: sample.comingSoon ? 'oklch(0.92 0 0)' : 'oklch(0.90 0.18 195)',
                      backgroundColor: sample.comingSoon ? 'transparent' : 'oklch(0.18 0 0)',
                      opacity: sample.comingSoon ? 0.8 : 1,
                      cursor: sample.comingSoon ? 'not-allowed' : 'pointer',
                      whiteSpace: 'normal',
                      wordBreak: 'break-word',
                    }}
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* h2h results take over the full viewport — requested 2026-10-02 as
          the one result type that should, everything else keeps the normal
          draggable/resizable (desktop) or compact (mobile) panel below.
          Dragging/resizing a panel that already fills the screen has
          nothing to do, so the header's drag handlers and the resize handle
          are both skipped in this mode rather than left wired to no-op. */}
      {isMiniOpen && (() => {
        // Full-screen H2H stays full-screen on mobile (it already has
        // nowhere else to put the room) but desktop's own version of it
        // read as too aggressive (reported 2026-10-13) — most of the
        // screen, not literally all of it, same "large floating panel"
        // feel the rest of the desktop results panel already has, just
        // bigger. A visible gutter around the edges (not draggable or
        // resizable, like the plain full-screen case — just a fixed, large
        // size) is what keeps it from reading as a takeover.
        const isH2hFullScreen = Boolean(h2hResult) && isMobile
        const isH2hLarge = Boolean(h2hResult) && !isMobile
        // Chat (agentChatTurns) gets the same full-screen treatment as H2H
        // on mobile (reported 2026-10-17) — the cramped floating-panel size
        // was the worst fit for a conversational, scroll-heavy surface with
        // its own follow-up input box, and exiting no longer loses the
        // conversation (✕ parks it, {resume}/{return to chat} bring it right
        // back — see parkedChatTurns), so there's no cost to taking the
        // whole screen the way there would've been before that existed.
        // Desktop keeps the normal floating-panel size; this is mobile-only.
        const isChatFullScreen = agentChatTurns.length > 0 && isMobile
        const isMobileFullScreen = isH2hFullScreen || isChatFullScreen
        return (
        <div
          ref={miniRef}
          className={isMobileFullScreen
            ? 'fixed inset-0 z-30 flex flex-col overflow-hidden'
            : isH2hLarge
            ? 'fixed z-30 flex flex-col rounded-lg shadow-2xl overflow-hidden'
            : isMobile
            ? 'fixed z-30 rounded-lg shadow-2xl overflow-hidden'
            : 'absolute z-30 flex flex-col rounded-lg shadow-2xl overflow-hidden'
          }
          style={isMobileFullScreen
            ? { backgroundColor: 'oklch(0.15 0 0)' }
            : isH2hLarge
            ? {
                // Owner ask, 2026-10-29: the bottom gamelog row needed more
                // scrolling than felt right to reach. This is sport-wide —
                // H2hView (and this isH2hLarge sizing) is shared by every
                // sport's h2h, not an NBA-only view — so a small gutter trim
                // here covers all of them. Still a gutter, not full-screen
                // (see the 2026-10-13 comment above); just a slightly
                // smaller one than before (4vh/4vw -> 2.5vh/3vw).
                top: '2.5vh',
                left: '3vw',
                width: '94vw',
                height: '95vh',
                backgroundColor: 'oklch(0.15 0 0)',
                border: '1px solid oklch(0.30 0 0)',
              }
            : isMobile
            ? {
                left: `${(mobileMiniPosition ?? { x: 8, y: 8 }).x}px`,
                top: `${(mobileMiniPosition ?? { x: 8, y: 8 }).y}px`,
                width: 'calc(100vw - 16px)',
                maxHeight: 'calc(100dvh - 80px)',
                backgroundColor: 'oklch(0.15 0 0)',
                border: '1px solid oklch(0.30 0 0)',
              }
            : {
                left: `${miniPosition.x}px`,
                top: `${miniPosition.y}px`,
                width: `${miniSize.w}px`,
                ...(miniSize.h != null ? { height: `${miniSize.h}px` } : { maxHeight: '74vh' }),
                backgroundColor: 'oklch(0.15 0 0)',
                border: '1px solid oklch(0.30 0 0)',
                userSelect: isResizing ? 'none' : undefined,
              }
          }
        >
          <div
            // Two stacked rows on mobile (owner report, 2026-10-28,
            // screenshot: a long wrapped command title and the button
            // cluster sharing one `items-center` row left them visually
            // interleaved — the buttons, vertically centered against the
            // whole multi-line title block, landed mid-sentence instead of
            // reading as a separate control row). Desktop's title rarely
            // wraps at this panel's width, so it keeps the single
            // space-between row.
            className={isMobile ? 'flex flex-col flex-none gap-2 px-5 py-3 select-none' : 'flex flex-none items-center justify-between px-5 py-3 select-none'}
            style={{
              backgroundColor: 'oklch(0.18 0 0)',
              borderBottom: '1px solid oklch(0.30 0 0)',
              // touchAction: 'none' is only for the draggable floating-panel
              // header (stops the page scrolling behind a drag gesture) —
              // dragging's disabled outright in full-screen mode (see
              // onTouchStart below), so this stays unset there instead of
              // sitting on the header for no reason right next to a
              // scrollable body it isn't needed for.
              touchAction: isMobileFullScreen ? undefined : 'none',
            }}
            onMouseDown={isMobileFullScreen || isH2hLarge ? undefined : handleMouseDown}
            onTouchStart={isMobileFullScreen ? undefined : isMobile ? handleMobileHeaderTouchStart : undefined}
          >
            <span className="font-mono font-bold text-[14px]" style={{ color: 'oklch(0.85 0.15 195)' }}>
              {h2hResult
                ? `${lastQuery} — h2h`
                : pitchResult
                ? `${lastQuery} — pitch`
                : batTeamResult
                ? `${lastQuery} — team`
                : bvpResult
                ? `${lastQuery} — bvp`
                : refResult
                ? `${lastQuery} — ref`
                : teamLeadersResult
                ? `${lastQuery} — team leaders`
                : teammateSplitResult
                ? `${lastQuery} — teammate split`
                : quarterMatchupResult
                ? `${lastQuery} — quarter`
                : quarterLeagueResult
                ? `${lastQuery} — quarter`
                : dateBoxScoreResult
                ? `${lastQuery} — box score`
                : weekTeamResult
                ? `${lastQuery} — team week`
                : reportLeaderboardResult
                ? `${lastQuery} — report`
                : playerReportResult
                ? `${lastQuery} — player report`
                : nflExplosiveResult
                ? `${lastQuery} — explosive · ${resultCountText(nflExplosiveResult.results.length)}`
                : parlayResult
                ? `${lastQuery} — parlay`
                : playerLegsResult
                ? `${lastQuery} — legs`
                : playerSlotsResult
                ? `${lastQuery} — slots`
                : teamSlotsResult
                ? `${lastQuery} — team slots`
                : explosiveOverviewResult
                ? `${lastQuery} — explosive overview`
                : overviewScopesResult
                ? `${lastQuery} — overview`
                : overviewStatNResult
                ? formatOverviewHeaderQuery(lastQuery)
                : overviewStatNGenericResult
                ? formatOverviewHeaderQuery(lastQuery)
                : pvpResult
                ? `${lastQuery} — pvp`
                : statsOverviewResult || mlbOverviewResult
                ? `${lastQuery} — overview`
                : hrResult
                ? `${lastQuery} — hr · ${resultCountText(hrResult.results.length)}`
                : firstPaResult
                ? `${lastQuery} — first pa · ${resultCountText(firstPaResult.results.length)}`
                : teamRunsResult
                ? `${lastQuery} — team runs · ${resultCountText(teamRunsResult.results.length)}`
                // A chat turn's own queryResults is always set to [] (see
                // runQuery/askFollowup) so it could never fall into this
                // view's own branch — but [] is still truthy, so without this
                // check it fell through to the generic "0results" suffix
                // below regardless of how much real content the answer
                // actually had (screenshot, 2026-10-17: a full table + real
                // numbers, header still claimed "0results"). No row count
                // applies to a conversational answer at all, so this drops
                // the suffix entirely rather than inventing a number
                // (turn count, answer length) nothing asked for.
                : agentChatTurns.length > 0
                ? lastQuery
                // {chat}-opened, nothing asked yet (see isComposingChat) —
                // there's no lastQuery to show at all until the first
                // message lands, so this gets its own title rather than
                // falling through to the empty-state legend.
                : isComposingChat
                ? 'new chat'
                : queryResults
                ? `${lastQuery} — ${queryResults.length}results`
                : 'NSPE — Command Legend'}
            </span>
            <div className={isMobile ? 'flex items-center justify-end gap-3 flex-none flex-wrap' : 'flex items-center gap-3 flex-none'}>
              {/* {return to chat}: back to a parked conversation (see
                  parkedChatTurns' comment) without losing it or re-asking.
                  Shown whenever one's parked and not already showing —
                  works identically whether what's currently on screen is a
                  normal result or an error/render-gap one, since it lives in
                  the shared header rather than any one view. */}
              {parkedChatTurns && agentChatTurns.length === 0 && (
                <button
                  type="button"
                  onClick={returnToChat}
                  className="font-mono font-bold text-[12px] underline hover:opacity-80 transition-opacity"
                  style={{ color: 'oklch(0.85 0.15 195)' }}
                >
                  {'{return to chat}'}
                </button>
              )}
              {/* {return to builder}: reopens the query builder panel without
                  touching isMiniOpen, so these results stay open underneath
                  it (owner ask, 2026-10-27 — users had to close out of
                  results and re-enter every selection from scratch to run
                  another query). QueryBuilder already persists every field
                  to localStorage on change and reloads it on mount (see
                  loadPersistedState in QueryBuilder.tsx), so this alone is
                  enough to make prior selections "static" too — there was
                  no missing persistence logic, just no way back in. Always
                  shown here (not conditioned on how the current result was
                  run), same as {pocket} right next to it. */}
              <button
                type="button"
                onClick={() => {
                  setIsBuilderOpen(true)
                  // Desktop's builder is a floating panel that can sit right
                  // on top of the results window — leaving both open read
                  // as cluttered/overlapping (owner report, 2026-10-28), so
                  // this closes results out from under it there. Mobile's
                  // builder is a full-screen takeover that already fully
                  // covers the results panel on its own, and its own
                  // "‹ back" button relies on isMiniOpen still being true to
                  // land back on these same results — closing it here too
                  // would break that return path for no visual benefit.
                  if (!isMobile) setIsMiniOpen(false)
                }}
                className="font-mono font-bold text-[12px] underline hover:opacity-80 transition-opacity"
                style={{ color: 'oklch(0.85 0.15 195)' }}
              >
                {'{return to builder}'}
              </button>
              {pocketNote && (
                <span
                  className="font-mono text-[11px]"
                  style={{ color: pocketNote.ok ? 'oklch(0.78 0.18 145)' : 'oklch(0.70 0.18 25)' }}
                >
                  {pocketNote.text}
                </span>
              )}
              {/* {pocket}: save this result. Greyed for logged-out users (click
                  sends them to log in) and while there's nothing saveable —
                  no payload yet, still loading, or a result that came back
                  empty. */}
              <button
                type="button"
                onClick={handleSavePocket}
                disabled={isSavingPocket || isLoading || !lastPayload}
                title={user ? 'Save this result to your pockets' : 'Log in to save pockets'}
                className="font-mono font-bold text-[12px] underline hover:opacity-80 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ color: 'oklch(0.78 0.18 145)', opacity: user ? undefined : 0.45 }}
              >
                {isSavingPocket ? 'saving…' : '{pocket}'}
              </button>
              <button
                onClick={() => setIsMiniOpen(false)}
                className="font-mono text-[14px] hover:opacity-70 transition-opacity"
                style={{ color: 'oklch(0.85 0.15 195)' }}
              >
                ✕
              </button>
            </div>
          </div>

          <div
            ref={resultsScrollRef}
            className={`overflow-y-auto px-5 pb-4 space-y-3 ${isMobileFullScreen ? 'flex-1 min-h-0' : isMobile ? 'max-h-[calc(100dvh-130px)]' : 'flex-1 min-h-0'}`}
            // Owner report, 2026-10-18: full-screen mobile (chat especially)
            // read as "a lil loose... tricky to scroll sometimes" next to
            // {sample-queries}'s smoother full-screen scroll — one real
            // difference between them is scroll chaining: once this
            // container hits its own top/bottom, a mobile browser's default
            // behavior lets the overscroll bleed into (and rubber-band) the
            // page behind a `fixed` panel, which can read as the scroll
            // "catching" or misbehaving right at the edges. `contain` stops
            // the gesture there instead of handing it off.
            style={isMobileFullScreen ? { overscrollBehavior: 'contain' } : undefined}
          >
            {/* Required "never merge silently" transparency for a follow-up
                question — the header above already shows the full rewritten
                sentence, this line makes explicit that it was inferred, not
                typed, and names what carried over. */}
            {followupSummary && !isLoading && (
              <div className="pt-3 font-mono text-[11px]" style={{ color: 'oklch(0.55 0.10 195)' }}>
                {followupSummary}
              </div>
            )}
            {(rowCounts.total > 0 || resultsFilter) && !isLoading && (
              <div
                className="sticky top-0 z-10 -mx-5 px-5 pt-3 pb-2"
                style={{ backgroundColor: 'oklch(0.15 0 0)' }}
              >
                <div
                  className="flex items-center gap-2 rounded px-3 py-1.5 font-mono text-[12px]"
                  style={{ backgroundColor: 'oklch(0.12 0 0)', border: '1px solid oklch(0.30 0 0)' }}
                >
                  <input
                    type="text"
                    value={resultsFilter}
                    onChange={(e) => setResultsFilter(e.target.value)}
                    placeholder="filter players or teams…"
                    aria-label="Filter results by player or team"
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    className="min-w-0 flex-1 bg-transparent outline-none"
                    style={{ color: 'oklch(0.90 0 0)', fontSize: isMobile ? '16px' : undefined }}
                  />
                  {resultsFilter && (
                    <>
                      <span style={{ color: 'oklch(0.92 0 0)' }}>{`${rowCounts.shown}/${rowCounts.total}`}</span>
                      <button
                        type="button"
                        onClick={() => setResultsFilter('')}
                        aria-label="Clear filter"
                        className="hover:opacity-70 transition-opacity"
                        style={{ color: 'oklch(0.85 0.15 195)' }}
                      >
                        ✕
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
            <ResultsFilterContext.Provider value={resultsFilter}>
            <div className={`space-y-3 ${rowCounts.total > 0 || resultsFilter ? '' : 'pt-4'}`}>
            {pocketSnapshot && !isLoading && (
              <div
                className="flex items-center justify-between gap-3 font-mono text-[11px] rounded px-3 py-1.5"
                style={{ color: 'oklch(0.92 0 0)', backgroundColor: 'oklch(0.20 0 0)', border: '1px solid oklch(0.30 0 0)' }}
              >
                <span>
                  saved pocket · {new Date(pocketSnapshot.savedAt).toLocaleDateString(undefined, { month: 'numeric', day: 'numeric', year: '2-digit' })}
                </span>
                <button
                  type="button"
                  onClick={() => runQuery(lastQuery)}
                  className="underline hover:opacity-80 transition-opacity"
                  style={{ color: 'oklch(0.78 0.18 145)' }}
                >
                  {'{re-run live}'}
                </button>
              </div>
            )}
            {isLoading ? (
              <div className="text-center py-8 font-mono text-[13px]" style={{ color: 'oklch(0.92 0 0)' }}>
                <LoadingMessage query={lastQuery} />
              </div>
            ) : queryGate ? (
              <QueryGateNotice gate={queryGate} isLoggedIn={Boolean(user)} onRetry={() => runQuery(lastQuery)} />
            ) : agentChatTurns.length > 0 || isComposingChat ? (
              <AgentChatView
                turns={agentChatTurns}
                onRunCommand={(cmd) => runQuery(cmd)}
                onAskFollowup={submitChatMessage}
                isFollowupLoading={agentChatTurns.length === 0 ? isLoading : isFollowupLoading}
              />
            ) : h2hResult ? (
              <H2hView payload={h2hResult} />
            ) : teamH2hResult ? (
              <TeamH2hView payload={teamH2hResult} />
            ) : pitchResult ? (
              <MlbPitchH2hView payload={pitchResult} query={lastQuery} />
            ) : fpvResult && SHOW_PITCHER_FPV ? (
              <MlbPitchFpvView payload={fpvResult} />
            ) : batTeamResult ? (
              <MlbBatTeamView payload={batTeamResult} />
            ) : bvpResult ? (
              <MlbBvpPitcherView payload={bvpResult} />
            ) : refResult ? (
              <RefView payload={refResult} />
            ) : teamLeadersResult ? (
              <NflTeamLeadersView payload={teamLeadersResult} />
            ) : teammateSplitResult ? (
              <NflTeammateSplitView payload={teammateSplitResult} />
            ) : quarterMatchupResult ? (
              <NflQuarterMatchupView payload={quarterMatchupResult} />
            ) : quarterLeagueResult ? (
              <NflQuarterLeagueView payload={quarterLeagueResult} />
            ) : dateBoxScoreResult ? (
              <DateBoxScoreView payload={dateBoxScoreResult} />
            ) : weekTeamResult ? (
              <NflWeekTeamView payload={weekTeamResult} />
            ) : teamOverviewResult ? (
              <MlbTeamOverviewView payload={teamOverviewResult} />
            ) : reportLeaderboardResult ? (
              <MlbReportLeaderboardView payload={reportLeaderboardResult} />
            ) : playerReportResult ? (
              <MlbPlayerReportView payload={playerReportResult} />
            ) : nflExplosiveResult ? (
              <NflExplosiveView payload={nflExplosiveResult} />
            ) : parlayResult ? (
              <NflParlayView payload={parlayResult} />
            ) : playerLegsResult ? (
              <NflPlayerLegsView payload={playerLegsResult} />
            ) : playerSlotsResult ? (
              <NflPlayerSlotsView payload={playerSlotsResult} />
            ) : teamSlotsResult ? (
              <NflTeamSlotsView payload={teamSlotsResult} />
            ) : explosiveOverviewResult ? (
              <ExplosiveOverviewView payload={explosiveOverviewResult} />
            ) : overviewScopesResult ? (
              <NflOverviewScopesView payload={overviewScopesResult} />
            ) : overviewStatNResult ? (
              <NflOverviewStatNView payload={overviewStatNResult} query={lastQuery} />
            ) : overviewStatNGenericResult ? (
              <OverviewStatNGenericView payload={overviewStatNGenericResult} />
            ) : pvpResult ? (
              <PvpView payload={pvpResult} />
            ) : statsOverviewResult ? (
              <StatsOverviewView payload={statsOverviewResult} />
            ) : mlbOverviewResult ? (
              <MlbOverviewBattingView payload={mlbOverviewResult} />
            ) : hrResult ? (
              <MlbHrView payload={hrResult} />
            ) : firstPaResult ? (
              <MlbFirstPaTrendView payload={firstPaResult} />
            ) : teamRunsResult ? (
              <MlbTeamRunsView payload={teamRunsResult} />
            ) : nflTeamYardsResult ? (
              <NflTeamYardsView payload={nflTeamYardsResult} />
            ) : nbaVsEveryTeamResult ? (
              <NbaVsEveryTeamView payload={nbaVsEveryTeamResult} />
            ) : nhlVsGoaliePairingResult ? (
              <NhlVsGoaliePairingView payload={nhlVsGoaliePairingResult} />
            ) : nflTeamOverviewResult ? (
              <NflTeamOverviewView payload={nflTeamOverviewResult} />
            ) : nflTeamPtsLeaderboardResult ? (
              <NflTeamPtsLeaderboardView payload={nflTeamPtsLeaderboardResult} />
            ) : powerRankingsResult ? (
              <PowerRankingsView payload={powerRankingsResult} />
            ) : queryResults === null ? (
              <div className="text-center py-8 font-mono text-[13px]" style={{ color: 'oklch(0.92 0 0)' }}>
                Build a query to begin
              </div>
            ) : queryResults.length === 0 ? (
              <div className="text-center py-8 font-mono text-[13px] space-y-2" style={{ color: 'oklch(0.92 0 0)' }}>
                <div>No results found</div>
                {queryError && <div>{queryError}</div>}
              </div>
            ) : (
              queryResults.map((result, index) => {
                const hasStreakDetails = Boolean(result.streakDetails && result.streakDetails.length > 0)
                const hasMatchDetails = Boolean(result.matchDetails && result.matchDetails.length > 0)
                // Trend rows report how many games met the threshold —
                // "met=N", never a stat unit (that number isn't a stat
                // total). Only a bare compute total gets "N unit". Keyed off
                // hasMatchArray (did the raw row have a per-game match array
                // at all), NOT hasMatchDetails — some trend-shaped engines'
                // per-match values don't parse yet (see QueryResult's
                // hasMatchArray doc), and a parsing gap must never make a
                // trend row look like a compute row.
                const isTrendRow = result.hasMatchArray ?? hasMatchDetails
                // A single-day window (-yst) only ever has one possible
                // match — "met=1" is meaningless (there was only one day to
                // check). Show that match's value+date directly instead, and
                // skip the expand affordance since there's nothing further
                // to drill into beyond what the badge already shows.
                const isSingleDayWindow = isTrendRow && result.windowSize === 1 && result.matchDetails?.length === 1
                const canExpand = !isSingleDayWindow && (hasStreakDetails || hasMatchDetails)
                // Collapsed by default — only expands once a user explicitly
                // asks for the full per-game breakdown, rather than jumbling
                // every qualifying game into the row up front. Backend match
                // arrays are chronological ascending in every shape seen so
                // far (h2h, HR trend, first-PA), so the last element is the
                // most recent game.
                const isExpanded = canExpand ? Boolean(expandedPlayers[result.player]) : false
                const latestMatch = hasMatchDetails ? result.matchDetails![result.matchDetails!.length - 1] : null
                // Streak-only rows (mode: -streakN, e.g. "trend-streak")
                // have no match array at all — isTrendRow is false for
                // them, and result.total is just the backend's raw streak
                // *count* (almost always 1), not a stat value. Showing
                // "1tb" there is meaningless — every row reads identically
                // regardless of how long the actual streak was. Show the
                // most recent streak's length/dates instead, same "latest
                // wins" convention as match-based trends.
                const latestStreak = hasStreakDetails ? result.streakDetails![result.streakDetails!.length - 1] : null
                const resultBadge = isSingleDayWindow
                  ? `${result.matchDetails![0].value}${result.matchDetails![0].statLabel} ${result.matchDetails![0].date}`
                  : isTrendRow && latestMatch
                  ? `${latestMatch.value}${latestMatch.statLabel} ${latestMatch.date}`
                  : isTrendRow
                  ? // Per-match values didn't parse (e.g. -rr/-pr/-any combo
                    // stats — see the conversation this was flagged in), so
                    // there's no latest-match value/date to show. met=N/window
                    // stays the safe fallback rather than fabricating a unit —
                    // the window is included so the scope isn't lost just
                    // because the per-match breakdown didn't parse.
                    formatMet(result.total, result.windowSize)
                  : !isTrendRow && latestStreak
                  ? `${latestStreak.length} game streak`
                  : queryResultsStatLabel
                  ? `${result.total}${queryResultsStatLabel}`
                  : result.total
                // A tiny lowercase header sits above the badge so "the number
                // on the right" is never ambiguous between a met-count and an
                // actual stat value — only shown when the badge itself is a
                // value/date (met=N alone, or a bare compute total, already
                // reads fine standalone).
                const resultBadgeHeader = isSingleDayWindow
                  ? 'latest'
                  : isTrendRow && latestMatch
                  ? `${formatMet(result.total, result.windowSize)} · latest`
                  : !isTrendRow && latestStreak
                  ? `${latestStreak.start} - ${latestStreak.end}`
                  : null

                return (
                  <ResultRow
                    key={index}
                    label={
                      <>
                        {result.team ? (
                          <>
                            <span style={{ color: 'oklch(0.70 0.10 195)' }}>{result.team}</span>
                            <span style={{ color: 'oklch(0.92 0 0)' }}>{' — '}</span>
                          </>
                        ) : null}
                        {result.player}
                      </>
                    }
                    badgeHeader={resultBadgeHeader}
                    badgeValue={String(resultBadge)}
                    expanded={isExpanded}
                    onToggle={canExpand ? () => togglePlayerExpanded(result.player) : undefined}
                    ariaLabel={canExpand ? `Toggle details for ${result.player}` : undefined}
                  >
                    {hasStreakDetails && result.streakDetails && (
                      <>
                        {result.streakDetails.map((detail, detailIndex) => (
                          <div
                            key={`${result.player}-streak-${detailIndex}`}
                            className="font-mono text-[12px]"
                            style={{ color: 'oklch(0.92 0 0)' }}
                          >
                            {`${detail.length} game streak ${detail.start} - ${detail.end}`}
                          </div>
                        ))}
                      </>
                    )}

                    {hasMatchDetails && result.matchDetails && (
                      <MatchDetailsBox
                        header={isTrendRow ? formatMet(result.total, result.windowSize) : null}
                        details={result.matchDetails}
                      />
                    )}
                  </ResultRow>
                )
              })
            )}
            {resultsFilter && rowCounts.total > 0 && rowCounts.shown === 0 && !isLoading && (
              <div className="text-center py-6 font-mono text-[13px]" style={{ color: 'oklch(0.92 0 0)' }}>
                {`No players or teams match "${resultsFilter.trim()}"`}
              </div>
            )}
            </div>
            </ResultsFilterContext.Provider>
          </div>
          {!isMobile && !isH2hFullScreen && !isH2hLarge && (
            <div
              onMouseDown={handleResizeMouseDown}
              role="separator"
              aria-label="Resize results window"
              title="Drag to resize"
              className="absolute bottom-0 right-0 z-20 h-5 w-5 cursor-nwse-resize"
              style={{
                background:
                  'linear-gradient(135deg, transparent 0 55%, oklch(0.55 0.07 195) 55% 62%, transparent 62% 72%, oklch(0.55 0.07 195) 72% 79%, transparent 79%)',
              }}
            />
          )}
        </div>
        )
      })()}

      {/* Stacking: this wrapper deliberately creates no stacking context
          (relative, no z-index), so it paints at the base layer — under
          {leaderboard}/{charts}/{nfl.season} (z-20), which stay solid over
          the search/build buttons and hint line. Only the search dropdowns
          (z-[25]) rise above those and the footer logo, and still sit under
          the {hitlist} ticker (z-[26]) and the results panel (z-30). */}
      <div className="relative flex flex-col items-center justify-start h-screen pt-[40vh]">
        <div className="w-[65%] max-w-4xl min-w-[320px] px-4">
          {isMobile ? (
            <div className="flex flex-col items-center gap-3">
              {/* Same CLI-doubling input as desktop (searchValue,
                  looksLikePlayerSearch, playerMatches) — mobile no longer
                  gets a player-search-only input, nspe commands run here
                  too, same as desktop. Stacked layout instead of desktop's
                  single row: input+run on one line, {calculator}/{charts}
                  below. */}
              <div className="relative w-full" ref={mobileSearchContainerRef}>
                {/* {learn.nspe}: tucked above the search bar's right edge on
                    mobile — swapped with {pocket} (now down in the hint line
                    below, see the shared hint-line block further down),
                    per the user's explicit ask to swap their mobile
                    placements. {sample-queries} still takes the opposite
                    (left) edge of the same strip, unaffected by the swap.
                    GuestQuotaNotice shares that left edge — stacked one line
                    above {sample-queries} rather than on top of it. */}
                <button
                  type="button"
                  onClick={() => setIsLearnOpen(true)}
                  className="absolute -top-6 right-0 font-mono font-bold text-[12px] underline hover:opacity-80 transition-opacity whitespace-nowrap"
                  style={ucStyle({ color: 'oklch(0.90 0.18 195)' })}
                  {...UC_BUTTON_PROPS}
                >
                  {'{learn.nspe}'}
                </button>
                <button
                  type="button"
                  data-tour="tour-sample-queries"
                  onClick={() => setIsSampleQueriesOpen(true)}
                  className="absolute -top-6 left-0 font-mono font-bold text-[12px] underline hover:opacity-80 transition-opacity whitespace-nowrap"
                  style={ucStyle({ color: 'oklch(0.65 0.12 145)' })}
                  {...UC_BUTTON_PROPS}
                >
                  {'{sample-queries}'}
                </button>
                {!user && <GuestQuotaNotice remaining={guestQueriesRemaining} stacked />}
                {/* Owner report, 2026-10-18: the mic as an absolute overlay
                    (right-3/top-3) read as too close to {build} in mobile's
                    stacked layout (input, then {search}/{build} right below
                    it) — moved inline instead, same construction the chat
                    composer's own input+mic+ask row already uses: one
                    bordered box, the field as a flex-1 child, the mic as a
                    normal flex sibling at the far right rather than
                    overlapping the text. Border/background/focus styling
                    moved from the <input> itself onto this wrapper so the
                    whole box (field + mic) reads as one control. */}
                <div
                  className="flex items-center h-[52px] pl-3 pr-2 gap-1 bg-card rounded-lg border border-border outline-none focus-within:border-primary transition-colors duration-200"
                  style={isSearchMicListening ? { boxShadow: MIC_LISTENING_GLOW } : undefined}
                >
                  <input
                    ref={searchInputRef}
                    data-tour="tour-search"
                    type="text"
                    value={searchValue}
                    onChange={(e) => {
                      setSearchValue(e.target.value)
                      setPlayerSearchActiveIndex(0)
                      setPlayerNavTouched(false)
                      setSyntaxActiveIndex(0)
                      setSyntaxNavTouched(false)
                      setSuppressSyntaxDropdown(false)
                      setIsMobileDropdownDismissed(false)
                    }}
                    onFocus={() => setIsMobileDropdownDismissed(false)}
                    onKeyDown={handleSearchSubmit}
                    disabled={SITE_UNDER_CONSTRUCTION}
                    title={SITE_UNDER_CONSTRUCTION ? UC_TITLE : undefined}
                    className="flex-1 min-w-0 h-full bg-transparent text-foreground font-mono text-[16px] outline-none disabled:cursor-not-allowed"
                  />
                  {/* Voice-to-text (owner ask, 2026-10-17). Renders nothing
                      on browsers without SpeechRecognition. targetRef
                      (2026-10-18): this single-line bar doesn't grow like
                      the chat input does, so as dictated text outgrows its
                      width, the caret/scroll gets pushed to follow the
                      newest words rather than leaving the view stuck at the
                      start — same effect a native keystroke-driven caret
                      move already gets for free, just replicated for text
                      that arrives programmatically instead. */}
                  {!SITE_UNDER_CONSTRUCTION && (
                    <VoiceInputButton
                      getBaseText={() => searchValue}
                      onTranscript={setSearchValue}
                      targetRef={searchInputRef}
                      onListeningChange={setIsSearchMicListening}
                      className="p-1.5 flex-none"
                    />
                  )}
                </div>
                {!searchValue && (
                  // Owner ask, 2026-10-18: nudge "{SPORTS}{WORLD} IS YOURS"
                  // left on mobile — pl-3 here matches the wrapper's own
                  // pl-3 above (was pl-5 on both, desktop unchanged) so the
                  // placeholder still lines up exactly with where real typed
                  // text starts, just both moved left together rather than
                  // the placeholder drifting out of alignment with the
                  // cursor's actual start position.
                  <div
                    className="absolute inset-0 flex items-center pl-3 pr-5 pointer-events-none font-mono text-[16px] text-muted-foreground"
                    style={{ opacity: 0.5 }}
                  >
                    {PLACEHOLDER_TEXTS[0]}
                  </div>
                )}
                {(playerMatches.length > 0 || greenMatches.length > 0) && !isNlInProgress && !isMobileDropdownDismissed && (
                  <div className="absolute top-[60px] left-0 right-0 z-[25] flex flex-col gap-2">
                    {playerMatches.length > 0 && (
                      <PlayerSearchDropdown
                        matches={playerMatches}
                        activeIndex={playerSearchActiveIndex}
                        onHoverIndex={setPlayerSearchActiveIndex}
                        onSelect={(entry) => goToPlayerProfile(entry.slug)}
                      />
                    )}
                    {greenMatches.length > 0 && (
                      <SyntaxSuggestionDropdown
                        matches={greenMatches}
                        activeIndex={playerMatches.length === 0 ? syntaxActiveIndex : -1}
                        onHoverIndex={playerMatches.length === 0 ? setSyntaxActiveIndex : undefined}
                        onSelect={selectSyntaxSuggestion}
                      />
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-center gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={runSearchFromInput}
                  className="h-[52px] shrink-0 rounded-lg border border-border px-6 font-mono text-[14px] hover:opacity-80 transition-opacity"
                  style={ucStyle({ color: 'oklch(0.90 0.18 195)', boxShadow: SEARCH_GLOW })}
                  {...UC_BUTTON_PROPS}
                >
                  search
                </button>
                {/* {calculator} removed from mobile nav — paused indefinitely
                    pending a design rework (see the conversation this was
                    decided in). Route stays live at /calculator, just
                    unlinked, same shelve-don't-delete pattern as {database}/
                    {sample-commands}. QueryBuilder (already built, desktop-
                    proven) fills the gap for now via the same mobile
                    full-screen bottom-sheet-turned-takeover below. */}
                <button
                  type="button"
                  data-tour="tour-build"
                  onClick={() => setIsBuilderOpen(true)}
                  className="h-[52px] shrink-0 rounded-lg border px-6 font-mono text-[14px] hover:opacity-80 transition-opacity"
                  style={ucStyle({ color: 'oklch(0.85 0.15 195)', borderColor: 'oklch(0.85 0.15 195)' })}
                  {...UC_BUTTON_PROPS}
                >
                  build
                </button>
              </div>
            </div>
          ) : (
            // {cli}{search}{build} in one symmetric row — {database} has no
            // static nav entry point, this input doubles as the player
            // search (see looksLikePlayerSearch): typing a name opens a
            // dropdown of matches below the input instead of sending
            // anything to the backend; typing actual nspe syntax behaves
            // exactly as before. {charts} removed from this row (still live
            // at /charts, just not linked from the homepage).
            <div className="flex items-center gap-3">
              <div className="relative flex-1" ref={desktopSearchContainerRef}>
                {/* {pocket}: tucked above the search bar's right edge, same
                    spot as mobile. Greyed out logged-out (click sends to
                    log in). GuestQuotaNotice takes the opposite (left) edge
                    of the same strip, so the two never collide. {resume}
                    (owner ask, 2026-10-17 — "top line, not too far from
                    {pocket}") sits just to {pocket}'s left in the same
                    strip, shown only when there's a closed panel to reopen —
                    see its own fuller comment on the mobile instance of this
                    button, down in the hint-line row below. {chat} (owner
                    ask, 2026-10-18) fills this exact slot by default, before
                    there's anything to resume — the CLI bar stays
                    single-line even with voice-to-text now following
                    dictated text, so this is the escape hatch straight to
                    the chat panel's own roomy, auto-growing composer for
                    typing/dictating a first question instead. The two are
                    mutually exclusive on the same `lastPayload` check,
                    inverted — exactly one of them ever shows here. */}
                <div className="absolute -top-6 right-0 flex items-center gap-3">
                  {!isMiniOpen && lastPayload == null && (
                    <button
                      type="button"
                      onClick={openChatComposer}
                      className="font-mono font-bold text-[12px] underline hover:opacity-80 transition-opacity whitespace-nowrap"
                      style={ucStyle({ color: 'oklch(0.78 0.18 145)' })}
                      {...UC_BUTTON_PROPS}
                    >
                      {'{chat}'}
                    </button>
                  )}
                  {!isMiniOpen && lastPayload != null && (
                    <button
                      type="button"
                      onClick={() => setIsMiniOpen(true)}
                      className="font-mono font-bold text-[12px] underline hover:opacity-80 transition-opacity whitespace-nowrap"
                      style={{ color: 'oklch(0.78 0.18 145)' }}
                    >
                      {'{resume}'}
                    </button>
                  )}
                  <button
                    type="button"
                    data-tour="tour-pocket"
                    onClick={openPockets}
                    title={user ? 'Your saved results' : 'Log in to use pockets'}
                    className="font-mono font-bold text-[12px] underline hover:opacity-80 transition-opacity whitespace-nowrap"
                    style={ucStyle({ color: 'oklch(0.85 0.15 195)', opacity: user ? 1 : 0.45 })}
                    {...UC_BUTTON_PROPS}
                  >
                    {'{pocket}'}
                  </button>
                </div>
                {!user && <GuestQuotaNotice remaining={guestQueriesRemaining} />}
                {/* Same inline mic construction as the mobile input above
                    (2026-10-18) — one bordered box, field as flex-1, mic as
                    a normal flex sibling at the far right, same row the
                    chat composer's own input+mic+ask already uses. */}
                <div
                  className="flex items-center h-[52px] pl-5 pr-2 gap-1 bg-card rounded-lg border border-border outline-none focus-within:border-primary transition-colors duration-200"
                  style={isSearchMicListening ? { boxShadow: MIC_LISTENING_GLOW } : undefined}
                >
                  <input
                    ref={searchInputRef}
                    data-tour="tour-search"
                    type="text"
                    value={searchValue}
                    onChange={(e) => {
                      setSearchValue(e.target.value)
                      setPlayerSearchActiveIndex(0)
                      setPlayerNavTouched(false)
                      setSyntaxActiveIndex(0)
                      setSyntaxNavTouched(false)
                      setSuppressSyntaxDropdown(false)
                      setIsDesktopDropdownDismissed(false)
                    }}
                    onFocus={() => setIsDesktopDropdownDismissed(false)}
                    onKeyDown={handleSearchSubmit}
                    disabled={SITE_UNDER_CONSTRUCTION}
                    title={SITE_UNDER_CONSTRUCTION ? UC_TITLE : undefined}
                    className="flex-1 min-w-0 h-full bg-transparent text-foreground font-mono text-[16px] outline-none disabled:cursor-not-allowed"
                  />
                  {/* Voice-to-text (owner ask, 2026-10-17), including the
                      caret-follow targetRef (2026-10-18) — see the mobile
                      input's own fuller comment above. */}
                  {!SITE_UNDER_CONSTRUCTION && (
                    <VoiceInputButton
                      getBaseText={() => searchValue}
                      onTranscript={setSearchValue}
                      targetRef={searchInputRef}
                      onListeningChange={setIsSearchMicListening}
                      className="p-1.5 flex-none"
                    />
                  )}
                </div>
                {!searchValue && (
                  <div
                    className="absolute inset-0 flex items-center px-5 pointer-events-none font-mono text-[16px] text-muted-foreground"
                    style={{ opacity: 0.5 }}
                  >
                    {PLACEHOLDER_TEXTS[0]}
                  </div>
                )}
                {(playerMatches.length > 0 || greenMatches.length > 0) && !isNlInProgress && !isDesktopDropdownDismissed && (
                  <div className="absolute top-[60px] left-0 right-0 z-[25] flex flex-col gap-2">
                    {playerMatches.length > 0 && (
                      <PlayerSearchDropdown
                        matches={playerMatches}
                        activeIndex={playerSearchActiveIndex}
                        onHoverIndex={setPlayerSearchActiveIndex}
                        onSelect={(entry) => goToPlayerProfile(entry.slug)}
                      />
                    )}
                    {greenMatches.length > 0 && (
                      <SyntaxSuggestionDropdown
                        matches={greenMatches}
                        activeIndex={playerMatches.length === 0 ? syntaxActiveIndex : -1}
                        onHoverIndex={playerMatches.length === 0 ? setSyntaxActiveIndex : undefined}
                        onSelect={selectSyntaxSuggestion}
                      />
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={runSearchFromInput}
                className="h-[52px] shrink-0 rounded-lg border border-border px-5 font-mono text-[14px] hover:opacity-80 transition-opacity"
                style={ucStyle({ color: 'oklch(0.90 0.18 195)', boxShadow: SEARCH_GLOW })}
                {...UC_BUTTON_PROPS}
              >
                search
              </button>

              <button
                type="button"
                data-tour="tour-build"
                onClick={() => setIsBuilderOpen(true)}
                className="h-[52px] shrink-0 rounded-lg border px-5 font-mono text-[14px] hover:opacity-80 transition-opacity"
                style={ucStyle({ color: 'oklch(0.85 0.15 195)', borderColor: 'oklch(0.85 0.15 195)' })}
                {...UC_BUTTON_PROPS}
              >
                build
              </button>
            </div>
          )}

          {/* Shown on both platforms now — was mobile-only "build your own
              query" before; replaced with a direct nudge toward the CLI
              itself now that it doubles as player search + predictive
              syntax on both platforms. Desktop-only: nudged left so the "s"
              in "search" lines up under the "W" in "{WORLD}" from the
              placeholder above — measured offset (~97px), not eyeballed.
              Mobile stays centered, narrower width makes an offset like
              this look arbitrary rather than deliberate. */}
          {/* Always one line: if {sample-queries} runs under the {leaderboard}
              panel at narrower widths, the leaderboard (solid, higher layer)
              simply covers it — it never wraps to a second line. */}
          <div
            className={`mt-6 flex items-baseline gap-x-5 whitespace-nowrap ${isMobile ? 'justify-center' : 'text-left'}`}
            style={isMobile ? undefined : { paddingLeft: '97px' }}
          >
            {/* Desktop: {learn.nspe} — replaces the old static "search a
                player or type: nspe" hint, opens a live answer (POST
                /learn, free/no-quota) instead of just telling people the
                CLI exists. Mobile: {pocket} instead, swapped down here from
                the search bar's top-right corner (which now shows
                {learn.nspe} — see the search-container block above) per the
                user's explicit ask to swap their mobile placements. */}
            {isMobile ? (
              <button
                type="button"
                data-tour="tour-pocket"
                onClick={openPockets}
                title={user ? 'Your saved results' : 'Log in to use pockets'}
                className="font-mono font-bold text-[14px] underline hover:opacity-80 transition-opacity whitespace-nowrap"
                style={ucStyle({ color: 'oklch(0.85 0.15 195)', opacity: user ? 1 : 0.45 })}
                {...UC_BUTTON_PROPS}
              >
                {'{pocket}'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsLearnOpen(true)}
                className="font-mono font-bold text-[14px] underline hover:opacity-80 transition-opacity whitespace-nowrap"
                style={ucStyle({ color: 'oklch(0.90 0.18 195)' })}
                {...UC_BUTTON_PROPS}
              >
                {'{learn.nspe}'}
              </button>
            )}
            {/* {resume} — owner ask, 2026-10-17: closing the results panel
                (✕) never actually threw its state away (agentChatTurns,
                parkedChatTurns, lastPayload all live in this component, not
                the panel's own subtree, which just stops rendering while
                isMiniOpen is false) — there was simply no way back in short
                of typing a brand-new query, which the owner didn't want
                counted as "resuming," since a real new query should still
                behave exactly as it does today (replace the view, park the
                old chat the same way a "run it yourself" chip click
                already does). This reopens the panel exactly as it was
                left, chat or not, with zero re-fetch and zero state touched
                — plain `setIsMiniOpen(true)`.
                Mobile only here — mobile's own {pocket} lives in this same
                hint-line row (see the isMobile branch above), so "near
                {pocket}" already means here on mobile. Desktop's {pocket}
                is up on the search bar's top-right edge instead (see the
                desktop search-container block below), so desktop gets its
                own {resume} planted there, not this one — per the owner's
                explicit "top line, not too far from {pocket}" placement. */}
            {/* {chat} — owner ask, 2026-10-18: the same default-slot swap as
                the desktop instance above (see its fuller comment) — fills
                this exact spot before there's a closed panel to resume,
                opening the chat composer directly instead. */}
            {isMobile && !isMiniOpen && lastPayload == null && (
              <>
                <span aria-hidden="true" className="font-mono text-[14px] -mx-2" style={{ color: 'oklch(0.92 0 0)' }}>|</span>
                <button
                  type="button"
                  onClick={openChatComposer}
                  className="font-mono font-bold text-[13px] underline hover:opacity-80 transition-opacity whitespace-nowrap"
                  style={ucStyle({ color: 'oklch(0.78 0.18 145)' })}
                  {...UC_BUTTON_PROPS}
                >
                  {'{chat}'}
                </button>
              </>
            )}
            {isMobile && !isMiniOpen && lastPayload != null && (
              <>
                <span aria-hidden="true" className="font-mono text-[14px] -mx-2" style={{ color: 'oklch(0.92 0 0)' }}>|</span>
                <button
                  type="button"
                  onClick={() => setIsMiniOpen(true)}
                  className="font-mono font-bold text-[13px] underline hover:opacity-80 transition-opacity whitespace-nowrap"
                  style={{ color: 'oklch(0.78 0.18 145)' }}
                >
                  {'{resume}'}
                </button>
              </>
            )}
            {/* Desktop only — mobile keeps {sample-queries} above the search
                bar's left edge now (see above). Moved here from the
                bottom-right group. The bar keeps "nspe" from reading as
                "nspe {sample-queries}". */}
            {!isMobile && (
              <span aria-hidden="true" className="font-mono text-[14px] -mx-2" style={{ color: 'oklch(0.92 0 0)' }}>|</span>
            )}
            {!isMobile && (
              <button
                type="button"
                data-tour="tour-sample-queries"
                onClick={() => setIsSampleQueriesOpen(true)}
                className="font-mono font-bold text-[13px] underline hover:opacity-80 transition-opacity whitespace-nowrap"
                style={ucStyle({ color: 'oklch(0.65 0.12 145)' })}
                {...UC_BUTTON_PROPS}
              >
                {'{sample-queries}'}
              </button>
            )}
            {/* {why.nspe} — the new showcase page (2026-10-16), same desktop-
                only hint-line slot as {learn.nspe}/{sample-queries}. Full page
                via useNavigate (not a modal like its two neighbors) since it's
                meant to be shareable/linkable on its own, not a popover. */}
            {!isMobile && (
              <span aria-hidden="true" className="font-mono text-[14px] -mx-2" style={{ color: 'oklch(0.92 0 0)' }}>|</span>
            )}
            {!isMobile && (
              <button
                type="button"
                onClick={() => navigate('/why.nspe')}
                className="font-mono font-bold text-[13px] underline hover:opacity-80 transition-opacity whitespace-nowrap"
                style={ucStyle({ color: 'oklch(0.78 0.18 145)' })}
                {...UC_BUTTON_PROPS}
              >
                {'{why.nspe}'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Query builder — full-screen takeover on mobile (matching /calculator's
          own full-viewport page feel, per request, rather than a partial
          bottom sheet), draggable floating panel on desktop. */}
      {isBuilderOpen && isMobile && (
        <div className="fixed inset-0 z-50 flex flex-col" style={{ backgroundColor: 'oklch(0.08 0 0)' }}>
          <div
            className="relative flex items-center gap-3 px-4 pt-4 pb-3 flex-none"
            style={{ borderBottom: '1px solid oklch(0.28 0 0)' }}
          >
            <button
              type="button"
              onClick={() => setIsBuilderOpen(false)}
              className="font-mono text-[13px] px-3 py-2 rounded-lg border flex-none"
              style={{ backgroundColor: 'oklch(0.15 0 0)', borderColor: 'oklch(0.28 0 0)', color: 'oklch(0.88 0 0)' }}
            >
              ‹ back
            </button>
            {/* Same {build.tutorial} entry as the desktop panel's header — a
                walkthrough of the query builder specifically (a separate
                site-wide tutorial is coming), so it lives on the builder
                itself rather than the homepage. Right-aligned (ml-auto)
                rather than centered like the desktop panel's — centering it
                here overlapped the back button on a narrow mobile screen,
                which has much less room to its left than the desktop panel
                does. The old {build} label that used to sit next to "back"
                was dropped. */}
            <button
              type="button"
              onClick={() => setIsTutorialOpen(true)}
              className="ml-auto font-mono font-bold text-[13px] underline hover:opacity-80 transition-opacity whitespace-nowrap"
              style={{ color: 'oklch(0.78 0.18 145)' }}
            >
              {'{build.tutorial}'}
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-4">
            <QueryBuilder
              onRunQuery={handleRunFromBuilder}
              isLoading={isLoading}
              popularPlayers={mlbPopularPlayers}
              nflPopularPlayers={nflPopularPlayers}
              nbaPopularPlayers={nbaPopularPlayers}
              nhlPopularPlayers={nhlPopularPlayers}
            />
          </div>
        </div>
      )}

      {isBuilderOpen && !isMobile && (
        <div
          ref={builderRef}
          className="fixed z-50 rounded-lg overflow-hidden shadow-2xl"
          style={{
            left: `${builderPosition.x}px`,
            top: `${builderPosition.y}px`,
            width: '640px',
            // Was a flat `calc(100vh - 40px)` regardless of where the panel
            // actually sits — on a viewport where the panel opens well below
            // y=0 (as it always has, and now does even more deliberately),
            // that let the panel claim more height than the space actually
            // remaining below it, which is exactly what forced an internal
            // scroll to reach the run button even when the content itself
            // was short enough to fit. Now genuinely bounded by the
            // remaining viewport space below the panel's own top offset.
            maxHeight: `calc(100vh - ${builderPosition.y}px - 20px)`,
            backgroundColor: 'oklch(0.13 0 0)',
            border: '1px solid oklch(0.30 0 0)',
          }}
        >
          <div
            className="relative flex items-center justify-between px-5 py-2.5 cursor-move select-none"
            style={{
              backgroundColor: 'oklch(0.18 0 0)',
              borderBottom: '1px solid oklch(0.30 0 0)',
            }}
            onMouseDown={handleBuilderMouseDown}
          >
            <span
              className="font-mono font-bold text-[13px] pointer-events-none"
              style={{ color: 'oklch(0.85 0.15 195)' }}
            >
              {'{query builder}'}
              <span
                className="ml-2 font-normal"
                style={{ color: 'oklch(0.92 0 0)', fontSize: '10px', letterSpacing: '0.1em' }}
              >
                DRAG TO MOVE
              </span>
            </span>
            {/* Centered on this header rather than grouped with the site-wide
                {sample-queries} button — this walks through the query
                builder specifically, so it belongs on the builder's own
                panel. Sits over the draggable row, but handleBuilderMouseDown
                only starts a drag when the mousedown target is the row
                itself (e.target === e.currentTarget), so clicking this
                button never triggers a drag. */}
            <button
              type="button"
              onClick={() => setIsTutorialOpen(true)}
              className="absolute left-1/2 -translate-x-1/2 font-mono font-bold text-[12px] underline hover:opacity-80 transition-opacity whitespace-nowrap"
              style={{ color: 'oklch(0.78 0.18 145)' }}
            >
              {'{build.tutorial}'}
            </button>
            <button
              onClick={() => setIsBuilderOpen(false)}
              className="font-mono text-[14px] hover:opacity-70 transition-opacity"
              style={{ color: 'oklch(0.85 0.15 195)' }}
            >
              ✕
            </button>
          </div>
          <div className="overflow-y-auto px-5 py-4" style={{ maxHeight: `calc(100vh - ${builderPosition.y}px - 64px)` }}>
            <QueryBuilder
              onRunQuery={handleRunFromBuilder}
              isLoading={isLoading}
              popularPlayers={mlbPopularPlayers}
              nflPopularPlayers={nflPopularPlayers}
              nbaPopularPlayers={nbaPopularPlayers}
              nhlPopularPlayers={nhlPopularPlayers}
            />
          </div>
        </div>
      )}

      {/* Dropped from mobile entirely (owner ask, 2026-10-19 — "looks out of
          place" there after the smaller/raised fix from the round before).
          Desktop keeps its original size/position untouched. */}
      {!isMobile && (
        <img
          src={madeitLogo}
          alt="NSPE Footer Logo Left"
          className="absolute left-4 z-10 pointer-events-none bottom-[42px]"
          style={{
            width: '38.5px',
            height: '63px',
            maxWidth: '38.5px',
            maxHeight: '63px',
            objectFit: 'contain',
          }}
        />
      )}

      {/* Desktop bottom row, left to right: {charts} {rankings} {leaderboard}
          (the leaderboard panel itself is unchanged, just to the right of
          this group). {sample-queries} moved up under the search bar, and
          {tutorial} lives in the query builder panel's own header.
          {glossary} removed (nav entry only — its modal/state is still in
          this file, just unreachable, same shelve pattern as
          {sample-commands}/{database} until the tutorial/howto rework
          replaces it). The old flat {nfl.season}/{nba.season}/
          {mlb.playoffs}/{nhl.season} links are gone — this one button is the
          single homepage entry point into all four now (SportsSwitcher with
          no `current`, so every sport shows). Relabeled from "matchups" to
          "rankings" (owner ask, 2026-10-26) since power rankings is each
          page's primary content now, not head-to-head matchups — the menu
          itself and its 4 destinations are unchanged, just the trigger's
          text. {charts} is the same SportsSwitcher, just `variant="charts"`
          — was a plain link straight to NFL's /charts (the only one that
          existed at the time), now that MLB/NBA/NHL have their own it opens
          the same up-popping four-sport menu this one does rather than
          silently only ever reaching NFL's. */}
      {/* {team.metrics} added 2026-10-01 next to {charts} — desktop only,
          per the owner's own instruction; mobile's homepage keeps just
          {leaderboard} as its one entry point (swapped back in, 2026-10-19). */}
      {!isMobile && (
        // Sits against the right edge now (owner ask, 2026-11-26) — the 440px
        // offset only ever existed to clear the 420px {leaderboard} panel,
        // and comes back automatically if that panel is un-shelved.
        <div className="absolute z-20 flex items-center gap-4" style={{ bottom: '52px', right: SHOW_HOMEPAGE_LEADERBOARD ? '440px' : '16px' }}>
          <SportsSwitcher label="charts" variant="charts" direction="up" triggerSizePx={15} disabled={SITE_UNDER_CONSTRUCTION} />
          <SportsSwitcher label="team.metrics" variant="metrics" direction="up" triggerSizePx={15} disabled={SITE_UNDER_CONSTRUCTION} />
          <SportsSwitcher label="rankings" direction="up" triggerSizePx={15} disabled={SITE_UNDER_CONSTRUCTION} />
          {/* {vs.goalie} — NHL skater-vs-goalie top rankings (owner ask,
              2026-10-27). Plain link, not a SportsSwitcher popup — this is
              a single NHL-only destination, not a per-sport menu. The page
              itself rebranded to {skater.vs.goalie} (2026-10-28), but this
              nav button keeps the short form — owner ask, 2026-10-28: the
              long form was crowding {charts} off-screen on mobile next to
              its two siblings here, "vs.goalie" is enough on a homepage
              nav button, the fuller name is for the page's own header. */}
          <button
            type="button"
            onClick={() => navigate('/nhl.vs.goalie')}
            className="font-mono font-bold underline hover:opacity-80 transition-opacity whitespace-nowrap"
            style={ucStyle({ color: 'oklch(0.85 0.15 195)', fontSize: '15px' })}
            {...UC_BUTTON_PROPS}
          >
            {'{vs.goalie}'}
          </button>
        </div>
      )}

      {SHOW_HOMEPAGE_LEADERBOARD && !isMobile && leaderboard?.rows?.length > 0 && (
        <div
          className="absolute right-4 z-20 rounded-md overflow-hidden"          style={{
            bottom: '44px',
            width: '420px',
            backgroundColor: 'oklch(0.12 0 0)',
            border: '1px solid oklch(0.28 0 0)',
            boxShadow: '0 -8px 24px rgba(0,0,0,0.45)',
            fontFamily: 'monospace',
          }}
        >
          <button
            type="button"
            onClick={() => setIsLeaderboardOpen((p) => !p)}
            className="w-full flex items-center justify-between px-3 py-2 hover:opacity-90 transition-opacity"
            style={{
              backgroundColor: 'oklch(0.18 0 0)',
              borderBottom: isLeaderboardOpen ? '1px solid oklch(0.28 0 0)' : 'none',
              cursor: 'pointer',
            }}
            title={isLeaderboardOpen ? 'collapse leaderboard' : 'expand leaderboard'}
          >
            <span className="flex items-baseline gap-2">
              <span className="font-mono font-bold text-[13px]" style={{ color: 'oklch(0.85 0.15 195)' }}>
                {'{leaderboard}'}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-widest" style={{ color: 'oklch(0.92 0 0)' }}>
                {leaderboardSportLabel(leaderboard.kind)} · top {leaderboard.rows.length}
              </span>
            </span>
            <span className="flex items-baseline gap-2">
              {!isLeaderboardOpen && leaderboard.rows[0] && (
                <span className="font-mono text-[11px]" style={{ color: 'oklch(0.92 0 0)' }}>
                  #1 {normalizeLeaderboardPlayer(leaderboard.rows[0].player)} {leaderboard.rows[0].score.toFixed(1)}
                </span>
              )}
              <span className="font-mono text-[10px]" style={{ color: 'oklch(0.92 0 0)' }}>
                {formatLeaderboardDate(leaderboard.generated_at)}
              </span>
              <span className="font-mono text-[11px]" style={{ color: 'oklch(0.85 0.15 195)' }}>
                {isLeaderboardOpen ? '▾' : '▸'}
              </span>
            </span>
          </button>
          {isLeaderboardOpen && (
            <div
              className="overflow-y-auto"
              style={{ maxHeight: '210px', backgroundColor: 'oklch(0.10 0 0)' }}
            >
              <div
                className="grid items-center px-3 py-1 font-mono text-[10px] uppercase tracking-widest sticky top-0"
                style={{
                  gridTemplateColumns: '22px 1fr 36px 220px',
                  gap: '8px',
                  backgroundColor: 'oklch(0.14 0 0)',
                  borderBottom: '1px solid oklch(0.20 0 0)',
                  color: 'oklch(0.92 0 0)',
                }}
              >
                <span>#</span>
                <span>player</span>
                <span>tm</span>
                <span>season</span>
              </div>
              {leaderboard.rows.map((row, idx) => {
                const rank = String(idx + 1).padStart(2, '0')
                const player = normalizeLeaderboardPlayer(row.player)
                const isTop3 = idx < 3
                const seasonCell = leaderboardSeasonCellText(row)
                return (
                  <div
                    key={`${row.player}-${idx}`}
                    className="grid items-center px-3 py-1.5 font-mono text-[12px]"
                    style={{
                      gridTemplateColumns: '22px 1fr 36px 220px',
                      gap: '8px',
                      borderBottom: idx === leaderboard.rows.length - 1 ? 'none' : '1px solid oklch(0.16 0 0)',
                      color: 'oklch(0.85 0 0)',
                    }}
                  >
                    <span style={{ color: 'oklch(0.92 0 0)' }}>{rank}{isTop3 ? '★' : ''}</span>
                    <span className="truncate" style={{ color: 'oklch(0.92 0 0)' }}>{player}</span>
                    <span style={{ color: 'oklch(0.92 0 0)' }}>{row.team}</span>
                    <span style={{ color: 'oklch(0.85 0.15 195)' }} title={leaderboardSeasonTooltip(row)}>
                      {seasonCell}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* {leaderboard}'s mobile nav entry: removed 2026-10-18, restored
          2026-10-19 in place of {matchups}, removed again 2026-10-28 in
          place of {vs.goalie} (owner ask — mobile had no entry point for
          the new page, chose to swap rather than add a fourth button
          here). Same shelve-don't-delete treatment each round: the
          modal/state/fetch below (isMobileLeaderboardOpen) never actually
          leaves the file, only the UI path to it comes and goes. Desktop's
          own leaderboard panel is untouched throughout, this only ever
          affected the mobile nav button. */}

      {/* Mobile's homepage-level entry points — {charts}/{team.metrics}
          stay, {leaderboard} swapped out for {vs.goalie} (owner ask,
          2026-10-28). Short form, not {skater.vs.goalie} — the full name
          was pushing {charts} ~60% off-screen in this three-button row
          (owner report, same day); the page's own header keeps the full
          branding, this nav button just needs to fit. Real
          click-outside-to-close on the two SportsSwitchers, same as
          before. */}
      {isMobile && (
        <div className="absolute z-20 flex items-center gap-3" style={{ bottom: '46px', right: '12px' }}>
          {/* {charts} is leftmost in this row, with little room to its left
              on a narrow screen — the default leftward-opening menu ran
              off-screen there (owner report, 2026-10-19), so it opens
              rightward instead. team.metrics/{vs.goalie} sit further right
              with room to spare and are unchanged. */}
          <SportsSwitcher label="charts" variant="charts" direction="up" align="left" disabled={SITE_UNDER_CONSTRUCTION} />
          <SportsSwitcher label="team.metrics" variant="metrics" direction="up" disabled={SITE_UNDER_CONSTRUCTION} />
          <button
            type="button"
            onClick={() => navigate('/nhl.vs.goalie')}
            className="font-mono font-bold text-[14px] underline hover:opacity-80 transition-opacity whitespace-nowrap"
            style={ucStyle({ color: 'oklch(0.85 0.15 195)' })}
            {...UC_BUTTON_PROPS}
          >
            {'{vs.goalie}'}
          </button>
        </div>
      )}

      {/* Full-screen takeover, not a centered dialog — a max-width/max-height
          card left visible edges of the homepage around it on mobile, which
          is what forced a slight horizontal scroll to reach the {x} button
          and let the background page catch scroll gestures meant for the
          list. Covering the whole viewport removes both problems: there's no
          backdrop left to accidentally interact with, and the scroll lock
          above keeps the homepage from moving underneath. */}
      {isMobile && isMobileLeaderboardOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col"
          style={{
            backgroundColor: 'oklch(0.12 0 0)',
            color: 'oklch(0.88 0 0)',
            fontFamily: 'monospace',
            whiteSpace: 'normal',
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Leaderboard"
        >
          <div
            className="flex items-center justify-between px-5 pt-4 pb-3 flex-none"
            style={{
              backgroundColor: 'oklch(0.18 0 0)',
              borderBottom: '1px solid oklch(0.28 0 0)',
            }}
          >
            <span className="flex items-baseline gap-2">
              <span
                className="font-mono font-bold text-[14px]"
                style={{ color: 'oklch(0.85 0.15 195)' }}
              >
                {'{leaderboard}'}
              </span>
              <span
                className="font-mono text-[10px] uppercase tracking-widest"
                style={{ color: 'oklch(0.92 0 0)' }}
              >
                {leaderboardSportLabel(leaderboard.kind)} · top {leaderboard.rows.length}
              </span>
            </span>
            <span className="flex items-baseline gap-3">
              <span
                className="font-mono text-[10px]"
                style={{ color: 'oklch(0.92 0 0)' }}
              >
                {formatLeaderboardDate(leaderboard.generated_at)}
              </span>
              <button
                type="button"
                onClick={() => setIsMobileLeaderboardOpen(false)}
                className="font-mono text-[16px] px-2 py-1 hover:opacity-70 transition-opacity"
                style={{ color: 'oklch(0.85 0.15 195)' }}
                aria-label="Close leaderboard"
              >
                ✕
              </button>
            </span>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain" style={{ backgroundColor: 'oklch(0.10 0 0)' }}>
            <div
              className="grid items-center px-4 py-1 font-mono text-[10px] uppercase tracking-widest sticky top-0"
              style={{
                gridTemplateColumns: `22px minmax(0,1fr) 36px ${mobileSeasonColPx}px`,
                gap: '8px',
                backgroundColor: 'oklch(0.14 0 0)',
                borderBottom: '1px solid oklch(0.20 0 0)',
                color: 'oklch(0.92 0 0)',
              }}
            >
              <span>#</span>
              <span>player</span>
              <span>tm</span>
              <span className="text-right" title="Tap a row for more.">season</span>
            </div>
            {leaderboard.rows.map((row, idx) => {
                const rank = String(idx + 1).padStart(2, '0')
                const player = normalizeLeaderboardPlayer(row.player)
                const isTop3 = idx < 3
                const expanded = mobileLeaderboardRows.isExpanded(idx)
                const seasonCell = leaderboardSeasonCellCompact(row)
                return (
                  <div
                    key={`m-${row.player}-${idx}`}
                    onClick={() => mobileLeaderboardRows.toggle(idx)}
                    className="px-4 py-2 font-mono text-[12px] cursor-pointer"
                    style={{
                      borderBottom:
                        idx === leaderboard.rows.length - 1
                          ? 'none'
                          : '1px solid oklch(0.16 0 0)',
                      color: 'oklch(0.85 0 0)',
                    }}
                  >
                    <div
                      className="grid items-center"
                      style={{ gridTemplateColumns: `22px minmax(0,1fr) 36px ${mobileSeasonColPx}px`, gap: '8px' }}
                    >
                      <span style={{ color: 'oklch(0.92 0 0)' }}>{rank}{isTop3 ? '★' : ''}</span>
                      <span className="truncate" style={{ color: 'oklch(0.92 0 0)' }}>
                        {player}
                      </span>
                      <span style={{ color: 'oklch(0.92 0 0)' }}>{row.team}</span>
                      <span className="text-right whitespace-nowrap" style={{ color: 'oklch(0.85 0.15 195)' }} title={leaderboardSeasonTooltip(row)}>
                        {seasonCell}
                      </span>
                    </div>
                    {/* Score dropped entirely on mobile too (owner ask,
                        2026-10-19 — matches the desktop removal from
                        earlier the same day), so this expand panel's job is
                        the second season_stats entry (e.g. Pass TD, next to
                        the headline Pass Yds already showing in the row
                        above) plus recent/season form — together, the
                        actual answer to "why is this player ranked here." */}
                    {expanded && (row.season_stats?.[1] || (row.recent != null && row.season != null)) && (
                      <div className="space-y-1 mt-1.5 pt-1.5" style={{ borderTop: '1px solid oklch(0.18 0 0)' }}>
                        {row.season_stats?.[1] && (
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] uppercase tracking-widest" style={{ color: 'oklch(0.92 0 0)' }}>
                              {row.season_stats[1].label}
                            </span>
                            <span style={{ color: 'oklch(0.92 0 0)' }}>
                              {formatSeasonStatValue(row.season_stats[1].value)} · #{row.season_stats[1].rank} of {row.season_stats[1].of}
                            </span>
                          </div>
                        )}
                        {row.recent != null && row.season != null && (
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] uppercase tracking-widest" style={{ color: 'oklch(0.92 0 0)' }}>
                              recent / season
                            </span>
                            <span style={{ color: 'oklch(0.92 0 0)' }}>
                              {row.recent.toFixed(1)} / {row.season.toFixed(1)}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
          </div>
        </div>
      )}

      {isGlossaryOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(0,0,0,0.78)', whiteSpace: 'normal' }}
          onClick={() => setIsGlossaryOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Glossary"
        >
          <div
            className="w-full max-w-[680px] max-h-[92vh] overflow-y-auto rounded-lg"
            style={{
              backgroundColor: 'oklch(0.12 0 0)',
              border: '1px solid oklch(0.28 0 0)',
              color: 'oklch(0.88 0 0)',
              fontFamily: 'monospace',
              whiteSpace: 'normal',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-center justify-between px-5 py-3 sticky top-0"
              style={{
                backgroundColor: 'oklch(0.18 0 0)',
                borderBottom: '1px solid oklch(0.28 0 0)',
              }}
            >
              <span
                className="font-mono font-bold text-[14px]"
                style={{ color: 'oklch(0.85 0.15 195)' }}
              >
                {'{glossary}'}
              </span>
              <button
                type="button"
                onClick={() => setIsGlossaryOpen(false)}
                className="font-mono text-[14px] hover:opacity-70 transition-opacity"
                style={{ color: 'oklch(0.85 0.15 195)' }}
                aria-label="Close glossary"
              >
                ✕
              </button>
            </div>

            <div className="px-5 py-4 space-y-5">
              {GLOSSARY_STATS.map((group) => (
                <section key={group.sport}>
                  <div
                    className="font-mono text-[12px] uppercase tracking-widest mb-2"
                    style={{ color: 'oklch(0.78 0.18 145)' }}
                  >
                    {`{${group.sport} stats}`}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5">
                    {group.entries.map((e) => (
                      <div key={e.term} className="font-mono text-[12px] flex gap-2">
                        <span
                          className="shrink-0"
                          style={{ color: 'oklch(0.90 0.18 195)', minWidth: '92px' }}
                        >
                          {e.term}
                        </span>
                        <span style={{ color: 'oklch(0.82 0 0)' }}>{e.meaning}</span>
                      </div>
                    ))}
                  </div>
                </section>
              ))}

              <section>
                <div
                  className="font-mono text-[12px] uppercase tracking-widest mb-2"
                  style={{ color: 'oklch(0.78 0.18 145)' }}
                >
                  {'{query syntax}'}
                </div>
                <div className="grid grid-cols-1 gap-y-1.5">
                  {GLOSSARY_QUERY.map((e) => (
                    <div key={e.term} className="font-mono text-[12px] flex gap-2">
                      <span
                        className="shrink-0"
                        style={{ color: 'oklch(0.90 0.18 195)', minWidth: '110px' }}
                      >
                        {e.term}
                      </span>
                      <span style={{ color: 'oklch(0.82 0 0)' }}>{e.meaning}</span>
                    </div>
                  ))}
                </div>
              </section>

              <section>
                <div
                  className="font-mono text-[12px] uppercase tracking-widest mb-2"
                  style={{ color: 'oklch(0.78 0.18 145)' }}
                >
                  {'{leaderboard}'}
                </div>
                <div className="grid grid-cols-1 gap-y-1.5 mb-3">
                  {GLOSSARY_LEADERBOARD.map((e) => (
                    <div key={e.term} className="font-mono text-[12px] flex gap-2">
                      <span
                        className="shrink-0"
                        style={{ color: 'oklch(0.90 0.18 195)', minWidth: '110px' }}
                      >
                        {e.term}
                      </span>
                      <span style={{ color: 'oklch(0.82 0 0)' }}>{e.meaning}</span>
                    </div>
                  ))}
                </div>
                <div
                  className="font-mono text-[11px] mb-2"
                  style={{ color: 'oklch(0.92 0 0)' }}
                >
                  Streak labels (mlb):
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5">
                  {GLOSSARY_STREAK_LABELS.map((e) => (
                    <div key={e.term} className="font-mono text-[12px] flex gap-2">
                      <span
                        className="shrink-0"
                        style={{ color: 'oklch(0.90 0.18 195)', minWidth: '60px' }}
                      >
                        {e.term}
                      </span>
                      <span style={{ color: 'oklch(0.82 0 0)' }}>{e.meaning}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        </div>
      )}

      {/* {hitlist} ticker — border and background now match {leaderboard}'s
          header bar (oklch(0.28 0 0) border, oklch(0.18 0 0) fill) instead
          of a plain 1px line over a transparent strip, which let the
          starfield show through behind the scrolling text. Click anywhere on
          it to pause/resume — pointer-events was 'none' here (the ticker
          used to just be decorative), switched to 'auto' so the click lands. */}
      <div
        className="absolute bottom-0 left-0 right-0 z-[26] overflow-hidden border-t cursor-pointer"
        style={{ borderColor: 'oklch(0.28 0 0)', backgroundColor: 'oklch(0.18 0 0)' }}
        onClick={() => setIsTickerPaused((p) => !p)}
        role="button"
        aria-pressed={isTickerPaused}
        aria-label={isTickerPaused ? 'Resume ticker' : 'Pause ticker'}
        title={isTickerPaused ? 'Paused — click to resume' : 'Click to pause'}
      >
        <div
          ref={tickerRef}
          className="whitespace-nowrap font-mono text-[13px] py-2 transition-opacity"
          style={{
            color: SITE_UNDER_CONSTRUCTION ? 'oklch(0.86 0.16 85)' : 'oklch(0.85 0.15 195)',
            willChange: 'transform',
            opacity: isTickerPaused ? 0.6 : 1,
          }}
        >
          {tickerText}    ★    {tickerText}    ★    {tickerText}
        </div>
      </div>
    </div>
  )
}

export default App
