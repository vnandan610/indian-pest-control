import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { getFirebaseFirestore, isFirebaseConfigured } from './firebase';
import type { ContactSettings, SiteSettings } from '../data/siteDefaults';

export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  })[character]!);
}

export async function fetchCmsDoc<T extends Record<string, any>>(docName: string): Promise<Partial<T> | null> {
  if (!isFirebaseConfigured()) return null;
  try {
    const db = getFirebaseFirestore();
    const snapshot = await getDoc(doc(db, 'content', docName));
    if (!snapshot.exists()) return null;
    return snapshot.data() as Partial<T>;
  } catch {
    return null;
  }
}

export async function fetchCmsCollection<T extends { published?: boolean }>(
  type: string,
  onlyPublished = true
): Promise<(T & { id: string })[]> {
  if (!isFirebaseConfigured()) return [];
  try {
    const db = getFirebaseFirestore();
    const snapshot = await getDocs(collection(db, 'content', type, 'items'));
    const items = snapshot.docs.map((item) => ({ id: item.id, ...(item.data() as T) }));
    return onlyPublished ? items.filter((item) => item.published !== false) : items;
  } catch {
    return [];
  }
}

export function applySiteTextBindings(site: Partial<SiteSettings> | null) {
  if (!site || typeof document === 'undefined') return;
  document.querySelectorAll<HTMLElement>('[data-site-text]').forEach((el) => {
    const key = el.dataset.siteText as keyof SiteSettings | undefined;
    if (!key) return;
    const val = site[key];
    if (typeof val === 'string' && val.trim()) {
      el.textContent = val.trim();
    }
  });

  if (Array.isArray(site.aboutPoints) && site.aboutPoints.length) {
    document.querySelectorAll<HTMLElement>('[data-site-bullets]').forEach((list) => {
      list.innerHTML = site.aboutPoints!
        .filter((p) => typeof p === 'string' && p.trim())
        .map((point) => `<li class="flex gap-3"><span class="text-green-700">✓</span>${escapeHtml(point)}</li>`)
        .join('');
    });
  }
}

export function applyContactBindings(contact: Partial<ContactSettings> | null) {
  if (!contact || typeof document === 'undefined') return;
  const phone = contact.phone?.trim();
  const whatsapp = contact.whatsapp?.trim();
  const email = contact.email?.trim();
  const address = contact.address?.trim();
  const hours = contact.hours?.trim();

  if (phone) {
    const telHref = `tel:${phone.replace(/[^+\d]/g, '')}`;
    document.querySelectorAll<HTMLAnchorElement>('[data-contact-call]').forEach((a) => {
      a.href = telHref;
      if (a.dataset.contactLabel === 'phone') a.textContent = phone;
      if (a.dataset.contactLabel === 'call-prefix') a.textContent = `📞 Call ${phone}`;
    });
    document.querySelectorAll<HTMLElement>('[data-contact-text="phone"]').forEach((el) => {
      el.textContent = phone;
    });
  }

  if (whatsapp) {
    const waDigits = whatsapp.replace(/[^\d]/g, '');
    document.querySelectorAll<HTMLAnchorElement>('[data-contact-wa]').forEach((a) => {
      const msg = a.dataset.waText || 'Hello, I need pest control service.';
      a.href = `https://wa.me/${waDigits}?text=${encodeURIComponent(msg)}`;
      a.target = '_blank';
      a.rel = 'noopener';
    });
  }

  if (email) {
    document.querySelectorAll<HTMLAnchorElement>('[data-contact-email]').forEach((a) => {
      a.href = `mailto:${email}`;
      if (a.dataset.contactLabel === 'email') a.textContent = email;
    });
    document.querySelectorAll<HTMLElement>('[data-contact-text="email"]').forEach((el) => {
      el.textContent = email;
    });
  }

  if (address) {
    document.querySelectorAll<HTMLElement>('[data-contact-text="address"]').forEach((el) => {
      el.textContent = address;
    });
  }

  if (hours) {
    document.querySelectorAll<HTMLElement>('[data-contact-text="hours"]').forEach((el) => {
      el.textContent = hours;
    });
  }
}

export async function syncGlobalSiteAndContact() {
  const [site, contact] = await Promise.all([
    fetchCmsDoc<SiteSettings>('site'),
    fetchCmsDoc<ContactSettings>('contact')
  ]);
  applySiteTextBindings(site);
  applyContactBindings(contact);
  return { site, contact };
}
