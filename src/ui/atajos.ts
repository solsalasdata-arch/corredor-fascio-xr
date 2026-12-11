export function ignorarAtajo(evento: KeyboardEvent) {
  return evento.defaultPrevented || evento.isComposing || evento.ctrlKey || evento.metaKey || evento.altKey ||
    (evento.target instanceof Element && evento.target.closest(
      'button, input, select, textarea, a[href], [contenteditable]:not([contenteditable="false"]), [role="button"], [role="tab"], dialog',
    ) !== null);
}
