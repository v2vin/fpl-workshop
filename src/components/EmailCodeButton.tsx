import { useState } from 'react'
import { mailtoHref, winnerEmail, type Code } from '../lib/draw'

/**
 * Owner only: sends a winner their code. Opens the owner's email app with everything filled in,
 * to the address the winner signed in with (`contacts/{uid}`). Without a saved address it offers
 * the same message to copy and send another way. An unconfirmed team (rule 4.2) gets told how to
 * confirm in the same email.
 */
export default function EmailCodeButton({
  code,
  confirmed,
  email,
  firstName,
  className = '',
}: {
  code: Code
  confirmed: boolean
  email: string | undefined
  firstName: string
  className?: string
}) {
  const [copied, setCopied] = useState(false)
  const message = winnerEmail(code, firstName, confirmed)

  if (!email) {
    return (
      <div className={className}>
        <p className="text-xs text-stone-600">
          No email saved for {firstName} yet. It is saved the next time they open the app.
        </p>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard
              ?.writeText(`${message.subject}\n\n${message.body.replace(/\r\n/g, '\n')}`)
              .then(() => setCopied(true))
              .catch(() => {
                // No clipboard access: nothing else to do here.
              })
          }}
          className="btn mt-2 w-full"
        >
          {copied ? 'Copied' : 'Copy the message to send another way'}
        </button>
      </div>
    )
  }
  return (
    <div className={className}>
      <a href={mailtoHref(email, message)} className="btn btn-primary w-full">
        Email the code to {email} ↗
      </a>
      {!confirmed && (
        <p className="mt-1.5 text-xs text-stone-600">
          Their team is not confirmed yet, so the email also says how to confirm it before handover.
        </p>
      )}
    </div>
  )
}
