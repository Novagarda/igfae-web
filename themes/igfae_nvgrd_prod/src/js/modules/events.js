'use strict'

const axendaCompactMq = window.matchMedia('(max-width: 767.98px)')

const AXENDA_GL_MESES = [
  'Xaneiro', 'Febreiro', 'Marzo', 'Abril', 'Maio', 'Xuño',
  'Xullo', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Decembro',
]

const AXENDA_GL_MESES_SHORT = [
  'Xan', 'Feb', 'Mar', 'Abr', 'Mai', 'Xuñ', 'Xul', 'Ago', 'Set', 'Out', 'Nov', 'Dec',
]

const AXENDA_GL_DIAS = ['Domingo', 'Luns', 'Martes', 'Mércores', 'Xoves', 'Venres', 'Sábado']

function axendaResolveLang() {
  const raw = (
    axenda.root?.dataset.axendaLocale
    || document.documentElement.lang
    || 'gl'
  ).toLowerCase()

  if (raw.startsWith('gl')) return 'gl'
  if (raw.startsWith('en')) return 'en'
  if (raw.startsWith('es')) return 'es'
  return 'gl'
}

function axendaIntlLocale() {
  const lang = axendaResolveLang()
  if (lang === 'es') return 'es-ES'
  if (lang === 'en') return 'en-GB'
  return 'gl-ES'
}

function axendaMonthLong(date) {
  if (axendaResolveLang() === 'gl') {
    return AXENDA_GL_MESES[date.getMonth()]
  }
  return new Intl.DateTimeFormat(axendaIntlLocale(), { month: 'long' }).format(date)
}

function axendaMonthShort(date) {
  if (axendaResolveLang() === 'gl') {
    return AXENDA_GL_MESES_SHORT[date.getMonth()]
  }
  return new Intl.DateTimeFormat(axendaIntlLocale(), { month: 'short' }).format(date)
}

function axendaWeekdayLong(date) {
  if (axendaResolveLang() === 'gl') {
    return AXENDA_GL_DIAS[date.getDay()]
  }
  return new Intl.DateTimeFormat(axendaIntlLocale(), { weekday: 'long' }).format(date)
}

const axenda = {
  root: null,
  panel: null,
  gridBody: null,
  monthTitle: null,
  hoxeData: null,
  currentMonth: null,
  events: [],
  loading: false,
  selectedYmd: null,
  dayList: null,
  dayListTitle: null,
  dayListEvents: null,
  monthList: null,
  listaLoading: false,
}

let axendaFiltroListener = false

const axendaPanelUi = {
  panel: null,
  anchorChip: null,
  hideTimer: null,
  moveRaf: null,
  bound: false,
  canHover: typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches,
}

function axendaFormatPanelDate(value) {
  const date = axendaParseDateTime(value)
  if (!date) return ''

  const day = axendaPad2(date.getDate())
  const month = axendaPad2(date.getMonth() + 1)
  const year = date.getFullYear()
  let line = `${day}/${month}/${year}`

  if (!(date.getHours() === 0 && date.getMinutes() === 0)) {
    line += ` ${axendaPad2(date.getHours())}:${axendaPad2(date.getMinutes())} (CET)`
  }

  return line
}

function axendaEventByIndex(index) {
  const parsed = Number(index)
  if (!Number.isFinite(parsed) || parsed < 0) return null
  return axenda.events[parsed] ?? null
}

function axendaEnsureEventPanel() {
  if (axendaPanelUi.panel) return axendaPanelUi.panel

  const panel = document.createElement('div')
  panel.className = 'axenda-cal-evento-panel'
  panel.hidden = true
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-modal', 'true')
  panel.innerHTML = `
    <div class="axenda-cal-evento-panel__accions">
      <button type="button" class="axenda-cal-evento-panel__pechar" aria-label="Pechar">
        <span class="axenda-cal-evento-panel__pechar-icon" aria-hidden="true">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="17" viewBox="0 0 18 17" fill="none" focusable="false">
            <path d="M9.44103 0.0892155L17.918 8.50457L9.44103 16.9199L8.46915 15.9582L16.0282 8.50457L8.46915 1.05097L9.44103 0.0892155Z" fill="currentColor"/>
            <path d="M17.1367 9.16992L-0.00164223 9.16992L-0.00164211 7.83415L17.1367 7.83415L17.1367 9.16992Z" fill="currentColor"/>
          </svg>
        </span>
      </button>
      <button type="button" class="axenda-cal-evento-panel__tanca" aria-label="Pechar">
        <span class="axenda-cal-evento-panel__tanca-icon" aria-hidden="true">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 18 18" fill="none" focusable="false">
            <path d="M3.25 3.25L14.75 14.75" stroke="currentColor" stroke-width="1.33575" stroke-linecap="square"/>
            <path d="M14.75 3.25L3.25 14.75" stroke="currentColor" stroke-width="1.33575" stroke-linecap="square"/>
          </svg>
        </span>
      </button>
    </div>
    <div class="event-grid-inner">
      <h2 class="titulo --font-size-s axenda-cal-evento-panel__titulo"></h2>
      <div class="axenda-cal-evento-panel__tipo-wrap" hidden>
        <span class="btnblanco btn-xxs --spacing-s-t axenda-cal-evento-panel__tipo"></span>
      </div>
      <div class="espacio"></div>
      <div class="--spacing-xl-t bottom">
        <div class="left axenda-cal-evento-panel__meta"></div>
        <div class="right">
          <div class="img img-blue axenda-cal-evento-panel__media" hidden>
            <img alt="" loading="lazy" decoding="async" />
          </div>
        </div>
      </div>
      <div class="block-job-postover"></div>
    </div>
  `

  axendaPanelUi.panel = panel
  return panel
}

function axendaChipEventUrl(chip) {
  if (!chip) return ''
  return chip.getAttribute('href') || chip.dataset.axendaUrl || ''
}

function axendaFollowChipLink(chip) {
  const url = axendaChipEventUrl(chip)
  if (!url) return false

  axendaHideEventPanel()

  if (chip.href) {
    chip.dataset.axendaAllowNavigate = '1'
    chip.click()
    delete chip.dataset.axendaAllowNavigate
    return true
  }

  const bridge = document.createElement('a')
  bridge.href = url
  bridge.className = 'carga-loading bread-link'
  bridge.hidden = true
  document.body.appendChild(bridge)
  bridge.click()
  bridge.remove()
  return true
}

