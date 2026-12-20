import { useState, type ReactNode } from 'react'
import { ArrowRight, ArrowUpDown, Download, Star, Trash2 } from 'lucide-react'
import { AiTile } from '@/components/AiTile'
import { CategoryIcon } from '@/components/CategoryIcon'
import { SkillCard } from '@/components/SkillCard'
import { AiLogo } from '@/components/ui/AiLogo'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { CategoryTab } from '@/components/ui/CategoryTab'
import { CommandBox } from '@/components/ui/CommandBox'
import { Dropdown } from '@/components/ui/Dropdown'
import { EmptyState } from '@/components/ui/EmptyState'
import { InputField } from '@/components/ui/InputField'
import { InstallTabs } from '@/components/ui/InstallTabs'
import { Modal } from '@/components/ui/Modal'
import { SearchField } from '@/components/ui/SearchField'
import { SidebarItem } from '@/components/ui/SidebarItem'
import { StatCard } from '@/components/ui/StatCard'
import { TagChip } from '@/components/ui/TagChip'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { Toast } from '@/components/ui/Toast'
import { Toggle } from '@/components/ui/Toggle'
import { TypeSwitch } from '@/components/ui/TypeSwitch'
import { useAis, useCategories, usePublishedSkills } from '@/lib/hooks'
import { skillCommand } from '@/lib/constants'
import { sortOptions } from '@/lib/filter'
import type { SortKey } from '@/lib/types'

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-md border-t border-line pt-lg">
      <h2 className="type-caption text-muted">{title.toUpperCase()}</h2>
      <div className="flex flex-wrap items-start gap-md">{children}</div>
    </section>
  )
}

const swatches = ['bg-page', 'bg-surface', 'bg-elevated', 'bg-hover', 'bg-inverse', 'bg-accent', 'bg-accent-subtle', 'bg-success', 'bg-warning', 'bg-danger', 'bg-chart-1', 'bg-chart-2', 'bg-chart-3']
const typeStyles = ['type-display', 'type-h1', 'type-h2', 'type-h3', 'type-title', 'type-body-lg', 'type-body', 'type-body-sm', 'type-label', 'type-caption', 'type-mono', 'type-stat']

/** Dev-only gallery of every UI component and its variants (/dev/components). */
export default function ComponentsPreview() {
  const { data: ais = [] } = useAis()
  const { data: categories = [] } = useCategories()
  const { data: skills = [] } = usePublishedSkills()
  const [toggle, setToggle] = useState(true)
  const [tag, setTag] = useState(true)
  const [tab, setTab] = useState('claude')
  const [sort, setSort] = useState<SortKey>('downloads')
  const [modal, setModal] = useState(false)
  const cardSkills = [skills.find((s) => s.preview_url), skills.find((s) => !s.preview_url), skills.find((s) => s.type === 'plugin')].filter(Boolean)

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-xl px-md py-2xl">
      <header className="flex items-center justify-between">
        <h1 className="type-h1 text-primary">Components</h1>
        <ThemeToggle />
      </header>

      <Block title="Colors">
        {swatches.map((c) => (
          <div key={c} className="flex flex-col gap-2xs">
            <div className={`size-16 rounded-md border border-line ${c}`} />
            <span className="type-mono text-muted">{c}</span>
          </div>
        ))}
      </Block>

      <Block title="Type">
        <div className="flex flex-col gap-xs">
          {typeStyles.map((t) => (
            <p key={t} className={`${t} text-primary`}>
              {t} — Free skills for your AI
            </p>
          ))}
        </div>
      </Block>

      <Block title="Button">
        {(['primary', 'secondary', 'ghost', 'danger'] as const).map((v) => (
          <div key={v} className="flex items-center gap-sm">
            <Button variant={v} icon={<ArrowRight />}>
              {v}
            </Button>
            <Button variant={v} size="small">
              {v} small
            </Button>
          </div>
        ))}
        <Button iconLeft={<Download />}>Download .zip</Button>
        <Button variant="secondary" icon={<Star />} href="https://github.com">
          GitHub
        </Button>
      </Block>

      <Block title="Badge">
        <Badge type="new">New</Badge>
        <Badge type="scripts">Includes scripts</Badge>
        <Badge type="neutral">Video & Animation</Badge>
        <Badge type="success">Published</Badge>
        <Badge type="draft">Draft</Badge>
        <Badge type="plugin">Plugin</Badge>
      </Block>

      <Block title="Tag chip · Category tab · Sidebar item">
        <TagChip label="motion" selected={tag} onClick={() => setTag(!tag)} />
        <TagChip label="prompts" />
        <div className="w-[260px]">
          <CategoryTab label="All skills" icon={<CategoryIcon icon="grid" />} active />
          <CategoryTab label="Video & Animation" icon={<CategoryIcon icon="video" />} />
        </div>
        <div className="w-[260px]">
          <SidebarItem label="Motion Graphics Prompter" to="/skills/motion-prompter" active count="1.2k" />
          <SidebarItem label="Storyboard Writer" to="/skills/storyboard-writer" />
        </div>
      </Block>

      <Block title="Search · Dropdown · Input">
        <SearchField className="w-[320px]" shortcut={false} />
        <Dropdown label="Sort by" value={sort} options={sortOptions} onChange={setSort} icon={<ArrowUpDown />} />
        <InputField className="w-[280px]" label="Email" placeholder="you@example.com" />
        <InputField className="w-[280px]" label="Password" type="password" error="Wrong email or password. Try again." defaultValue="secret" />
      </Block>

      <Block title="Command box · Toggle · Toast">
        <CommandBox className="w-[520px] max-w-full" command={skillCommand('motion-prompter')} />
        <Toggle checked={toggle} onChange={setToggle} label="Featured" />
        <Toast message="Command copied to clipboard" />
        <Toast message="Could not save. Try again." type="error" />
      </Block>

      <Block title="Type switch · Install tabs">
        <TypeSwitch active="skill" skillsCount={186} pluginsCount={4} skillsTo="/ai/claude" pluginsTo="/ai/claude/plugins" />
        <InstallTabs label="AI" tabs={ais.map((a) => ({ value: a.slug, label: a.name }))} value={tab} onChange={setTab} />
      </Block>

      <Block title="AI logo · AI tile">
        {ais.map((a) => (
          <AiLogo key={a.slug} slug={a.slug} name={a.name} />
        ))}
        {ais.slice(0, 2).map((a) => (
          <AiTile key={a.slug} ai={a} count={12} className="w-[280px]" />
        ))}
      </Block>

      <Block title="Skill card · Stat card">
        {cardSkills.map((s) => (
          <SkillCard key={s!.slug} skill={s!} category={categories.find((c) => c.slug === s!.category)} className="w-[280px]" />
        ))}
        <StatCard className="w-[260px]" label="Visits" value="12,480" delta={12.4} />
        <StatCard className="w-[260px]" label="Downloads" value="3,210" delta={-3.1} />
      </Block>

      <Block title="Modal · Empty state">
        <Button variant="danger" iconLeft={<Trash2 />} onClick={() => setModal(true)}>
          Open delete modal
        </Button>
        <Modal
          open={modal}
          title="Delete Motion Graphics Prompter?"
          body="This removes it from the site. The files on GitHub stay. You can't undo this."
          confirmLabel="Delete skill"
          onConfirm={() => setModal(false)}
          onClose={() => setModal(false)}
        />
        <EmptyState title="No skills match “blender”" body="Check the spelling or try a broader word." className="w-[420px]" />
      </Block>
    </div>
  )
}
