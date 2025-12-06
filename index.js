// =====================
// Utilidades generales
// =====================

function toggle_class(add, element, ...classes) {
    if (typeof element === "string")
        element = document.getElementById(element);

    if (element === null)
        return;

    classes.forEach(c => {
        if (add)
            element.classList.add(c);
        else
            element.classList.remove(c);
    });
}

// =====================
// Pantalla de explorar (original)
// =====================

function load_explore() {
    const comp = explore();
    const items_div = comp.querySelector("#avail-items");

    const token = get_buyer_token();
    if (token === undefined)
        request(HOST + "generate_token").then((json) => {
            const _token = json["token"];
            set_cookie("Token", _token);
            comp.querySelector("#token").textContent = _token;
        });
    else
        comp.querySelector("#token").textContent = token;

    request(HOST + "products").then((json) => {
        json.forEach((e, k) => {
            const i = item(
                k,
                e["available"],
                e["description"],
                e["name"],
                e["price"],
                e["product_id"]
            );
            const photos_div = i.querySelector(`#photos-item-${k}`);
            e["photos"].forEach(b64p => {
                const image = new Image();
                image.src = "data:image/png;base64," + b64p;
                photos_div.appendChild(image);
            });

            items_div.appendChild(i);
        });
    });

    document.getElementById("start").replaceWith(comp);
}

// =====================
// TOKEN EN HEADER
// =====================

function ensureHeaderToken(root) {
    const tokenSpan = (root || document).querySelector("#token");
    if (!tokenSpan) return;

    let token = undefined;
    try {
        token = get_buyer_token ? get_buyer_token() : undefined;
    } catch (e) {
        console.warn("get_buyer_token no disponible:", e);
    }

    if (!token) {
        if (typeof request === "function") {
            request(HOST + "generate_token")
                .then(json => {
                    const _token = json["token"];
                    if (typeof set_cookie === "function") {
                        set_cookie("Token", _token);
                    }
                    tokenSpan.textContent = _token;
                })
                .catch(err => console.error("Error generando token:", err));
        }
    } else {
        tokenSpan.textContent = token;
    }
}

// =====================
// LÓGICA LOGIN / REGISTRO
// =====================

function setupAuthLogic(root) {
    const scope = root || document;

    // ---- INICIAR SESIÓN (usar token ingresado) ----
    const loginView = scope.querySelector("#auth-view-login");
    if (loginView) {
        const tokenInput = loginView.querySelector('input[type="text"]');
        const loginBtn = loginView.querySelector(".auth-primary-btn");

        if (loginBtn && tokenInput) {
            loginBtn.onclick = () => {
                const t = tokenInput.value.trim();
                if (!t) {
                    alert("Ingresa tu token.");
                    return;
                }

                try {
                    if (typeof set_cookie === "function") {
                        set_cookie("Token", t);
                    }
                } catch (e) {
                    console.warn("set_cookie no disponible:", e);
                }

                ensureHeaderToken(document);
                closeAuthModal();
            };
        }
    }

    // ---- REGISTRARSE (ejemplo: generar token nuevo) ----
    const registerView = scope.querySelector("#auth-view-register");
    if (registerView) {
        const nameInput = registerView.querySelector('input[type="text"]');
        const emailInput = registerView.querySelector('input[type="email"]');
        const registerBtn = registerView.querySelector(".auth-primary-btn");

        if (registerBtn && nameInput && emailInput) {
            registerBtn.onclick = () => {
                const name = nameInput.value.trim();
                const email = emailInput.value.trim();

                if (!name || !email) {
                    alert("Nombre y correo son obligatorios.");
                    return;
                }

                if (typeof request === "function") {
                    request(HOST + "generate_token")
                        .then(json => {
                            const newToken = json["token"];

                            try {
                                if (typeof set_cookie === "function") {
                                    set_cookie("Token", newToken);
                                }
                            } catch (e) {
                                console.warn("set_cookie no disponible:", e);
                            }

                            ensureHeaderToken(document);
                            closeAuthModal();
                            alert("Registro exitoso. Tu token es: " + newToken);
                        })
                        .catch(err => {
                            console.error(err);
                            alert("Error al registrar.");
                        });
                } else {
                    alert("request() no está definido en este contexto.");
                }
            };
        }
    }
}

// =====================
// TARJETAS DE PUESTOS -> MODAL
// =====================

