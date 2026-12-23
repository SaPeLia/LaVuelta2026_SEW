class Ciclista {
    constructor(nombre, apellidos, dorsal, fechaNacimiento, nacionalidad) {
        this.nombre = nombre;
        this.apellidos = apellidos;
        this.dorsal = dorsal;
        this.fechaNacimiento = fechaNacimiento;
        this.nacionalidad = nacionalidad;
    }

    getNombreCompleto() {
        return this.nombre + " - " + this.apellidos;
    }

    getDorsal() {
        return this.dorsal;
    }

    getInformacionAdicional() {
        return this.fechaNacimiento + ", " + this.nacionalidad;
    }
}
class Equipo {
    nombre = null;
    codigoUCI = null;
    pais = null;
    director = null;
    categoria = null;
    paginaWeb = null;
    alineacion = null;

    constructor(nombre, codigoUCI, pais) {
        this.nombre = nombre;
        this.codigoUCI = codigoUCI;
        this.pais = pais;
        this.alineacion = [];

    }
    rellenarAtributos() {
        this.director = "Thierry Bricaud / Vaugrenard Benoit";
        this.categoria = "UCI WorldTeam";
        this.paginaWeb = "https://www.lavuelta.es/es/equipo/GFC/groupama-fdj-united";
    }
    datosBasicos() {
        return this.nombre + " (" + this.codigoUCI + ")";
    }
    getPais() {
        return this.pais;
    }
    getInformacionSecundaria() {
        return `
        <ul>
            <li>Director: ${this.director}</li>
            <li>Categoría: ${this.categoria}</li>
        </ul>
    `;
    }
    getPaginaWeb() {
        let seccion = document.querySelector("main section");

        let enlace = document.createElement("a");
        enlace.href = this.paginaWeb;
        enlace.textContent = "Página web del equipo en La Vuelta";

        let parrafo = document.createElement("p");
        parrafo.appendChild(enlace);

        seccion.appendChild(parrafo);
    }
    async leerEquipo() {
        let respuesta = await fetch("js/recursos/lavuelta.json");
        let datos = await respuesta.json();

        let equipoJSON = datos.equipos.find(
            equipo => equipo.codigo_uci === this.codigoUCI
        );

        this.alinearCiclistas(equipoJSON.corredores);
        this.mostrarAlineacion();
    }
    alinearCiclistas(corredores) {
        corredores.forEach(corredor => {
            let ciclista = new Ciclista(
                corredor.nombre,
                corredor.apellidos,
                corredor.dorsal,
                corredor.fecha_nacimiento,
                corredor.nacionalidad
            );

            this.alineacion.push(ciclista);
        });
    }
    mostrarAlineacion() {
        let seccion = document.querySelector("#alineacion");

        let header = document.createElement("h3");
        header.textContent = "Alineación de corredores";
        seccion.appendChild(header);

        this.alineacion.sort((a, b) => a.getDorsal() - b.getDorsal());
        this.alineacion.forEach(ciclista => {
            let articulo = document.createElement("article");

            let nombre = document.createElement("h4");
            nombre.textContent = ciclista.getNombreCompleto();

            let imagen = document.createElement("img");
            imagen.src = "multimedia/iconoCiclista.png";
            imagen.alt = "Icono de ciclista";
            imagen.width = 128;
            imagen.height = 128;

            let dorsal = document.createElement("p");
            dorsal.textContent = "Dorsal: " + ciclista.getDorsal();

            let informacion = document.createElement("p");
            informacion.textContent = ciclista.getInformacionAdicional();

            articulo.appendChild(nombre);
            articulo.appendChild(imagen);
            articulo.appendChild(dorsal);
            articulo.appendChild(informacion);

            seccion.appendChild(articulo);
        });
    }

}
let equipo = new Equipo("Groupama-FDJ United", "GFC", "Francia");

equipo.rellenarAtributos();


let seccion = document.createElement("section");


let encabezado = document.createElement("h3");
encabezado.textContent = equipo.datosBasicos() + " - " + equipo.getPais();

seccion.appendChild(encabezado);

seccion.insertAdjacentHTML("beforeend", equipo.getInformacionSecundaria());

let encabezadoEquipo = document.querySelector("main h2");
encabezadoEquipo.insertAdjacentElement("afterend", seccion);


equipo.leerEquipo();
equipo.getPaginaWeb();
