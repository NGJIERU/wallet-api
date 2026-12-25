import { useEffect, useRef } from 'react'

/** Page heading that takes the focus when a step opens, so screen readers announce the new step. */
export default function StepTitle({ children }: { children: string }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => ref.current?.focus(), [])
  return (
    <h1 ref={ref} tabIndex={-1} className="text-2xl font-semibold outline-none">
      {children}
    </h1>
  )
}