function setup_puestos_cards(root) {
    const scope = root || document;
    const cards = scope.querySelectorAll('#puestos-screen .product-card');
    if (!cards.length) return;

    cards.forEach(function(card) {
        if (card.dataset.modalBound === "true") return;
        card.dataset.modalBound = "true";

        card.addEventListener("click", function() {
            let nombre = card.dataset.nombre;
            if (!nombre) {
                const nameEl = card.querySelector(".product-card-name");
                if (nameEl) nombre = nameEl.textContent.trim();
            }
            if (!nombre) nombre = "Producto";

            let price = "";
            const priceEl = card.querySelector(".product-card-price");
            if (priceEl) {
                price = priceEl.textContent.trim();
            }
            if (!price) price = "$0.00";

            const descripcion = card.dataset.descripcion || "Descripción no disponible.";
            const imageUrl = card.dataset.imageUrl || "";

            openProductoModal(nombre, price, descripcion, imageUrl);
        });
    });
}

// =====================
// Helper compartido al cargar VISTA
// =====================

function setupSharedUI(root) {
    ensureHeaderToken(root);
    setupAuthLogic(root);
    setup_puestos_cards(root);
}

// =====================
// Carga genérica de pantallas
// =====================

function load_view(name) {
    fetch(`components/pages/${name}.html`)
        .then(r => r.text())
        .then(html => {
            const temp = document.createElement("div");
            temp.innerHTML = html.trim();
            const comp = temp.firstElementChild;

            document.body.innerHTML = "";
            document.body.appendChild(comp);

            setupSharedUI(comp);

            if (name === "publicar") {
                setup_publicar_carousel();
                setup_publicar_form();
            } else if (name === "mis_pedidos") {
                renderMisPedidosFromStorage(comp);
            }
        })
        .catch(err => console.error("Error cargando vista:", name, err));
}

// Pantallas accesibles desde la barra superior
function load_puestos() {
    load_view("puestos");
}

function load_publicar() {
    load_view("publicar");
}

function load_mis_publicaciones() {
    load_view("mis_publicaciones");
}

function load_mis_pedidos() {
    load_view("mis_pedidos");
}

function load_ordenes() {
    load_view("ordenes");
}

// =====================
// Otros helpers generales
// =====================

function close_message() {
    const msg = document.getElementById("message");
    if (msg && msg.parentElement)
        msg.parentElement.removeChild(msg);
}

function help_token() {
    const e = message(
        "Mi token",
        "Mi token es un elemento único con el cual Solidaridad KermESCOM te puede identificar, es importante que no cierres la página web ya que este podría perderse. Al perderse ya no sería posible avisarte sobre los pedidos que hayas hecho."
    );
    document.body.appendChild(e);
}

let error_times = 1;

function set_error_msg(msg, title) {
    if (msg === undefined)
        return;

    if (title === undefined)
        title = "Error";

    const container = document.getElementById("error-msg");
    if (!container) return;

    if (msg.length === 0) {
        error_times = 1;
        toggle_class(true, container, "translate-y-full");
        return;
    }

    toggle_class(false, container, "translate-y-full");
    const count = document.getElementById("error-count");
    const text = document.getElementById("error-text");
    if (count) count.textContent = `${title} (${error_times})`;
    error_times++;
    if (text) text.textContent = msg;
}

// =====================
// Carrusel para PUBLICAR
// =====================

let productImages = [];
let currentImageIndex = 0;

function render_current_product_image() {
    const viewer = document.getElementById("product-image-viewer");
    if (!viewer) return;

    viewer.innerHTML = "";

    if (productImages.length === 0) {
        const span = document.createElement("span");
        span.textContent = "IMAGEN(ES)–PRODUCTO";
        span.className = "text-gray-500 tracking-wide text-xs md:text-sm";
        viewer.appendChild(span);
        return;
    }

    const file = productImages[currentImageIndex];
    const img = document.createElement("img");
    img.src = URL.createObjectURL(file);
    img.alt = "Producto";
    img.className = "max-h-full max-w-full object-contain";
    viewer.appendChild(img);
}

function setup_publicar_carousel() {
    const screen = document.getElementById("publicar-screen");
    if (!screen) return;

    const fileInput = screen.querySelector("#product-images-input");
    const addButton = screen.querySelector("#btn-add-image");
    const prevBtn = screen.querySelector("#prev-image-btn");
    const nextBtn = screen.querySelector("#next-image-btn");

    if (!fileInput || !addButton || !prevBtn || !nextBtn) return;

    addButton.addEventListener("click", () => {
        fileInput.click();
    });

    fileInput.addEventListener("change", () => {
        productImages = Array.from(fileInput.files || []);
        currentImageIndex = 0;
        render_current_product_image();
    });

    prevBtn.addEventListener("click", () => {
        if (productImages.length === 0) return;
        currentImageIndex =
            (currentImageIndex - 1 + productImages.length) % productImages.length;
        render_current_product_image();
    });

    nextBtn.addEventListener("click", () => {
        if (productImages.length === 0) return;
        currentImageIndex = (currentImageIndex + 1) % productImages.length;
        render_current_product_image();
    });

    render_current_product_image();
}

