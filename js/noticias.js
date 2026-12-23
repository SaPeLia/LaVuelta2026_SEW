class Noticias {
    constructor(busqueda) {
        this.busqueda = busqueda;
        this.url = "https://api.thenewsapi.com/v1/news/all";
    }

    buscar() {
        const apiKey = "FLgPfQoHU3aL7eHwt1ydhpQStRH9Ie5Nd2Uc6tuN";
        const urlCompleta = `${this.url}?api_token=${apiKey}&search=${encodeURIComponent(this.busqueda)}&language=es&limit=3`;

        fetch(urlCompleta)
            .then((respuesta) => {
                if (!respuesta.ok) {
                    throw new Error("Error al consultar TheNewsApi");
                }
                return respuesta.json();
            })
            .then((datos) => {
                this.procesarInformacion(datos);
            })
            .catch(() => {
                $("main").append("<p>No se pudieron cargar las noticias en este momento.</p>");
            });
    }

    procesarInformacion(datos) {
        let seccion = $("<section></section>");
        let encabezado = $("<h3></h3>").text("Noticias");
        seccion.append(encabezado);

        if (datos.data && datos.data.length > 0) {
            datos.data.forEach((noticia) => {
                let titular = $("<h4></h4>").text(noticia.title);
                let entradilla = $("<p></p>").text(noticia.description || noticia.snippet || "");
                let enlace = $("<a></a>")
                    .attr("href", noticia.url)
                    .attr("target", "_blank")
                    .text("Leer noticia completa");


                seccion.append(titular, entradilla, $("<p></p>").append(enlace));
            });
        } else {
            seccion.append($("<p></p>").text("No se encontraron noticias recientes."));
        }

        $("main").append(seccion);
    }
}

const noticias = new Noticias("Vuelta a España | Groupama-FDJ");
noticias.buscar();