function main() {
    // En vez de construir la pantalla de menú,
    // simplemente cargamos la pantalla de Puestos
    load_puestos();
}

if (document.readyState === 'loading') {
    document.addEventListener("DOMContentLoaded", main);
} else {
    main();
}