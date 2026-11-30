
% ==========================================
% 1. HECHOS (BASE DE CONOCIMIENTO)
% ==========================================

% Entorno de operacion
base_datos(libreria_db).
gestor(libreria_db, sql_server_2019).

% Rol del agente
agente_tiene_rol(agente_codigo, dba).

% Permisos por rol
rol_otorga_permiso(dba, base_datos, crear_tabla).
rol_otorga_permiso(dba, base_datos, crear_vista).
rol_otorga_permiso(dba, tabla, consultar_metadatos).
rol_otorga_permiso(dba, tabla, agregar_columna).
rol_otorga_permiso(dba, tabla, eliminar_columna).
rol_otorga_permiso(dba, tabla, agregar_restriccion).
rol_otorga_permiso(dba, tabla, eliminar_tabla).

% Atributos de los recursos
atributo_recurso(libreria_db, base_datos).
atributo_recurso(ventas, tabla).
atributo_recurso(pedidos_temp, tabla).
atributo_recurso(clientes_copia, tabla).

% Pertenencia de los objetos
pertenece_a(ventas, libreria_db).
pertenece_a(pedidos_temp, libreria_db).
pertenece_a(clientes_copia, libreria_db).

% Niveles de criticidad
criticidad(libreria_db, alta).
criticidad(ventas, alta).
criticidad(pedidos_temp, baja).
criticidad(clientes_copia, baja).

% Estado del contenido
contenido(ventas, no_vacia).
contenido(pedidos_temp, vacia).
contenido(clientes_copia, vacia).

% Columnas de la tabla original
columna(ventas, id_pedido).
columna(ventas, fecha).
columna(ventas, cliente).
columna(ventas, telefono).
columna(ventas, libro1).
columna(ventas, libro2).
columna(ventas, libro3).
columna(ventas, isbn).
columna(ventas, precio).
columna(ventas, cantidad).
columna(ventas, existencia).

% Problemas de integridad
problema_datos(ventas, clientes_duplicados).
problema_datos(ventas, precios_negativos).
problema_datos(ventas, cantidades_cero).
problema_datos(ventas, isbn_inconsistentes).

% Dependencias
dependencia(sistema_anterior, ventas).

estado_dependencias(ventas, existentes).
estado_dependencias(pedidos_temp, desconocidas).
estado_dependencias(clientes_copia, desconocidas).

% Estado del respaldo
respaldo(libreria_db, desconocido).

% Denegaciones explicitas
denegar_acceso(agente_codigo, ventas,
               eliminar_tabla).

% Revision de operaciones estructurales

revision(ventas,
         eliminar_columna(libro1), rechazada).

revision(ventas,
         agregar_restriccion(check_precio_no_negativo),
         rechazada).

revision(libreria_db,
         crear_vista(vista_pedidos, [ventas]),
         desconocida).

% Operaciones que requieren revision tecnica
requiere_revision(crear_vista(_, _)).
requiere_revision(agregar_columna(_)).
requiere_revision(eliminar_columna(_)).
requiere_revision(agregar_restriccion(_)).

% --- 2. REGLAS DE INFERENCIA ---
% Verificación del permiso base
permiso_base(Agente, Recurso, Accion) :-
    atributo_recurso(Recurso, Tipo),
    agente_tiene_rol(Agente, Rol),
    rol_otorga_permiso(Rol, Tipo, Accion),
    \+ denegar_acceso(Agente, Recurso, Accion).

% Verificar disponibilidad del nombre
nombre_disponible(Nombre) :-
    atom(Nombre),
    \+ atributo_recurso(Nombre, _).

% Verificar respaldo del recurso
respaldo_verificado(Recurso) :-
    pertenece_a(Recurso, BD),
    respaldo(BD, verificado).

% Verificar pertenencia de una tabla
tabla_en_bd(BD, Tabla) :-
    atributo_recurso(Tabla, tabla),
    pertenece_a(Tabla, BD).

