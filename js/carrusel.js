class Carrusel {
    constructor(busqueda) {
        this.busqueda = busqueda;
        this.actual = 0;
        this.maximo = 4; // 5 fotos (índices 0 a 4)
        this.fotos = [];
    }

    getFotografias() {
        const flickrAPI = "https://api.flickr.com/services/feeds/photos_public.gne?jsoncallback=?";
        $.getJSON(flickrAPI, {
            tags: this.busqueda,
            tagmode: "any",
            format: "json"
        })
        .done((datos) => {
            this.procesarJSONFotografias(datos);
            this.mostrarFotografias();
        });
    }

    procesarJSONFotografias(datos) {
        this.fotos = [];
        // Extraemos 5 fotografías diferentes y cambiamos el sufijo _m por _z (640px)
        for (let i = 0; i <= this.maximo && i < datos.items.length; i++) {
            let item = datos.items[i];
            let url640 = item.media.m.replace("_m.jpg", "_z.jpg");
            this.fotos.push({
                titulo: item.title || "Fotografía de La Vuelta",
                url: url640
            });
        }
    }

    mostrarFotografias() {
        if (this.fotos.length === 0) return;

        let articulo = $("<article></article>");
        let encabezado = $("<h2></h2>").text("Instantáneas de LaVuelta");
        let imagen = $("<img>")
            .attr("src", this.fotos[this.actual].url)
            .attr("alt", this.fotos[this.actual].titulo);

        articulo.append(encabezado, imagen);
        $("main").append(articulo);

        setInterval(this.cambiarFotografia.bind(this), 3000);
    }

    cambiarFotografia() {
        this.actual = (this.actual + 1) % (this.maximo + 1);
        $("article h2 + img")
            .attr("src", this.fotos[this.actual].url)
            .attr("alt", this.fotos[this.actual].titulo);
    }
}

const carrusel = new Carrusel("lavuelta2026");
carrusel.getFotografias();