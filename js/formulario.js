class Formulario {

    constructor() {
        this.puntuacion = 0;
        let boton = document.querySelector("button[type='submit']");

        boton.addEventListener("click", (event) => {
            this.analizar(event);
        });
    }

    analizar(event) {
        event.preventDefault();

        let formulario = event.target.closest("form");

        // Guardar los datos que no puntúan
        this.dureza = formulario.querySelector('input[name="dureza"]').value;
        this.descripcion = formulario.querySelector('textarea[name="descripcion"]').value;
        this.usuario = formulario.querySelector('input[name="usuario"]').value;

        // Obtener las respuestas
        let numeroEtapa = formulario.querySelector('input[name="numero-etapa"]').value;
        let fechaEtapa = formulario.querySelector('input[name="fecha-etapa"]').value;
        let salida = formulario.querySelector('select[name="salida"]').value;
        let llegada = formulario.querySelector('select[name="llegada"]').value;
        let tipoEtapa = formulario.querySelector('input[name="tipo-etapa"]:checked')?.value;
        let hitos = formulario.querySelectorAll('input[name="hitos"]:checked');
        let kilometros = formulario.querySelector('input[name="kilometros"]').value;
        let desnivel = formulario.querySelector('input[name="desnivel"]').value;

        // Reiniciar puntuación
        this.puntuacion = 0;

        // Comprobar respuestas
        if (numeroEtapa === "14") {
            this.puntuacion++;
        }

        if (fechaEtapa === "2026-09-05") {
            this.puntuacion++;
        }

        if (salida === "salida-1") {
            this.puntuacion++;
        }

        if (llegada === "llegada-3") {
            this.puntuacion++;
        }

        if (tipoEtapa === "montana") {
            this.puntuacion++;
        }

        // Comprobar los hitos
        let hitosCorrectos = ["puerto", "sprint"];
        let hitosSeleccionados = Array.from(hitos).map(hito => hito.value);

        if (hitosSeleccionados.length === hitosCorrectos.length &&
            hitosCorrectos.every(hito => hitosSeleccionados.includes(hito))) {
            this.puntuacion++;
        }

        if (kilometros === "154.5") {
            this.puntuacion++;
        }

        if (desnivel === "100") {
            this.puntuacion++;
        }

        this.calificar();
    }

    calificar() {
        let formulario = document.querySelector("form");
        let parrafo = formulario.nextElementSibling;
        if (!parrafo || parrafo.tagName !== "P") {
            parrafo = document.createElement("p");
            formulario.insertAdjacentElement("afterend", parrafo);
        }
        parrafo.textContent = `${this.usuario} has obtenido ${this.puntuacion} puntos, la dureza que has asignado a la etapa es ${this.dureza} y tu descripción ${this.descripcion}`;
    }

}
let formulario = new Formulario();