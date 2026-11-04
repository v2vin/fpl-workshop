import { useState } from 'react'
import Notice from './Notice'
import { claimLinkedTeam, giveTeamCode, type Claim } from '../lib/claims'
import { WORKSHOP_NAME } from '../lib/config'
import { TEAM_NAME_MAX, suggestedTeamName, teamTag } from '../lib/teamCode'

const LATER_KEY = 'fplw-verify-later'

/**
 * Asks a manager whose team is not confirmed yet to prove it is theirs (rule 4.2): put their code
 * in the team's FPL name. scripts/verify-teams.mjs spots it and confirms the claim. Also covers a
 * team linked by typing its id before claims existed (`claim` undefined): its code comes with a
 * new claim. A card at the top of the page, or `inline` inside the Cabinet's account section.
 */
export default function VerifyTeam({
  uid,
  entryId,
  claim,
  teamName,
  allowLater = true,
  inline = false,
}: {
  uid: string
  entryId: number
  claim: Claim | undefined
  teamName: string
  allowLater?: boolean
  inline?: boolean
}) {
  const [later, setLater] = useState(() => {
    try {
      return sessionStorage.getItem(LATER_KEY) === '1'
    } catch {
      return false
    }
  })
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Someone else's claim on this team is for the owner to sort out; the Cabinet says so.
  if (claim?.verified || (claim && claim.uid !== uid) || (later && allowLater && !inline)) {
    return null
  }

  const box = inline ? 'mt-3 rounded-lg border border-pine-200 bg-pine-50 p-3' : 'card mb-5 p-4'

  function dismiss() {
    try {
      sessionStorage.setItem(LATER_KEY, '1')
    } catch {
      // Private mode: the card simply returns next visit.
    }
    setLater(true)
  }

  const laterButton = allowLater && !inline && (
    <button type="button" onClick={dismiss} className="btn btn-text mt-1 w-full">
      Later
    </button>
  )

  if (!claim?.verifyCode) {
    // An old-style link gets its claim and code together; a code-less claim just gets a code.
    const getCode = claim ? () => giveTeamCode(entryId) : () => claimLinkedTeam(uid, entryId)
    return (
      <div className={box}>
        <p className="eyebrow">Prove it’s your team</p>
        <p className="mt-2 text-sm text-stone-600">
          {claim ? '' : 'Your team was linked before the app checked team names. '}Get a short code
          to add to your FPL team name. The app spots it and confirms you on its own.
        </p>
        {error && <p className="mt-2 text-sm text-pine-800">{error}</p>}
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setBusy(true)
            setError(null)
            getCode()
              .catch((err: unknown) => {
                console.error(err)
                setError('That did not work. Try again.')
              })
              .finally(() => setBusy(false))
          }}
          className="btn btn-primary mt-4 w-full"
        >
          {busy ? 'Getting your code…' : 'Get my code'}
        </button>
        {laterButton}
      </div>
    )
  }

  const tag = teamTag(claim.verifyCode)
  const suggestion = suggestedTeamName(teamName, claim.verifyCode)
  const shortened = teamName !== '' && !suggestion.startsWith(teamName)

  function copy() {
    navigator.clipboard
      ?.writeText(suggestion)
      .then(() => setCopied(true))
      .catch(() => {
        // No clipboard access: the name is selectable as well.
      })
  }

  return (
    <div className={box}>
      <p className="eyebrow">Prove it’s your team</p>
      <h2 className={`display mt-2 ${inline ? 'text-base' : 'text-xl'}`}>
        Add {tag} to your team name
      </h2>
      <p className="mt-1 text-sm text-stone-600">
        In the FPL app or on the FPL site, rename your team to:
      </p>
      <div
        className={`mt-3 flex items-center gap-2 rounded-lg border border-pine-300 py-2 pr-2 pl-3 ${inline ? 'bg-white' : 'bg-pine-50'}`}
      >
        <code className="min-w-0 flex-1 truncate font-mono text-base font-bold select-all">
          {suggestion}
        </code>
        <button type="button" onClick={copy} className="btn min-h-9 shrink-0 px-3 py-1 text-sm">
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      {shortened && (
        <p className="mt-1.5 text-xs text-stone-600">
          FPL allows {TEAM_NAME_MAX} characters, so this is shortened. Any name with {tag} in it
          works.
        </p>
      )}
      <p className="mt-3 text-sm text-stone-600">
        The app checks a few times a day and confirms you on its own, so keep the new name until
        this says Confirmed. Then change it back.
      </p>
      {claim.nameChangeBlocked ? (
        <Notice>
          FPL isn’t letting this team change its name at the moment. Send {WORKSHOP_NAME} a
          screenshot from your logged-in FPL account instead.
        </Notice>
      ) : (
        <p className="mt-2 text-xs text-stone-600">
          Can’t rename it? A screenshot from your logged-in FPL account to {WORKSHOP_NAME} works
          too.
        </p>
      )}
      {laterButton}
    </div>
  )
}
