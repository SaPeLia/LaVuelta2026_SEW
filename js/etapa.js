class Etapa {
    constructor() {
        this.xml = null;
        this.xmlDoc = null;

        $("#archivoXML").on("change", (evento) => {
            this.cargarArchivo(evento);
        });
    }

    cargarArchivo(evento) {
        const archivo = evento.target.files[0];
        if (!archivo) return;

        const lector = new FileReader();
        lector.onload = (e) => {
            this.xml = e.target.result;
            this.xmlDoc = $.parseXML(this.xml);
            this.procesarXML();
        };
        lector.readAsText(archivo);
    }

    procesarXML() {
        this.actualizarTitulo();
        this.generarInformacionGeneral();
        this.generarClasificaciones();
        this.generarMultimedia();
        this.generarAltimetria();

        const cargadorKML = new CargadorKML();
        cargadorKML.leerArchivoKML("xml/etapa.kml");

        this.limpiarSelector();
    }

    actualizarTitulo() {
        const numEtapa = $("número", this.xmlDoc).text();
        const salidaEtapa = $("ciudadSalida", this.xmlDoc).attr("nombre");
        const metaEtapa = $("ciudadLlegada", this.xmlDoc).attr("nombre");
        const fechaEtapa = $("fecha", this.xmlDoc).text();

        $("main > h2").text(`Etapa ${numEtapa}: ${salidaEtapa} a ${metaEtapa} (${fechaEtapa})`);
    }

    generarInformacionGeneral() {
        const longitud = $("longitud", this.xmlDoc).first().text();
        const unidadLong = $("longitud", this.xmlDoc).first().attr("unidad");
        const desnivel = $("desnivel", this.xmlDoc).text();
        const unidadDesn = $("desnivel", this.xmlDoc).attr("unidad");
        const tiempoGanador = $("tiempoGanador", this.xmlDoc).text();

        const lonSalida = $("ciudadSalida longitud", this.xmlDoc).text();
        const latSalida = $("ciudadSalida latitud", this.xmlDoc).text();
        const altSalida = $("ciudadSalida altitud", this.xmlDoc).text();

        const lonMeta = $("ciudadLlegada longitud", this.xmlDoc).text();
        const latMeta = $("ciudadLlegada latitud", this.xmlDoc).text();
        const altMeta = $("ciudadLlegada altitud", this.xmlDoc).text();

        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Datos"));

        const listaDatos = $("<ul></ul>");
        listaDatos.append($("<li></li>").text(`Longitud: ${longitud} ${unidadLong}`));
        listaDatos.append($("<li></li>").text(`Desnivel: ${desnivel} ${unidadDesn}`));
        listaDatos.append($("<li></li>").text(`Tiempo del ganador: ${tiempoGanador}`));
        listaDatos.append($("<li></li>").text(`Coordenadas de salida: ${latSalida}°, ${lonSalida}° (${altSalida} m)`));
        listaDatos.append($("<li></li>").text(`Coordenadas de meta: ${latMeta}°, ${lonMeta}° (${altMeta} m)`));
        seccion.append(listaDatos);

        seccion.append($("<h4></h4>").text("Referencias"));
        const listaRefs = $("<ul></ul>");
        $("referencias > referencia", this.xmlDoc).each(function () {
            const titulo = $(this).attr("título");
            const url = $(this).attr("url");
            const enlace = $("<a></a>")
                .attr("href", url)
                .attr("target", "_blank")
                .text(`Referencia ${titulo}`);
            listaRefs.append($("<li></li>").append(enlace));
        });
        seccion.append(listaRefs);

        $("main > h2").after(seccion);
    }

    generarClasificaciones() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Clasificaciones"));

        // 1. Clasificación de la etapa
        seccion.append($("<h4></h4>").text("Clasificación de la etapa"));
        const listaEtapa = $("<ol></ol>");
        $("clasificaciónEtapa > clasificado", this.xmlDoc).each(function () {
            const corredor = $("corredor", this).text();
            const equipo = $("equipo", this).text();
            const tiempo = $("tiempo", this).text();
            const diferencia = $("diferencia", this).text();
            listaEtapa.append(
                $("<li></li>").text(`${corredor} (${equipo}) - Tiempo: ${tiempo} (+${diferencia})`)
            );
        });
        seccion.append(listaEtapa);

        // 2. Clasificación general
        seccion.append($("<h4></h4>").text("Clasificación general"));
        const listaGeneral = $("<ol></ol>");
        $("clasificaciónGeneral > clasificado", this.xmlDoc).each(function () {
            const corredor = $("corredor", this).text();
            const equipo = $("equipo", this).text();
            const tiempo = $("tiempo", this).text();
            const diferencia = $("diferencia", this).text();
            listaGeneral.append(
                $("<li></li>").text(`${corredor} (${equipo}) - Tiempo: ${tiempo} (+${diferencia})`)
            );
        });
        seccion.append(listaGeneral);

        // 3. Clasificación general por equipos
        seccion.append($("<h4></h4>").text("Clasificación general por equipos"));
        const listaEquipos = $("<ol></ol>");
        $("clasificaciónEquipos > equipoClasificación", this.xmlDoc).each(function () {
            const nombre = $("nombre", this).text();
            const diferencia = $("diferencia", this).text();
            listaEquipos.append(
                $("<li></li>").text(`${nombre} (+${diferencia})`)
            );
        });
        seccion.append(listaEquipos);

        $("main > section").last().after(seccion);
    }

    generarMultimedia() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Multimedia"));

        // Fotografías
        let encabezadoFotos = $("<h4></h4>").text("Fotografías");
        seccion.append(encabezadoFotos);
        $("multimedia > fotografías > fotografía", this.xmlDoc).each(function () {
            const desc = $(this).attr("descripción");
            const archivo = $(this).attr("archivo");
            seccion.append(
                $("<img>").attr("src", archivo).attr("alt", desc)
            );
        });

        // Vídeos
        let encabezadoVideo = $("<h4></h4>").text("Vídeo");
        seccion.append(encabezadoVideo);
        $("multimedia > vídeos > vídeo", this.xmlDoc).each(function () {
            const desc = $(this).attr("descripción");
            const poster = $(this).attr("poster");
            const source1 = $(this).attr("source1");
            const source2 = $(this).attr("source2");

            const video = $("<video></video>").attr("controls", "");
            if (poster) {
                video.attr("poster", poster);
            }
            if (desc) {
                video.attr("aria-label", desc);
            }
            if (source1) {
                video.append($("<source>").attr("src", source1).attr("type", "video/mp4"));
            }
            if (source2) {
                video.append($("<source>").attr("src", source2).attr("type", "video/webm"));
            }

            seccion.append(video);
        });

        // Audios
        let encabezadoAudio = $("<h4></h4>").text("Audio");
        seccion.append(encabezadoAudio);
        $("multimedia > audios > audio", this.xmlDoc).each(function () {
            const desc = $(this).attr("descripción");
            const source1 = $(this).attr("source1");
            const source2 = $(this).attr("source2");

            const audio = $("<audio></audio>").attr("controls", "");
            if (desc) {
                audio.attr("aria-label", desc);
            }
            if (source1) {
                audio.append($("<source>").attr("src", source1).attr("type", "audio/mpeg"));
            }
            if (source2) {
                audio.append($("<source>").attr("src", source2).attr("type", "audio/wav"));
            }

            seccion.append(audio);
        });

        $("main > section").last().after(seccion);
    }

    generarAltimetria() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Altimetría"));
        seccion.append(
            $("<img>")
                .attr("src", "xml/altimetria.svg")
                .attr("alt", "Perfil altimétrico de la etapa")
        );

        $("main").append(seccion);
    }

    limpiarSelector() {
        $('label[for="archivoXML"]').remove();
        $("#archivoXML").remove();
        $("main > p").first().remove();
    }
}
class CargadorKML {
    constructor() {
        this.puntos_kml = [];
    }

