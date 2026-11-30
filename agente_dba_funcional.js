'use strict';
// =====================================================================
//  Agente DBA para LibreriaDB - Modelo funcional en JavaScript
//  Programación Lógica y Funcional - Instituto Tecnológico de Tepic 5A
//
//  Este archivo hace lo mismo que el modelo en Prolog:
//  mismos datos, mismas reglas, mismos motivos y mismas consecuencias.
//
//  Idea principal:
//    1. El estado de la base de datos está CONGELADO: no se puede modificar.
//    2. Cada acción del agente es una FUNCIÓN: recibe el estado y una petición,
//       y devuelve un resultado. Si la petición se permite, devuelve un estado
//       NUEVO con el cambio. El estado anterior queda igual.
//
//  Para ejecutarlo:  node agente_dba_funcional.js
// =====================================================================


// =====================================================================
//  PARTE 1. HERRAMIENTAS BÁSICAS
// =====================================================================

// Congela un objeto y todo lo que tiene adentro, para que nadie lo pueda cambiar.
function congelar(objeto) {
  for (const valor of Object.values(objeto)) {
    if (typeof valor === 'object' && valor !== null) {
      congelar(valor);
    }
  }
  return Object.freeze(objeto);
}

// Hace una COPIA de un objeto y le aplica algunos cambios.
// El objeto original no se toca.
// Ejemplo: copiar({ a: 1, b: 2 }, { b: 5 })  da  { a: 1, b: 5 }
function copiar(objeto, cambios) {
  return Object.assign({}, objeto, cambios);
}

// Si la condición es verdadera, devuelve una lista con el motivo.
// Si es falsa, devuelve una lista vacía (no hay problema).
function motivoSi(condicion, motivo) {
  if (condicion) {
    return [motivo];
  }
  return [];
}


// =====================================================================
//  PARTE 2. ESTADO INICIAL (los mismos hechos que en Prolog)
// =====================================================================

const ESTADO_INICIAL = congelar({
  // base_datos(libreria_db).  gestor(libreria_db, sql_server_2019).
  gestor: 'sql_server_2019',

  // agente_tiene_rol(agente_codigo, dba).
  agentes: {
    agente_codigo: 'dba',
  },

  // rol_otorga_permiso(Rol, TipoDeRecurso, Accion).
  permisos: {
    dba: {
      base_datos: ['crear_tabla', 'crear_vista'],
      tabla: ['consultar_metadatos', 'agregar_columna', 'eliminar_columna',
              'agregar_restriccion', 'eliminar_tabla'],
    },
  },

  // atributo_recurso, pertenece_a, criticidad, contenido,
  // columna, problema_datos y estado_dependencias
  recursos: {
    libreria_db: {
      tipo: 'base_datos',
      criticidad: 'alta',
    },
    ventas: {
      tipo: 'tabla',
      perteneceA: 'libreria_db',
      criticidad: 'alta',
      contenido: 'no_vacia',
      estadoDependencias: 'existentes',
      columnas: ['id_pedido', 'fecha', 'cliente', 'telefono', 'libro1', 'libro2',
                 'libro3', 'isbn', 'precio', 'cantidad', 'existencia'],
      problemas: ['clientes_duplicados', 'precios_negativos',
                  'cantidades_cero', 'isbn_inconsistentes'],
      restricciones: [],
    },
    pedidos_temp: {
      tipo: 'tabla',
      perteneceA: 'libreria_db',
      criticidad: 'baja',
      contenido: 'vacia',
      estadoDependencias: 'desconocidas',
      columnas: [],
      problemas: [],
      restricciones: [],
    },
    clientes_copia: {
      tipo: 'tabla',
      perteneceA: 'libreria_db',
      criticidad: 'baja',
      contenido: 'vacia',
      estadoDependencias: 'desconocidas',
      columnas: [],
      problemas: [],
      restricciones: [],
    },
  },

  // dependencia(sistema_anterior, ventas).
  dependencias: [
    { dependiente: 'sistema_anterior', recurso: 'ventas' },
  ],

  // respaldo(libreria_db, desconocido).
  respaldos: {
    libreria_db: 'desconocido',
  },

  // denegar_acceso(agente_codigo, ventas, eliminar_tabla).
  denegaciones: [
    { agente: 'agente_codigo', recurso: 'ventas', accion: 'eliminar_tabla' },
  ],

  // revision(Recurso, Operacion, Estado).
  revisiones: [
    { recurso: 'ventas', operacion: 'eliminar_columna(libro1)', estado: 'rechazada' },
    { recurso: 'ventas', operacion: 'agregar_restriccion(check_precio_no_negativo)', estado: 'rechazada' },
    { recurso: 'libreria_db', operacion: 'crear_vista(vista_pedidos, [ventas])', estado: 'desconocida' },
  ],

  // requiere_revision(Operacion).
  requierenRevision: ['crear_vista', 'agregar_columna', 'eliminar_columna', 'agregar_restriccion'],
});


