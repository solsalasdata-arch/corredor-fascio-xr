import { T, CALLES, bordes, sobreCalle } from '../../config/trazado';
import { CRUCES_FASCIO, SENDA_TRANSVERSAL } from '../modulos/Accesibilidad';
import { GrupoContext, materiales } from '../util/materiales';
import { Auto, Arbol, Bloque, Caja, Cartel, Luminaria, Persona } from '../escena/Elementos';
import { Cebra, CebraX, LineaVial, TRAMOS_X, xLibre } from '../escena/Calle';
import { BusEnParada } from './BusEnParada';

/**
 * ESTADO ACTUAL: vereda angosta y gastada, parada mínima sin tecnología,
 * iluminación escasa de sodio y colectivo detenido sobre el carril general.
 */
export function EstadoActual() {
  const m = materiales('actual');
  const H = T.medioAnchoCalzada, F = T.lineaFachada, hc = T.alturaCordon;
  return (
    <GrupoContext.Provider value="actual">
      <group name="estado-actual" userData={{ grupo: 'actual' }}>
        {/* Vereda angosta existente */}
        {TRAMOS_X.map(([x0, x1], i) => (
          <group key={i}>
            <Bloque x={[x0, x1]} y={[0, hc]} z={[H + 0.15, F]} m={m.veredaVieja} esc={1.2} sombra={false} />
            <Bloque x={[x0, x1]} y={[0, hc]} z={[H, H + 0.15]} m={m.hormigon} esc={1} sombra={false} />
          </group>
        ))}
        {/* Demarcación gastada */}
        <LineaVial z={T.anchoCarril} m={m.pinturaGastada} />
        <LineaVial z={2 * T.anchoCarril} m={m.pinturaGastada} ancho={0.1} trazo={1.2} hueco={4} />
        {CRUCES_FASCIO.map((c) => <Cebra key={c.calle} x0={c.x0} x1={c.x1} z0={-H} z1={H} m={m.pinturaGastada} />)}
        {CALLES.map((c) => <CebraX key={c.id} x0={bordes(c)[0]} x1={bordes(c)[1]} z0={SENDA_TRANSVERSAL.z0} z1={SENDA_TRANSVERSAL.z1} m={m.pinturaGastada} />)}
        {/* Bacheos */}
        {[[-14, 5.5, 2.4, 1.6], [8, 2.1, 1.8, 1.2], [-37, 7.4, 3, 1.4]].map(([x, z, w, d], i) => (
          <Caja key={i} p={[x, 0.004, z]} s={[w, 0.008, d]} m={m.hormigonOscuro} sombra={false} />
        ))}

        {/* Parada tradicional sobre la vereda norte (grupo girado 180°: mismo diseño, lado norte) */}
        <group rotation={[0, Math.PI, 0]}>
        <group position={[2.2, hc, 9.5]}>
          <mesh position={[0, 1.4, 0]} material={m.aceroOxidado} castShadow>
            <cylinderGeometry args={[0.035, 0.035, 2.8, 8]} />
          </mesh>
          <Cartel texto="PARADA" ancho={0.6} alto={0.32} position={[0, 2.55, 0.03]} rotation={[0, Math.PI, 0]} fondo="#2b4e86" />
          <Cartel texto="PARADA" ancho={0.6} alto={0.32} position={[0, 2.55, -0.03]} fondo="#2b4e86" />
        </group>
        <group position={[-0.6, hc, 0]}>
          {[-1.2, 1.2].map((x) => (
            <mesh key={x} position={[x, 1.2, 11.25]} material={m.aceroOxidado} castShadow>
              <cylinderGeometry args={[0.04, 0.04, 2.4, 8]} />
            </mesh>
          ))}
          <Caja p={[0, 2.42, 10.9]} s={[2.8, 0.04, 1.2]} m={m.aceroOxidado} rot={[0.12, 0, 0]} />
          <Caja p={[0.2, 0.42, 11.15]} s={[1.6, 0.05, 0.25]} m={m.madera} rot={[0, 0, 0.06]} />
          <Caja p={[-0.4, 0.2, 11.15]} s={[0.06, 0.4, 0.2]} m={m.aceroOxidado} />
        </group>
        <mesh position={[4.2, hc + 0.4, 10.9]} material={m.plasticoGris} castShadow>
          <cylinderGeometry args={[0.25, 0.22, 0.8, 12]} />
        </mesh>

        <Persona position={[0.6, hc, 10.4]} rotation={Math.PI / 2} />
        <Persona position={[1.5, hc, 10.9]} rotation={Math.PI / 2.4} />
        <Persona position={[3.1, hc, 10.1]} rotation={Math.PI / 1.7} />
        <Persona position={[-1.4, hc, 10.6]} rotation={Math.PI / 2} escala={0.95} />
        <Persona position={[-3.4, 0, 8.4]} rotation={Math.PI / 2} />
        </group>
        {/* Autos estacionados mano norte (ocupan el cordón de la parada) */}
        {[-163, -128, -112, -96, -70, -55, -40, -2, 15, 22, 30, 48, 61, 75, 96, 128, 140].filter((x) => xLibre(x, 'norte')).map((x, i) => (
          <Auto key={'n' + x} position={[x, 0, -7.8]} rotation={[0, Math.PI, 0]} pintura={i + 2} />
        ))}
        {/* Iluminación escasa (sodio) */}
        {[-118, -48, 12, 52, 92, 140].map((x) => (
          <Luminaria key={x} position={[x, hc, H + 0.45]} tipo="sodio" haciaZ={-1} />
        ))}
        {/* Arbolado escaso */}
        <Arbol position={[-30, hc, 9.8]} tipo="seco" escala={0.75} semilla={5} />
        <Arbol position={[19, hc, 9.8]} tipo="verde" escala={0.7} semilla={8} />
        <Arbol position={[-55, hc, 9.8]} tipo="seco" escala={0.8} semilla={9} />

        {/* Autos estacionados sobre el cordón de la parada */}
        {[-162, -126, -104, -84, -58, -44, -31, 6.5, 14, 21, 48, 61, 76, 96, 126, 142].filter((x) => !sobreCalle(x - 2.5, x + 2.5) && !CRUCES_FASCIO.some((c) => x + 2.5 > c.x0 && x - 2.5 < c.x1)).map((x, i) => (
          <Auto key={x} position={[x, 0, 7.8]} pintura={i} />
        ))}

        {/* Refugios metálicos curvos existentes (vereda norte, 940 antes de Lamadrid y 1036 hacia Senador Pérez) */}
        {[-35, -80].map((x, i) => (
          <group key={i} position={[x, hc, -9.4]}>
            {[-2.3, 2.3].map((dx) => (
              <mesh key={dx} position={[dx, 1.35, 0]} material={m.aceroOscuro} castShadow>
                <cylinderGeometry args={[0.045, 0.045, 2.7, 8]} />
              </mesh>
            ))}
            <mesh position={[0, 2.6, 0]} rotation={[0, 0, Math.PI / 2]} material={m.aceroOscuro} castShadow>
              <cylinderGeometry args={[1.05, 1.05, 4.9, 16, 1, true, 0, Math.PI]} />
            </mesh>
            <Caja p={[0, 0.45, -0.55]} s={[2.0, 0.06, 0.35]} m={m.aceroOxidado} />
            <Caja p={[0, 0.2, -0.55]} s={[0.05, 0.4, 0.3]} m={m.aceroOxidado} />
            <Cartel texto="PARADA" ancho={0.42} alto={0.22} position={[0, 2.15, 0.02]} fondo="#1d5a8a" />
          </group>
        ))}
        {/* Colectivo detenido en el carril general con un auto trabado detrás */}
        <BusEnParada autoDetras />
      </group>
    </GrupoContext.Provider>
  );
}