// =====================
// Formulario PUBLICAR
// =====================

function setup_publicar_form() {
    const screen = document.getElementById("publicar-screen");
    if (!screen) return;

    const btn = screen.querySelector("#btn-publicar");
    if (!btn) return;

    const nameInput = screen.querySelector("#product-name");
    const priceInput = screen.querySelector("#product-price");
    const stockInput = screen.querySelector("#product-stock");
    const descInput = screen.querySelector("#product-description");

    btn.addEventListener("click", async() => {
        const name = nameInput.value.trim();
        const price = priceInput.value.trim();
        const stock = stockInput.value.trim();
        const desc = descInput.value.trim();

        if (!name || !price || !stock) {
            alert("Nombre, precio y disponibles son obligatorios.");
            return;
        }

        const formData = new FormData();
        formData.append("name", name);
        formData.append("price", price);
        formData.append("available", stock);
        formData.append("description", desc);

        (productImages || []).forEach(file => {
            formData.append("photos", file);
        });

        try {
            const resp = await fetch(HOST + "products", {
                method: "POST",
                body: formData,
            });

            if (!resp.ok) {
                alert("Error al publicar el producto.");
                return;
            }

            alert("Producto publicado correctamente.");

            nameInput.value = "";
            priceInput.value = "";
            stockInput.value = "";
            descInput.value = "";
            productImages = [];
            currentImageIndex = 0;
            render_current_product_image();
        } catch (err) {
            console.error(err);
            alert("Error de red al publicar.");
        }
    });
}

// =====================
// ÓRDENES
// =====================

function toggleOrderDetails(buttonEl) {
    const card = buttonEl.closest(".order-row");
    if (!card) return;

    const details = card.querySelector(".order-details");
    const arrow = buttonEl.querySelector("[data-arrow]");
    if (!details || !arrow) return;

    const isOpen = !details.classList.contains("hidden");

    if (isOpen) {
        details.classList.add("hidden");
        arrow.textContent = "▼";
        arrow.classList.remove("rotate-180");
    } else {
        details.classList.remove("hidden");
        arrow.textContent = "▲";
        arrow.classList.add("rotate-180");
    }
}

let orderToClose = null;
let closeOption = "subtract";

function setOrderStatus(btn) {
    const row = btn.closest(".order-row");
    if (!row) return;

    const action = btn.dataset.state;

    if (action === "accept") {
        const ok = confirm("¿Seguro que quieres ACEPTAR esta orden?");
        if (!ok) return;

        row.dataset.status = "accepted";

        const buttons = row.querySelectorAll(".order-status-btn");
        buttons.forEach(b => {
            b.disabled = true;
            b.classList.remove("order-status-selected");
        });

        btn.classList.add("order-status-selected");
        btn.textContent = "Aceptado";
    }

    if (action === "reject") {
        const ok = confirm("¿Seguro que quieres RECHAZAR esta orden? Esta acción no se puede deshacer.");
        if (!ok) return;

        row.remove();
    }
}

// =====================
// MIS PUBLICACIONES
// =====================

function editPublication(btn) {
    const row = btn.closest(".publication-row");
    if (!row) return;

    const nameEl = row.querySelector("p.font-bold");
    const name = nameEl ? nameEl.textContent.trim() : "Producto";

    alert("Editar publicación: " + name);
}

function goToOrdersForPublication(btn) {
    const row = btn.closest(".publication-row");
    if (!row) {
        load_ordenes();
        return;
    }

    const idEl = row.querySelector(".publication-id");
    const pubId = idEl ? idEl.textContent.trim() : null;

    load_ordenes();
}