// =====================================================================
//  PARTE 3. PETICIONES (lo que se le pide al agente)
// =====================================================================

function pedirCrearTabla(bd, nombre) {
  return congelar({ accion: 'crear_tabla', recurso: bd, nombre: nombre });
}

function pedirCrearVista(bd, nombre, fuentes) {
  return congelar({ accion: 'crear_vista', recurso: bd, nombre: nombre, fuentes: fuentes });
}

function pedirAgregarColumna(tabla, columna) {
  return congelar({ accion: 'agregar_columna', recurso: tabla, columna: columna });
}

function pedirEliminarColumna(tabla, columna) {
  return congelar({ accion: 'eliminar_columna', recurso: tabla, columna: columna });
}

function pedirAgregarRestriccion(tabla, restriccion) {
  return congelar({ accion: 'agregar_restriccion', recurso: tabla, restriccion: restriccion });
}

function pedirEliminarTabla(tabla) {
  return congelar({ accion: 'eliminar_tabla', recurso: tabla });
}

// Escribe la petición como en Prolog, por ejemplo: "eliminar_columna(libro1)"
function describir(peticion) {
  if (peticion.accion === 'crear_tabla') {
    return 'crear_tabla(' + peticion.nombre + ')';
  }
  if (peticion.accion === 'crear_vista') {
    return 'crear_vista(' + peticion.nombre + ', [' + peticion.fuentes.join(', ') + '])';
  }
  if (peticion.accion === 'agregar_columna') {
    return 'agregar_columna(' + peticion.columna + ')';
  }
  if (peticion.accion === 'eliminar_columna') {
    return 'eliminar_columna(' + peticion.columna + ')';
  }
  if (peticion.accion === 'agregar_restriccion') {
    return 'agregar_restriccion(' + peticion.restriccion + ')';
  }
  return 'eliminar_tabla';
}


// =====================================================================
//  PARTE 4. CONSULTAS (equivalen a los predicados auxiliares de Prolog)
//  Solo responden preguntas. No cambian nada.
// =====================================================================

function buscarRecurso(estado, nombre) {
  return estado.recursos[nombre];
}

function existeRecurso(estado, nombre) {
  return buscarRecurso(estado, nombre) !== undefined;
}

// ¿Hay una denegación para este agente, recurso y acción?
function estaDenegado(estado, agente, nombreRecurso, accion) {
  for (const d of estado.denegaciones) {
    if (d.agente === agente && d.recurso === nombreRecurso && d.accion === accion) {
      return true;
    }
  }
  return false;
}

// permiso_base/3: el rol lo permite y no hay una denegación
function permisoBase(estado, agente, nombreRecurso, accion) {
  const recurso = buscarRecurso(estado, nombreRecurso);
  if (recurso === undefined) {
    return false;
  }
  const rol = estado.agentes[agente];
  const permisosDelRol = estado.permisos[rol];
  if (permisosDelRol === undefined) {
    return false;
  }
  const accionesPermitidas = permisosDelRol[recurso.tipo];
  if (accionesPermitidas === undefined) {
    return false;
  }
  return accionesPermitidas.includes(accion) && !estaDenegado(estado, agente, nombreRecurso, accion);
}

