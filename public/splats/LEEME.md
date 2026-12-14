# Escaneos de la calle (Gaussian splats)

Acá van los archivos `.spz` exportados desde Scaniverse (modo Splat), uno por cuadra.
Después se registran en `src/config/propuestaConfig.ts` → `escaneo.tramos` con su posición,
rotación (grados) y escala para que calcen con el trazado.

Para probar uno sin tocar la configuración:
`/?view=3d&escaneo=/splats/archivo.spz&pos=0,0,0&rot=180,0,0&esc=1` y tocar «Calle real».
