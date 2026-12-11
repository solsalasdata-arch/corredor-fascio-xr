export function enlaceVista(id: string) {
  return '?' + new URLSearchParams({ view: '3d', vista: id });
}