function togglePublicationVisibility(btn) {
    const row = btn.closest(".publication-row");
    if (!row) return;

    const visible = btn.dataset.visible === "true";

    if (visible) {
        btn.dataset.visible = "false";
        btn.textContent = "Reanudar publicación";
        btn.classList.remove("bg-black", "text-white");
        btn.classList.add("bg-gray-100", "text-black");
        row.dataset.status = "paused";
        row.classList.add("opacity-70");
    } else {
        btn.dataset.visible = "true";
        btn.textContent = "Pausar publicación";
        btn.classList.remove("bg-gray-100", "text-black");
        btn.classList.add("bg-black", "text-white");
        row.dataset.status = "active";
        row.classList.remove("opacity-70");
    }
}

function deletePublication(btn) {
    const row = btn.closest(".publication-row");
    if (!row) return;

    const nameEl = row.querySelector("p.font-bold");
    const name = nameEl ? nameEl.textContent.trim() : "esta publicación";

    const ok = confirm("¿Eliminar " + name + "? Esta acción no se puede deshacer.");
    if (!ok) return;

    row.remove();
}

// =====================
// MIS PEDIDOS
// =====================

function togglePedidoDetails(buttonEl) {
    const row = buttonEl.closest(".pedido-row");
    if (!row) return;

    const details = row.querySelector(".pedido-details");
    const arrowSpan = buttonEl.querySelector("[data-arrow]");
    if (!details || !arrowSpan) return;

    const isOpen = !details.classList.contains("hidden");

    if (isOpen) {
        details.classList.add("hidden");
        arrowSpan.textContent = "▼";
        arrowSpan.classList.remove("rotate-180");
    } else {
        details.classList.remove("hidden");
        arrowSpan.textContent = "▲";
        arrowSpan.classList.add("rotate-180");
    }
}

function togglePedidoStatus(btn) {
    const row = btn.closest(".pedido-row");
    if (!row) return;

    const current = btn.dataset.state || "open";

    if (current === "open") {
        btn.dataset.state = "closed";
        btn.textContent = "Cerrado";
        btn.classList.remove("bg-green-100", "text-green-700");
        btn.classList.add("bg-gray-200", "text-gray-700");
        row.dataset.status = "closed";
    } else {
        btn.dataset.state = "open";
        btn.textContent = "Abierto";
        btn.classList.remove("bg-gray-200", "text-gray-700");
        btn.classList.add("bg-green-100", "text-green-700");
        row.dataset.status = "open";
    }
}

function deletePedido(btn) {
    const row = btn.closest(".pedido-row");
    if (!row) return;

    const ok = confirm("¿Seguro que quieres eliminar este pedido de la lista?");
    if (!ok) return;

    row.remove();
}

// =====================
// NIEVE CONTINUA + ACUMULACIÓN
// =====================

document.addEventListener("DOMContentLoaded", () => {
    const snowContainer = document.createElement("div");
    snowContainer.className = "snow";
    document.body.appendChild(snowContainer);

    const ground = document.createElement("div");
    ground.className = "snow-ground";
    document.body.appendChild(ground);

    const sizes = ["small", "medium", "large"];
    const MAX_CHUNKS = 250;
    const chunks = [];

    function addChunk(leftPercent) {
        const chunk = document.createElement("div");
        chunk.className = "snow-chunk";

        const w = 6 + Math.random() * 10;
        const h = 3 + Math.random() * 6;

        chunk.style.width = w + "px";
        chunk.style.height = h + "px";
        chunk.style.left = `calc(${leftPercent}% - ${w / 2}px)`;

        ground.appendChild(chunk);
        chunks.push(chunk);

        if (chunks.length > MAX_CHUNKS) {
            const old = chunks.shift();
            if (old && old.parentNode) old.remove();
        }
    }

    function makeFlake() {
        const flake = document.createElement("div");
        const sizeClass = sizes[Math.floor(Math.random() * sizes.length)];
        flake.className = `snowflake ${sizeClass}`;
        flake.textContent = Math.random() < 0.5 ? "❄" : "✶";

        const left = Math.random() * 100;
        flake.style.left = left + "vw";

        const duration = 6 + Math.random() * 8;
        flake.style.animationDuration = duration + "s";

        const delay = Math.random() * duration;
        flake.style.animationDelay = delay + "s";

        flake.addEventListener("animationiteration", () => {
            if (Math.random() < 0.35) {
                addChunk(left);
            }
        });

        return flake;
    }

    const FLAKE_COUNT = 60;
    for (let i = 0; i < FLAKE_COUNT; i++) {
        snowContainer.appendChild(makeFlake());
    }
});

// ===== MODAL AYUDA =====

function openHelpModal() {
    const modal = document.getElementById("help-modal");
    if (!modal) return;
    modal.classList.remove("hidden");
}