function axendaHideEventPanel() {
  if (axendaPanelUi.hideTimer) {
    clearTimeout(axendaPanelUi.hideTimer)
    axendaPanelUi.hideTimer = null
  }

  if (axendaPanelUi.moveRaf) {
    cancelAnimationFrame(axendaPanelUi.moveRaf)
    axendaPanelUi.moveRaf = null
  }

  const { panel } = axendaPanelUi
  if (!panel) return

  panel.hidden = true
  panel.style.visibility = ''
  panel.style.top = ''
  panel.style.left = ''

  axenda.panel?.querySelectorAll('.axenda-cal-chip.is-panel-open').forEach((chip) => {
    chip.classList.remove('is-panel-open')
  })

  if (panel.parentElement) {
    panel.parentElement.removeChild(panel)
  }

  axendaPanelUi.anchorChip = null
}

function axendaClampPanelPosition(left, top, layerRect, panelW, panelH) {
  const maxLeft = Math.max(0, layerRect.width - panelW)
  const maxTop = Math.max(0, layerRect.height - panelH)

  return {
    left: Math.max(0, Math.min(left, maxLeft)),
    top: Math.max(0, Math.min(top, maxTop)),
  }
}

function axendaPositionEventPanelAt(clientX, clientY) {
  const panel = axendaPanelUi.panel
  const layer = axendaEventPanelLayer()
  if (!panel || !layer) return

  layer.appendChild(panel)
  panel.hidden = false

  const offset = 14
  const layerRect = layer.getBoundingClientRect()
  const panelW = panel.offsetWidth
  const panelH = panel.offsetHeight

  let left = clientX - layerRect.left + offset
  let top = clientY - layerRect.top + offset

  if (left + panelW > layerRect.width) {
    left = clientX - layerRect.left - panelW - offset
  }
  if (top + panelH > layerRect.height) {
    top = clientY - layerRect.top - panelH - offset
  }

  const clamped = axendaClampPanelPosition(left, top, layerRect, panelW, panelH)
  panel.style.left = `${clamped.left}px`
  panel.style.top = `${clamped.top}px`
  panel.style.visibility = ''
}

function axendaPositionEventPanel(chip) {
  const panel = axendaPanelUi.panel
  const layer = axendaEventPanelLayer()
  if (!panel || !layer || !chip) return

  layer.appendChild(panel)

  panel.hidden = false
  panel.style.visibility = 'hidden'
  panel.style.top = '0'
  panel.style.left = '0'

  const gap = 6
  const chipRect = chip.getBoundingClientRect()
  const layerRect = layer.getBoundingClientRect()
  const panelW = panel.offsetWidth
  const panelH = panel.offsetHeight

  let left = chipRect.left - layerRect.left
  let top = chipRect.bottom - layerRect.top + gap

  const maxLeft = Math.max(0, layerRect.width - panelW)
  if (left > maxLeft) {
    left = maxLeft
  }
  if (left < 0) {
    left = 0
  }

  const maxTop = Math.max(0, layerRect.height - panelH)
  if (top > maxTop) {
    top = chipRect.top - layerRect.top - panelH - gap
  }
  if (top < 0) {
    top = gap
  }

  panel.style.left = `${left}px`
  panel.style.top = `${top}px`
  panel.style.visibility = ''
}

function axendaTrackEventPanelPointer(clientX, clientY) {
  if (axendaPanelUi.moveRaf) {
    cancelAnimationFrame(axendaPanelUi.moveRaf)
  }

  axendaPanelUi.moveRaf = requestAnimationFrame(() => {
    axendaPositionEventPanelAt(clientX, clientY)
    axendaPanelUi.moveRaf = null
  })
}

function axendaEscapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function axendaFillEventPanel(event) {
  const panel = axendaEnsureEventPanel()
  const tipoWrap = panel.querySelector('.axenda-cal-evento-panel__tipo-wrap')
  const tipo = panel.querySelector('.axenda-cal-evento-panel__tipo')
  const titulo = panel.querySelector('.axenda-cal-evento-panel__titulo')
  const meta = panel.querySelector('.axenda-cal-evento-panel__meta')
  const media = panel.querySelector('.axenda-cal-evento-panel__media')
  const img = media?.querySelector('img')

  if (tipoWrap && tipo) {
    if (event.typeName) {
      tipo.textContent = event.typeName
      tipoWrap.hidden = false
    } else {
      tipoWrap.hidden = true
    }
  }

  if (titulo) {
    titulo.textContent = event.title || ''
  }

  if (meta) {
    const rows = []
    const dateLine = axendaFormatPanelDate(event.start)
    if (dateLine) {
      rows.push(`<div><p class="--font-size-xs">${axendaEscapeHtml(dateLine)}</p></div>`)
    }
    if (event.place) {
      rows.push(`<div class="--spacing-s-t"><p class="--font-size-xs">${axendaEscapeHtml(event.place)}</p></div>`)
    }
    if (event.speaker) {
      rows.push(`<div class="--spacing-s-t"><p class="--font-size-xs">${axendaEscapeHtml(event.speaker)}</p></div>`)
    }
    meta.innerHTML = rows.join('')
  }

  if (media && img) {
    if (event.image) {
      img.src = event.image
      img.alt = event.title || ''
      media.hidden = false
    } else {
      img.removeAttribute('src')
      img.alt = ''
      media.hidden = true
    }
  }

  const hasUrl = Boolean(event.url)
  panel.classList.toggle('is-enlace', hasUrl)
  panel.setAttribute('aria-label', event.title || 'Evento')

  const pechar = panel.querySelector('.axenda-cal-evento-panel__pechar')
  if (pechar) {
    const pecharLabel = !axendaPanelUi.canHover && hasUrl ? 'Ir ao evento' : 'Pechar'
    pechar.setAttribute('aria-label', pecharLabel)
  }

  const tanca = panel.querySelector('.axenda-cal-evento-panel__tanca')
  if (tanca) {
    tanca.hidden = true
  }
}

function axendaShowEventPanel(event, chip, pointer) {
  if (!chip || !event) return

  axenda.panel?.querySelectorAll('.axenda-cal-chip.is-panel-open').forEach((outro) => {
    outro.classList.remove('is-panel-open')
  })
  chip.classList.add('is-panel-open')

  const panel = axendaEnsureEventPanel()
  axendaFillEventPanel(event)
  axendaPanelUi.anchorChip = chip

  requestAnimationFrame(() => {
    if (axendaPanelUi.canHover && pointer) {
      axendaPositionEventPanelAt(pointer.clientX, pointer.clientY)
    } else {
      axendaPositionEventPanel(chip)
    }
  })
}

function axendaActivateChipPanel(chip) {
  const event = axendaEventByIndex(chip?.dataset.axendaEvent)
  if (!chip || !event) return

  if (chip.classList.contains('is-panel-open')) {
    axendaHideEventPanel()
    return
  }

  axenda.panel.querySelectorAll('.axenda-cal-chip.is-panel-open').forEach((outro) => {
    outro.classList.remove('is-panel-open')
  })
  chip.classList.add('is-panel-open')
  axendaShowEventPanel(event, chip)
}

