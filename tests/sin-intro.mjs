/**
 * Las pruebas de interfaz arrancan sin la intro de los anteojos AR (la portada queda inerte mientras corre).
 * Además sube el tiempo de espera por acción a 60 s (CI sin GPU).
 * La intro tiene su propia prueba manual con `?intro=1`.
 */
export function sinIntro(browser) {
  const newPage = browser.newPage.bind(browser);
  browser.newPage = async (...args) => {
    const pagina = await newPage(...args);
    // En CI el 3D corre por software (SwiftShader) y el hilo principal puede quedar >30 s ocupado cargando la escena.
    pagina.setDefaultTimeout(60000);
    await pagina.addInitScript(() => {
      try { sessionStorage.setItem('fascio-intro-anteojos', '1'); } catch { /* about:blank */ }
    });
    return pagina;
  };
  return browser;
}
