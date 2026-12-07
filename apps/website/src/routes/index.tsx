import { createFileRoute } from '@tanstack/react-router'
import { homeHead } from '@/lib/seo'
import { HomeLanding } from '@/components/home/HomeLanding'

export const Route = createFileRoute('/')({
  head: () => homeHead(),
  component: () => <HomeLanding />,
})