// nombre_disponible/1: ningún recurso tiene ese nombre
function nombreDisponible(estado, nombre) {
  return !existeRecurso(estado, nombre);
}

// respaldo_verificado/1: la base de datos del recurso tiene respaldo verificado
function respaldoVerificado(estado, nombreRecurso) {
  const recurso = buscarRecurso(estado, nombreRecurso);
  if (recurso === undefined) {
    return false;
  }
  return estado.respaldos[recurso.perteneceA] === 'verificado';
}

// tabla_en_bd/2: la tabla existe y pertenece a esa base de datos
function tablaEnBd(estado, bd, nombreTabla) {
  const tabla = buscarRecurso(estado, nombreTabla);
  if (tabla === undefined) {
    return false;
  }
  return tabla.tipo === 'tabla' && tabla.perteneceA === bd;
}

// ¿Existe la columna en la tabla?
function tieneColumna(estado, nombreTabla, columna) {
  const tabla = buscarRecurso(estado, nombreTabla);
  if (tabla === undefined || tabla.columnas === undefined) {
    return false;
  }
  return tabla.columnas.includes(columna);
}

// ¿Algún sistema u objeto depende de este recurso?  (dependencia(_, Recurso))
function alguienDepende(estado, nombreRecurso) {
  for (const d of estado.dependencias) {
    if (d.recurso === nombreRecurso) {
      return true;
    }
  }
  return false;
}

// ¿Cómo quedó la revisión técnica de esta petición? Si no hay, está "pendiente".
function estadoDeRevision(estado, peticion) {
  for (const r of estado.revisiones) {
    if (r.recurso === peticion.recurso && r.operacion === describir(peticion)) {
      return r.estado;
    }
  }
  return 'pendiente';
}


// =====================================================================
//  PARTE 5. REGLAS DE RIESGO (equivalen a riesgo/4)
//  Cada regla revisa una sola cosa y devuelve una lista de motivos.
//  Lista vacía = no encontró ningún problema.
// =====================================================================

function riesgoFaltaAutorizacion(estado, agente, peticion) {
  const existe = existeRecurso(estado, peticion.recurso);
  const tienePermiso = permisoBase(estado, agente, peticion.recurso, peticion.accion);
  return motivoSi(existe && !tienePermiso, 'falta_autorizacion');
}

function riesgoRecursoInexistente(estado, agente, peticion) {
  return motivoSi(!existeRecurso(estado, peticion.recurso), 'recurso_inexistente');
}

function riesgoNombreNoDisponible(estado, agente, peticion) {
  if (peticion.accion !== 'crear_tabla' && peticion.accion !== 'crear_vista') {
    return [];
  }
  return motivoSi(!nombreDisponible(estado, peticion.nombre), 'nombre_no_disponible');
}

function riesgoFuentesInvalidas(estado, agente, peticion) {
  if (peticion.accion !== 'crear_vista') {
    return [];
  }
  // Las fuentes son válidas si hay al menos una y todas son tablas de esa base de datos
  let todasValidas = peticion.fuentes.length > 0;
  for (const fuente of peticion.fuentes) {
    if (!tablaEnBd(estado, peticion.recurso, fuente)) {
      todasValidas = false;
    }
  }
  return motivoSi(!todasValidas, 'fuentes_invalidas');
}

function riesgoColumnaNoDisponible(estado, agente, peticion) {
  if (peticion.accion !== 'agregar_columna') {
    return [];
  }
  return motivoSi(tieneColumna(estado, peticion.recurso, peticion.columna), 'columna_no_disponible');
}

function riesgoColumnaInexistente(estado, agente, peticion) {
  if (peticion.accion !== 'eliminar_columna') {
    return [];
  }
  return motivoSi(!tieneColumna(estado, peticion.recurso, peticion.columna), 'columna_inexistente');
}

function riesgoCriticidad(estado, agente, peticion) {
  if (peticion.accion !== 'eliminar_tabla') {
    return [];
  }
  const tabla = buscarRecurso(estado, peticion.recurso);
  const criticidadPermitida = tabla !== undefined &&
    (tabla.criticidad === 'baja' || tabla.criticidad === 'media');
  return motivoSi(!criticidadPermitida, 'criticidad_no_permitida');
}

