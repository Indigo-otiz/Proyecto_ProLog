# Planteamiento del problema
Libros del Sur es una librería pequeña. Su base de datos, LibreriaDB (SQL Server 2019), se armó hace años copiando una hoja de cálculo. Casi toda la información está en una sola tabla, ventas, que tiene datos repetidos y errores, como clientes escritos de varias formas, precios negativos o hasta tres libros por fila. Además, quedaron dos tablas vacías de un intento anterior: Pedidos_Temp y Clientes_Copia.

Para ordenar la base de datos, el personal de la librería pide varios cambios en su estructura:
 - Crear tablas nuevas para clientes, pedidos, detalle de pedidos y géneros de libros.
 - Agregar el correo del cliente y una regla que impida precios negativos.
 - Borrar las dos tablas vacías que ya no se usan.
 - Crear una vista de pedidos y conservar la tabla ventas, porque el sistema de caja actual la sigue leyendo.

Estos cambios se hacen con operaciones DDL (crear, modificar y borrar objetos de la base de datos). Si se hacen sin revisar, pueden borrar información, romper objetos que dependen de otros o dejar sin funcionar el sistema de caja.

**Objeto de estudio**: un agente de código con el rol de administrador de base de datos (DBA). El agente no ejecuta los cambios. Recibe cada petición y, con lo que sabe de la base de datos (permisos, importancia de cada tabla, dependencias, respaldos y revisiones técnicas), decide si la permite o la bloquea, y explica por qué.

**Pregunta del problema**: ¿Cómo puede un agente decidir, mediante reglas, qué cambios a la base de datos son seguros y cuáles debe bloquear?


## Delimitación:
Solo se evalúan operaciones DDL: crear tablas y vistas, agregar o quitar columnas, agregar restricciones y borrar tablas.
La base de datos se representa con datos de ejemplo; el agente no se conecta a SQL Server.
Se construyen dos versiones del agente: una con programación lógica (Prolog) y otra con programación funcional (JavaScript).
No incluye corregir los datos existentes ni programar el sistema de caja nuevo.

## Justificación
Un cambio mal hecho en la estructura de una base de datos puede tener consecuencias graves y difíciles de revertir. Borrar una tabla elimina su información, quitar una columna puede dejar sin funcionar un sistema que la usa, y agregar una restricción puede fallar si los datos actuales no la cumplen. En una librería pequeña, un error así puede detener las ventas.

Por eso conviene que, antes de ejecutar un cambio, alguien revise si es seguro. Este proyecto propone que lo haga un agente de código con reglas claras, que no se limite a revisar si tiene permiso: también debe considerar la importancia de cada tabla, si otros objetos dependen de ella, si existe un respaldo y si el cambio ya fue aprobado.

Se eligieron dos paradigmas porque cada uno aporta algo distinto. La programación lógica permite escribir las reglas tal como se razonan ("si la tabla es importante y no hay respaldo, entonces no se borra") y dejar que Prolog deduzca la respuesta. La programación funcional garantiza que el estado de la base de datos nunca se modifique por accidente, porque cada cambio produce un estado nuevo y el anterior queda intacto. Construir el mismo agente con ambos permite comparar cómo resuelve el problema cada paradigma.

## Objetivo general
Desarrollar un agente de código con el rol de administrador de base de datos que, usando programación lógica (Prolog) y programación funcional (JavaScript), decida si los cambios de estructura solicitados en LibreriaDB se permiten o se bloquean, y explique los motivos y las consecuencias de cada decisión.


## Objetivos específicos
1. Describir la base de datos LibreriaDB: sus tablas, su importancia, sus dependencias, el respaldo y los permisos del agente.
2. Definir las reglas que indican cuándo un cambio es seguro y cuándo debe bloquearse.
3. Programar el agente en Prolog usando hechos y reglas.
4. Programar el agente en JavaScript usando un estado que no se puede modificar y funciones puras.
5. Simular las peticiones de la librería y revisar qué decide el agente en cada caso.
6. Comparar los resultados y la forma de trabajar de ambos paradigmas.
