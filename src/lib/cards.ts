// Shared card markup for content that can be rendered at build time and
// re-rendered in the browser when CMS content loads from Firestore.
// Keeping one source of truth means static and live content always look identical.
import { escapeHtml } from './html';
import { icon, industryIconName, processIconName, serviceIconName } from './icons';

type HeadingTag = 'h2' | 'h3';

export function renderCheckItem(text: string): string {
  return `<li class="flex items-start gap-3"><span class="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-forest-800 text-white">${icon('check', 'h-3 w-3', 3)}</span><span>${escapeHtml(text)}</span></li>`;
}

export function renderServiceCard(
  service: { slug?: string; name?: string; summary?: string },
  tag: HeadingTag = 'h3'
): string {
  const slug = encodeURIComponent(service.slug || service.name || '');
  return `
    <article class="group card card-interactive relative flex flex-col p-7">
      <div class="flex items-start justify-between">
        <span class="icon-tile transition-colors duration-500 group-hover:bg-forest-800 group-hover:text-white group-hover:ring-forest-800">${icon(serviceIconName(service.slug || service.name), 'h-[22px] w-[22px]')}</span>
        <a href="/services/${slug}" class="grid h-9 w-9 place-items-center rounded-full border border-line text-ink-muted transition duration-300 group-hover:border-forest-700 group-hover:text-forest-800" aria-label="View ${escapeHtml(service.name)} details">${icon('arrow-up-right', 'h-4 w-4', 1.8)}</a>
      </div>
      <${tag} class="mt-7 font-sans text-lg font-semibold text-ink">${escapeHtml(service.name)}</${tag}>
      <p class="mt-2.5 flex-1 text-[0.94rem] leading-relaxed text-ink-muted">${escapeHtml(service.summary)}</p>
      <div class="mt-6 flex items-center justify-between gap-3 border-t border-line pt-5 text-sm">
        <a class="link-arrow" href="/services/${slug}">Details ${icon('arrow-right', 'h-4 w-4', 1.8)}</a>
        <a class="font-semibold text-brass-600 transition hover:text-brass-700" href="/quote?service=${slug}">Get a quote</a>
      </div>
    </article>`;
}

export function renderIndustryCard(
  industry: { name?: string; description?: string },
  index: number,
  tag: HeadingTag = 'h3'
): string {
  const number = String(index + 1).padStart(2, '0');
  return `
    <article class="group card card-interactive flex flex-col p-7">
      <div class="flex items-center justify-between">
        <span class="icon-tile">${icon(industryIconName(industry.name), 'h-[22px] w-[22px]')}</span>
        <span class="font-serif text-2xl text-brass-600 transition-colors duration-500 group-hover:text-forest-700" aria-hidden="true">${number}</span>
      </div>
      <${tag} class="mt-7 font-sans text-lg font-semibold text-ink">${escapeHtml(industry.name)}</${tag}>
      <p class="mt-2.5 text-[0.94rem] leading-relaxed text-ink-muted">${escapeHtml(industry.description)}</p>
    </article>`;
}

