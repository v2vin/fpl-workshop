import { Link } from 'react-router'
import { WORKSHOP_NAME } from '../lib/config'
import { APP_NOTES, RULES, RULES_DATE, RULES_UPDATED } from '../data/rules'
import { formatDate } from '../lib/format'

export default function Rules() {
  return (
    <div>
      <div className="border-b-[3px] border-pitch-800 pb-4">
        <p className="eyebrow">
          Prize rules ·{' '}
          {RULES_UPDATED !== RULES_DATE
            ? `updated ${formatDate(`${RULES_UPDATED}T12:00:00Z`)}`
            : formatDate(`${RULES_DATE}T12:00:00Z`)}
        </p>
        <h1 className="display my-4 text-[34px] leading-[1.04] tracking-[-1.6px] text-pitch-900">
          The small print,
          <br />
          in big letters.
        </h1>
        <p className="text-[15px] text-stone-600">
          How the monthly prize works. {WORKSHOP_NAME} posts any change in the league group first.
        </p>
      </div>

      {RULES.map((section, s) => (
        <section
          key={section.title}
          className="grid grid-cols-[27px_1fr] gap-2.5 border-b border-pine-200 py-6"
        >
          <span className="pt-1 font-mono text-[13px] text-pine-600">
            {String(s + 1).padStart(2, '0')}
          </span>
          <div>
            <h2 className="display text-[23px] tracking-[-0.5px]">{section.title}</h2>
            <ol className="mt-3 space-y-3">
              {section.items.map((item, i) => (
                <li key={i} className="grid grid-cols-[30px_1fr] text-[15px] leading-relaxed">
                  <span className="font-mono text-xs leading-[1.9] text-stone-500">
                    {s + 1}.{i + 1}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      ))}

      <section className="notice">
        <h2 className="display text-base">How the app applies them</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-4 text-[13px] leading-relaxed">
          {APP_NOTES.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </section>

      <Link to="/about" className="btn btn-text mt-2">
        ← About the league
      </Link>
    </div>
  )
}
