import { mailtoHref, winnerEmail, type Code } from '../lib/draw'

/**
 * Owner only: opens the owner's email app with the winner's code ready to send. Offered once the
 * winner's team is confirmed (rule 4.2) and their sign-in address is known (`contacts/{uid}`).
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
  if (!confirmed) {
    return (
      <p className={`text-xs text-stone-600 ${className}`}>
        Email the code once their team is confirmed.
      </p>
    )
  }
  if (!email) {
    return (
      <p className={`text-xs text-stone-600 ${className}`}>
        No email for them yet. It is saved the next time they open the app.
      </p>
    )
  }
  return (
    <a href={mailtoHref(email, winnerEmail(code, firstName))} className={`btn w-full ${className}`}>
      Email the code to {email} ↗
    </a>
  )
}
