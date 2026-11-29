# DP Inversiones

Panel web adaptable al móvil para seguir posiciones y definir reglas de aviso.

## Vista local

Abre `index.html` en un navegador. La lista y las reglas se guardan en el almacenamiento local de ese navegador.

## Fuentes y cobertura

- Yahoo Finance proporciona precios e histórico diario para acciones, ETF, índices, EUR/USD, BTC y ETH.
- Coinbase actualiza el precio cripto en directo para BTC y ETH en USD y EUR.
- Standard Bullion proporciona precios spot e histórico diario de oro y plata, con atribución visible en el panel. Los importes EUR/kg se calculan convirtiendo el precio spot con el EUR/USD diario de Yahoo Finance.
- Los ETF muestran su cotización de mercado, no necesariamente el valor liquidativo oficial del fondo.
- El panel no incluye cotizaciones simuladas ni genera recomendaciones de inversión.

## Cotizaciones y alertas

- Yahoo Finance se consulta para acciones, ETF, índices y EUR/USD. El panel calcula 1D, 1S y un horizonte global seleccionable (3M, 6M, 1A, 3A, 5A o 10A) con histórico diario, cuando está disponible; el mercado puede publicar los datos con retraso.
- Coinbase suministra el precio cripto en directo; Yahoo Finance completa las variaciones 1D, 1S y del horizonte seleccionado.
- Standard Bullion suministra el spot y hasta diez años de cierres históricos diarios de los metales; Yahoo Finance usa `query2` y la ruta Spark como respaldo si su endpoint principal no devuelve un índice.
- Las alertas de precio y variación se comprueban mientras la página está abierta. Las notificaciones del navegador requieren permiso. Para alertar con la página cerrada hace falta un servicio push en segundo plano.
- La lista y las reglas se guardan en el navegador actual; todavía no se sincronizan entre dispositivos.

