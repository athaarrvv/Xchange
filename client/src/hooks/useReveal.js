import { useEffect } from 'react'

export default function useReveal() {
  useEffect(() => {
    const getEls = () => document.querySelectorAll('.reveal,.reveal-left,.reveal-right')

    if (!('IntersectionObserver' in window)) {
      getEls().forEach(el => el.classList.add('visible'))
      return
    }

    const failsafe = setTimeout(() => {
      getEls().forEach(el => el.classList.add('visible'))
    }, 500)

    const observer = new IntersectionObserver(
      entries => entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('visible')
          observer.unobserve(e.target)
        }
      }),
      { threshold: 0, rootMargin: '0px 0px -20px 0px' }
    )

    const timer = setTimeout(() => {
      getEls().forEach(el => observer.observe(el))
    }, 80)

    return () => { 
      clearTimeout(timer)
      clearTimeout(failsafe)
      observer.disconnect() 
    }
  }, [])
}
