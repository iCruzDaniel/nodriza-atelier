# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Dueña/o y personal autorizado de un taller de confección o sastrería que
organizan clientes, pedidos, fechas de entrega y finanzas.

## Product Purpose

Nodriza Atelier centraliza la operación de un taller: mantiene fichas de
clientes y medidas, da seguimiento a pedidos y entregas, registra abonos y
reúne ingresos y egresos para consultar el estado financiero.

## Positioning

El panel conecta el trabajo a medida de cada cliente con sus pedidos y fechas
de entrega, y vincula los abonos de esos pedidos con el registro financiero.

## Operating Context

El equipo consulta clientes y medidas, gestiona pedidos y pagos parciales,
revisa próximas entregas en un calendario y registra egresos del taller.
El panel debe funcionar en móvil, tablet y PC; la experiencia prioriza el uso
en tablet.

## Capabilities and Constraints

- Módulos confirmados: clientes, pedidos, calendario y financiera.
- Los pedidos incluyen fechas de entrega y abonos.
- Los ingresos de pedidos se reflejan en la financiera; los egresos incluyen
  gastos operativos del taller.
- El calendario reutiliza FullCalendar y muestra avisos configurables.
- El acceso al panel es privado para una cuenta `admin`; no hay registro
  público. La contraseña se configura mediante variables de entorno, no en el
  código ni en el repositorio.
- La aplicación existente usa Next.js, React y LibSQL/Turso.

## Brand Commitments

El nombre confirmado del producto es Nodriza Atelier.

## Evidence on Hand

La aplicación contiene pantallas y APIs para clientes, pedidos, calendario y
finanzas, además de datos de ejemplo. Los datos de ejemplo no constituyen
testimonios ni evidencia de resultados comerciales.

## Product Principles

- Mantener vinculados clientes, medidas, pedidos y entregas.
- Hacer visibles los pagos y el efecto financiero de los pedidos.
- Mantener la operación privada para personal autorizado.
- Priorizar una experiencia usable en tablet sin dejar de adaptarse a móvil y PC.