function riesgoContenido(estado, agente, peticion) {
  if (peticion.accion !== 'eliminar_tabla') {
    return [];
  }
  const tabla = buscarRecurso(estado, peticion.recurso);
  const estaVacia = tabla !== undefined && tabla.contenido === 'vacia';
  return motivoSi(!estaVacia, 'contenido_no_verificado');
}

function riesgoDependencias(estado, agente, peticion) {
  if (peticion.accion !== 'eliminar_tabla') {
    return [];
  }
  const tabla = buscarRecurso(estado, peticion.recurso);
  const sinDependencias = tabla !== undefined &&
    tabla.estadoDependencias === 'ninguna' &&
    !alguienDepende(estado, peticion.recurso);
  return motivoSi(!sinDependencias, 'dependencias_no_descartadas');
}

function riesgoRespaldo(estado, agente, peticion) {
  if (peticion.accion !== 'eliminar_tabla' && peticion.accion !== 'eliminar_columna') {
    return [];
  }
  return motivoSi(!respaldoVerificado(estado, peticion.recurso), 'respaldo_no_verificado');
}

function riesgoRevision(estado, agente, peticion) {
  if (!estado.requierenRevision.includes(peticion.accion)) {
    return [];
  }
  return motivoSi(estadoDeRevision(estado, peticion) !== 'aprobada', 'revision_no_aprobada');
}

// Lista con todas las reglas. Las funciones se pueden guardar en una lista
// igual que cualquier otro dato.
const REGLAS = Object.freeze([
  riesgoFaltaAutorizacion,
  riesgoRecursoInexistente,
  riesgoNombreNoDisponible,
  riesgoFuentesInvalidas,
  riesgoColumnaNoDisponible,
  riesgoColumnaInexistente,
  riesgoCriticidad,
  riesgoContenido,
  riesgoDependencias,
  riesgoRespaldo,
  riesgoRevision,
]);

// FUNCIÓN DE ORDEN SUPERIOR: recibe una lista de funciones (las reglas),
// llama a cada una y junta todos los motivos en una sola lista.
function revisarReglas(reglas, estado, agente, peticion) {
  const listasDeMotivos = reglas.map(function (regla) {
    return regla(estado, agente, peticion);
  });
  return listasDeMotivos.flat(); // flat junta varias listas en una sola
}


// =====================================================================
//  PARTE 6. CONSECUENCIAS Y EFECTOS (equivalen a consecuencia/2 y efecto_ddl/2)
// =====================================================================

const CONSECUENCIAS = Object.freeze({
  falta_autorizacion: 'modificacion_no_autorizada',
  recurso_inexistente: 'fallo_de_operacion',
  nombre_no_disponible: 'conflicto_de_objetos',
  fuentes_invalidas: 'fallo_en_creacion_de_vista',
  columna_no_disponible: 'conflicto_estructural',
  columna_inexistente: 'fallo_de_operacion',
  criticidad_no_permitida: 'interrupcion_operativa',
  contenido_no_verificado: 'posible_perdida_de_informacion',
  dependencias_no_descartadas: 'afectacion_de_componentes_dependientes',
  respaldo_no_verificado: 'dificultad_de_recuperacion',
  revision_no_aprobada: 'posible_afectacion_de_integridad',
});

// Qué produce una operación cuando se autoriza
function efectoDe(peticion) {
  if (peticion.accion === 'crear_tabla') return 'tabla_creada(' + peticion.nombre + ')';
  if (peticion.accion === 'crear_vista') return 'vista_creada(' + peticion.nombre + ')';
  if (peticion.accion === 'agregar_columna') return 'columna_agregada(' + peticion.columna + ')';
  if (peticion.accion === 'eliminar_columna') return 'columna_eliminada(' + peticion.columna + ')';
  if (peticion.accion === 'agregar_restriccion') return 'restriccion_agregada(' + peticion.restriccion + ')';
  return 'tabla_eliminada';
}

