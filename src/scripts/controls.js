// Small interactions that work with or without the camera flight.

const copy = document.querySelector('[data-copy]');
if (copy && navigator.clipboard) {
  const label = copy.textContent;
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copy.dataset.copy);
      copy.textContent = 'Copied';
    } catch {
      copy.textContent = 'Copy failed';
    }
    setTimeout(() => (copy.textContent = label), 1800);
  });
}

const reload = document.querySelector('[data-reload]');
if (reload) {
  const art = document.querySelector('[data-reload-art]');
  const note = document.querySelector('[data-reload-note]');
  let count = 0;
  reload.hidden = false;
  reload.addEventListener('click', () => {
    count += 1;
    art.dataset.variant = String(count % 3);
    art.classList.remove('flash');
    void art.getBoundingClientRect();
    art.classList.add('flash');
    note.textContent = `Reloaded ${count} ${count === 1 ? 'time' : 'times'}. State kept.`;
  });
}