    leerArchivoKML(rutaKML) {
        fetch(rutaKML)
            .then((respuesta) => {
                if (!respuesta.ok) {
                    throw new Error(`No se pudo cargar ${rutaKML}`);
                }
                return respuesta.text();
            })
            .then((textoKML) => {
                const xmlKML = $.parseXML(textoKML);
                const coordenadasTexto = $("coordinates", xmlKML).text().trim();

                if (!coordenadasTexto) return;

                const lineas = coordenadasTexto.split(/\s+/);
                for (let i = 0; i < lineas.length; i++) {
                    const partes = lineas[i].split(",");
                    if (partes.length >= 2) {
                        const lon = parseFloat(partes[0]);
                        const lat = parseFloat(partes[1]);
                        if (!isNaN(lat) && !isNaN(lon)) {
                            // Leaflet usa [latitud, longitud] (el KML viene como longitud,latitud,altitud)
                            this.puntos_kml.push([lat, lon]);
                        }
                    }
                }

                this.insertarCapaKML();
            })
            .catch((error) => console.error("Error leyendo KML:", error));
    }

    insertarCapaKML() {
        if (!this.puntos_kml || this.puntos_kml.length === 0) return;

        const h3 = $("<h3></h3>").text("Mapa dinámico");
        const divMapa = $("<div></div>").attr("id", "mapa");

        $("main").append(h3);
        $("main").append(divMapa);


        const puntoSalida = this.puntos_kml[0];


        const mapa = L.map(divMapa[0]).setView(puntoSalida, 9);

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: "© OpenStreetMap contributors"
        }).addTo(mapa);


        L.marker(puntoSalida)
            .addTo(mapa)
            .bindPopup("Salida de la etapa")
            .openPopup();

        const recorrido = [];
        for (let i = 0; i < this.puntos_kml.length; i++) {
            recorrido.push(this.puntos_kml[i]);
        }

        const lineaRecorrido = L.polyline(recorrido, {
            color: "#d32f2f",
            weight: 4
        }).addTo(mapa);

        mapa.fitBounds(lineaRecorrido.getBounds());
        mapa.invalidateSize();
    }
}

const etapa = new Etapa();