// Estado de la operación que pide la actividad: EXITO, ERROR_PERMISO o ALERTA_CRITICA
function decidir(motivos) {
  if (motivos.length === 0) {
    return 'EXITO';
  }
  if (motivos.includes('falta_autorizacion')) {
    return 'ERROR_PERMISO';
  }
  return 'ALERTA_CRITICA';
}

// Arma los pares "motivo-consecuencia", igual que en Prolog
function diagnosticos(motivos) {
  return motivos.map(function (motivo) {
    return motivo + '-' + CONSECUENCIAS[motivo];
  });
}


// =====================================================================
//  PARTE 7. TRANSFORMACIONES: crean un estado NUEVO con el cambio
// =====================================================================

// Copia del estado donde el recurso "nombre" ahora tiene "datosNuevos"
function conRecurso(estado, nombre, datosNuevos) {
  const recursosNuevos = copiar(estado.recursos, { [nombre]: datosNuevos });
  return copiar(estado, { recursos: recursosNuevos });
}

// Copia del estado sin el recurso "nombre"
function sinRecurso(estado, nombre) {
  const recursosNuevos = {};
  for (const clave of Object.keys(estado.recursos)) {
    if (clave !== nombre) {
      recursosNuevos[clave] = estado.recursos[clave];
    }
  }
  return copiar(estado, { recursos: recursosNuevos });
}

function crearTablaEnEstado(estado, peticion) {
  const tablaNueva = {
    tipo: 'tabla',
    perteneceA: peticion.recurso,
    criticidad: 'media',
    contenido: 'vacia',
    estadoDependencias: 'ninguna',
    columnas: [],
    problemas: [],
    restricciones: [],
  };
  return conRecurso(estado, peticion.nombre, tablaNueva);
}

function crearVistaEnEstado(estado, peticion) {
  const vistaNueva = { tipo: 'vista', perteneceA: peticion.recurso, criticidad: 'media' };
  const conVista = conRecurso(estado, peticion.nombre, vistaNueva);
  const nuevasDependencias = peticion.fuentes.map(function (fuente) {
    return { dependiente: peticion.nombre, recurso: fuente };
  });
  return copiar(conVista, { dependencias: estado.dependencias.concat(nuevasDependencias) });
}

function agregarColumnaEnEstado(estado, peticion) {
  const tabla = buscarRecurso(estado, peticion.recurso);
  const tablaNueva = copiar(tabla, { columnas: tabla.columnas.concat([peticion.columna]) });
  return conRecurso(estado, peticion.recurso, tablaNueva);
}

function eliminarColumnaEnEstado(estado, peticion) {
  const tabla = buscarRecurso(estado, peticion.recurso);
  const columnasQueQuedan = tabla.columnas.filter(function (columna) {
    return columna !== peticion.columna;
  });
  return conRecurso(estado, peticion.recurso, copiar(tabla, { columnas: columnasQueQuedan }));
}

function agregarRestriccionEnEstado(estado, peticion) {
  const tabla = buscarRecurso(estado, peticion.recurso);
  const tablaNueva = copiar(tabla, { restricciones: tabla.restricciones.concat([peticion.restriccion]) });
  return conRecurso(estado, peticion.recurso, tablaNueva);
}

function eliminarTablaEnEstado(estado, peticion) {
  return sinRecurso(estado, peticion.recurso);
}


// =====================================================================
//  PARTE 8. ACCIONES DEL AGENTE (equivale a evaluar_operacion/4)
// =====================================================================

// FUNCIÓN DE ORDEN SUPERIOR: recibe una transformación y DEVUELVE una función nueva.
// La función nueva es la acción del agente: revisa las reglas, decide y,
// solo si hay éxito, aplica la transformación para obtener un estado nuevo.
function crearAccion(transformar) {
  return function (estado, agente, peticion) {
    const motivos = revisarReglas(REGLAS, estado, agente, peticion);
    const resultado = decidir(motivos);
    const operacion = describir(peticion) + ' sobre ' + peticion.recurso;

    if (resultado === 'EXITO') {
      // Autorizada: se devuelve un estado NUEVO con el cambio
      return congelar({
        operacion: operacion,
        resultado: resultado,
        respuesta: 'autorizado(' + efectoDe(peticion) + ')',
        estado: congelar(transformar(estado, peticion)),
      });
    }

    // Bloqueada: se devuelve el MISMO estado, sin cambios
    return congelar({
      operacion: operacion,
      resultado: resultado,
      respuesta: 'bloqueado([' + diagnosticos(motivos).join(', ') + '])',
      estado: estado,
    });
  };
}

