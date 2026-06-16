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
}

export default class extends Controller {
    static targets = ['checkin', 'checkout', 'summary', 'calendarAnchorCheckin', 'calendarAnchorCheckout']
    static values  = {
        bookedRanges:  Array,
        pricePerNight: Number,
        cleaningFee:   Number,
    }

    connect() {
        const disabledRanges = this.bookedRangesValue

        const checkinAnchor  = this.hasCalendarAnchorCheckinTarget  ? this.calendarAnchorCheckinTarget  : this.checkinTarget
        const checkoutAnchor = this.hasCalendarAnchorCheckoutTarget ? this.calendarAnchorCheckoutTarget : this.checkoutTarget

        this._checkinPicker = flatpickr(checkinAnchor, {
            dateFormat:    'Y-m-d',
            minDate:       'today',
            disable:       disabledRanges,
            disableMobile: true,
            locale:        FR,
            appendTo:      document.body,
            positionElement: this.checkinTarget,
            onChange: ([selectedDate]) => {
                if (!selectedDate) return
                this.checkinTarget.value = this._fmt(selectedDate)

                const minCheckout = new Date(selectedDate)
                minCheckout.setDate(minCheckout.getDate() + 1)
                this._checkoutPicker.set('minDate', minCheckout)

                const maxCheckout = this._nextBlockStart(selectedDate, disabledRanges)
                this._checkoutPicker.set('maxDate', maxCheckout ?? null)

                const current = this._checkoutPicker.selectedDates[0]
                if (current && (current <= selectedDate || (maxCheckout && current > maxCheckout))) {
                    this._checkoutPicker.clear()
                    this.checkoutTarget.value = ''
                }

                this._updateSummary(selectedDate, this._checkoutPicker.selectedDates[0])
            },
        })

        this._checkoutPicker = flatpickr(checkoutAnchor, {
            dateFormat:    'Y-m-d',
            minDate:       new Date(Date.now() + 86_400_000),
            disable:       disabledRanges,
            disableMobile: true,
            locale:        FR,
            appendTo:      document.body,
            positionElement: this.checkoutTarget,
            onChange: ([selectedDate]) => {
                if (selectedDate) this.checkoutTarget.value = this._fmt(selectedDate)
                this._updateSummary(this._checkinPicker.selectedDates[0], selectedDate)
            },
        })

        this._hideAnchor(checkinAnchor)
        this._hideAnchor(checkoutAnchor)

        // Open picker when clicking the visible input
        this.checkinTarget.addEventListener('click',  () => this._checkinPicker.open())
        this.checkoutTarget.addEventListener('click', () => this._checkoutPicker.open())
        this.checkinTarget.readOnly  = true
        this.checkoutTarget.readOnly = true

        // Pre-fill pickers from existing input values
        if (this.checkinTarget.value)  this._checkinPicker.setDate(this.checkinTarget.value)
        if (this.checkoutTarget.value) this._checkoutPicker.setDate(this.checkoutTarget.value)
    }

    disconnect() {
        this._checkinPicker?.destroy()
        this._checkoutPicker?.destroy()
    }

    _fmt(d) {
        return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
    }

    _hideAnchor(el) {
        if (el !== this.checkinTarget && el !== this.checkoutTarget) {
            el.style.cssText = 'position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;'
        }
    }

    _updateSummary(checkin, checkout) {
        if (!this.hasSummaryTarget) return

        if (!checkin || !checkout) {
            this.summaryTarget.innerHTML = ''
            return
        }

        const pricePerNight = this.pricePerNightValue
        const cleaningFee   = this.cleaningFeeValue

        const nights   = Math.round((checkout - checkin) / 86400000)
        const subtotal = nights * pricePerNight
        const service  = Math.round(subtotal * 0.12 * 100) / 100
        const total    = subtotal + cleaningFee + service

        const fmt = (n) => n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

        this.summaryTarget.innerHTML = `
<div class="space-y-2 text-sm border-t border-gray-200 pt-3 mt-3">
  <div class="flex justify-between"><span>${nights} nuit(s) × ${fmt(pricePerNight)} €</span><span>${fmt(subtotal)} €</span></div>
  <div class="flex justify-between text-gray-500"><span>Frais de ménage</span><span>${fmt(cleaningFee)} €</span></div>
  <div class="flex justify-between text-gray-500"><span>Frais de service (12%)</span><span>${fmt(service)} €</span></div>
  <div class="flex justify-between font-bold border-t border-gray-200 pt-2 mt-2"><span>Total</span><span>${fmt(total)} €</span></div>
</div>`
    }

    _nextBlockStart(date, ranges) {
        let nearest = null
        for (const range of ranges) {
            const from = new Date(range.from)
            if (from > date && (nearest === null || from < nearest)) nearest = from
        }
        return nearest
    }
}