export function renderTestimonialCard(t: { name?: string; place?: string; text?: string; rating?: number }): string {
  const stars = Math.min(5, Math.max(1, Number(t.rating || 5)));
  const initials = escapeHtml(
    String(t.name || '')
      .replace(/^(dr|mr|mrs|ms)\.?\s+/i, '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase()
  );
  const starIcons = Array.from({ length: stars }, () => `<span class="text-brass-500">${icon('star', 'h-4 w-4 fill-current', 1.2)}</span>`).join('');
  return `
    <figure class="card flex h-full flex-col p-8">
      <div class="flex items-center justify-between">
        <div class="flex gap-0.5" role="img" aria-label="${stars} out of 5 stars">${starIcons}</div>
        <span class="text-forest-200">${icon('quote', 'h-8 w-8', 1.2)}</span>
      </div>
      <blockquote class="mt-6 flex-1 font-serif text-[1.35rem] leading-snug text-ink">“${escapeHtml(t.text)}”</blockquote>
      <figcaption class="mt-8 flex items-center gap-3 border-t border-line pt-5">
        <span class="grid h-10 w-10 place-items-center rounded-full bg-forest-50 text-xs font-bold tracking-wide text-forest-800 ring-1 ring-forest-100" aria-hidden="true">${initials}</span>
        <span class="text-sm"><strong class="block font-semibold text-ink">${escapeHtml(t.name)}</strong><span class="text-ink-muted">${escapeHtml(t.place)}</span></span>
      </figcaption>
    </figure>`;
}

export function renderProcessStep(
  step: { step?: number | string; title?: string; description?: string },
  index: number,
  tag: HeadingTag = 'h3'
): string {
  const number = String(step.step || index + 1).padStart(2, '0');
  return `
    <li class="group relative flex flex-col rounded-2xl border border-line bg-white p-7 shadow-card transition duration-500 ease-soft hover:-translate-y-1 hover:shadow-lift">
      <div class="flex items-center justify-between">
        <span class="font-serif text-4xl leading-none text-brass-500">${escapeHtml(number)}</span>
        <span class="text-forest-700">${icon(processIconName(index), 'h-6 w-6')}</span>
      </div>
      <${tag} class="mt-8 font-sans text-lg font-semibold text-ink">${escapeHtml(step.title)}</${tag}>
      <p class="mt-2 text-[0.94rem] leading-relaxed text-ink-muted">${escapeHtml(step.description)}</p>
    </li>`;
}

export function renderFaqItem(faq: { question?: string; answer?: string }): string {
  return `
    <details class="faq-item border-b border-line">
      <summary><span>${escapeHtml(faq.question)}</span><span class="faq-toggle" aria-hidden="true">${icon('plus', 'h-4 w-4', 2)}</span></summary>
      <p class="-mt-1 max-w-2xl pb-6 pr-10 leading-relaxed text-ink-muted">${escapeHtml(faq.answer)}</p>
    </details>`;
}

export function renderGalleryItem(
  item: { title?: string; tag?: string; caption?: string; imageUrl?: string; alt?: string },
  index: number
): string {
  const caption = item.caption ? `<p class="mt-2 text-sm leading-relaxed text-ink-muted">${escapeHtml(item.caption)}</p>` : '';
  if (item.imageUrl) {
    return `
      <article class="group card overflow-hidden">
        <div class="aspect-[4/3] overflow-hidden bg-forest-50">
          <img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.alt || item.title)}" class="h-full w-full object-cover transition duration-700 ease-soft group-hover:scale-[1.04]" loading="lazy" decoding="async" />
        </div>
        <div class="p-6">
          <span class="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-brass-600">${escapeHtml(item.tag)}</span>
          <h2 class="mt-2 font-sans text-lg font-semibold text-ink">${escapeHtml(item.title)}</h2>
          ${caption}
        </div>
      </article>`;
  }
  const label = `${item.tag || ''} ${item.title || ''}`;
  return `
    <article class="group card overflow-hidden">
      <div class="relative aspect-[4/3] overflow-hidden ${index % 2 ? 'bg-forest-800' : 'bg-forest-900'}">
        <div class="bg-contour-dark absolute inset-0 transition duration-700 ease-soft group-hover:scale-[1.06]" aria-hidden="true"></div>
        <div class="absolute inset-0 grid place-items-center text-brass-300/90" aria-hidden="true">
          <span class="grid h-20 w-20 place-items-center rounded-full border border-white/15 bg-white/5 backdrop-blur-sm">${icon(serviceIconName(label), 'h-9 w-9', 1.2)}</span>
        </div>
      </div>
      <div class="p-6">
        <span class="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-brass-600">${escapeHtml(item.tag)}</span>
        <h2 class="mt-2 font-sans text-lg font-semibold text-ink">${escapeHtml(item.title)}</h2>
        ${caption}
      </div>
    </article>`;
}

export function renderBlogCard(post: { tag?: string; title?: string; excerpt?: string; body?: string }, index: number): string {
  return `
    <article class="group card card-interactive flex flex-col p-8">
      <span class="w-fit rounded-full bg-brass-50 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-brass-700 ring-1 ring-inset ring-brass-100">${escapeHtml(post.tag || 'Advice')}</span>
      <h2 class="mt-6 font-serif text-[1.65rem] leading-tight text-ink">${escapeHtml(post.title)}</h2>
      <p class="mt-3 flex-1 text-[0.94rem] leading-relaxed text-ink-muted">${escapeHtml(post.excerpt || post.body || '')}</p>
      <div class="mt-7 flex items-center justify-between gap-3 border-t border-line pt-5 text-sm">
        <button type="button" class="read-post link-arrow" data-post-index="${index}">Read article ${icon('arrow-right', 'h-4 w-4', 1.8)}</button>
        <a href="/quote" class="font-semibold text-brass-600 transition hover:text-brass-700">Get a quote</a>
      </div>
    </article>`;
}