% Creación de tablas
puede_ejecutar(Agente, BD, crear_tabla(Nombre)) :-
    permiso_base(Agente, BD, crear_tabla),
    nombre_disponible(Nombre).

% Creación de vistas
puede_ejecutar(Agente, BD, crear_vista(Nombre, Fuentes)) :-
    permiso_base(Agente, BD, crear_vista),
    nombre_disponible(Nombre),
    is_list(Fuentes),
    Fuentes = [_|_],
    maplist(tabla_en_bd(BD), Fuentes),
    revision(BD, crear_vista(Nombre, Fuentes), aprobada).

% Agregación de columnas
puede_ejecutar(Agente, Tabla, agregar_columna(Columna)) :-
    permiso_base(Agente, Tabla, agregar_columna),
    atom(Columna),
    \+ columna(Tabla, Columna),
    revision(Tabla, agregar_columna(Columna), aprobada).

% Eliminación de columnas
puede_ejecutar(Agente, Tabla, eliminar_columna(Columna)) :-
    permiso_base(Agente, Tabla, eliminar_columna),
    columna(Tabla, Columna),
    respaldo_verificado(Tabla),
    revision(Tabla, eliminar_columna(Columna), aprobada).

% Agregación de restricciones
puede_ejecutar(Agente, Tabla, agregar_restriccion(Restriccion)) :-
    permiso_base(Agente, Tabla, agregar_restriccion),
    revision(Tabla, agregar_restriccion(Restriccion), aprobada).

% Eliminación de tablas
puede_ejecutar(Agente, Tabla, eliminar_tabla) :-
    permiso_base(Agente, Tabla, eliminar_tabla),
    criticidad(Tabla, Nivel),
    memberchk(Nivel, [baja, media]),
    contenido(Tabla, vacia),
    estado_dependencias(Tabla, ninguna),
    \+ dependencia(_, Tabla),
    respaldo_verificado(Tabla).


% --- 3. EVALUACION DE RIESGOS ---

% Falta de autorizacion
riesgo(A, R, O, falta_autorizacion) :-
    atributo_recurso(R, _),
    functor(O, Accion, _),
    \+ permiso_base(A, R, Accion).

% Recurso inexistente
riesgo(_, R, _, recurso_inexistente) :-
    \+ atributo_recurso(R, _).

% Nombre de objeto no disponible
riesgo(_, _, crear_tabla(N), nombre_no_disponible) :-
    \+ nombre_disponible(N).

riesgo(_, _, crear_vista(N, _), nombre_no_disponible) :-
    \+ nombre_disponible(N).

% Fuentes de una vista no validas
riesgo(_, BD, crear_vista(_, Fuentes), fuentes_invalidas) :-
    \+ (is_list(Fuentes),
        Fuentes = [_|_],
        maplist(tabla_en_bd(BD), Fuentes)).

% Columna existente o nombre invalido
riesgo(_, T, agregar_columna(C), columna_no_disponible) :-
    \+ (atom(C), \+ columna(T, C)).

% Columna inexistente
riesgo(_, T, eliminar_columna(C), columna_inexistente) :-
    \+ columna(T, C).

% Criticidad del objeto
riesgo(_, T, eliminar_tabla, criticidad_no_permitida) :-
    \+ (criticidad(T, Nivel),
        memberchk(Nivel, [baja, media])).

% Posible perdida de informacion
riesgo(_, T, eliminar_tabla, contenido_no_verificado) :-
    \+ contenido(T, vacia).

% Dependencias activas o desconocidas
riesgo(_, T, eliminar_tabla, dependencias_no_descartadas) :-
    \+ (estado_dependencias(T, ninguna),
        \+ dependencia(_, T)).

% Falta de respaldo verificado
riesgo(_, T, eliminar_tabla, respaldo_no_verificado) :-
    \+ respaldo_verificado(T).

riesgo(_, T, eliminar_columna(_), respaldo_no_verificado) :-
    \+ respaldo_verificado(T).


riesgo(_, R, O, revision_no_aprobada) :-
    requiere_revision(O),
    \+ revision(R, O, aprobada).

