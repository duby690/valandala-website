const root = document.documentElement;
const themeButton = document.getElementById('theme-toggle');
const themeColor = document.querySelector('meta[name="theme-color"]');

function syncTheme() {
  const dark = root.dataset.theme === 'dark';
  themeButton.setAttribute('aria-pressed', String(dark));
  themeColor.content = dark ? '#201916' : '#f8f4ec';
}

themeButton.hidden = false;
themeButton.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem('valandala-theme', root.dataset.theme);
  } catch {
    // Theme changes still work for the current page when storage is disabled.
  }
  syncTheme();
});
syncTheme();
document.getElementById('year').textContent = String(new Date().getFullYear());

for (const group of document.querySelectorAll('[data-tabs]')) {
  const tablist = group.querySelector('[data-tablist]');
  const tabs = Array.from(tablist.querySelectorAll('[data-panel]'));
  const panels = tabs.map((tab) => document.getElementById(tab.dataset.panel));
  if (!tabs.length || panels.some((panel) => !panel)) continue;

  function select(index, focus = false) {
    tabs.forEach((tab, position) => {
      const current = position === index;
      tab.setAttribute('aria-selected', String(current));
      tab.tabIndex = current ? 0 : -1;
      panels[position].hidden = !current;
    });
    if (focus) tabs[index].focus();
  }

  tablist.setAttribute('role', 'tablist');
  tabs.forEach((tab, index) => {
    const panel = panels[index];
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;
    tab.addEventListener('click', () => select(index));
    tab.addEventListener('keydown', (event) => {
      const directions = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      };
      if (!Object.hasOwn(directions, event.key)) return;
      event.preventDefault();
      select(directions[event.key], true);
    });
  });
  select(0);
  tablist.hidden = false;
  group.classList.add('tabs-ready');
}

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in-view');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.12 });
  root.classList.add('can-animate');
  for (const section of document.querySelectorAll('[data-reveal]')) observer.observe(section);
}

const form = document.getElementById('waitlist-form');
const submit = document.getElementById('signup-button');
const submitLabel = document.getElementById('signup-label');
const feedback = document.getElementById('form-status');
const email = form.elements.email;
const consent = form.elements.consent;
const defaultLabel = submitLabel.textContent;
let submitting = false;

function showFeedback(kind, message, heading) {
  feedback.className = kind ? `form-status ${kind}` : 'form-status';
  if (!heading) {
    feedback.textContent = message;
    return;
  }
  const title = document.createElement('strong');
  title.textContent = heading;
  feedback.replaceChildren(title, message);
}

function showFieldError(field, message) {
  const error = document.getElementById(field.getAttribute('aria-describedby'));
  error.textContent = message;
  error.hidden = !message;
  if (message) field.setAttribute('aria-invalid', 'true');
  else field.removeAttribute('aria-invalid');
}

function setSubmitting(busy) {
  submitting = busy;
  submit.disabled = busy;
  if (busy) submit.setAttribute('aria-busy', 'true');
  else submit.removeAttribute('aria-busy');
  submitLabel.textContent = busy ? 'Se trimite…' : defaultLabel;
}

form.noValidate = true;
form.addEventListener('input', ({ target }) => {
  if (submitting) return;
  if (target === email || target === consent) showFieldError(target, '');
  if (feedback.textContent) showFeedback('', '');
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (submitting) return;
  email.value = email.value.trim();
  const emailError = email.validity.valid ? '' : 'Introdu o adresă de e-mail validă.';
  const consentError = consent.checked ? '' : 'Bifează acordul pentru anunțul de lansare.';
  showFieldError(email, emailError);
  showFieldError(consent, consentError);
  if (emailError || consentError) {
    showFeedback('', '');
    (emailError ? email : consent).focus();
    return;
  }

  setSubmitting(true);
  showFeedback('loading', 'Salvăm înscrierea…');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const apiBase = document.querySelector('meta[name="api-base-url"]').content.replace(/\/$/, '');
    const response = await fetch(`${apiBase}/api/waitlist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        email: email.value,
        name: form.elements.name.value.trim(),
        consent: consent.checked,
        website: form.elements.website.value,
      }),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || data?.success !== true) {
      const validationMessage = 'Verifică adresa de e-mail și acordul pentru anunțul de lansare.';
      const defaultError = 'Nu am putut salva înscrierea. Încearcă din nou.';
      const message = typeof data?.detail === 'string'
        ? data.detail
        : response.status === 422 ? validationMessage : defaultError;
      showFeedback('error', message, 'Înscrierea nu s-a încheiat');
      return;
    }
    form.reset();
    showFeedback('success', 'Îți trimitem un e-mail când se lansează Valandala.', 'Ești pe lista de lansare!');
  } catch (error) {
    const message = error.name === 'AbortError'
      ? 'Răspunsul întârzie. Încearcă din nou.'
      : 'Conexiunea a fost întreruptă. Verifică internetul și încearcă din nou.';
    showFeedback('error', message, 'Înscrierea nu s-a încheiat');
  } finally {
    clearTimeout(timeout);
    setSubmitting(false);
  }
});
