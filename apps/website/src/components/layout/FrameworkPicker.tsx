import { Check, ChevronDown } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { FRAMEWORK_OPTIONS, useFramework } from '@/lib/framework'

export function FrameworkPicker() {
  const { framework, setFramework } = useFramework()
  const current = FRAMEWORK_OPTIONS.find((o) => o.id === framework) ?? FRAMEWORK_OPTIONS[0]
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex h-9 items-center gap-1.5 rounded-full border border-border bg-white/5 px-3 text-sm backdrop-blur hover:bg-white/10"
        aria-label="Choose framework for docs"
        title={
          framework === 'all' ? 'Show every framework section' : `Showing core + ${current.label}`
        }
      >
        <span className="text-muted-foreground">Stack</span>
        <span className="font-medium">{current.label}</span>
        <ChevronDown className="size-3.5 opacity-60" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-80 w-52 overflow-y-auto">
        {FRAMEWORK_OPTIONS.map((option) => (
          <DropdownMenuItem
            key={option.id}
            onSelect={() => setFramework(option.id)}
            className="justify-between"
          >
            {option.label}
            {option.id === framework && <Check className="size-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