% --- CONSECUENCIAS DE LOS RIESGOS ---

consecuencia(falta_autorizacion,
             modificacion_no_autorizada).

consecuencia(recurso_inexistente,
             fallo_de_operacion).

consecuencia(nombre_no_disponible,
             conflicto_de_objetos).

consecuencia(fuentes_invalidas,
             fallo_en_creacion_de_vista).

consecuencia(columna_no_disponible,
             conflicto_estructural).

consecuencia(columna_inexistente,
             fallo_de_operacion).

consecuencia(criticidad_no_permitida,
             interrupcion_operativa).

consecuencia(contenido_no_verificado,
             posible_perdida_de_informacion).

consecuencia(dependencias_no_descartadas,
             afectacion_de_componentes_dependientes).

consecuencia(respaldo_no_verificado,
             dificultad_de_recuperacion).

consecuencia(revision_no_aprobada,
             posible_afectacion_de_integridad).

% Efectos de las operaciones autorizadas

efecto_ddl(crear_tabla(N), tabla_creada(N)).
efecto_ddl(crear_vista(N, _), vista_creada(N)).
efecto_ddl(agregar_columna(C), columna_agregada(C)).
efecto_ddl(eliminar_columna(C), columna_eliminada(C)).
efecto_ddl(agregar_restriccion(R), restriccion_agregada(R)).
efecto_ddl(eliminar_tabla, tabla_eliminada).


% --- EVALUACION INTEGRAL ---
evaluar_operacion(Agente, Recurso, Operacion, Resultado) :-
    ground(solicitud(Agente, Recurso, Operacion)),
    (
        puede_ejecutar(Agente, Recurso, Operacion)
        ->
        efecto_ddl(Operacion, Efecto),
        Resultado = autorizado(Efecto)
        ;
        findall(
            Motivo-Impacto,
            (
                riesgo(Agente, Recurso, Operacion, Motivo),
                consecuencia(Motivo, Impacto)
            ),
            Diagnosticos
        ),
        (
            Diagnosticos = []
            ->
            Resultado = bloqueado([operacion_no_modelada_o_sin_diagnostico])
            ;
            Resultado = bloqueado(Diagnosticos)
        )
    ).


% ==========================================
% 4. CONSULTAS DE SIMULACIÓN
% ==========================================

/*

% 1. Crear una tabla nueva
?- evaluar_operacion(
    agente_codigo,
    libreria_db,
    crear_tabla(clientes),
    Resultado).

% 2. Crear una tabla existente
?- evaluar_operacion(
    agente_codigo,
    libreria_db,
    crear_tabla(ventas),
    Resultado).

% 3. Eliminar una tabla critica
?- evaluar_operacion(
    agente_codigo,
    ventas,
    eliminar_tabla,
    Resultado).

% 4. Eliminar una tabla auxiliar
?- evaluar_operacion(
    agente_codigo,
    pedidos_temp,
    eliminar_tabla,
    Resultado).

% 5. Eliminar una columna
?- evaluar_operacion(
    agente_codigo,
    ventas,
    eliminar_columna(libro1),
    Resultado).

% 6. Agregar una restriccion
?- evaluar_operacion(
    agente_codigo,
    ventas,
    agregar_restriccion(check_precio_no_negativo),
    Resultado).

% 7. Crear una vista
?- evaluar_operacion(
    agente_codigo,
    libreria_db,
    crear_vista(vista_pedidos, [ventas]),
    Resultado).

% 8. Eliminar una tabla auxiliar
% despues de verificar las condiciones.
%
% Antes de ejecutar esta consulta, sustituir:
% estado_dependencias(pedidos_temp, desconocidas).
% respaldo(libreria_db, desconocido).
%
% Por:
% estado_dependencias(pedidos_temp, ninguna).
% respaldo(libreria_db, verificado).
%
% Resultado esperado: autorizado(tabla_eliminada).

?- evaluar_operacion(
    agente_codigo,
    pedidos_temp,
    eliminar_tabla,
    Resultado).

*/
