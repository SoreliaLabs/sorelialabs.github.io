# Sorelia Deck — sitio web

Página de presentación de Sorelia Deck, lista para GitHub Pages: HTML, CSS y JavaScript sin
librerías ni herramientas de compilación.

- `index.html`: la página.
- `assets/css/styles.css`: estilos (colores tomados del tema de la app).
- `assets/js/main.js`: menú en celular, recorrido por pestañas, visor de capturas y animaciones.
- `assets/img/`: capturas reales de la app en WebP (960, 1600 y 2400 px). La música, los
  artistas, las letras y las portadas que aparecen son de demostración.
- `assets/fonts/`: Inter, bajo la SIL Open Font License (`OFL.txt`).

Las capturas se generan en el repositorio de la app con
`app/test/readme_shots_test.dart` (`SD_SHOT_DIR`, `SD_SHOT_RATIO=2` y `APPDATA` en una carpeta
temporal).

Para verla en tu computadora:

```powershell
python -m http.server 8765 --directory .
```

© 2026 Kevin Gonzalez Maas y Kerin Gonzalez Maas. Todos los derechos reservados.
