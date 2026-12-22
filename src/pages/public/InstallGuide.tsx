import { useState, type ReactNode } from 'react'
import { AlertTriangle, ChevronDown, Download, Terminal } from 'lucide-react'
import { useTitle } from '@/components/PublicLayout'
import { AiLogo } from '@/components/ui/AiLogo'
import { CommandBox } from '@/components/ui/CommandBox'
import { cn } from '@/lib/cn'
import { GITHUB_REPO, listCommand } from '@/lib/constants'
import { useAis } from '@/lib/hooks'
import { getPreferredAi } from '@/lib/preferences'
import { trackEvent } from '@/lib/api'

/** Manual (.zip) steps per AI. Generic wording: these are guide steps, not tied to one skill. */
const zipSteps: Record<string, { lead: string; steps: string[] }> = {
  claude: {
    lead: 'Best for the Claude and ChatGPT apps. Steps for Claude shown.',
    steps: [
      'On any skill page, press Download .zip and unzip it.',
      'Open Claude and go to the skills section in Settings.',
      'Upload the skill folder and turn it on.',
      'Start a new chat. Claude uses the skill when your request matches it.',
    ],
  },
  chatgpt: {
    lead: 'Best for the ChatGPT app. Steps for ChatGPT shown.',
    steps: [
      'On any skill page, press Download .zip and unzip it.',
      'Open ChatGPT and create a new GPT or project.',
      'Paste the SKILL.md text into its instructions and upload any other files.',
      'Chat with that GPT or project to use the skill.',
    ],
  },
  copilot: {
    lead: 'Best for GitHub Copilot in your editor. Steps for Copilot shown.',
    steps: [
      'On any skill page, press Download .zip and unzip it.',
      'Copy the folder into .agents/skills in your project.',
      'Reload your editor so Copilot picks up the skill.',
      'Ask Copilot Chat for a task that matches the skill.',
    ],
  },
  gemini: {
    lead: 'Best for the Gemini app. Steps for Gemini shown.',
    steps: [
      'On any skill page, press Download .zip and unzip it.',
      'Open Gemini and create a new Gem.',
      'Paste the SKILL.md text into the Gem instructions and add any other files.',
      'Chat with the Gem to use the skill.',
    ],
  },
  cursor: {
    lead: 'Best for the Cursor editor. Steps for Cursor shown.',
    steps: [
      'On any skill page, press Download .zip and unzip it.',
      'Copy the folder into .agents/skills in your project.',
      'Reload Cursor so the agent picks up the skill.',
      'Ask the agent for a task that matches the skill.',
    ],
  },
}

const faqs: { q: string; a: ReactNode }[] = [
  { q: 'Are the skills free?', a: 'Yes. Every skill on AiSkills is free to download and use.' },
  {
    q: 'Which AI should I pick?',
    a: 'Pick the one you already use. Most skills work with every AI on the site, and each skill page lists the AIs it was tested with.',
  },
  {
    q: 'How do I update a skill?',
    a: (
      <>
        Run the same <code className="type-mono text-primary">npx skills add</code> command again, or download the new .zip and replace the old folder.
        Every change is tracked in the{' '}
        <a className="text-accent-fg underline underline-offset-2" href={`https://github.com/${GITHUB_REPO}/commits`} target="_blank" rel="noreferrer">
          GitHub history
        </a>
        .
      </>
    ),
  },
]

function OptionCard({ icon, title, lead, children }: { icon: ReactNode; title: string; lead: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-md rounded-xl border border-line bg-surface p-md md:p-7">
      <div className="flex items-start gap-sm">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-accent-subtle text-accent-fg [&_svg]:size-[18px]">{icon}</div>
        <div className="flex flex-col gap-0.5">
          <h2 className="type-h3 text-primary">{title}</h2>
          <p className="type-body-sm text-secondary">{lead}</p>
        </div>
      </div>
      {children}
    </section>
  )
}

