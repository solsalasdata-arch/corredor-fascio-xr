import { propuestaConfig } from '../../config/propuestaConfig';
import { T, CALLES, bordes, sobreCalle, tramos } from '../../config/trazado';
import { PLAZA_ASCENSOR } from '../escena/AscensorUrbano';
import { X_DETENIDO_SECUNDARIA } from '../util/ciclos';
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
import { AccesoParada, Accesibilidad, CRUCES_FASCIO, HUECOS_NORTE, HUECOS_RAMPAS, SENDA_TRANSVERSAL } from '../modulos/Accesibilidad';
import { Arbolado } from '../modulos/Arbolado';

/**
 * PROPUESTA REMODELADA: veredas ensanchadas sobre los carriles de estacionamiento, paradas en la
 * vereda NORTE (mano única E → O, puertas a la derecha) y
 * módulos activables desde `propuestaConfig.modulosPropuesta`.
 */
export function PropuestaRemodelada() {
  const mod = useEscena((s) => s.modulos);
  const ar = useEscena((s) => s.enAR);
  const m = materiales('propuesta');
  const H = T.medioAnchoCalzada, F = T.lineaFachada, hc = T.alturaCordon, C = T.cordonPropuesta;
  const solado = mod.arboladoYVeredasNuevas ? m.veredaNueva : m.hormigon;
  const huecos = mod.accesibilidadUniversal ? HUECOS_RAMPAS : [];
  const cz = C + 0.15;
  return (
    <GrupoContext.Provider value="propuesta">
      <group name="propuesta" userData={{ grupo: 'propuesta' }}>
        {!ar && <>
        {/* Vereda ensanchada (con huecos para las rampas de esquina) */}
        {TRAMOS_X.flatMap(([x0, x1], i) => [
          ...restarHuecos({ x0, x1, z0: cz, z1: F }, huecos).map((r, j) => (
            <Bloque key={`v${i}-${j}`} x={[r.x0, r.x1]} y={[0, hc]} z={[r.z0, r.z1]} m={solado} esc={1.2} sombra={false} />
          )),
          ...restarHuecos({ x0, x1, z0: C, z1: cz }, huecos).map((r, j) => (
            <Bloque key={`c${i}-${j}`} x={[r.x0, r.x1]} y={[0, hc]} z={[r.z0, r.z1]} m={m.hormigon} sombra={false} />
          )),
        ])}

        {/* Vereda norte ensanchada (andén de las paradas), salvo frente a la explanada del Ascensor */}
        {tramos('norte').flatMap(([x0, x1], i) =>
          restarHuecos({ x0, x1, z0: -H, z1: -C }, [{ x0: PLAZA_ASCENSOR.x0, x1: PLAZA_ASCENSOR.x1, z0: -H - 1, z1: -C + 1 }, ...(mod.accesibilidadUniversal ? HUECOS_NORTE : [])]).map((r, j) => (
            <group key={`n${i}-${j}`}>
              <Bloque x={[r.x0, r.x1]} y={[0, hc]} z={[r.z0, Math.min(r.z1, -cz)]} m={solado} esc={1.2} sombra={false} />
              {r.z1 > -cz && <Bloque x={[r.x0, r.x1]} y={[0, hc]} z={[-cz, r.z1]} m={m.hormigon} sombra={false} />}
            </group>
          )),
        )}

        {/* Demarcación nueva */}
        <LineaVial z={T.anchoCarril} m={m.pinturaBlanca} />
        {mod.darsenaExclusivaColectivos && <LineaVial z={-T.anchoCarril} m={m.pinturaBlanca} ancho={0.22} trazo={1000} hueco={0} />}
        {/* Sendas peatonales en las 3 esquinas: Senador Pérez, Lamadrid (hacia el Ascensor Urbano) y Balcarce */}
        {CRUCES_FASCIO.map((c) => (
          <group key={c.calle}>
            <Cebra x0={c.x0} x1={c.x1} z0={c.calle === 'lamadrid' ? -H : -C} z1={C} m={m.pinturaBlanca} />
            <Caja p={[c.x1 + 0.5, 0.005, -T.anchoCarril / 2]} s={[0.4, 0.01, T.anchoCarril * 2 - 0.2]} m={m.pinturaBlanca} sombra={false} />
          </group>
        ))}
        {CALLES.map((c) => (
          <CebraX key={c.id} x0={bordes(c)[0]} x1={bordes(c)[1]} z0={SENDA_TRANSVERSAL.z0} z1={SENDA_TRANSVERSAL.z1} m={m.pinturaBlanca} />
        ))}

        {/* Iluminación LED cálida en todo el corredor */}
        {[-160, -132, -112, -88, -64, -46, -28, 13, 24, 40, 62, 74, 96, 124, 146].filter((x) => !sobreCalle(x - 1, x + 1) && !CRUCES_FASCIO.some((c) => x + 1 > c.x0 && x - 1 < c.x1)).map((x) => (
          <Luminaria key={x} position={[x, hc, C + 0.45]} tipo="led" haciaZ={-1} />
        ))}

        </>}
        {/* PARADA PRINCIPAL — vereda norte, antes de la explanada del Ascensor (grupo girado 180°: el andén mira al sur) */}
        <group position={[T.paradaX, 0, 0]} rotation={[0, Math.PI, 0]}>
          {mod.refugioInteligenteLED && <Aparecer><RefugioInteligente paneles={mod.panelesSolaresYUsb} pantalla={mod.pantallaArribosTiempoReal} /></Aparecer>}
          {!mod.refugioInteligenteLED && mod.panelesSolaresYUsb && <Aparecer><RefugioInteligente paneles soloEnergia pantalla={false} /></Aparecer>}
          {mod.pantallaArribosTiempoReal && <Aparecer retardo={0.15}><PantallaArribos /></Aparecer>}
          {mod.totemSeguridad24hs && <Aparecer retardo={0.25}><TotemSeguridad /></Aparecer>}
          {mod.accesibilidadUniversal && <AccesoParada />}
          {mod.refugioInteligenteLED ? (
            <>
              <Persona position={[-1.7, hc, 10.42]} rotation={Math.PI / 2} sentada />
              <Persona position={[0.1, hc, 10.42]} rotation={Math.PI / 2} sentada />
            </>
          ) : (
            <Persona position={[-0.5, hc, 10.2]} rotation={Math.PI / 2} />
          )}
          <Persona position={[0.8, hc, 7.6]} rotation={Math.PI / 2} />
          <Persona position={[-4.4, hc, 10.9]} rotation={Math.PI / 1.5} />
          <Persona position={[-13, hc, 8.6]} rotation={0} />
          {mod.accesibilidadUniversal && <PersonaSillaRuedas position={[-3.0, hc, 9.7]} rotation={Math.PI / 2} />}
        </group>
        {/* PARADA DE APOYO — vereda norte, entre Gral. Lamadrid y Av. Senador Pérez */}
        {!ar && (mod.refugioInteligenteLED || mod.panelesSolaresYUsb) && (
          <group position={[T.paradaSecundariaX, 0, 0]} rotation={[0, Math.PI, 0]}>
            <Aparecer retardo={0.2}>
              <RefugioInteligente paneles={mod.panelesSolaresYUsb} pantalla={false} soloEnergia={!mod.refugioInteligenteLED} />
            </Aparecer>
            {mod.accesibilidadUniversal && <AccesoParada />}
            <Persona position={[-1, hc, 10.42]} rotation={Math.PI / 2} sentada />
          </group>
        )}
        {!ar && mod.darsenaExclusivaColectivos && <DarsenaExclusiva />}
        {!ar && mod.accesibilidadUniversal && <Accesibilidad />}
        {!ar && mod.arboladoYVeredasNuevas && <Aparecer retardo={0.1} duracion={1.4}><Arbolado proporcionLapachos={propuestaConfig.escena.proporcionLapachos} /></Aparecer>}

        <BusEnParada />
        {!ar && <BusEnParada xDetenido={X_DETENIDO_SECUNDARIA} desfase={10.9} linea="18" destino="UNIÓN BUS · B° MALVINAS" color="#12B5A6" />}
      </group>
    </GrupoContext.Provider>
  );
}
