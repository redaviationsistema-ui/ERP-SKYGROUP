/**
 * Crea una ruta diferida para un módulo a partir de sus metadatos centrales.
 * @param {object} modulo Metadatos inmutables del registro empresarial.
 * @returns {object} Configuración de ruta de Vue Router.
 */
export function crearRutaModulo(modulo) {
  return {
    path: modulo.rutaBase,
    name: modulo.id,
    component: () => import('@/vistas/VistaModuloPendiente.vue'),
    props: { moduloId: modulo.id },
    meta: {
      moduloId: modulo.id,
      claveTitulo: modulo.claveTitulo,
      requiereAutenticacion: modulo.requiereAutenticacion,
      clasificacionAcceso: modulo.requiereAutenticacion ? 'privada' : 'publica',
      ...(modulo.requisitosAutorizacion ? { requisitosAutorizacion: modulo.requisitosAutorizacion } : {}),
      requiereEmpresa: modulo.requiereEmpresa,
      alcanceEmpresarial: modulo.alcanceEmpresarial,
      estadoImplementacion: modulo.estadoImplementacion,
    },
  }
}