export default function InstallGuide() {
  useTitle('How to install a skill')
  const { data: ais = [] } = useAis()
  const enabled = ais.filter((a) => a.enabled)
  const [ai, setAi] = useState(getPreferredAi)
  const current = enabled.find((a) => a.slug === ai) ?? enabled[0]
  // AIs without hand-written guide steps use their install steps from the admin.
  const zip = zipSteps[current?.slug ?? 'claude'] ?? {
    lead: `Steps for ${current?.name ?? 'your AI'} shown.`,
    steps: (current?.install_steps ?? '')
      .split('\n')
      .map((l) => l.replace(/^\s*\d+[.)]\s*/, '').trim())
      .filter(Boolean)
      .map((l) => l.replace(/\{slug\}\.zip/g, 'the .zip').replace(/the \{slug\} folder/g, 'the skill folder').replaceAll('{slug}', 'the skill')),
  }
  const [open, setOpen] = useState<number | null>(0)

  return (
    <div className="mx-auto flex w-full max-w-[880px] flex-col gap-lg px-md pb-4xl pt-2xl md:pt-3xl">
      <header className="flex flex-col gap-sm">
        <p className="type-caption text-accent-fg">INSTALL GUIDE</p>
        <h1 className="type-h2 text-primary md:type-h1">How to install a skill</h1>
        <p className="type-body-lg text-secondary">
          Every skill is a folder with a SKILL.md file. Install it from the terminal in one line, or download the .zip and add it to your AI by hand.
        </p>
      </header>

      <div role="radiogroup" aria-label="Your AI" className="flex gap-xs overflow-x-auto pb-1">
        {enabled.map((a) => {
          const on = a.slug === current?.slug
          return (
            <button
              key={a.slug}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setAi(a.slug)}
              className={cn(
                'flex shrink-0 items-center gap-xs rounded-md border py-1.5 pl-1.5 pr-md type-label transition-colors',
                on ? 'border-line-strong bg-elevated text-primary' : 'border-line bg-surface text-secondary hover:bg-hover hover:text-primary',
              )}
            >
              <AiLogo slug={a.slug} name={a.name} src={a.logo_url} size={32} decorative />
              {a.name}
            </button>
          )
        })}
      </div>

      <OptionCard
        icon={<Terminal aria-hidden className="size-5" />}
        title="Option A · Terminal (fastest)"
        lead="Works with Claude Code, Codex, Copilot CLI, Cursor and 50+ other agents."
      >
        <CommandBox command={`npx skills add ${GITHUB_REPO} --skill <skill-name>`} onCopy={() => trackEvent('copy_command', { ai_slug: current?.slug })} />
        <CommandBox command={listCommand} onCopy={() => trackEvent('copy_command', { ai_slug: current?.slug })} />
        <p className="type-body-sm text-muted">
          The first command installs one skill. The second shows every skill in the collection. You need Node.js installed.
        </p>
      </OptionCard>

      <OptionCard icon={<Download aria-hidden className="size-5" />} title="Option B · Download the .zip" lead={zip.lead}>
        <ol className="flex flex-col gap-md">
          {zip.steps.map((step, i) => (
            <li key={step} className="flex items-start gap-sm">
              <span aria-hidden className="flex size-6 shrink-0 items-center justify-center rounded-full bg-hover type-caption text-secondary">
                {i + 1}
              </span>
              <span className="pt-0.5 type-body-sm text-secondary">{step}</span>
            </li>
          ))}
        </ol>
      </OptionCard>

      <div role="note" className="flex items-start gap-sm rounded-md bg-warning-bg p-md">
        <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
        <p className="type-body text-primary">
          Skills marked "Includes scripts" can run code on your computer. Open the folder and read the files before you use them.
        </p>
      </div>

      <section className="flex flex-col gap-md pt-lg">
        <h2 className="type-h2 text-primary md:type-h1">Questions</h2>
        <ul className="flex flex-col divide-y divide-line border-b border-line">
          {faqs.map((f, i) => {
            const isOpen = open === i
            return (
              <li key={f.q}>
                <h3>
                  <button
                    type="button"
                    id={`faq-${i}`}
                    aria-expanded={isOpen}
                    aria-controls={`faq-${i}-panel`}
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="flex w-full items-center justify-between gap-md py-lg text-left text-[17px] font-medium leading-snug text-primary md:type-h3"
                  >
                    {f.q}
                    <ChevronDown aria-hidden className={cn('size-5 shrink-0 text-muted transition-transform', isOpen && 'rotate-180')} />
                  </button>
                </h3>
                <div id={`faq-${i}-panel`} role="region" aria-labelledby={`faq-${i}`} hidden={!isOpen} className="-mt-xs pb-lg type-body text-secondary md:type-body-lg">
                  {f.a}
                </div>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
