'use client'

// When a visitor refreshes (reloads) any page of the website, they are taken to the home page.
// Opening a link directly (a shared room link, a bookmark) is not a reload and still works.
// The admin panel is left alone so a refresh there keeps the admin where they were.
import { useEffect } from 'react'

export default function RefreshToHome() {
  useEffect(() => {
    const path = window.location.pathname
    if (path === '/' || path.startsWith('/admin')) return
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    if (nav?.type === 'reload') window.location.replace('/')
  }, [])
  return null
}
