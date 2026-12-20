import { Menu as Grip } from 'lucide-react'
import { useState, type KeyboardEvent, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

type SortableListProps<T> = {
  items: T[]
  getKey: (item: T) => string
  getLabel: (item: T) => string
  onReorder: (keys: string[]) => void
  renderItem: (item: T) => ReactNode
  activeKey?: string
  label: string
}

/**
 * Reorderable list. Drag rows with the mouse, or focus a handle and use
 * ArrowUp/ArrowDown to move the row (announced through a live region).
 */
export function SortableList<T>({ items, getKey, getLabel, onReorder, renderItem, activeKey, label }: SortableListProps<T>) {
  const [dragKey, setDragKey] = useState<string | null>(null)
  const [overKey, setOverKey] = useState<string | null>(null)
  const [announce, setAnnounce] = useState('')
  const keys = items.map(getKey)

  const move = (from: number, to: number) => {
    if (to < 0 || to >= keys.length || from === to) return
    const next = [...keys]
    const [k] = next.splice(from, 1)
    next.splice(to, 0, k)
    onReorder(next)
    setAnnounce(`${getLabel(items[from])} moved to position ${to + 1} of ${keys.length}`)
  }

  const onHandleKey = (e: KeyboardEvent, i: number) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      const to = e.key === 'ArrowUp' ? i - 1 : i + 1
      move(i, to)
      // keep focus on the moved handle after re-render
      requestAnimationFrame(() => document.getElementById(`handle-${keys[i]}`)?.focus())
    }
  }

  return (
    <>
      <ul aria-label={label} className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface">
        {items.map((item, i) => {
          const key = getKey(item)
          return (
            <li
              key={key}
              draggable
              onDragStart={(e) => {
                setDragKey(key)
                e.dataTransfer.effectAllowed = 'move'
              }}
              onDragOver={(e) => {
                e.preventDefault()
                setOverKey(key)
              }}
              onDragEnd={() => {
                setDragKey(null)
                setOverKey(null)
              }}
              onDrop={(e) => {
                e.preventDefault()
                if (dragKey) move(keys.indexOf(dragKey), i)
                setDragKey(null)
                setOverKey(null)
              }}
              className={cn(
                'relative flex items-center gap-sm border-t border-line px-md py-sm first:border-t-0',
                activeKey === key && 'bg-elevated before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-accent',
                dragKey === key && 'opacity-50',
                overKey === key && dragKey !== key && 'bg-hover',
              )}
            >
              <button
                id={`handle-${key}`}
                type="button"
                aria-label={`Reorder ${getLabel(item)}. Use arrow up and down to move.`}
                onKeyDown={(e) => onHandleKey(e, i)}
                className="cursor-grab rounded-sm p-1 text-muted hover:text-primary active:cursor-grabbing"
              >
                <Grip aria-hidden className="size-4" />
              </button>
              {renderItem(item)}
            </li>
          )
        })}
      </ul>
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </>
  )
}
