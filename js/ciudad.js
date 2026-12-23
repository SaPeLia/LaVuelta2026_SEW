
class Ciudad {
    nombre = null;
    pais = null;
    gentilicio = null;
    poblacion = null;
    coordenadas = null;
    constructor(nombre, pais, gentilicio) {
        this.nombre = nombre;
        this.pais = pais;
        this.gentilicio = gentilicio;
        this.poblacion = null;
        this.coordenadas = null;
    }

    rellenarAtributos() {
        this.poblacion = 111888;
        this.coordenadas = "37.7650, -3.7903";
    }

    getCiudad() {
        return this.nombre;
    }

    getPais() {
        return this.pais;
    }

    getInformacionSecundaria() {
        return `
            <ul>
                <li>Gentilicio: ${this.gentilicio}</li>
                <li>Población: ${this.poblacion} habitantes</li>
            </ul>
        `;
    }

    escribeCoordenadas() {
        let seccion = document.querySelector("main section");

        let parrafo = document.createElement("p");
        parrafo.textContent = "Coordenadas: " + this.coordenadas;
        seccion.appendChild(parrafo);
    }

    getMeteorologia() {
        const apiKey = "88b9a9d5c5f1b67424ba50276ef16ea1";
        const url = `https://api.openweathermap.org/data/2.5/weather?q=Jaén,ES&mode=xml&units=metric&lang=es&appid=${apiKey}`;

        $.ajax({
            dataType: "xml",
            url: url,
            method: "GET",
            success: (datos) => {
                this.procesarXML(datos);
            },
            error: () => {
                $("main").append("<p>No se pudo obtener la información meteorológica actual.</p>");
            }
        });
    }

    procesarXML(xml) {
        let temperatura = $("temperature", xml).attr("value");
        let sensacionTermica = $("feels_like", xml).attr("value");
        let humedad = $("humidity", xml).attr("value");
        let presion = $("pressure", xml).attr("value");
        let vientoVelocidad = $("wind > speed", xml).attr("value");
        let vientoDireccion = $("wind > direction", xml).attr("name");
        let icono = $("weather", xml).attr("icon");
        let descripcion = $("weather", xml).attr("value");

        // Las horas de salida y puesta del sol vienen en formato ISO UTC (ej. "2026-11-16T07:05:12")
        let amanecerRaw = $("city > sun", xml).attr("rise");
        let atardecerRaw = $("city > sun", xml).attr("set");
        let horaSalidaSol = new Date(amanecerRaw + "Z").toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
        let horaPuestaSol = new Date(atardecerRaw + "Z").toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });

        // Fecha actual en formato (dd/MM/YYYY)
        let hoy = new Date();
        let dia = String(hoy.getDate()).padStart(2, "0");
        let mes = String(hoy.getMonth() + 1).padStart(2, "0");
        let anio = hoy.getFullYear();
        let fechaFormateada = `${dia}/${mes}/${anio}`;

        let seccion = $("<section></section>");
        let encabezado = $("<h3></h3>").text(`El tiempo meteorológico hoy (${fechaFormateada})`);
        let imgIcono = $("<img>")
            .attr("src", `https://openweathermap.org/img/wn/${icono}@2x.png`)
            .attr("alt", descripcion);

        let lista = $("<ul></ul>");
        lista.append($("<li></li>").text(`Temperatura actual: ${temperatura} °C`));
        lista.append($("<li></li>").text(`Sensación térmica: ${sensacionTermica} °C`));
        lista.append($("<li></li>").text(`Humedad: ${humedad}%`));
        lista.append($("<li></li>").text(`Presión atmosférica: ${presion} hPa`));
        lista.append($("<li></li>").text(`Viento: ${vientoVelocidad} m/s (${vientoDireccion})`));
        lista.append($("<li></li>").text(`Salida del sol: ${horaSalidaSol}`));
        lista.append($("<li></li>").text(`Puesta del sol: ${horaPuestaSol}`));

        seccion.append(encabezado, imgIcono, lista);
        $("main").append(seccion);
    }

}

let ciudad = new Ciudad("Jaén", "España", "jiennense");

ciudad.rellenarAtributos();

let seccion = document.createElement("section");

let encabezado = document.createElement("h3");
encabezado.textContent = ciudad.getCiudad() + ", " + ciudad.getPais();

seccion.appendChild(encabezado);

seccion.insertAdjacentHTML("beforeend", ciudad.getInformacionSecundaria());

let encabezadoMeteorologia = document.querySelector("main h2");

encabezadoMeteorologia.insertAdjacentElement("afterend", seccion);

ciudad.escribeCoordenadas();
ciudad.getMeteorologia();
