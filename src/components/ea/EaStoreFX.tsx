import { useEffect, useRef } from 'react'

/**
 * A restrained ambient layer for the RAGNAR storefront. One soft light follows
 * the pointer; the rest is static texture so the typography remains the focus.
 */
export function EaStoreFX() {
  const lightRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const light = lightRef.current
    if (!light) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const finePointer = window.matchMedia('(pointer: fine)').matches
    if (reduceMotion || !finePointer) return

    let raf = 0
    let currentX = window.innerWidth * 0.72
    let currentY = window.innerHeight * 0.28
    let targetX = currentX
    let targetY = currentY

    const render = () => {
      currentX += (targetX - currentX) * 0.08
      currentY += (targetY - currentY) * 0.08
      light.style.transform = `translate3d(${currentX - 280}px, ${currentY - 280}px, 0)`

      if (Math.abs(targetX - currentX) > 0.1 || Math.abs(targetY - currentY) > 0.1) {
        raf = window.requestAnimationFrame(render)
      }
    }

    const onPointerMove = (event: PointerEvent) => {
      targetX = event.clientX
      targetY = event.clientY
      window.cancelAnimationFrame(raf)
      raf = window.requestAnimationFrame(render)
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onPointerMove)
    }
  }, [])

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <div
        ref={lightRef}
        className="absolute left-0 top-0 h-[35rem] w-[35rem] rounded-full opacity-30 blur-3xl will-change-transform"
        style={{
          background: 'radial-gradient(circle, rgba(118, 211, 225, .13), rgba(82, 116, 141, .045) 42%, transparent 70%)',
          transform: 'translate3d(calc(72vw - 280px), calc(28vh - 280px), 0)',
        }}
      />
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.018)_1px,transparent_1px)] bg-[size:100%_96px]" />
      <div className="ea-grain absolute inset-0" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,transparent_0%,rgba(6,7,8,.18)_38%,rgba(6,7,8,.72)_100%)]" />
    </div>
  )
}
