/**
 * Las pruebas de interfaz arrancan sin la intro de los anteojos AR (la portada queda inerte mientras corre).
 * La intro tiene su propia prueba manual con `?intro=1`.
 */
export function sinIntro(browser) {
  const newPage = browser.newPage.bind(browser);
  browser.newPage = async (...args) => {
    const pagina = await newPage(...args);
    await pagina.addInitScript(() => {
      try { sessionStorage.setItem('fascio-intro-anteojos', '1'); } catch { /* about:blank */ }
    });
    return pagina;
  };
  return browser;
}
