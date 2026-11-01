import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

const DRAG_THRESHOLD = 5

/**
 * Horizontally scrollable nav with clear affordances:
 * edge fades, chevron buttons, grab cursor and mouse drag-to-scroll.
 * Touch devices keep native swipe scrolling.
 */
export default function DragScrollNav({ children, className = '', ariaLabel }) {
  const scrollRef = useRef(null)
  const dragState = useRef({ active: false, startX: 0, startScroll: 0, moved: false })
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)
  const [isDragging, setIsDragging] = useState(false)

  const updateEdges = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    setCanScrollLeft(el.scrollLeft > 2)
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2)
  }, [])

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    updateEdges()
    el.addEventListener('scroll', updateEdges, { passive: true })
    const observer = new ResizeObserver(updateEdges)
    observer.observe(el)
    Array.from(el.children).forEach((child) => observer.observe(child))
    return () => {
      el.removeEventListener('scroll', updateEdges)
      observer.disconnect()
    }
  }, [updateEdges, children])

  function scrollByPage(direction) {
    const el = scrollRef.current
    if (!el) return
    el.scrollBy({ left: direction * el.clientWidth * 0.7, behavior: 'smooth' })
  }

  function handlePointerDown(e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    const el = scrollRef.current
    dragState.current = { active: true, startX: e.clientX, startScroll: el.scrollLeft, moved: false }
  }

  function handlePointerMove(e) {
    const state = dragState.current
    if (!state.active) return
    const delta = e.clientX - state.startX
    if (!state.moved && Math.abs(delta) > DRAG_THRESHOLD) {
      state.moved = true
      setIsDragging(true)
    }
    if (state.moved) scrollRef.current.scrollLeft = state.startScroll - delta
  }

  function endDrag() {
    if (!dragState.current.active) return
    dragState.current.active = false
    setIsDragging(false)
  }

  function handleClickCapture(e) {
    // Swallow the click that follows a drag so a category isn't selected by accident
    if (dragState.current.moved) {
      e.preventDefault()
      e.stopPropagation()
      dragState.current.moved = false
    }
  }

  return (
    <div className="drag-scroll-nav">
      {canScrollLeft && (
        <button
          type="button"
          className="drag-scroll-arrow drag-scroll-arrow-left"
          onClick={() => scrollByPage(-1)}
          aria-label="Scroll categories left"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </button>
      )}
      <nav
        ref={scrollRef}
        aria-label={ariaLabel}
        className={`${className} drag-scroll-track${isDragging ? ' is-dragging' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={handleClickCapture}
      >
        {children}
      </nav>
      {canScrollRight && (
        <button
          type="button"
          className="drag-scroll-arrow drag-scroll-arrow-right"
          onClick={() => scrollByPage(1)}
          aria-label="Scroll categories right"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