function closeHelpModal() {
    const modal = document.getElementById("help-modal");
    if (!modal) return;
    modal.classList.add("hidden");
}

// ===== MODAL LOGIN / REGISTRO =====

function openAuthModal() {
    const modal = document.getElementById("auth-modal");
    if (!modal) return;
    modal.classList.remove("hidden");
}

function closeAuthModal() {
    const modal = document.getElementById("auth-modal");
    if (!modal) return;
    modal.classList.add("hidden");
}

function showAuthView(view) {
    const loginTab = document.getElementById("auth-tab-login");
    const registerTab = document.getElementById("auth-tab-register");
    const loginView = document.getElementById("auth-view-login");
    const registerView = document.getElementById("auth-view-register");

    if (!loginTab || !registerTab || !loginView || !registerView) return;

    if (view === "login") {
        loginTab.classList.add("auth-tab-active");
        registerTab.classList.remove("auth-tab-active");
        loginView.classList.remove("hidden");
        registerView.classList.add("hidden");
    } else {
        registerTab.classList.add("auth-tab-active");
        loginTab.classList.remove("auth-tab-active");
        registerView.classList.remove("hidden");
        loginView.classList.add("hidden");
    }
}

// =====================
// MODAL PRODUCTO + ORDENAR
// =====================

let currentProducto = null;

// Abre el modal mostrando la información del producto seleccionado
function openProductoModal(nombre, precio, descripcion, imagenUrl) {
    const modal = document.getElementById("producto-modal");
    if (!modal) return;

    currentProducto = {
        nombre: nombre || "Producto",
        precio: precio || "$0.00",
        descripcion: descripcion || "Descripción no disponible.",
        imagen: imagenUrl || ""
    };

    const imgEl = modal.querySelector("#producto-modal-img");
    const nameEl = modal.querySelector("#producto-modal-name");
    const priceEl = modal.querySelector("#producto-modal-price");
    const descEl = modal.querySelector("#producto-modal-desc");

    if (imgEl) {
        if (currentProducto.imagen) {
            imgEl.innerHTML = `
        <img
          src="${currentProducto.imagen}"
          alt="${currentProducto.nombre}"
          class="w-16 h-16 rounded-full object-cover border-2 border-red-200 bg-white"
        >
      `;
        } else {
            imgEl.innerHTML = `
        <div class="w-16 h-16 rounded-full flex items-center justify-center bg-red-700 text-xs font-semibold text-white">
          IMG
        </div>
      `;
        }
    }

    if (nameEl) nameEl.textContent = currentProducto.nombre;
    if (priceEl) priceEl.textContent = currentProducto.precio;
    if (descEl) descEl.textContent = currentProducto.descripcion;

    modal.classList.remove("hidden");
}

function closeProductoModal() {
    const modal = document.getElementById("producto-modal");
    if (!modal) return;
    modal.classList.add("hidden");
}

// Guarda el producto actual en localStorage (lista "mis_pedidos")
function addCurrentProductoToPedidos() {
    if (!currentProducto) {
        alert("No hay producto seleccionado.");
        return;
    }

    const stored = localStorage.getItem("mis_pedidos");
    let pedidos = [];
    try {
        pedidos = stored ? JSON.parse(stored) : [];
    } catch (e) {
        pedidos = [];
    }

    pedidos.push(currentProducto);
    localStorage.setItem("mis_pedidos", JSON.stringify(pedidos));

    alert('Producto agregado a "Mis pedidos".');
}

// Función que usa el botón ORDENAR del modal
function orderProductoDesdeModal() {
    addCurrentProductoToPedidos();
    closeProductoModal();
}

// Pintar pedidos desde localStorage en la vista mis_pedidos
function renderMisPedidosFromStorage(root) {
    const scope = root || document;
    const list = scope.querySelector("#mis-pedidos-list");
    if (!list) return;

    const stored = localStorage.getItem("mis_pedidos");
    let pedidos = [];
    try {
        pedidos = stored ? JSON.parse(stored) : [];
    } catch (e) {
        pedidos = [];
    }

    list.innerHTML = "";

    pedidos.forEach((p) => {
        const card = document.createElement("div");
        card.className = "pedido-row bg-white rounded-2xl shadow-md p-4 mb-3";

        card.innerHTML = `
            <p class="font-bold mb-1">${p.nombre}</p>
            <p class="font-semibold mb-1">${p.precio}</p>
            <p class="text-sm text-gray-700 mb-2">${p.descripcion}</p>
        `;

        list.appendChild(card);
    });
}