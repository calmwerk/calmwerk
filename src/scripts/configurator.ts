// Configurator "Ihr Auftritt": live preview via CSS variables, saved only in this browser (localStorage),
// sent only when the visitor clicks "Anfrage senden" (mailto with a summary). No requests, no dependencies.

const KEY = 'calmwerk-konfigurator-v1';
const LOGO_MAX = 256;
const INK = '#111316';
const WHITE = '#FBFBF9';

interface Saved {
  color?: string;
  font?: string;
  style?: string;
  scope?: string;
  remember?: boolean;
  logo?: string;
  email?: string;
}

const form = document.querySelector<HTMLFormElement>('[data-cfg-form]');
const preview = document.querySelector<HTMLElement>('[data-cfg-preview]');

if (form && preview) init(form, preview);

function init(form: HTMLFormElement, preview: HTMLElement): void {
  const field = <T extends Element>(name: string): T => form.elements.namedItem(name) as T;
  const color = field<HTMLInputElement>('color');
  const email = field<HTMLInputElement>('email');
  const remember = field<HTMLInputElement>('remember');
  const logoInput = form.querySelector<HTMLInputElement>('#cfg-logo')!;
  const logoRemove = form.querySelector<HTMLButtonElement>('[data-cfg-logo-remove]')!;
  const colorOut = form.querySelector<HTMLOutputElement>('[data-cfg-color-out]')!;
  const status = form.querySelector<HTMLElement>('[data-cfg-status]')!;
  let logo = '';

  const checked = (name: string): HTMLInputElement | null => form.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`);
  const choose = (name: string, value: unknown): void => {
    const input = form.querySelector<HTMLInputElement>(`input[name="${name}"][value="${String(value)}"]`);
    if (typeof value === 'string' && input) input.checked = true;
  };

  /** Form → preview: CSS variables and data attributes, recommendation, logo. */
  const apply = (): void => {
    const hex = color.value.toUpperCase();
    preview.style.setProperty('--cfg-accent', hex);
    preview.style.setProperty('--cfg-on-accent', readableOn(hex));
    colorOut.value = hex;
    for (const name of ['font', 'style', 'scope']) preview.dataset[name] = checked(name)?.value ?? '';
    form.querySelectorAll<HTMLElement>('[data-cfg-rec]').forEach((rec) => {
      rec.hidden = rec.dataset.cfgRec !== preview.dataset.scope;
    });
    preview.querySelectorAll<HTMLImageElement>('[data-cfg-logo]').forEach((img) => {
      img.hidden = !logo;
      if (logo) img.src = logo;
      else img.removeAttribute('src');
    });
    preview.querySelectorAll<HTMLElement>('[data-cfg-logo-text]').forEach((text) => {
      text.hidden = Boolean(logo);
    });
    logoRemove.hidden = !logo;
  };

  /** Logo and e-mail address only with "Angaben merken"; on a full quota the logo is left out. */
  const save = (): void => {
    const data: Saved = { color: color.value, font: checked('font')?.value, style: checked('style')?.value, scope: checked('scope')?.value };
    if (remember.checked) Object.assign(data, { remember: true, email: email.value, logo: logo || undefined });
    const write = (value: Saved): boolean => {
      try {
        localStorage.setItem(KEY, JSON.stringify(value));
        return true;
      } catch {
        return false;
      }
    };
    if (write(data)) return;
    if (data.logo && write({ ...data, logo: undefined })) {
      say('Das Logo ist zu groß zum Merken. Es bleibt nur bis zum Neuladen der Seite sichtbar.');
      return;
    }
    say('Ihr Browser erlaubt keinen lokalen Speicher. Der Konfigurator funktioniert, merkt sich aber nichts.');
  };

  const say = (text: string): void => {
    status.textContent = text;
  };

  // Restore saved values; anything unexpected is ignored.
  const saved = load();
  if (typeof saved.color === 'string' && /^#[0-9a-f]{6}$/i.test(saved.color)) color.value = saved.color;
  choose('font', saved.font);
  choose('style', saved.style);
  choose('scope', saved.scope);
  if (saved.remember === true) {
    remember.checked = true;
    if (typeof saved.email === 'string') email.value = saved.email;
    if (typeof saved.logo === 'string' && /^data:image\/(png|webp);base64,/.test(saved.logo)) logo = saved.logo;
  }
  apply();

  form.addEventListener('input', (event) => {
    if (event.target === logoInput || (event.target as HTMLElement).id === 'cfg-message') return;
    apply();
    save();
  });

  logoInput.addEventListener('change', async () => {
    const file = logoInput.files?.[0];
    if (!file) return;
    try {
      logo = await shrink(file);
      say('Logo übernommen.');
    } catch {
      say('Diese Datei lässt sich nicht als Logo lesen. Bitte PNG, JPG, WebP oder SVG wählen.');
    }
    logoInput.value = '';
    apply();
    save();
  });

  logoRemove.addEventListener('click', () => {
    logo = '';
    apply();
    save();
    say('Logo entfernt.');
    logoInput.focus();
  });

  // Reset: the browser restores the defaults after this event, then the saved data is deleted.
  form.addEventListener('reset', () => {
    window.setTimeout(() => {
      logo = '';
      apply();
      try {
        localStorage.removeItem(KEY);
      } catch {
        // Nothing stored that could be deleted.
      }
      say('Eingaben zurückgesetzt und aus dem Browser gelöscht.');
    });
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const address = /^mailto:([^?]+)/.exec(document.querySelector<HTMLAnchorElement>('a[data-m]')?.href ?? '')?.[1];
    if (!address) {
      say('Die E-Mail-Adresse konnte nicht geladen werden. Bitte laden Sie die Seite neu.');
      return;
    }
    const recommendation = form.querySelector<HTMLElement>(`[data-cfg-rec="${preview.dataset.scope}"]`)?.dataset.summary ?? '';
    const message = field<HTMLTextAreaElement>('message').value.trim();
    const lines = [
      'Guten Tag,',
      '',
      'ich habe im Konfigurator auf calmwerk.de folgenden Auftritt zusammengestellt:',
      '',
      `Paket-Empfehlung: ${recommendation}`,
      `Umfang: ${checked('scope')?.dataset.label ?? ''}`,
      `Hauptfarbe: ${color.value.toUpperCase()}`,
      `Schrift: ${checked('font')?.dataset.label ?? ''}`,
      `Stil: ${checked('style')?.dataset.label ?? ''}`,
      `Logo: ${logo ? 'vorhanden, ich hänge es an diese E-Mail an' : 'noch keins'}`,
      ...(email.value ? [`Antwort bitte an: ${email.value}`] : []),
      ...(message ? ['', 'Nachricht:', message] : []),
      '',
      'Viele Grüße',
    ];
    const subject = `Anfrage Konfigurator: ${recommendation.split(' (')[0]}`;
    window.location.href = `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
    say('Ihr E-Mail-Programm öffnet sich mit der Zusammenfassung.');
  });
}

function load(): Saved {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return value && typeof value === 'object' ? (value as Saved) : {};
  } catch {
    return {};
  }
}

/** Text colour with the higher contrast (WCAG) on the chosen colour. */
function readableOn(hex: string): string {
  const lum = (value: string): number => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(value.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const bg = lum(hex);
  const contrast = (fg: string): number => (Math.max(bg, lum(fg)) + 0.05) / (Math.min(bg, lum(fg)) + 0.05);
  return contrast(INK) >= contrast(WHITE) ? INK : WHITE;
}

/** Scales the logo to at most 256 px on a canvas; WebP where the browser can, PNG otherwise. */
async function shrink(file: File): Promise<string> {
  if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type)) throw new Error('type');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const w = img.naturalWidth || LOGO_MAX;
    const h = img.naturalHeight || LOGO_MAX;
    const scale = Math.min(1, LOGO_MAX / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
    const webp = canvas.toDataURL('image/webp', 0.85);
    return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}
