# Colmena

Buscaminas en un panal de celdas hexagonales. Abre todas las celdas sin despertar a las abejas.

**[Abrir la página](https://eze-cast.github.io/colmena-buscaminas/)**

![Vista de Colmena](assets/vista.png)

## Qué puedes hacer

- Tres tamaños: 9, 16 o 26 abejas.
- Clic derecho, un toque largo o el botón Marcar para poner una bandera.
- La primera celda siempre es segura.
- Se juega con teclado: flechas, Enter para abrir y M para marcar.
- Guarda tu mejor tiempo por tamaño.

## Cómo está hecha

Las reglas están en `js/panal.js`, separadas de la pantalla, y usan coordenadas axiales para encontrar las seis vecinas de cada celda. El tablero es SVG, así que se ve nítido en cualquier tamaño.

HTML, CSS y JavaScript, sin instalar nada. Para verla en tu computadora, descarga el proyecto y abre `index.html`.

## Autor

[Ezekiel Castillo](https://www.ezekielcastillo.com.mx/), diseño y desarrollo web.
