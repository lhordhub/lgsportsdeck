import { Link } from 'react-router-dom'
import { Mail, MapPin, Phone } from 'lucide-react'

// EDIT HERE: replace the placeholder values later
const CONTACT = {
  phone: '0933 811 3031',
  email: 'lgsportsdeck@gmail.com',
  address: 'Luckygold Plaza, 58 Ortigas Avenue Ext., Brgy. Rosario, Pasig City',
}

const LINKS = [
  { label: 'Facebook', href: 'https://www.facebook.com/luckygoldplaza11' },
  { label: 'Instagram', href: 'https://www.instagram.com/choicemarketortigasofficial?utm_source=ig_web_button_share_sheet&fqnt=ZDNlZDc0MzIxNw==' },
  { label: 'Website', href: 'https://choicemarket.com.ph/#about' },
  { label: 'Terms', href: 'https://example.com/terms' },
  { label: 'Privacy', href: 'https://example.com/privacy' },
]

export default function SiteFooter() {
  return (
    <footer className="bg-navy-900 text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
        <div>
            <p className="font-display text-2xl font-extrabold leading-tight tracking-tight text-white">
                LG Sports <span className="text-brand-gradient">Deck</span>
             </p>
            <p className="mt-3 text-sm text-slate-300">
                Book courts, join open play, and keep every game on time.
            </p>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wide text-gold-400">Contact</h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-200">
            <li className="flex items-center gap-2"><Phone className="h-4 w-4" />
              <a href={`tel:${CONTACT.phone.replace(/\s/g, '')}`}>{CONTACT.phone}</a></li>
            <li className="flex items-center gap-2"><Mail className="h-4 w-4" />
              <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></li>
            <li className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{CONTACT.address}</span></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wide text-gold-400">Links</h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-200">
            {LINKS.map((l) => (
              <li key={l.label}>
                <a href={l.href} target="_blank" rel="noopener noreferrer"
                   className="hover:text-gold-400">{l.label}</a>
              </li>
            ))}
            <li><Link to="/player/directions" className="hover:text-gold-400">Directions</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} LG Sports Deck. All rights reserved.
      </div>
    </footer>
  )
}