function axendaBindEventPanel() {
  if (!axenda.panel || axendaPanelUi.bound) return
  axendaPanelUi.bound = true

  axendaEnsureEventPanel()

  if (!axendaPanelUi.canHover) {
    axenda.panel.addEventListener(
      'touchend',
      (e) => {
        const chip = e.target.closest('.axenda-cal-chip')
        if (!chip) return

        e.preventDefault()
        e.stopPropagation()
        axendaActivateChipPanel(chip)
      },
      { passive: false, capture: true },
    )

    axenda.panel.addEventListener(
      'click',
      (e) => {
        const chip = e.target.closest('.axenda-cal-chip')
        if (!chip) return
        if (chip.dataset.axendaAllowNavigate === '1') return

        e.preventDefault()
        e.stopPropagation()
      },
      true,
    )
  }

  const eventPanelEl = axendaEnsureEventPanel()
  if (!eventPanelEl.dataset.touchNavigateBound) {
    eventPanelEl.dataset.touchNavigateBound = '1'
    eventPanelEl.addEventListener('click', (e) => {
      if (axendaPanelUi.canHover) return
      if (eventPanelEl.hidden) return
      if (e.target.closest('.axenda-cal-evento-panel__tanca')) return

      const chip = axendaPanelUi.anchorChip
      if (!axendaChipEventUrl(chip)) return

      e.preventDefault()
      e.stopPropagation()
      axendaFollowChipLink(chip)
    })

    eventPanelEl.addEventListener('click', (e) => {
      if (axendaPanelUi.canHover) return
      if (!e.target.closest('.axenda-cal-evento-panel__tanca')) return

      e.preventDefault()
      e.stopPropagation()
      axendaHideEventPanel()
    })
  }

  axenda.panel.addEventListener('click', (e) => {
    if (!e.target.closest('.axenda-cal-evento-panel__pechar')) return
    if (!axendaPanelUi.canHover) return

    e.preventDefault()
    e.stopPropagation()
    axendaHideEventPanel()
  })

  if (axendaPanelUi.canHover) {
    axenda.panel.addEventListener('mouseover', (e) => {
      const chip = e.target.closest('.axenda-cal-chip')
      if (!chip) return

      if (axendaPanelUi.hideTimer) {
        clearTimeout(axendaPanelUi.hideTimer)
        axendaPanelUi.hideTimer = null
      }

      const event = axendaEventByIndex(chip.dataset.axendaEvent)
      if (event) {
        axendaShowEventPanel(event, chip, e)
      }
    })

    axenda.panel.addEventListener('mousemove', (e) => {
      const panel = axendaPanelUi.panel
      if (!panel || panel.hidden) return

      const chip = e.target.closest('.axenda-cal-chip')
      const onPanel = panel.contains(e.target)

      if (!chip && !onPanel) {
        axendaHideEventPanel()
        return
      }

      if (chip) {
        axendaTrackEventPanelPointer(e.clientX, e.clientY)
      }
    })

    axenda.panel.addEventListener('mouseout', (e) => {
      const from = e.target
      const to = e.relatedTarget
      const panel = axendaPanelUi.panel
      const inPanel = panel && (from === panel || panel.contains(from))
      const inChip = from.closest?.('.axenda-cal-chip')

      if (!inPanel && !inChip) return
      if (to && (to.closest?.('.axenda-cal-chip') || panel?.contains(to))) return

      axendaPanelUi.hideTimer = setTimeout(axendaHideEventPanel, 60)
    })
  }

  document.addEventListener('click', (e) => {
    if (axendaPanelUi.canHover) return
    if (!axendaPanelUi.panel || axendaPanelUi.panel.hidden) return
    if (e.target.closest('.axenda-cal-evento-panel') || e.target.closest('.axenda-cal-chip')) return
    axendaHideEventPanel()
  })
}

function axendaIsCompact() {
  return axendaCompactMq.matches
}

function axendaMobileCalModo() {
  return axenda.panel?.dataset.axendaCalModo || 'lista'
}

function axendaEventPanelLayer() {
  if (!axenda.panel) return null
  if (axendaIsCompact() && axendaMobileCalModo() === 'lista') {
    return axenda.panel
  }
  return axenda.panel.querySelector('.axenda-cal-grade')
}

function axendaCreateEventChip(event) {
  const start = axendaParseDateTime(event.start)
  const hasUrl = Boolean(event.url)
  const chipIsAnchor = hasUrl && axendaPanelUi.canHover
  const chip = document.createElement(chipIsAnchor ? 'a' : 'button')
  chip.className = 'axenda-cal-chip'
  const eventIndex = axenda.events.indexOf(event)
  if (eventIndex >= 0) {
    chip.dataset.axendaEvent = String(eventIndex)
  }

  if (hasUrl) {
    if (chipIsAnchor) {
      chip.href = event.url
      chip.classList.add('carga-loading', 'bread-link')
      chip.dataset.breadcurrent = 'axenda'
      chip.dataset.breadparent = 'sociedade'
    } else {
      chip.type = 'button'
      chip.dataset.axendaUrl = event.url
    }
  } else {
    chip.type = 'button'
  }

  const time = start ? axendaFormatChipTime(start) : ''
  const title = event.title || ''

  if (time) {
    const hora = document.createElement('span')
    hora.className = 'axenda-cal-chip-hora'
    hora.textContent = time
    chip.appendChild(hora)
  }

  const tituloWrap = document.createElement('span')
  tituloWrap.className = 'axenda-cal-chip-titulo-wrap'

  const titulo = document.createElement('span')
  titulo.className = 'axenda-cal-chip-titulo'
  titulo.textContent = title

  tituloWrap.appendChild(titulo)
  chip.appendChild(tituloWrap)
  return chip
}

function axendaPad2(n) {
  return String(n).padStart(2, '0')
}

function axendaParseDateTime(value) {
  if (!value) return null
  const normalized = String(value).trim().replace(' ', 'T')
  const date = new Date(normalized)
  return Number.isNaN(date.getTime()) ? null : date
}

function axendaToYmd(date) {
  return `${date.getFullYear()}-${axendaPad2(date.getMonth() + 1)}-${axendaPad2(date.getDate())}`
}

