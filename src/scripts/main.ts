// Calmwerk — small helpers: phone menu, header on scroll, copy e-mail, year in the footer.

function initMenu(): void {
  const toggle = document.querySelector<HTMLButtonElement>('.menu-toggle');
  const nav = document.getElementById('nav');
  if (!toggle || !nav) return;

  const mobile = window.matchMedia('(max-width: 900px)');

  const setOpen = (open: boolean): void => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Schließen' : 'Menü';
    nav.hidden = mobile.matches ? !open : false;
  };

  setOpen(false);
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('a') && mobile.matches) setOpen(false);
  });
  mobile.addEventListener('change', () => setOpen(false));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setOpen(false);
  });
}

function initHeader(): void {
  const header = document.querySelector('.site-header');
  if (!header) return;
  // Above the dark hero the header turns dark, afterwards light again.
  const darkHero = document.querySelector<HTMLElement>('.hero-dark');
  const onScroll = (): void => {
    header.classList.toggle('scrolled', window.scrollY > 8);
    if (darkHero) header.classList.toggle('on-dark', darkHero.getBoundingClientRect().bottom > header.getBoundingClientRect().height);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

function initCopyButtons(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((button) => {
    button.addEventListener('click', async () => {
      const text = button.dataset.copy ?? '';
      try {
        await navigator.clipboard.writeText(text);
        button.textContent = 'kopiert';
      } catch {
        const range = document.createRange();
        if (button.parentElement) range.selectNodeContents(button.parentElement);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
        button.textContent = 'markiert';
      }
      window.setTimeout(() => {
        button.textContent = 'kopieren';
      }, 2000);
    });
  });
}

function initYear(): void {
  const year = String(new Date().getFullYear());
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = year;
  });
}

/** Let key phrases (<mark>) sweep in once as soon as they are visible. */
function initMarks(): void {
  const marks = document.querySelectorAll('mark');
  if (marks.length === 0) return;
  if (!('IntersectionObserver' in window)) {
    marks.forEach((mark) => mark.classList.add('is-marked'));
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-marked');
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: '0px 0px -15% 0px', threshold: 0.6 },
  );
  marks.forEach((mark) => observer.observe(mark));
}

/** Project showcase: a tile opens its dialog; the close button, a click outside and Esc close it. */
function initShowcase(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-open]').forEach((tile) => {
    tile.addEventListener('click', () => {
      const dialog = document.getElementById(tile.dataset.open ?? '');
      if (dialog instanceof HTMLDialogElement) {
        dialog.showModal();
        dialog.querySelector('.sc-body')?.scrollTo(0, 0);
      }
    });
  });
  document.querySelectorAll<HTMLDialogElement>('.sc-dialog').forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog || (event.target instanceof Element && event.target.closest('[data-close]'))) dialog.close();
    });
  });
}

/** Assemble e-mail addresses (see Email.astro): text, mailto link and copy buttons. */
function initMail(): void {
  const decode = (value: string): string => [...atob(value)].reverse().join('');
  let address = '';
  document.querySelectorAll<HTMLAnchorElement>('a[data-m]').forEach((link) => {
    address = decode(link.dataset.m ?? '');
    if (link.dataset.keep === undefined) link.textContent = address;
    const subject = link.dataset.subject ? `?subject=${encodeURIComponent(link.dataset.subject)}` : '';
    link.href = `mailto:${address}${subject}`;
  });
  document.querySelectorAll<HTMLButtonElement>('[data-copy-m]').forEach((button) => {
    button.dataset.copy = address;
  });
}

/** Former German anchors (#kontakt …) still lead to the right section, e.g. from old links or bookmarks. */
function redirectLegacyAnchors(): void {
  const legacy: Record<string, string> = {
    kontakt: 'contact', preise: 'pricing', leistungen: 'services', ablauf: 'process',
    ueber: 'about', fragen: 'faq', referenzen: 'references', inhalt: 'content',
  };
  const target = legacy[location.hash.slice(1)];
  if (target) location.replace(`#${target}`);
}

redirectLegacyAnchors();
initMail();
initMenu();
initHeader();
// "More packages": open on large screens, collapsed on phones.
document.querySelectorAll<HTMLDetailsElement>('details[data-open-wide]').forEach((d) => {
  d.open = window.matchMedia('(min-width: 901px)').matches;
});
initCopyButtons();
initYear();
initMarks();
initShowcase();