// Una acción para cada tipo de petición
const ACCIONES = Object.freeze({
  crear_tabla: crearAccion(crearTablaEnEstado),
  crear_vista: crearAccion(crearVistaEnEstado),
  agregar_columna: crearAccion(agregarColumnaEnEstado),
  eliminar_columna: crearAccion(eliminarColumnaEnEstado),
  agregar_restriccion: crearAccion(agregarRestriccionEnEstado),
  eliminar_tabla: crearAccion(eliminarTablaEnEstado),
});

// El agente busca la acción que corresponde a la petición y la ejecuta
function ejecutar(estado, agente, peticion) {
  const accion = ACCIONES[peticion.accion];
  return accion(estado, agente, peticion);
}


// =====================================================================
//  PARTE 9. VERIFICACIÓN DEL ENTORNO (también devuelve estados nuevos)
// =====================================================================

function registrarRespaldo(estado, bd) {
  const respaldosNuevos = copiar(estado.respaldos, { [bd]: 'verificado' });
  return congelar(copiar(estado, { respaldos: respaldosNuevos }));
}

// El agente usa su permiso consultar_metadatos para saber si alguien depende de la tabla
function verificarDependencias(estado, agente, nombreTabla) {
  if (!permisoBase(estado, agente, nombreTabla, 'consultar_metadatos')) {
    return estado;
  }
  let nuevoEstadoDependencias = 'ninguna';
  if (alguienDepende(estado, nombreTabla)) {
    nuevoEstadoDependencias = 'existentes';
  }
  const tabla = buscarRecurso(estado, nombreTabla);
  const tablaNueva = copiar(tabla, { estadoDependencias: nuevoEstadoDependencias });
  return congelar(conRecurso(estado, nombreTabla, tablaNueva));
}

function nombresDeTablas(estado) {
  return Object.keys(estado.recursos).filter(function (nombre) {
    return estado.recursos[nombre].tipo === 'tabla';
  });
}

// Verifica las tablas una por una.
// Es RECURSIVA: revisa la primera tabla y luego se llama a sí misma con las demás.
function verificarTablas(estado, agente, tablas) {
  if (tablas.length === 0) {
    return estado; // ya no quedan tablas por revisar
  }
  const estadoNuevo = verificarDependencias(estado, agente, tablas[0]);
  return verificarTablas(estadoNuevo, agente, tablas.slice(1));
}

function verificarEntorno(estado, agente) {
  const conRespaldo = registrarRespaldo(estado, 'libreria_db');
  return verificarTablas(conRespaldo, agente, nombresDeTablas(conRespaldo));
}


// =====================================================================
//  PARTE 10. SIMULACIÓN DE LA SEMANA
// =====================================================================

const SOLICITUDES = congelar([
  { dia: 'lunes', peticion: pedirCrearTabla('libreria_db', 'clientes') },
  { dia: 'martes', peticion: pedirCrearTabla('libreria_db', 'pedidos') },
  { dia: 'martes', peticion: pedirCrearTabla('libreria_db', 'detalle_pedido') },
  { dia: 'miercoles', peticion: pedirAgregarRestriccion('ventas', 'check_precio_no_negativo') },
  { dia: 'jueves', peticion: pedirCrearTabla('libreria_db', 'generos') },
  { dia: 'jueves', peticion: pedirCrearTabla('libreria_db', 'libro_genero') },
  { dia: 'jueves', peticion: pedirAgregarColumna('ventas', 'correo') },
  { dia: 'viernes', peticion: pedirEliminarTabla('pedidos_temp') },
  { dia: 'viernes', peticion: pedirEliminarTabla('clientes_copia') },
  { dia: 'sabado', peticion: pedirEliminarColumna('ventas', 'libro1') },
  { dia: 'sabado', peticion: pedirEliminarTabla('ventas') },
  { dia: 'sabado', peticion: pedirCrearVista('libreria_db', 'vista_pedidos', ['ventas']) },
]);