function axendaFormatHoxeLabel(date) {
  if (axendaResolveLang() === 'gl') {
    return `${date.getDate()} de ${AXENDA_GL_MESES[date.getMonth()]} ${date.getFullYear()}`
  }
  return new Intl.DateTimeFormat(axendaIntlLocale(), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

function axendaFormatHoxeShort(date) {
  const yy = String(date.getFullYear()).slice(-2)
  const month = axendaMonthLong(date).replace(/\.$/, '')
  return `${axendaPad2(date.getDate())}.${month}.${yy}`
}

function axendaSyncAgora() {
  const hoxe = axenda.panel?.querySelector('.axenda-hoxe')
  const seg = hoxe?.querySelector('.axenda-hoxe-seg')
  if (!hoxe || !axenda.hoxeData || !seg) return
  const now = new Date()
  const hours = axendaPad2(now.getHours())
  const minutes = axendaPad2(now.getMinutes())
  const seconds = axendaPad2(now.getSeconds())
  axenda.hoxeData.textContent = `${axendaFormatHoxeShort(now)} ${hours}:${minutes}:`
  if (seg.textContent !== seconds) {
    seg.textContent = seconds
  }
  const minuteKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${hours}-${minutes}`
  if (axenda.agoraMinute !== minuteKey) {
    axenda.agoraMinute = minuteKey
    const action = hoxe.dataset.axendaHoxe || 'Hoxe'
    hoxe.setAttribute('aria-label', `${action}, ${axendaFormatHoxeLabel(now)} ${hours}:${minutes}`)
  }
}

function axendaStartAgora() {
  const tick = () => {
    axendaSyncAgora()
    axenda.agoraTimer = window.setTimeout(tick, 1000 - (Date.now() % 1000))
  }
  window.clearTimeout(axenda.agoraTimer)
  tick()
}

function axendaFormatChipTime(date) {
  if (date.getHours() === 0 && date.getMinutes() === 0) {
    return ''
  }
  return `${axendaPad2(date.getHours())}:${axendaPad2(date.getMinutes())}`
}

function axendaTruncateText(text, max = 34) {
  if (!text || text.length <= max) return text
  return `${text.slice(0, max - 1).trim()}…`
}

function axendaInitChipMarquees() {
  if (!axenda.panel) return

  requestAnimationFrame(() => {
    axenda.panel.querySelectorAll('.axenda-cal-chip').forEach((chip) => {
      const wrap = chip.querySelector('.axenda-cal-chip-titulo-wrap')
      const titulo = chip.querySelector('.axenda-cal-chip-titulo')
      if (!wrap || !titulo) return

      titulo.classList.remove('is-marquee')
      titulo.removeAttribute('data-text')
      titulo.style.removeProperty('--animation')

      const text = titulo.textContent?.trim() || ''
      if (!text || wrap.clientWidth < 1) return

      if (titulo.scrollWidth > wrap.clientWidth + 1) {
        titulo.classList.add('is-marquee')
        titulo.dataset.text = text
        const secs = Math.max(6, Math.min(22, titulo.scrollWidth / 26))
        titulo.style.setProperty('--animation', `${secs}s`)
      }
    })
  })
}

function axendaPunteadoPasados() {
  const items = document.querySelectorAll('.pax-axenda .list01.is-pasado')
  items.forEach((item) => {
    const width = item.clientWidth
    const height = item.clientHeight
    if (!width || !height) return
    item.style.setProperty('--axenda-diag', `${Math.hypot(width, height)}px`)
    item.style.setProperty('--axenda-ang', `${Math.atan2(height, width)}rad`)
  })
}

function axendaListaIsEmpty(lista) {
  if (!lista) return true
  if (lista.querySelector('.alert.alert-info')) return true
  return lista.querySelectorAll('article.list01').length === 0
}

function axendaBuildEventsFormData(form) {
  const data = new FormData(form)
  if (!data.get('igfae-type')) {
    data.set('igfae-type', 'all')
  }
  if (!form.querySelector('[name="igfae-type2"]:checked')) {
    data.set('igfae-type2', 'all')
  }
  if (!data.get('igfae-keywords')) {
    data.set('igfae-keywords', '')
  }
  return data
}

async function axendaReloadLista() {
  const form = document.getElementById('igfae-search-form')
  const lista = document.getElementById('igfae-search-results')
  if (!form || !lista || axenda.listaLoading) return

  axenda.listaLoading = true
  try {
    const response = await fetch(form.getAttribute('action'), {
      method: 'POST',
      body: axendaBuildEventsFormData(form),
      credentials: 'same-origin',
    })
    if (!response.ok) return

    lista.innerHTML = await response.text()
    lista.classList.remove('hidden')
    document.dispatchEvent(new CustomEvent('igfae:events-filtered'))
  } catch (error) {
    console.error('Axenda lista:', error)
  } finally {
    axenda.listaLoading = false
  }
}

function axendaSetCargando(cargando) {
  if (!axenda.panel) return

  if (cargando) {
    axenda.panel.dataset.axendaCargando = ''
    axenda.panel.setAttribute('aria-busy', 'true')
  } else {
    delete axenda.panel.dataset.axendaCargando
    axenda.panel.setAttribute('aria-busy', 'false')
  }
}

function axendaApplyView(vista) {
  if (!axenda.panel) return

  const isCalendario = vista === 'calendario'
  axenda.panel.hidden = !isCalendario

  const lista = document.getElementById('igfae-search-results')
  if (lista) {
    lista.hidden = isCalendario
    lista.classList.toggle('hidden', isCalendario)
  }

  if (isCalendario) {
    axendaEnsureData()
  } else if (axendaListaIsEmpty(lista)) {
    axendaReloadLista().then(() => requestAnimationFrame(axendaPunteadoPasados))
  } else {
    requestAnimationFrame(axendaPunteadoPasados)
  }
}

function axendaEnsureData() {
  if (axenda.events.length === 0 && !axenda.loading) {
    axendaLoadEvents()
  } else {
    axendaSetCargando(false)
    axendaRenderMonth()
  }
}

async function axendaLoadEvents(force = false) {
  if (axenda.loading) return
  axenda.loading = true
  axendaSetCargando(true)

  if (force) {
    axenda.events = []
  }

  const form = document.getElementById('igfae-search-form')
  const ajaxUrl = form?.getAttribute('action')
  if (!ajaxUrl) {
    axenda.loading = false
    axendaSetCargando(false)
    return
  }

  const data = new FormData()
  data.append('action', 'igfae_events_calendar')

  if (form) {
    const keywords = form.querySelector('[name="igfae-keywords"]')
    const type = form.querySelector('[name="igfae-type"]:checked')
    const year = form.querySelector('[name="igfae-type2"]:checked')

    if (keywords?.value) data.append('igfae-keywords', keywords.value)
    if (type?.value) data.append('igfae-type', type.value)
    if (year?.value) data.append('igfae-type2', year.value)
  }

  try {
    const response = await fetch(ajaxUrl, {
      method: 'POST',
      body: data,
      credentials: 'same-origin',
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }

    if (!axenda.panel?.isConnected) return

    const payload = await response.json()
    axenda.events = Array.isArray(payload) ? payload : []
    axendaRenderMonth()
    axendaSetCargando(false)
  } catch (error) {
    console.error('Axenda calendario:', error)
    if (!axenda.panel?.isConnected) return
    axenda.events = []
    axendaRenderMonth()
    axendaSetCargando(false)
  } finally {
    axenda.loading = false
  }
}

function axendaEnsureMesTituloNodes() {
  if (!axenda.monthTitle) return { mesEl: null, abbrEl: null, anoEl: null }

  let mesEl = axenda.monthTitle.querySelector('.axenda-mes-titulo__mes')
  let abbrEl = axenda.monthTitle.querySelector('.axenda-mes-titulo__abbr')
  let anoEl = axenda.monthTitle.querySelector('.axenda-mes-titulo__ano')

  if (!mesEl || !abbrEl || !anoEl) {
    axenda.monthTitle.replaceChildren()
    mesEl = document.createElement('span')
    mesEl.className = 'axenda-mes-titulo__mes --font-size-xxxl'
    abbrEl = document.createElement('span')
    abbrEl.className = 'axenda-mes-titulo__abbr --font-size-xxxl'
    anoEl = document.createElement('span')
    anoEl.className = 'axenda-mes-titulo__ano --font-size-xs'
    axenda.monthTitle.append(mesEl, abbrEl, anoEl)
  }

  return { mesEl, abbrEl, anoEl }
}

function axendaEventsForDay(ymd) {
  if (!Array.isArray(axenda.events)) return []

  return axenda.events.filter((event) => {
    const start = axendaParseDateTime(event.start)
    if (!start) return false

    const end = axendaParseDateTime(event.end) || start
    const dayStart = axendaParseDateTime(`${ymd}T00:00:00`)
    const dayEnd = axendaParseDateTime(`${ymd}T23:59:59`)
    if (!dayStart || !dayEnd) return false

    return start <= dayEnd && end >= dayStart
  })
}

function axendaFormatDayHeading(ymd) {
  const date = axendaParseDateTime(`${ymd}T12:00:00`)
  if (!date) return ''
  if (axendaResolveLang() === 'gl') {
    const month = AXENDA_GL_MESES[date.getMonth()].toLowerCase()
    return `${AXENDA_GL_DIAS[date.getDay()]} ${date.getDate()} de ${month}`
  }
  return new Intl.DateTimeFormat(axendaIntlLocale(), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date)
}

function axendaSyncSelectedDay(year, month) {
  const prefix = `${year}-${axendaPad2(month + 1)}-`
  const today = axendaToYmd(new Date())
  if (!axenda.selectedYmd || !axenda.selectedYmd.startsWith(prefix)) {
    axenda.selectedYmd = today.startsWith(prefix) ? today : `${prefix}01`
  }
}

function axendaFormatMonthListWeekday(ymd) {
  const date = axendaParseDateTime(`${ymd}T12:00:00`)
  if (!date) return ''
  if (axendaResolveLang() === 'gl') {
    return AXENDA_GL_DIAS[date.getDay()]
  }
  return new Intl.DateTimeFormat(axendaIntlLocale(), {
    weekday: 'long',
  }).format(date)
}

function axendaFormatMonthListDayNum(ymd) {
  const date = axendaParseDateTime(`${ymd}T12:00:00`)
  if (!date) return ''
  return String(date.getDate())
}

function axendaRenderMonthList(year, month) {
  const listRoot = axenda.monthList
  if (!listRoot) return

  listRoot.innerHTML = ''
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const todayYmd = axendaToYmd(new Date())

  for (let day = 1; day <= daysInMonth; day += 1) {
    const ymd = `${year}-${axendaPad2(month + 1)}-${axendaPad2(day)}`
    const dayEvents = axendaEventsForDay(ymd)
    const dayEl = document.createElement('article')
    dayEl.className = 'axenda-mes-lista-dia'
    dayEl.dataset.ymd = ymd
    if (ymd === axenda.selectedYmd) {
      dayEl.classList.add('is-selected')
      dayEl.setAttribute('aria-current', 'date')
    }
    if (ymd === todayYmd) {
      dayEl.classList.add('is-hoxe')
    }

    const head = document.createElement('header')
    head.className = 'axenda-mes-lista-dia-cabeceira'

    const label = document.createElement('p')
    label.className = 'axenda-mes-lista-dia-label'

    const weekday = document.createElement('span')
    weekday.className = 'axenda-mes-lista-dia-semana --font-size-xs'
    weekday.textContent = axendaFormatMonthListWeekday(ymd)

    const dayNum = document.createElement('span')
    dayNum.className = 'axenda-mes-lista-dia-num --font-size-l'
    dayNum.textContent = axendaFormatMonthListDayNum(ymd)

    label.append(weekday, dayNum)
    head.appendChild(label)
    dayEl.appendChild(head)

    if (dayEvents.length) {
      const eventos = document.createElement('div')
      eventos.className = 'axenda-mes-lista-eventos'

      dayEvents.forEach((event) => {
        eventos.appendChild(axendaCreateEventChip(event))
      })

      dayEl.appendChild(eventos)
    }

    listRoot.appendChild(dayEl)
  }
}

function axendaMarkSelectedDay() {
  if (axenda.gridBody) {
    axenda.gridBody.querySelectorAll('.axenda-cal-dia.is-selected').forEach((day) => {
      day.classList.remove('is-selected')
      day.removeAttribute('aria-selected')
    })
    if (axenda.selectedYmd) {
      const current = axenda.gridBody.querySelector(`[data-ymd="${axenda.selectedYmd}"]`)
      if (current) {
        current.classList.add('is-selected')
        current.setAttribute('aria-selected', 'true')
      }
    }
  }

  if (axenda.monthList) {
    axenda.monthList.querySelectorAll('.axenda-mes-lista-dia.is-selected').forEach((day) => {
      day.classList.remove('is-selected')
      day.removeAttribute('aria-current')
    })
    if (axenda.selectedYmd) {
      const currentListDay = axenda.monthList.querySelector(`[data-ymd="${axenda.selectedYmd}"]`)
      if (currentListDay) {
        currentListDay.classList.add('is-selected')
        currentListDay.setAttribute('aria-current', 'date')
      }
    }
  }
}

function axendaRenderDayList() {
  const list = axenda.dayList
  const title = axenda.dayListTitle
  const eventsEl = axenda.dayListEvents
  if (!list || !title || !eventsEl) return

  if (!axendaIsCompact() || axendaMobileCalModo() !== 'grade' || !axenda.selectedYmd) {
    list.hidden = true
    eventsEl.innerHTML = ''
    return
  }

  list.hidden = false
  title.textContent = axendaFormatDayHeading(axenda.selectedYmd)

  const events = axendaEventsForDay(axenda.selectedYmd)
  eventsEl.innerHTML = ''

  events.forEach((event) => {
    const start = axendaParseDateTime(event.start)
    const end = axendaParseDateTime(event.end) || start
    const item = document.createElement('article')
    item.className = 'list01'
    if (end && end < new Date()) {
      item.classList.add('is-pasado')
    }

    const left = document.createElement('div')
    left.className = 'left'

    const dateLine = axendaFormatPanelDate(event.start)
    if (dateLine) {
      const date = document.createElement('div')
      date.className = 'date --font-size-xxs'
      const dateText = document.createElement('p')
      dateText.textContent = dateLine
      date.appendChild(dateText)
      left.appendChild(date)
    }

    if (event.typeName) {
      const tipo = document.createElement('span')
      tipo.className = 'btnazul btn-xxs'
      tipo.textContent = event.typeName
      left.appendChild(tipo)
    }

    const middle = document.createElement('div')
    middle.className = 'middle'
    if (event.image) {
      const frame = document.createElement('div')
      frame.className = 'img-blue'
      const img = document.createElement('img')
      img.src = event.image
      img.alt = ''
      frame.appendChild(img)
      middle.appendChild(frame)
    }

    const right = document.createElement('div')
    right.className = 'right'

    const heading = document.createElement('h3')
    heading.className = 'title --font-size-ms azul'
    heading.textContent = event.title || ''

    if (event.url) {
      const link = document.createElement('a')
      link.href = event.url
      link.className = 'stretched-link carga-loading bread-link'
      link.dataset.breadcurrent = 'axenda'
      link.dataset.breadparent = 'sociedade'
      link.appendChild(heading)
      right.appendChild(link)
    } else {
      right.appendChild(heading)
    }

    if (event.speaker) {
      const speaker = document.createElement('p')
      speaker.className = 'speaker --font-size-xxs'
      speaker.textContent = event.speaker
      right.appendChild(speaker)
    }

    if (event.place) {
      const place = document.createElement('p')
      place.className = 'place --font-size-xxs'
      place.textContent = event.place
      right.appendChild(place)
    }

    const arrow = document.createElement('div')
    arrow.className = 'arrow'
    arrow.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="17" viewBox="0 0 18 17" fill="none"><path d="M9.44103 0.0892155L17.918 8.50457L9.44103 16.9199L8.46915 15.9582L16.0282 8.50457L8.46915 1.05097L9.44103 0.0892155Z" fill="#1E1E1C"/><path d="M17.1367 9.16992L-0.00164223 9.16992L-0.00164211 7.83415L17.1367 7.83415L17.1367 9.16992Z" fill="#1E1E1C"/></svg>'

    item.append(left, middle, right, arrow)
    eventsEl.appendChild(item)
  })

  requestAnimationFrame(axendaPunteadoPasados)
}

function axendaSyncNavBaixo() {
  if (!axenda.panel || !axenda.currentMonth) return

  const prevDate = new Date(axenda.currentMonth.getFullYear(), axenda.currentMonth.getMonth() - 1, 1)
  const nextDate = new Date(axenda.currentMonth.getFullYear(), axenda.currentMonth.getMonth() + 1, 1)

  const fillNavMesLabel = (root, date) => {
    if (!root) return
    let abbr = root.querySelector('.axenda-mes-titulo__abbr')
    let ano = root.querySelector('.axenda-mes-titulo__ano')
    if (!abbr || !ano) {
      root.innerHTML = ''
      abbr = document.createElement('span')
      abbr.className = 'axenda-mes-titulo__abbr --font-size-xxxl'
      ano = document.createElement('span')
      ano.className = 'axenda-mes-titulo__ano --font-size-xs'
      root.append(abbr, ano)
    }
    abbr.textContent = `${axendaMonthShort(date).toUpperCase()}.`
    ano.textContent = String(date.getFullYear())
  }

  axenda.panel.querySelectorAll('[data-axenda-nav="prev"]').forEach((el) => {
    fillNavMesLabel(el, prevDate)
  })
  axenda.panel.querySelectorAll('[data-axenda-nav="next"]').forEach((el) => {
    fillNavMesLabel(el, nextDate)
  })
  axenda.panel.querySelectorAll('.axenda-mes-prev').forEach((btn) => {
    btn.setAttribute('aria-label', `${axendaMonthLong(prevDate)} ${prevDate.getFullYear()}`)
  })
  axenda.panel.querySelectorAll('.axenda-mes-next').forEach((btn) => {
    btn.setAttribute('aria-label', `${axendaMonthLong(nextDate)} ${nextDate.getFullYear()}`)
  })
}

function axendaRenderMonth() {
  if (!axenda.gridBody || !axenda.monthTitle || !axenda.currentMonth) return

  axendaHideEventPanel()

  const year = axenda.currentMonth.getFullYear()
  const month = axenda.currentMonth.getMonth()
  const monthDate = new Date(year, month, 1)
  const { mesEl, abbrEl, anoEl } = axendaEnsureMesTituloNodes()
  const monthShortLabel = `${axendaMonthShort(monthDate).toUpperCase()}.`
  if (axendaIsCompact()) {
    if (mesEl) mesEl.textContent = ''
    if (abbrEl) abbrEl.textContent = monthShortLabel
    if (anoEl) anoEl.textContent = String(year)
  } else {
    if (mesEl) mesEl.textContent = `${monthShortLabel}${year}`
    if (abbrEl) abbrEl.textContent = ''
    if (anoEl) anoEl.textContent = ''
  }
  axenda.monthTitle.setAttribute('aria-label', `${axendaMonthLong(monthDate)} ${year}`)
  axendaSyncNavBaixo()
  axendaSyncSelectedDay(year, month)

  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const daysInPrevMonth = new Date(year, month, 0).getDate()

  const cells = []
  const totalCells = Math.ceil((firstWeekday + daysInMonth) / 7) * 7

  for (let i = 0; i < totalCells; i += 1) {
    let dayNumber
    let cellMonth = month
    let cellYear = year
    let muted = false

    if (i < firstWeekday) {
      dayNumber = daysInPrevMonth - firstWeekday + i + 1
      cellMonth = month - 1
      muted = true
      if (cellMonth < 0) {
        cellMonth = 11
        cellYear -= 1
      }
    } else if (i >= firstWeekday + daysInMonth) {
      dayNumber = i - firstWeekday - daysInMonth + 1
      cellMonth = month + 1
      muted = true
      if (cellMonth > 11) {
        cellMonth = 0
        cellYear += 1
      }
    } else {
      dayNumber = i - firstWeekday + 1
    }

    const ymd = `${cellYear}-${axendaPad2(cellMonth + 1)}-${axendaPad2(dayNumber)}`
    const dayEvents = axendaEventsForDay(ymd)

    cells.push({ dayNumber, ymd, muted, dayEvents })
  }

  axenda.gridBody.innerHTML = ''

  const todayYmd = axendaToYmd(new Date())

  cells.forEach((cell) => {
    const dayEl = document.createElement('div')
    dayEl.className = 'axenda-cal-dia'
    dayEl.dataset.ymd = cell.ymd
    dayEl.setAttribute('role', 'gridcell')
    if (cell.ymd === axenda.selectedYmd) {
      dayEl.classList.add('is-selected')
      dayEl.setAttribute('aria-selected', 'true')
    }

    if (cell.muted) {
      dayEl.classList.add('is-muted')
    }
    if (cell.ymd === todayYmd) {
      dayEl.classList.add('is-hoxe')
    }

    const num = document.createElement('span')
    num.className = 'axenda-cal-dia-num --font-size-wws'
    num.textContent = String(cell.dayNumber)
    dayEl.appendChild(num)

    if (cell.dayEvents.length) {
      const dots = document.createElement('div')
      dots.className = 'axenda-cal-dots'
      dots.setAttribute('aria-hidden', 'true')
      const dotCount = Math.min(cell.dayEvents.length, 2)
      for (let dotIndex = 0; dotIndex < dotCount; dotIndex += 1) {
        dots.appendChild(document.createElement('span'))
      }
      dayEl.appendChild(dots)
    }

    const list = document.createElement('div')
    list.className = 'axenda-cal-eventos'

    cell.dayEvents.forEach((event) => {
      list.appendChild(axendaCreateEventChip(event))
    })

    dayEl.appendChild(list)
    axenda.gridBody.appendChild(dayEl)
  })

  axendaRenderMonthList(year, month)
  axendaRenderDayList()
  axendaInitChipMarquees()
}

function axendaBindNavControls() {
  if (!axenda.panel) return

  const hoxe = axenda.panel.querySelector('.axenda-hoxe')

  axenda.panel.querySelectorAll('.axenda-mes-prev').forEach((prev) => {
    prev.addEventListener('click', () => {
      if (!axenda.currentMonth) return
      axenda.currentMonth = new Date(axenda.currentMonth.getFullYear(), axenda.currentMonth.getMonth() - 1, 1)
      axendaRenderMonth()
    })
  })

  axenda.panel.querySelectorAll('.axenda-mes-next').forEach((next) => {
    next.addEventListener('click', () => {
      if (!axenda.currentMonth) return
      axenda.currentMonth = new Date(axenda.currentMonth.getFullYear(), axenda.currentMonth.getMonth() + 1, 1)
      axendaRenderMonth()
    })
  })

  hoxe?.addEventListener('click', () => {
    const now = new Date()
    const ymd = axendaToYmd(now)
    axenda.currentMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    axenda.selectedYmd = ymd
    axendaSyncAgora()
    axendaRenderMonth()
    requestAnimationFrame(() => {
      const target = axendaIsCompact() && axendaMobileCalModo() === 'lista'
        ? axenda.monthList?.querySelector(`[data-ymd="${ymd}"]`)
        : axenda.gridBody?.querySelector(`[data-ymd="${ymd}"]`)
      target?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    })
  })

  axenda.gridBody?.addEventListener('click', (event) => {
    if (!axendaIsCompact() || axendaMobileCalModo() !== 'grade') return
    const day = event.target.closest('.axenda-cal-dia')
    if (!day?.dataset.ymd || event.target.closest('.axenda-cal-chip')) return
    axenda.selectedYmd = day.dataset.ymd
    axendaMarkSelectedDay()
    axendaRenderDayList()
  })

  if (!axenda.compactBound) {
    axenda.compactBound = true
    axendaCompactMq.addEventListener('change', () => {
      if (axenda.monthTitle && axenda.currentMonth) {
        axendaRenderMonth()
      }
      if (axenda.gridBody) {
        axendaRenderDayList()
        axendaInitChipMarquees()
      }
    })
  }
}

function axendaBindShell() {
  axenda.root = document.querySelector('.pax-axenda')
  axenda.panel = document.getElementById('axenda-calendario')

  if (!axenda.root || !axenda.panel) {
    return false
  }

  axenda.gridBody = axenda.panel.querySelector('.axenda-cal-corpo')
  axenda.monthTitle = axenda.panel.querySelector('.axenda-mes-titulo--actual')
  axenda.hoxeData = axenda.panel.querySelector('.axenda-hoxe-data')
  axenda.dayList = axenda.panel.querySelector('.axenda-dia-lista')
  axenda.dayListTitle = axenda.panel.querySelector('.axenda-dia-lista-titulo')
  axenda.dayListEvents = axenda.panel.querySelector('.axenda-dia-lista-eventos')
  axenda.monthList = axenda.panel.querySelector('.axenda-mes-lista')
  return true
}

async function igfaePrepararAxenda() {
  if (!axendaBindShell()) return
  if (axenda.root.dataset.axendaVista === 'lista') return
  const now = new Date()
  axenda.currentMonth = new Date(now.getFullYear(), now.getMonth(), 1)
  axendaStartAgora()
  axenda.events = []
  await axendaLoadEvents()
}

window.igfaePrepararAxenda = igfaePrepararAxenda

function initAxenda() {
  if (!axendaBindShell()) {
    return
  }

  const now = new Date()
  axenda.currentMonth = new Date(now.getFullYear(), now.getMonth(), 1)
  axendaStartAgora()

  axendaPanelUi.bound = false
  axendaPanelUi.panel = null

  if (!axenda.panel.dataset.navBound) {
    axendaBindNavControls()
    axenda.panel.dataset.navBound = '1'
  }

  axendaBindEventPanel()

  if (!axendaFiltroListener) {
    axendaFiltroListener = true
    document.addEventListener('igfae:events-filtered', () => {
      if (axenda.panel && axenda.root?.dataset.axendaVista === 'calendario') {
        axendaLoadEvents(true)
      }
      requestAnimationFrame(axendaPunteadoPasados)
    })
  }

  const lista = document.getElementById('igfae-search-results')
  if (lista && !axenda.punteadoObserver) {
    axenda.punteadoObserver = new ResizeObserver(() => {
      if (axenda.root?.dataset.axendaVista === 'lista') {
        axendaPunteadoPasados()
      }
    })
    axenda.punteadoObserver.observe(lista)
  }

  if (axenda.events.length === 0) {
    axendaApplyView(axenda.root.dataset.axendaVista || 'calendario')
  }
}

export default class Events {
  constructor() {
    this.config = {
    }
  }

  inicia() {
    this.handler();
  }

  handler() {

    // DOBLE CLIC NO CARRUSEL DE NOVAS. SÓ PARA MÓBIL
      const clics = document.querySelectorAll(".dobre-clic");
      if (clics) {
        clics.forEach(clic => {
          clic.setAttribute("data-no-swup", "");

          clic.addEventListener('click', (e) => {
            if (clic.classList.contains('habilitar')) {
              clic.removeAttribute("data-no-swup");

            } else {
              clics.forEach(clicResto => {
                clicResto.classList.remove('habilitar');
              });

              clic.classList.add('habilitar');
              e.preventDefault();
            }
          });
        
        });
      }


    // ACORDEON
    const cabezas = document.querySelectorAll(".acordeon .cabeza");
    if (cabezas) {
      cabezas.forEach(cabeza => {
        cabeza.addEventListener('click', (e) => {
          if (!cabeza.classList.contains('enlace')) {
            const corpoId = cabeza.dataset.id;
            const corpoCaixa = document.getElementById('corpo_' + corpoId);
            const cabezaCaixa = document.getElementById('cabeza_' + corpoId);

            corpoCaixa.classList.toggle("ver");
            cabezaCaixa.classList.toggle("aberto");
          };
        });
      });
    }

    // VISTA DA AXENDA: LISTA / CALENDARIO
    const vistas = document.querySelector('.axenda-vistas');
    if (vistas && !vistas.dataset.listo) {
      vistas.dataset.listo = '1';
      const botoes = vistas.querySelectorAll('[data-vista]');
      const raiz = document.querySelector('[data-axenda-vista]');

      botoes.forEach((boton) => {
        boton.addEventListener('click', () => {
          const vista = boton.dataset.vista;

          botoes.forEach((outro) => {
            const activo = outro === boton;
            outro.classList.toggle('activo', activo);
            outro.setAttribute('aria-selected', activo ? 'true' : 'false');
          });

          if (raiz) {
            raiz.dataset.axendaVista = vista;
          }

          axendaApplyView(vista);
        });
      });
    }

    initAxenda();

    // MENU BLOQUES FLEXIBELS
    var seccionsLinks = document.querySelectorAll(".tags-item");
    var seccions = document.querySelectorAll(".anclado");

    seccionsLinks.forEach(seccionLink => {
      seccionLink.addEventListener('click', (e) => {
        seccionsLinks.forEach(link => {
          link.classList.add('conxelado');
          link.classList.remove('activo');
        });
        seccionLink.classList.add('activo');
        setTimeout(() => {
          seccionsLinks.forEach(linkDesconxelar => {
            linkDesconxelar.classList.remove('conxelado');
          });
        }, 1000);
      });
    });

    window.onscroll = function () {

      seccions.forEach(seccion => {
        const seccionCaixa = seccion.getBoundingClientRect();
        if (seccionCaixa.top < 1) {
          const linkActivo = document.querySelector('.activo');
          if (linkActivo) {
            if (!linkActivo.classList.contains('conxelado')) {
              linkActivo.classList.remove('activo');
            }
          }
          var link = document.querySelector('a[href*=' + seccion.id + ']');
          if (!link.classList.contains('conxelado')) {
            link.classList.add('activo');
          }
        }
      });
    };

    function mobileCheck() {
      let check = false;
      (function (a) { if (/(android|bb\d+|meego).+mobile|avantgo|bada\/|blackberry|blazer|compal|elaine|fennec|hiptop|iemobile|ip(hone|od)|iris|kindle|lge |maemo|midp|mmp|mobile.+firefox|netfront|opera m(ob|in)i|palm( os)?|phone|p(ixi|re)\/|plucker|pocket|psp|series(4|6)0|symbian|treo|up\.(browser|link)|vodafone|wap|windows ce|xda|xiino/i.test(a) || /1207|6310|6590|3gso|4thp|50[1-6]i|770s|802s|a wa|abac|ac(er|oo|s\-)|ai(ko|rn)|al(av|ca|co)|amoi|an(ex|ny|yw)|aptu|ar(ch|go)|as(te|us)|attw|au(di|\-m|r |s )|avan|be(ck|ll|nq)|bi(lb|rd)|bl(ac|az)|br(e|v)w|bumb|bw\-(n|u)|c55\/|capi|ccwa|cdm\-|cell|chtm|cldc|cmd\-|co(mp|nd)|craw|da(it|ll|ng)|dbte|dc\-s|devi|dica|dmob|do(c|p)o|ds(12|\-d)|el(49|ai)|em(l2|ul)|er(ic|k0)|esl8|ez([4-7]0|os|wa|ze)|fetc|fly(\-|_)|g1 u|g560|gene|gf\-5|g\-mo|go(\.w|od)|gr(ad|un)|haie|hcit|hd\-(m|p|t)|hei\-|hi(pt|ta)|hp( i|ip)|hs\-c|ht(c(\-| |_|a|g|p|s|t)|tp)|hu(aw|tc)|i\-(20|go|ma)|i230|iac( |\-|\/)|ibro|idea|ig01|ikom|im1k|inno|ipaq|iris|ja(t|v)a|jbro|jemu|jigs|kddi|keji|kgt( |\/)|klon|kpt |kwc\-|kyo(c|k)|le(no|xi)|lg( g|\/(k|l|u)|50|54|\-[a-w])|libw|lynx|m1\-w|m3ga|m50\/|ma(te|ui|xo)|mc(01|21|ca)|m\-cr|me(rc|ri)|mi(o8|oa|ts)|mmef|mo(01|02|bi|de|do|t(\-| |o|v)|zz)|mt(50|p1|v )|mwbp|mywa|n10[0-2]|n20[2-3]|n30(0|2)|n50(0|2|5)|n7(0(0|1)|10)|ne((c|m)\-|on|tf|wf|wg|wt)|nok(6|i)|nzph|o2im|op(ti|wv)|oran|owg1|p800|pan(a|d|t)|pdxg|pg(13|\-([1-8]|c))|phil|pire|pl(ay|uc)|pn\-2|po(ck|rt|se)|prox|psio|pt\-g|qa\-a|qc(07|12|21|32|60|\-[2-7]|i\-)|qtek|r380|r600|raks|rim9|ro(ve|zo)|s55\/|sa(ge|ma|mm|ms|ny|va)|sc(01|h\-|oo|p\-)|sdk\/|se(c(\-|0|1)|47|mc|nd|ri)|sgh\-|shar|sie(\-|m)|sk\-0|sl(45|id)|sm(al|ar|b3|it|t5)|so(ft|ny)|sp(01|h\-|v\-|v )|sy(01|mb)|t2(18|50)|t6(00|10|18)|ta(gt|lk)|tcl\-|tdg\-|tel(i|m)|tim\-|t\-mo|to(pl|sh)|ts(70|m\-|m3|m5)|tx\-9|up(\.b|g1|si)|utst|v400|v750|veri|vi(rg|te)|vk(40|5[0-3]|\-v)|vm40|voda|vulc|vx(52|53|60|61|70|80|81|83|85|98)|w3c(\-| )|webc|whit|wi(g |nc|nw)|wmlb|wonu|x700|yas\-|your|zeto|zte\-/i.test(a.substr(0, 4))) check = true; })(navigator.userAgent || navigator.vendor || window.opera);
      return check;
    };
  }

  init() {
    this.inicia()
  }

  recarga() {
    this.handler()
  }
}