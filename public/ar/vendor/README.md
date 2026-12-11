# Dependencias de la maqueta AR

Estos archivos se sirven localmente; el navegador no descarga JavaScript ni WASM de un CDN en ejecución. `npm audit` no audita estas copias.

| Archivos | Versión y fuente verificadas | Licencia |
|---|---|---|
| `model-viewer.min.js` | [@google/model-viewer 4.4.0, dist/model-viewer.min.js](https://unpkg.com/@google/model-viewer@4.4.0/dist/model-viewer.min.js) | [Apache 2.0](model-viewer.LICENSE); conservar también los avisos incluidos en el paquete |
| `draco/draco_decoder.js`, `draco_decoder.wasm`, `draco_wasm_wrapper.js` | Copias idénticas a [Three.js 0.187.0, examples/jsm/libs/draco/gltf](https://unpkg.com/browse/three@0.187.0/examples/jsm/libs/draco/gltf/) | [Google Draco, Apache 2.0](https://github.com/google/draco/blob/main/LICENSE) |

Quien mantenga el repositorio debe revisar mensualmente `npm audit` y los avisos de [model-viewer](https://github.com/google/model-viewer/security), [Three.js](https://github.com/mrdoob/three.js/security) y [Draco](https://github.com/google/draco/security). El override de `cross-spawn` protege la cadena de herramientas de npm; revisar si sigue siendo necesario al actualizar `@react-three/drei` y comprobar con `npm explain cross-spawn`.

Para actualizar, elegí versiones explícitas, compará los archivos con la distribución original (`sha256sum`), actualizá el inventario y conservá las licencias y avisos. Copiá juntos los tres archivos Draco de la variante `gltf`. Verificá ambos builds, `npm run exportar-ar`, `npm run test:ui`, y abrí Hoy / Propuesta en Chrome Android (WebXR) y Safari iOS (Quick Look) antes de publicar. El propio paquete de exportación, `draco3dgltf`, sí figura en el lockfile de npm.
