import { propuestaConfig } from '../../config/propuestaConfig';
import { T, ESQUINA_OESTE, ESQUINA_ESTE } from '../../config/trazado';
import { restarHuecos } from '../util/piezas';
import { useEscena } from '../../store/useEscena';
import { GrupoContext, materiales } from '../util/materiales';
import { Aparecer, Bloque, Caja, Luminaria, Persona, PersonaSillaRuedas } from '../escena/Elementos';
import { Cebra, CebraX, LineaVial, TRAMOS_X } from '../escena/Calle';
import { BusEnParada } from './BusEnParada';
import { RefugioInteligente } from '../modulos/RefugioInteligente';
import { PantallaArribos } from '../modulos/PantallaArribos';
import { TotemSeguridad } from '../modulos/TotemSeguridad';
import { DarsenaExclusiva } from '../modulos/DarsenaExclusiva';
import { Accesibilidad, HUECOS_RAMPAS, RAMPA, SENDA_LAMADRID } from '../modulos/Accesibilidad';
import { Arbolado } from '../modulos/Arbolado';

/**
 * PROPUESTA REMODELADA: vereda ensanchada sobre el carril de estacionamiento y
 * módulos activables desde `propuestaConfig.modulosPropuesta`.
 */
export function PropuestaRemodelada() {
  const mod = useEscena((s) => s.modulos);
  const m = materiales('propuesta');
  const H = T.medioAnchoCalzada, F = T.lineaFachada, hc = T.alturaCordon, C = T.cordonPropuesta;
  const solado = mod.arboladoYVeredasNuevas ? m.veredaNueva : m.hormigon;
  const huecos = mod.accesibilidadUniversal ? HUECOS_RAMPAS : [];
  const cz = C + 0.15;
  return (
    <GrupoContext.Provider value="propuesta">
      <group name="propuesta" userData={{ grupo: 'propuesta' }}>
        {/* Vereda ensanchada (con huecos para las rampas de esquina) */}
        {TRAMOS_X.flatMap(([x0, x1], i) => [
          ...restarHuecos({ x0, x1, z0: cz, z1: F }, huecos).map((r, j) => (
            <Bloque key={`v${i}-${j}`} x={[r.x0, r.x1]} y={[0, hc]} z={[r.z0, r.z1]} m={solado} esc={1.2} sombra={false} />
          )),
          ...restarHuecos({ x0, x1, z0: C, z1: cz }, huecos).map((r, j) => (
            <Bloque key={`c${i}-${j}`} x={[r.x0, r.x1]} y={[0, hc]} z={[r.z0, r.z1]} m={m.hormigon} sombra={false} />
          )),
        ])}

        {/* Demarcación nueva */}
        {mod.darsenaExclusivaColectivos ? (
          <LineaVial z={T.anchoCarril} m={m.pinturaBlanca} ancho={0.22} trazo={1000} hueco={0} />
        ) : (
          <LineaVial z={T.anchoCarril} m={m.pinturaBlanca} />
        )}
        <Cebra x0={RAMPA.x0} x1={RAMPA.x1} z0={-H} z1={C} m={m.pinturaBlanca} />
        <Caja p={[RAMPA.x0 - 0.5, 0.005, C / 2 - 0.1]} s={[0.4, 0.01, C - 0.2]} m={m.pinturaBlanca} sombra={false} />
        <CebraX x0={ESQUINA_OESTE} x1={ESQUINA_ESTE} z0={SENDA_LAMADRID.z0} z1={SENDA_LAMADRID.z1} m={m.pinturaBlanca} />

        {/* Iluminación LED cálida en todo el corredor */}
        {[-52, -36, -24, 13, 24, 48, 62].map((x) => (
          <Luminaria key={x} position={[x, hc, C + 0.45]} tipo="led" haciaZ={-1} />
        ))}

        {mod.refugioInteligenteLED && <Aparecer><RefugioInteligente paneles={mod.panelesSolaresYUsb} pantalla={mod.pantallaArribosTiempoReal} /></Aparecer>}
        {!mod.refugioInteligenteLED && mod.panelesSolaresYUsb && <Aparecer><RefugioInteligente paneles soloEnergia pantalla={false} /></Aparecer>}
        {mod.pantallaArribosTiempoReal && <Aparecer retardo={0.15}><PantallaArribos /></Aparecer>}
        {mod.totemSeguridad24hs && <Aparecer retardo={0.25}><TotemSeguridad /></Aparecer>}
        {mod.darsenaExclusivaColectivos && <DarsenaExclusiva />}
        {mod.accesibilidadUniversal && <Accesibilidad />}
        {mod.arboladoYVeredasNuevas && <Aparecer retardo={0.1} duracion={1.4}><Arbolado proporcionLapachos={propuestaConfig.escena.proporcionLapachos} /></Aparecer>}

        {/* Vecinos usando la parada */}
        {mod.refugioInteligenteLED ? (
          <>
            <Persona position={[-1.7, hc, 10.42]} rotation={Math.PI / 2} sentada />
            <Persona position={[0.1, hc, 10.42]} rotation={Math.PI / 2} sentada />
          </>
        ) : (
          <Persona position={[-0.5, hc, 10.2]} rotation={Math.PI / 2} />
        )}
        <Persona position={[0.8, hc, 7.6]} rotation={Math.PI / 2} />
        <Persona position={[-5, hc, 8.2]} rotation={Math.PI / 1.5} />
        <Persona position={[-13, hc, 8.6]} rotation={0} />
        {mod.accesibilidadUniversal && <PersonaSillaRuedas position={[-3.0, hc, 9.7]} rotation={Math.PI / 2} />}

        <BusEnParada />
      </group>
    </GrupoContext.Provider>
  );
}