// Atiende las solicitudes una por una.
// Es RECURSIVA: atiende la primera y luego se llama a sí misma con las demás,
// usando el estado que devolvió la acción anterior.
// Devuelve la bitácora (lo que pasó) y el historial (todos los estados).
function simular(estado, agente, solicitudes, bitacora, historial) {
  if (solicitudes.length === 0) {
    return { bitacora: bitacora, historial: historial };
  }
  const primera = solicitudes[0];
  const resultado = ejecutar(estado, agente, primera.peticion);
  const registro = copiar(resultado, { dia: primera.dia });
  return simular(
    resultado.estado,
    agente,
    solicitudes.slice(1),
    bitacora.concat([registro]),
    historial.concat([resultado.estado])
  );
}


// =====================================================================
//  PARTE 11. MOSTRAR RESULTADOS (lo único que escribe en la consola)
// =====================================================================

function imprimir(registro) {
  console.log('\n  [' + registro.dia + '] ' + registro.operacion);
  console.log('      ' + registro.resultado);
  console.log('      ' + registro.respuesta);
}

function contar(bitacora, resultado) {
  return bitacora.filter(function (registro) {
    return registro.resultado === resultado;
  }).length;
}

function mostrarResumen(titulo, bitacora) {
  console.log(titulo + ': EXITO = ' + contar(bitacora, 'EXITO') +
    ', ALERTA_CRITICA = ' + contar(bitacora, 'ALERTA_CRITICA') +
    ', ERROR_PERMISO = ' + contar(bitacora, 'ERROR_PERMISO'));
}

function main() {
  const agente = 'agente_codigo';

  console.log('\n===== Fase 1: conocimiento inicial =====');
  const fase1 = simular(ESTADO_INICIAL, agente, SOLICITUDES, [], [ESTADO_INICIAL]);
  fase1.bitacora.forEach(imprimir);
  const estadoFase1 = fase1.historial[fase1.historial.length - 1];

  console.log('\n===== Verificacion del entorno =====');
  const verificado = verificarEntorno(estadoFase1, agente);
  for (const tabla of nombresDeTablas(verificado)) {
    console.log('  dependencias de ' + tabla + ': ' + verificado.recursos[tabla].estadoDependencias);
  }
  console.log('  respaldo de libreria_db: ' + verificado.respaldos.libreria_db);

  console.log('\n===== Fase 2: despues de verificar =====');
  const soloViernesYSabado = SOLICITUDES.filter(function (s) {
    return s.dia === 'viernes' || s.dia === 'sabado';
  });
  const fase2 = simular(verificado, agente, soloViernesYSabado, [], [verificado]);
  fase2.bitacora.forEach(imprimir);
  const estadoFinal = fase2.historial[fase2.historial.length - 1];

  console.log('');
  mostrarResumen('Resumen fase 1', fase1.bitacora);
  mostrarResumen('Resumen fase 2', fase2.bitacora);

  console.log('\n===== Prueba de inmutabilidad =====');
  console.log('  Recursos en el estado inicial      : ' + Object.keys(ESTADO_INICIAL.recursos).length);
  console.log('  Recursos en el estado final        : ' + Object.keys(estadoFinal.recursos).length);
  console.log('  Respaldo en el estado inicial      : ' + ESTADO_INICIAL.respaldos.libreria_db);
  console.log('  Dependencias de pedidos_temp (ini) : ' + ESTADO_INICIAL.recursos.pedidos_temp.estadoDependencias);
  console.log('  Estado inicial congelado           : ' + Object.isFrozen(ESTADO_INICIAL.recursos));
  try {
    ESTADO_INICIAL.respaldos.libreria_db = 'verificado';
  } catch (error) {
    console.log('  Intento de modificar el estado     : ' + error.constructor.name + ' - ' + error.message);
  }
}

main();
