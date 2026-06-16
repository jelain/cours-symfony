import { Controller } from '@hotwired/stimulus'
import flatpickr from 'flatpickr'
import 'flatpickr/dist/flatpickr.min.css'

const FR = {
    firstDayOfWeek: 1,
    weekdays: {
        shorthand: ['Dim','Lun','Mar','Mer','Jeu','Ven','Sam'],
        longhand:  ['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'],
    },
    months: {
        shorthand: ['Jan','Fév','Mar','Avr','Mai','Juin','Juil','Aoû','Sep','Oct','Nov','Déc'],
        longhand:  ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'],
    },
    rangeSeparator: ' — ',
}

export default class extends Controller {
    static targets = [
        'field',
        'checkinInput', 'checkoutInput',
        'checkinDisplay', 'checkoutDisplay',
        'calendarAnchor',
        'guestsInput', 'guestsLabel', 'guestsPanel', 'guestsCount', 'decrementBtn',
        'mobilePanel',
    ]
    static values = { guests: { type: Number, default: 0 } }

    connect() {
        this._initPicker()
        this._updateGuestsUi()
        this._closeAll = (e) => {
            if (!this.element.contains(e.target)) this._closeGuests()
        }
        document.addEventListener('click', this._closeAll)
    }

    disconnect() {
        document.removeEventListener('click', this._closeAll)
        this._picker?.destroy()
    }

    // ── Flatpickr ────────────────────────────────────────────────────────────

    _initPicker() {
        if (!this.hasCalendarAnchorTarget) return

        const checkin  = this.hasCheckinInputTarget  ? this.checkinInputTarget.value  : ''
        const checkout = this.hasCheckoutInputTarget ? this.checkoutInputTarget.value : ''

        this._picker = flatpickr(this.calendarAnchorTarget, {
            mode: 'range',
            showMonths: 2,
            minDate: 'today',
            dateFormat: 'Y-m-d',
            defaultDate: [checkin, checkout].filter(Boolean),
            disableMobile: true,
            locale: FR,
            appendTo: document.body,
            positionElement: this.calendarAnchorTarget,
            onChange: (dates) => {
                const fmt = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
                const fmtDisplay = d => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })

                if (this.hasCheckinInputTarget)   this.checkinInputTarget.value  = dates[0] ? fmt(dates[0]) : ''
                if (this.hasCheckoutInputTarget)  this.checkoutInputTarget.value = dates[1] ? fmt(dates[1]) : ''

                if (this.hasCheckinDisplayTarget) {
                    this.checkinDisplayTarget.textContent = dates[0] ? fmtDisplay(dates[0]) : 'Ajouter des dates'
                    this.checkinDisplayTarget.classList.toggle('text-gray-400', !dates[0])
                    this.checkinDisplayTarget.classList.toggle('text-gray-800', !!dates[0])
                }
                if (this.hasCheckoutDisplayTarget) {
                    this.checkoutDisplayTarget.textContent = dates[1] ? fmtDisplay(dates[1]) : 'Ajouter des dates'
                    this.checkoutDisplayTarget.classList.toggle('text-gray-400', !dates[1])
                    this.checkoutDisplayTarget.classList.toggle('text-gray-800', !!dates[1])
                }
            },
        })

        // Hide the anchor element — it's only used to trigger/position the picker
        this.calendarAnchorTarget.style.cssText = 'position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;'
    }

    openCheckin()  { this._picker?.open() }
    openCheckout() { this._picker?.open() }

    // ── Guests ───────────────────────────────────────────────────────────────

    toggleGuests(e) {
        e.stopPropagation()
        this._picker?.close()
        this.guestsPanelTarget.classList.toggle('hidden')
        this._highlight(e.currentTarget.closest('[data-search-target="field"]'))
    }

    stopPropagation(e) { e.stopPropagation() }

    _closeGuests() {
        this.hasGuestsPanelTarget && this.guestsPanelTarget.classList.add('hidden')
    }

    incrementGuests() { if (this.guestsValue < 16) { this.guestsValue++; this._updateGuestsUi() } }
    decrementGuests() { if (this.guestsValue > 0)  { this.guestsValue--; this._updateGuestsUi() } }

    _updateGuestsUi() {
        const n = this.guestsValue
        if (this.hasGuestsInputTarget)  this.guestsInputTarget.value = n > 0 ? n : ''
        if (this.hasGuestsLabelTarget)  this.guestsLabelTarget.textContent = n > 0 ? `${n} voyageur${n > 1 ? 's' : ''}` : 'Ajouter des voyageurs'
        if (this.hasGuestsCountTarget)  this.guestsCountTarget.textContent = n
        if (this.hasDecrementBtnTarget) this.decrementBtnTarget.disabled = n <= 0
    }

    // ── Field highlight ──────────────────────────────────────────────────────

    selectField(e) { this._highlight(e.currentTarget.closest('[data-search-target="field"]') ?? e.currentTarget) }

    _highlight(el) {
        this.fieldTargets.forEach(f => f.classList.remove('bg-gray-100'))
        el?.classList.add('bg-gray-100')
    }

    // ── Mobile ───────────────────────────────────────────────────────────────

    openMobile()  { this.hasMobilePanelTarget && (this.mobilePanelTarget.classList.remove('hidden'), document.body.classList.add('overflow-hidden')) }
    closeMobile() { this.hasMobilePanelTarget && (this.mobilePanelTarget.classList.add('hidden'),    document.body.classList.remove('overflow-hidden')) }
}
