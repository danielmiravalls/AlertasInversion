# Mercurio

Panel web adaptable al móvil para seguir posiciones y definir reglas de aviso.

## Vista local

Abre `index.html` en un navegador. La lista y las reglas se guardan en el almacenamiento local de ese navegador.

## Antes de publicar

- Configurar cuenta/almacenamiento para sincronizar la lista entre dispositivos.
- Conectar un proveedor de cotizaciones fiable y asignar símbolos de mercado.
- Añadir backend para evaluar reglas de alerta y enviar notificaciones web/push.
- Añadir autenticación y revisar la privacidad antes de almacenar posiciones.

El panel no incluye cotizaciones simuladas ni genera recomendaciones de inversión.

## Cotizaciones y alertas

- Yahoo Finance se consulta para acciones, ETF, índices y EUR/USD. El panel calcula variaciones 1D, 1S y YTD con el histórico diario disponible; el mercado puede publicar los datos con retraso.
- Coinbase suministra el precio cripto en directo y la variación móvil de 24 horas. Si no hay histórico verificable para 1S o YTD, se muestra `n/d`.
- La fuente spot de metales suministra el último precio; los periodos sin histórico se muestran como `n/d`.
- Las alertas de precio y variación se comprueban mientras la página está abierta. Las notificaciones del navegador requieren permiso. Para alertar con la página cerrada hace falta un servicio push en segundo plano.
- La lista y las reglas se guardan en el navegador actual; todavía no se sincronizan entre dispositivos.

