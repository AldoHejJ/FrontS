function puestos() {
    const div = document.createElement("div");

    fetch("components/return/puestos.html")
        .then(r => r.text())
        .then(html => {
            div.innerHTML = html;

            // Cargar token si existe
            const token = get_buyer_token();
            if (token) {
                div.querySelector("#token").textContent = token;
            }
        });

    return div;
}