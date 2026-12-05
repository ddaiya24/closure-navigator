import { notFound } from 'next/navigation'
import { CalendarPage } from '@/components/calendar'

export default function Page() {
  if (process.env.NODE_ENV !== 'development') notFound()
  return <CalendarPage mode="integration-test" />
}
