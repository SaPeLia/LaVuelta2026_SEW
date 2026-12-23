class Buscador {
    constructor() {
        let lupa = document.querySelector("search label img");
        let input = document.querySelector("search input");

        lupa.addEventListener("click", this.buscar.bind(this));

        input.addEventListener("keypress", (event) => {
            if (event.key === "Enter") {
                this.buscar();
            }
        });
    }

    buscar() {
        this.limpiar_busqueda();

        let resultados = [];
        let texto = document.querySelector("search input").value.trim();

        if (texto !== "") {
            let regexp = new RegExp(texto, "gi");
            let walker = document.createTreeWalker(
                document.querySelector("body"),
                NodeFilter.SHOW_TEXT
            );

            let nodo = walker.nextNode();
            while (nodo) {
                if (regexp.test(nodo.textContent)) {
                    resultados.push(nodo);
                }
                nodo = walker.nextNode();
            }

            resultados.forEach((node) => {
                var new_text = node.textContent.replaceAll(regexp, "<mark>$&</mark>");
                node.parentElement.innerHTML = new_text;
            });
            let primerResultado = document.querySelector("mark");
            if (primerResultado) {
                primerResultado.scrollIntoView({
                    behavior: "smooth",
                    block: "center"
                });
            }
        }
    }

    limpiar_busqueda() {
        let marcas = document.querySelectorAll("mark");
        marcas.forEach((marca) => {
            let nodoTexto = document.createTextNode(marca.textContent);
            marca.replaceWith(nodoTexto);
        });
        document.querySelector("body").normalize();
    }
}

const buscador = new Buscador();