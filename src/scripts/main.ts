// Calmwerk — kleine Helfer: Menü auf dem Smartphone, Kopfzeile beim Scrollen, E-Mail kopieren, Jahr im Footer.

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
  // Über dem dunklen Einstieg wird die Kopfzeile dunkel, danach wieder hell.
  const dunkel = document.querySelector<HTMLElement>('.hero-dark');
  const onScroll = (): void => {
    header.classList.toggle('scrolled', window.scrollY > 8);
    if (dunkel) header.classList.toggle('on-dark', dunkel.getBoundingClientRect().bottom > header.getBoundingClientRect().height);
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

/** Schlagwörter (<mark>) einmal einlaufen lassen, sobald sie zu sehen sind. */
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

/** Projektübersicht: Kachel öffnet den passenden Dialog; Schließen-Knopf, Klick daneben und Esc schließen ihn. */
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

/** E-Mail-Adressen zusammensetzen (siehe Email.astro): Text, mailto-Link und Kopier-Knöpfe. */
function initMail(): void {
  const decode = (value: string): string => [...atob(value)].reverse().join('');
  let adresse = '';
  document.querySelectorAll<HTMLAnchorElement>('a[data-m]').forEach((link) => {
    adresse = decode(link.dataset.m ?? '');
    if (link.dataset.keep === undefined) link.textContent = adresse;
    const betreff = link.dataset.subject ? `?subject=${encodeURIComponent(link.dataset.subject)}` : '';
    link.href = `mailto:${adresse}${betreff}`;
  });
  document.querySelectorAll<HTMLButtonElement>('[data-copy-m]').forEach((button) => {
    button.dataset.copy = adresse;
  });
}

initMail();
initMenu();
initHeader();
// „Weitere Pakete“: auf großen Bildschirmen offen, auf dem Smartphone zugeklappt.
document.querySelectorAll<HTMLDetailsElement>('details[data-open-wide]').forEach((d) => {
  d.open = window.matchMedia('(min-width: 901px)').matches;
});
initCopyButtons();
initYear();
initMarks();
initShowcase();
