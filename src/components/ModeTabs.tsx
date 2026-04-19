export type Mode = 'record' | 'arrange' | 'play'

type Props = {
  mode: Mode
  onChange: (mode: Mode) => void
}

const TABS: { id: Mode; label: string }[] = [
  { id: 'record', label: 'Record' },
  { id: 'arrange', label: 'Arrange' },
  { id: 'play', label: 'Play' },
]

export function ModeTabs({ mode, onChange }: Props) {
  return (
    <nav
      className="border-t border-white/10 bg-[#14092b]/95 backdrop-blur"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="flex">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={`flex-1 py-4 text-sm font-medium transition ${
              mode === tab.id ? 'text-white' : 'text-white/50'
            }`}
          >
            <span className="relative">
              {tab.label}
              {mode === tab.id && (
                <span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-violet-500 rounded-full" />
              )}
            </span>
          </button>
        ))}
      </div>
    </nav>
  )
}
