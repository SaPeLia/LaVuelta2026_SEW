import xml.etree.ElementTree as ET
from html import escape
import math


class Xml2Altimetria:
    """Genera el perfil altimétrico SVG a partir de etapaEsquema.xml."""

    def __init__(self, archivo_xml):
        self.arbol = ET.parse(archivo_xml)
        self.raiz = self.arbol.getroot()
        self.ns = {"u": "http://www.uniovi.es"}

        # Tamaño más compacto y buen espacio superior para los nombres
        self.ancho = 960
        self.alto = 520
        self.margen_izquierdo = 75
        self.margen_derecho = 45
        self.margen_superior = 185
        self.margen_inferior = 65

    def obtener_datos(self):
        """Extrae por XPath los puntos del perfil y los hitos destacados."""
        datos = []
        hitos = []

        # Salida (distancia 0 km)
        ciudad_salida = self.raiz.find("./u:ciudadSalida", self.ns)
        salida = self.raiz.find("./u:ciudadSalida/u:puntoGeografico", self.ns)
        if salida is not None and ciudad_salida is not None:
            altitud = self.obtener_altitud(salida)
            nombre_salida = ciudad_salida.get("nombre", "Salida")
            datos.append((0.0, altitud, nombre_salida))
            hitos.append((0.0, altitud, nombre_salida, "salida", "S"))

        # Puntos anónimos
        for punto in self.raiz.findall("./u:puntosAnónimos/u:puntoAnónimo", self.ns):
            distancia_elemento = punto.find("./u:distanciaDesdeSalida", self.ns)
            geografico = punto.find("./u:puntoGeografico", self.ns)
            if distancia_elemento is not None and geografico is not None:
                distancia = float(distancia_elemento.text.strip().replace(",", "."))
                if distancia == 0:
                    continue
                altitud = self.obtener_altitud(geografico)
                nombre = punto.get("nombre", "Punto")
                datos.append((distancia, altitud, nombre))

        # Hitos (puertos y sprints)
        for hito in self.raiz.findall("./u:hitos/u:hito", self.ns):
            distancia_elemento = hito.find("./u:distanciaDesdeSalida", self.ns)
            geografico = hito.find("./u:puntoGeografico", self.ns)
            if distancia_elemento is not None and geografico is not None:
                distancia = float(distancia_elemento.text.strip().replace(",", "."))
                altitud = self.obtener_altitud(geografico)
                puerto = hito.find("./u:puerto", self.ns)
                sprint = hito.find("./u:sprint", self.ns)

                if puerto is not None:
                    nombre = puerto.get("nombre", "Puerto")
                    cat = str(puerto.get("categoria", puerto.get("tipo", "2"))).strip()
                    etiqueta_cat = "E" if ("esp" in cat.lower() or "hc" in cat.lower()) else (cat[0] if cat and cat[0].isdigit() else "P")
                    datos.append((distancia, altitud, nombre))
                    hitos.append((distancia, altitud, nombre, "puerto", etiqueta_cat))
                elif sprint is not None:
                    nombre = sprint.get("nombre", sprint.get("tipo", "Sprint"))
                    etiqueta_cat = "B" if "bonif" in nombre.lower() else "S"
                    datos.append((distancia, altitud, nombre))
                    hitos.append((distancia, altitud, nombre, "sprint", etiqueta_cat))

        # Llegada / Meta
        longitud_elemento = self.raiz.find("./u:longitud", self.ns)
        ciudad_llegada = self.raiz.find("./u:ciudadLlegada", self.ns)
        llegada = self.raiz.find("./u:ciudadLlegada/u:puntoGeografico", self.ns)
        if longitud_elemento is not None and llegada is not None and ciudad_llegada is not None:
            distancia_final = float(longitud_elemento.text.strip().replace(",", "."))
            altitud = self.obtener_altitud(llegada)
            nombre_llegada = ciudad_llegada.get("nombre", "Llegada")
            datos.append((distancia_final, altitud, nombre_llegada))
            hitos.append((distancia_final, altitud, nombre_llegada, "meta", "M"))

        datos.sort(key=lambda dato: dato[0])
        if len(datos) < 2:
            raise ValueError("No hay suficientes puntos con distancia y altitud para dibujar el perfil.")
        return datos, hitos

    def obtener_altitud(self, punto_geografico):
        elemento = punto_geografico.find("./u:altitud", self.ns)
        if elemento is None or elemento.text is None:
            raise ValueError("Un puntoGeografico no contiene altitud.")
        return float(elemento.text.strip().replace(",", "."))

    def convertir_x(self, distancia, distancia_maxima):
        ancho_util = self.ancho - self.margen_izquierdo - self.margen_derecho
        return self.margen_izquierdo + (distancia / distancia_maxima) * ancho_util

    def convertir_y(self, altitud, altitud_minima, altitud_maxima):
        alto_util = self.alto - self.margen_superior - self.margen_inferior
        if altitud_maxima == altitud_minima:
            return self.margen_superior + alto_util / 2
        return self.margen_superior + (
            (altitud_maxima - altitud) / (altitud_maxima - altitud_minima)
        ) * alto_util

    def generar_svg(self, datos, hitos):
        distancia_maxima = max(dato[0] for dato in datos)
        altitud_minima = min(dato[1] for dato in datos)
        altitud_maxima = max(dato[1] for dato in datos)

        altitud_minima_escala = max(0, int(math.floor(altitud_minima / 100) * 100))
        altitud_maxima_escala = int(math.ceil(altitud_maxima / 100) * 100)
        if altitud_maxima_escala == altitud_minima_escala:
            altitud_maxima_escala += 100

        puntos = []
        for distancia, altitud, _ in datos:
            x = self.convertir_x(distancia, distancia_maxima)
            y = self.convertir_y(altitud, altitud_minima_escala, altitud_maxima_escala)
            puntos.append(f"{x:.2f},{y:.2f}")

        x0 = self.margen_izquierdo
        x1 = self.ancho - self.margen_derecho
        y0 = self.margen_superior
        y1 = self.alto - self.margen_inferior
        polilinea = " ".join(puntos)
        poligono_suelo = f"{x0},{y1} {polilinea} {x1},{y1}"

        lineas = [
            '<?xml version="1.0" encoding="UTF-8"?>',
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{self.ancho}" height="{self.alto}" viewBox="0 0 {self.ancho} {self.alto}">',
            "<defs>",
            '  <pattern id="rayado" width="8" height="9" patternUnits="userSpaceOnUse">',
            '    <line x1="0" y1="8" x2="8" y2="8" stroke="#8c1d10" stroke-width="1" opacity="0.35"/>',
            "  </pattern>",
            "</defs>",
            '<rect width="100%" height="100%" fill="white"/>',
            f'<text x="{self.ancho / 2:.0f}" y="28" text-anchor="middle" font-family="Arial" font-size="18" font-weight="bold" fill="#222">Perfil altimétrico de la etapa</text>',
        ]

        # Cuadrícula y etiquetas verticales de altitud.
        paso_altitud = 400 if (altitud_maxima_escala - altitud_minima_escala) > 1000 else 200
        for altitud in range(altitud_minima_escala, altitud_maxima_escala + 1, paso_altitud):
            y = self.convertir_y(altitud, altitud_minima_escala, altitud_maxima_escala)
            lineas.append(f'<line x1="{x0}" y1="{y:.2f}" x2="{x1}" y2="{y:.2f}" stroke="#e5e5e5" stroke-width="1"/>')
            lineas.append(f'<text x="{x0 - 10}" y="{y + 4:.2f}" text-anchor="end" font-family="Arial" font-size="11" fill="#444">{altitud} m</text>')

        # Marcas horizontales cada 20 km (o 10 si la etapa es corta).
        paso_km = 10 if distancia_maxima <= 80 else 20
        for distancia in range(0, int(distancia_maxima) + 1, paso_km):
            x = self.convertir_x(distancia, distancia_maxima)
            lineas.append(f'<line x1="{x:.2f}" y1="{y0}" x2="{x:.2f}" y2="{y1}" stroke="#f2f2f2" stroke-width="1"/>')
            lineas.append(f'<text x="{x:.2f}" y="{y1 + 18}" text-anchor="middle" font-family="Arial" font-size="11" fill="#444">{distancia}</text>')

        # Perfil rojo con rayado sutil y línea superior oscura.
        lineas.extend([
            f'<polygon points="{poligono_suelo}" fill="#e23b26" stroke="none"/>',
            f'<polygon points="{poligono_suelo}" fill="url(#rayado)" stroke="none"/>',
            f'<polyline points="{polilinea}" fill="none" stroke="#9e1f12" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>',
            f'<line x1="{x0}" y1="{y1}" x2="{x1}" y2="{y1}" stroke="#222" stroke-width="1.8"/>',
            f'<line x1="{x0}" y1="{y0}" x2="{x0}" y2="{y1}" stroke="#222" stroke-width="1.8"/>',
            f'<text x="{(x0 + x1) / 2}" y="{self.alto - 16}" text-anchor="middle" font-family="Arial" font-size="13" fill="#222">Distancia desde la salida (km)</text>',
            f'<text x="20" y="{(y0 + y1) / 2}" transform="rotate(-90 20 {(y0 + y1) / 2})" text-anchor="middle" font-family="Arial" font-size="13" fill="#222">Altitud (m)</text>',
        ])

        colores = {
            "salida": "#4fb6db",
            "meta": "#d93420",
            "puerto": "#b16ca8",
            "sprint": "#7e5599",
        }

        grupos = {}
        for h in hitos:
            clave = round(h[0], 1)
            grupos.setdefault(clave, []).append(h)

        for dist in sorted(grupos.keys()):
            items = grupos[dist]
            x = self.convertir_x(dist, distancia_maxima)
            y_cima = self.convertir_y(items[0][1], altitud_minima_escala, altitud_maxima_escala)

            # Desplazar un poco a la derecha si es la salida (km 0) para no pisar el eje vertical
            offset_x = 18 if dist == 0 else 0
            x_icono = x + offset_x

            # Línea vertical desde la base hasta la cima (si es km 0, la omitimos porque ya está el eje)
            y_icono_base = max(y0 + 18, y_cima - 28)
            if dist > 0:
                lineas.append(f'<line x1="{x:.2f}" y1="{y1}" x2="{x:.2f}" y2="{y_icono_base + 11:.2f}" stroke="#222" stroke-width="1.2"/>')
            lineas.append(f'<circle cx="{x:.2f}" cy="{y_cima:.2f}" r="3" fill="#222"/>')

            # Círculos apilados hacia arriba
            y_icono = y_icono_base
            for _, _, _, tipo, cat in items:
                color = colores.get(tipo, "#666")
                lineas.append(f'<circle cx="{x_icono:.2f}" cy="{y_icono:.2f}" r="10.5" fill="{color}"/>')
                lineas.append(
                    f'<text x="{x_icono:.2f}" y="{y_icono + 3.5:.2f}" text-anchor="middle" '
                    f'font-family="Arial" font-size="10" font-weight="bold" fill="white">{escape(cat)}</text>'
                )
                y_icono -= 24

            # Etiqueta vertical justo encima del círculo más alto
            principal = items[0]
            nombre = principal[2]
            if len(nombre) > 22:
                nombre = nombre[:20] + "…"
            etiqueta = f"{nombre} ({int(round(principal[1]))} m)"
            y_texto = max(45, y_icono + 8)
            lineas.append(
                f'<text x="{x_icono + 3.5:.2f}" y="{y_texto:.2f}" '
                f'transform="rotate(-90 {x_icono + 3.5:.2f} {y_texto:.2f})" '
                f'font-family="Arial" font-size="10.5" font-weight="bold" fill="#222">{escape(etiqueta)}</text>'
            )

        lineas.append("</svg>")
        return "\n".join(lineas)

    def guardar_svg(self, archivo_svg):
        datos, hitos = self.obtener_datos()
        contenido = self.generar_svg(datos, hitos)
        with open(archivo_svg, "w", encoding="utf-8") as archivo:
            archivo.write(contenido)

    def ejecutar(self, archivo_svg):
        self.guardar_svg(archivo_svg)


if __name__ == "__main__":
    programa = Xml2Altimetria("etapaEsquema.xml")
    programa.ejecutar("altimetria.svg")
    print("Archivo altimetria.svg generado correctamente.")