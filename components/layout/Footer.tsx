import Link from "next/link";
import { MapPin, Phone, Clock, Share2, Star } from "lucide-react";
import { RESTAURANT } from "@/constants/restaurant";

export function Footer() {
  return (
    <footer className="bg-[var(--bg-surface)] border-t border-[var(--border)] mt-auto">
      <div className="container-max section-padding py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {/* Brand */}
          <div className="space-y-4">
            <Link
              href="/"
              className="font-display text-xl font-bold text-accent block"
            >
              {RESTAURANT.name}
            </Link>
            <p className="text-[var(--text-secondary)] text-sm leading-relaxed">
              Bringing the heat of Indian streets to your plate. Experience
              authentic flavors redefined for the modern palate.
            </p>

            <div className="space-y-2 pt-2">
              <div className="flex items-start gap-2 text-sm text-[var(--text-secondary)]">
                <MapPin size={14} className="text-accent mt-0.5 flex-shrink-0" />
                <span>{RESTAURANT.fullAddress}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                <Phone size={14} className="text-accent flex-shrink-0" />
                <a
                  href={`tel:${RESTAURANT.phoneRaw}`}
                  className="hover:text-accent transition-colors"
                >
                  {RESTAURANT.phone}
                </a>
              </div>
              <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                <Clock size={14} className="text-accent flex-shrink-0" />
                <span>{RESTAURANT.hoursDaily}</span>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-display font-bold text-sm uppercase tracking-widest text-[var(--text-muted)] mb-4">
              Quick Links
            </h4>
            <ul className="space-y-2">
              {[
                { href: "/", label: "Home" },
                { href: "/menu", label: "Our Menu" },
                { href: "/track", label: "Track Order" },
                { href: "#", label: "Privacy Policy" },
                { href: "#", label: "Terms of Service" },
                { href: "#", label: "Contact Us" },
              ].map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-[var(--text-secondary)] hover:text-accent transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Connect */}
          <div>
            <h4 className="font-display font-bold text-sm uppercase tracking-widest text-[var(--text-muted)] mb-4">
              Connect
            </h4>
            <div className="flex gap-3">
              <button className="w-9 h-9 rounded-full bg-[var(--bg-card)] border border-[var(--border)] flex items-center justify-center text-[var(--text-secondary)] hover:border-accent hover:text-accent transition-all">
                <Share2 size={15} />
              </button>
              <button className="w-9 h-9 rounded-full bg-[var(--bg-card)] border border-[var(--border)] flex items-center justify-center text-[var(--text-secondary)] hover:border-accent hover:text-accent transition-all">
                <Star size={15} />
              </button>
            </div>

            <div className="mt-6 p-4 bg-[var(--bg-card)] rounded-xl border border-[var(--border)]">
              <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider mb-1">
                Payment
              </p>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                💵 Cash on Delivery Only
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                No online payment required
              </p>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 pt-6 border-t border-[var(--border)] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
          <span>
            © 2024 {RESTAURANT.name.toUpperCase()}. ALL RIGHTS RESERVED.
          </span>
          <div className="flex gap-4">
            <Link href="#" className="hover:text-accent transition-colors">
              Privacy Policy
            </Link>
            <Link href="#" className="hover:text-accent transition-colors">
              Terms of Service
            </Link>
            <Link href="#" className="hover:text-accent transition-colors">
              Contact Us
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
