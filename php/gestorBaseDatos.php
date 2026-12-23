<?php
/*
 * Clase GestorBaseDatos - Capa de Modelo y Persistencia (LaVuelta2026)
 * 
 * Gestiona la conexión con el servidor MySQL, la creación y mantenimiento de la
 * base de datos en Tercera Forma Normal (3FN), la importación de datos desde
 * ficheros heterogéneos (SQL, CSV, JSON y XML), la extracción web mediante scraping
 * y las consultas SQL necesarias para generar las clasificaciones oficiales de LaVuelta 2026.
 *
 * v1 - Jaime Solís Martínez 
 * v2 - B. Cristina Pelayo García-Bustelo
 */

declare(strict_types=1);
require_once 'scraper.php';

class GestorBaseDatos
{
    /* URL base que contiene las clasificaciones para usar en el scraper */
    private string $urlBaseEtapa = "https://www.lavuelta.es/es/clasificaciones/etapa-";

    /* Atributos de conexión a la base de datos */
    private string $server;
    private string $username;
    private string $password;
    private string $database;

    public function __construct()
    {
        $this->server = "localhost";
        $this->username = "DBUSERSEW";
        $this->password = "DBPSWDSEW";
        $this->database = "lavuelta2026";
    }

    /* Establece una conexión con el servidor de bases de datos MySQL */
    private function conectarServidor(): mysqli
    {
        try {
            return new mysqli($this->server, $this->username, $this->password);
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con el servidor de base de datos: " . $e->getMessage());
        }
    }

    /* Establece una conexión con la base de datos */
    private function conectarBaseDatos(): mysqli
    {
        try {
            $conexion = new mysqli($this->server, $this->username, $this->password, $this->database);
            $conexion->set_charset("utf8mb4"); /* Codificación de caracteres para nombres con tildes */
            return $conexion;
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con la base de datos '{$this->database}': " . $e->getMessage());
        }
    }

    /* Lee y valida el contenido de un archivo .sql ubicado en la carpeta scripts-SQL */
    private function leerScriptSQL(string $nombreScript): string
    {
        $ruta = __DIR__ . "/scripts-SQL/" . $nombreScript;

        if (!file_exists($ruta)) {
            throw new Exception("No se encuentra el archivo '$ruta'.");
        }

        $contenido = file_get_contents($ruta);
        if ($contenido === false) {
            throw new Exception("No se pudo leer el contenido de '$ruta'.");
        }

        return $contenido;
    }

    /* Crea la base de datos y todas sus tablas ejecutando el script SQL inicial */
    public function crearBaseDatos(): string
    {
        $conexion = null;
        try {
            $script = $this->leerScriptSQL("crearBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();

            if (!$conexion->multi_query($script)) {
                throw new Exception("Error al crear la base de datos: " . $conexion->error);
            }

            while ($conexion->more_results() && $conexion->next_result()) {
                // Consumir todos los resultados del script SQL
            }

            return "Base de datos 'lavuelta2026' creada correctamente.";
        } catch (Throwable $e) {
            return "Error al crear la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Elimina por completo la base de datos ejecutando el script SQL de borrado */
    public function borrarBaseDatos(): string
    {
        $conexion = null;
        try {
            $script = $this->leerScriptSQL("borrarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();

            if (!$conexion->multi_query($script)) {
                throw new Exception("Error al borrar la base de datos: " . $conexion->error);
            }

            while ($conexion->more_results() && $conexion->next_result()) {
                // Consumir todos los resultados del script SQL
            }

            return "Base de datos 'lavuelta2026' borrada correctamente.";
        } catch (Throwable $e) {
            return "Error al borrar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Vacía el contenido de todas las tablas ejecutando el script SQL de reinicialización */
    public function inicializarBaseDatos(): string
    {
        $conexion = null;
        try {
            $script = $this->leerScriptSQL("reinicializarBD-Lavuelta2026.sql");
            $conexion = $this->conectarBaseDatos();

            if (!$conexion->multi_query($script)) {
                throw new Exception("Error al reinicializar la base de datos: " . $conexion->error);
            }

            while ($conexion->more_results() && $conexion->next_result()) {
                // Consumir todos los resultados del script SQL
            }

            // Reactivar las claves foráneas antes de finalizar el método
            $conexion->query("SET FOREIGN_KEY_CHECKS = 1");

            return "Base de datos 'lavuelta2026' reinicializada correctamente.";
        } catch (Throwable $e) {
            return "Error al reinicializar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }



    /* Carga la información de las 21 etapas de la carrera desde el archivo en formato CSV (etapas.csv) */
    public function cargarCSV(): string
    {
        $conexion = null;
        $stmt = null;
        $fichero = null;

        try {
            $rutaCSV = "etapas.csv";
            if (!file_exists($rutaCSV)) {
                throw new Exception("No se encuentra el archivo '$rutaCSV'.");
            }

            $sql = $this->leerScriptSQL("insertarEtapa.sql");
            $conexion = $this->conectarBaseDatos();
            $stmt = $conexion->prepare($sql);
            if (!$stmt) {
                throw new Exception("Error al preparar insertarEtapa.sql: " . $conexion->error);
            }

            $fichero = fopen($rutaCSV, "r");
            if ($fichero === false) {
                throw new Exception("No se pudo abrir '$rutaCSV'.");
            }

            // Saltar la cabecera: num;fecha;salida;llegada;distancia;tipo
            fgetcsv($fichero, 0, ";");

            $insertadas = 0;
            while (($fila = fgetcsv($fichero, 0, ";")) !== false) {
                if (count($fila) < 5) {
                    continue;
                }
                $etapa = (int) trim($fila[0]);
                $fecha = trim($fila[1]);
                $salida = trim($fila[2]);
                $llegada = trim($fila[3]);
                $kilometros = (float) str_replace([' km', ','], ['', '.'], trim($fila[4]));

                $stmt->bind_param("isssd", $etapa, $fecha, $salida, $llegada, $kilometros);
                $stmt->execute();
                $insertadas++;
            }

            return "Se han cargado $insertadas etapas correctamente desde etapas.csv.";
        } catch (Throwable $e) {
            return "Error al cargar etapas.csv: " . $e->getMessage();
        } finally {
            if (is_resource($fichero)) {
                fclose($fichero);
            }
            if ($stmt instanceof mysqli_stmt) {
                $stmt->close();
            }
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Carga los abandonos de la carrera desde el archivo en formato XML (abandonos.xml) */
    public function cargarXML(): string
    {
        $conexion = null;
        $stmt = null;

        try {
            $rutaXML = "abandonos.xml";
            if (!file_exists($rutaXML)) {
                throw new Exception("No se encuentra el archivo '$rutaXML'.");
            }

            $contenidoXML = file_get_contents($rutaXML);
            if ($contenidoXML === false) {
                throw new Exception("No se pudo leer '$rutaXML'.");
            }

            $xml = new SimpleXMLElement($contenidoXML);
            $sql = $this->leerScriptSQL("insertarAbandono.sql");
            $conexion = $this->conectarBaseDatos();
            $stmt = $conexion->prepare($sql);
            if (!$stmt) {
                throw new Exception("Error al preparar insertarAbandono.sql: " . $conexion->error);
            }

            $insertados = 0;
            foreach ($xml->etapa as $etapaNodo) {
                $numEtapa = (int) $etapaNodo['numero'];
                foreach ($etapaNodo->abandono as $abandonoNodo) {
                    $dorsal = (int) $abandonoNodo['dorsal'];
                    $motivo = trim((string) $abandonoNodo);

                    $stmt->bind_param("iis", $dorsal, $numEtapa, $motivo);
                    $stmt->execute();
                    $insertados++;
                }
            }

            return "Se han cargado $insertados abandonos correctamente desde abandonos.xml.";
        } catch (Throwable $e) {
            return "Error al cargar abandonos.xml: " . $e->getMessage();
        } finally {
            if ($stmt instanceof mysqli_stmt) {
                $stmt->close();
            }
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Carga los equipos y sus corredores desde el archivo en formato JSON (../js/lavuelta.json) */
    public function cargarJSON(): string
    {
        $conexion = null;
        $stmtEquipo = null;
        $stmtCorredor = null;

        try {
            $rutaJSON = "../js/recursos/lavuelta.json";
            if (!file_exists($rutaJSON)) {
                throw new Exception("No se encuentra el archivo '$rutaJSON'.");
            }

            $contenidoJSON = file_get_contents($rutaJSON);
            if ($contenidoJSON === false) {
                throw new Exception("No se pudo leer '$rutaJSON'.");
            }

            $datos = json_decode($contenidoJSON, true);
            if (!is_array($datos) || !isset($datos['equipos'])) {
                throw new Exception("Formato JSON no válido en '$rutaJSON'.");
            }

            $sqlEquipo = $this->leerScriptSQL("insertarEquipo.sql");
            $sqlCorredor = $this->leerScriptSQL("insertarCorredor.sql");

            $conexion = $this->conectarBaseDatos();
            $stmtEquipo = $conexion->prepare($sqlEquipo);
            $stmtCorredor = $conexion->prepare($sqlCorredor);

            if (!$stmtEquipo || !$stmtCorredor) {
                throw new Exception("Error al preparar las sentencias de equipos/corredores: " . $conexion->error);
            }

            $equiposInsertados = 0;
            $corredoresInsertados = 0;

            foreach ($datos['equipos'] as $indice => $equipo) {
                $idEquipo = $indice + 1;
                $codigoUci = trim((string) $equipo['codigo_uci']);
                $nombreEquipo = trim((string) $equipo['nombre']);

                $stmtEquipo->bind_param("iss", $idEquipo, $codigoUci, $nombreEquipo);
                $stmtEquipo->execute();
                $equiposInsertados++;

                if (isset($equipo['corredores']) && is_array($equipo['corredores'])) {
                    foreach ($equipo['corredores'] as $corredor) {
                        $dorsal = (int) $corredor['dorsal'];
                        $nombreCompleto = trim($corredor['nombre'] . " " . $corredor['apellidos']);
                        $nacionalidad = trim((string) $corredor['nacionalidad_codigo']);

                        $stmtCorredor->bind_param("issi", $dorsal, $nombreCompleto, $nacionalidad, $idEquipo);
                        $stmtCorredor->execute();
                        $corredoresInsertados++;
                    }
                }
            }

            return "Se han cargado $equiposInsertados equipos y $corredoresInsertados corredores desde lavuelta.json.";
        } catch (Throwable $e) {
            return "Error al cargar lavuelta.json: " . $e->getMessage();
        } finally {
            if ($stmtCorredor instanceof mysqli_stmt) {
                $stmtCorredor->close();
            }
            if ($stmtEquipo instanceof mysqli_stmt) {
                $stmtEquipo->close();
            }
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Llama al scraper para obtener los corredores clasificados en una etapa concreta (o lee etapa21.csv) */
    private function descargarDatosEtapa(int $numEtapa): array
    {
        if ($numEtapa === 21) {
            $fichero = null;
            $corredores = [];
            try {
                $rutaCSV = "etapa21.csv";
                if (!file_exists($rutaCSV)) {
                    throw new Exception("No se encuentra el archivo '$rutaCSV'.");
                }

                $fichero = fopen($rutaCSV, "r");
                if ($fichero === false) {
                    throw new Exception("No se pudo abrir '$rutaCSV'.");
                }

                // Saltar cabecera: Puesto;Corredor;Dorsal;Equipo;Tiempo;Diferencia;Bonificacion;Penalizacion
                fgetcsv($fichero, 0, ";");

                while (($fila = fgetcsv($fichero, 0, ";")) !== false) {
                    if (count($fila) < 8) {
                        continue;
                    }
                    $corredores[] = new Corredor(
                        trim($fila[0]),
                        trim($fila[1]),
                        trim($fila[2]),
                        trim($fila[3]),
                        trim($fila[4]),
                        trim($fila[5]),
                        trim($fila[6]),
                        trim($fila[7])
                    );
                }

                return $corredores;
            } finally {
                if (is_resource($fichero)) {
                    fclose($fichero);
                }
            }
        }

        $scraper = new ScraperVuelta($this->urlBaseEtapa . $numEtapa);
        return $scraper->procesar();
    }

    /* Vacía las clasificaciones previas y carga desde la etapa 1 hasta la etapa indicada */
    public function obtenerClasificacionEtapas(int $etapa): string
    {
        set_time_limit(300);
        $conexion = null;
        $stmt = null;

        try {
            if ($etapa < 1 || $etapa > 21) {
                throw new Exception("El número de etapa debe estar entre 1 y 21.");
            }

            $sqlVaciar = $this->leerScriptSQL("vaciarClasificacionEtapa.sql");
            $sqlInsertar = $this->leerScriptSQL("insertarClasificacionEtapa.sql");

            $conexion = $this->conectarBaseDatos();
            $conexion->query($sqlVaciar);

            $stmt = $conexion->prepare($sqlInsertar);
            if (!$stmt) {
                throw new Exception("Error al preparar insertarClasificacionEtapa.sql: " . $conexion->error);
            }

            $totalRegistros = 0;

            for ($i = 1; $i <= $etapa; $i++) {
                $corredoresEtapa = $this->descargarDatosEtapa($i);

                foreach ($corredoresEtapa as $c) {
                    $dorsal = (int) $c->dorsal;
                    $posicion = (int) $c->puesto;

                    // Ignorar registros ficticios "Sin datos" (dorsal 0)
                    if ($dorsal <= 0 || $posicion <= 0) {
                        continue;
                    }

                    $tiempoSeg = $this->tiempoEnSegundos($c->tiempo);
                    $bonifSeg = $this->tiempoEnSegundos($c->bonificacion);
                    $penalSeg = $this->tiempoEnSegundos($c->penalizacion);

                    $stmt->bind_param("iiiiii", $i, $dorsal, $posicion, $tiempoSeg, $bonifSeg, $penalSeg);
                    $stmt->execute();
                    $totalRegistros++;
                }
            }

            return "Clasificaciones cargadas correctamente hasta la etapa $etapa ($totalRegistros registros).";
        } catch (Throwable $e) {
            return "Error al obtener clasificaciones de las etapas: " . $e->getMessage();
        } finally {
            if ($stmt instanceof mysqli_stmt) {
                $stmt->close();
            }
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Abre una única conexión, detecta cuál es la última etapa y devuelve todos los datos de las clasificaciones */
    public function obtenerDatosClasificaciones(): array
    {
        $conexion = null;
        try {
            $conexion = $this->conectarBaseDatos();

            $sqlUltima = $this->leerScriptSQL("consultarUltimaEtapa.sql");
            $resultado = $conexion->query($sqlUltima);
            if (!$resultado) {
                throw new Exception("Error al consultar la última etapa: " . $conexion->error);
            }

            $fila = $resultado->fetch_assoc();
            $etapaActual = isset($fila['ultima']) ? (int) $fila['ultima'] : 0;

            if ($etapaActual <= 0) {
                return [
                    'etapaActual' => 0,
                    'infoEtapa'   => '',
                    'etapa'       => [],
                    'general'     => [],
                    'equipos'     => []
                ];
            }

            return [
                'etapaActual' => $etapaActual,
                'infoEtapa'   => $this->obtenerInfoEtapa($conexion, $etapaActual),
                'etapa'       => $this->obtenerClasificacionEtapaIndividual($conexion, $etapaActual),
                'general'     => $this->obtenerClasificacionGeneral($conexion, $etapaActual),
                'equipos'     => $this->obtenerClasificacionEquipos($conexion, $etapaActual)
            ];
        } finally {
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Devuelve el texto ("Salida > Llegada - dd/mm/aaaa") de una etapa concreta */
    private function obtenerInfoEtapa(mysqli $conexion, int $etapa): string
    {
        $sql = $this->leerScriptSQL("consultarInfoEtapa.sql");
        $stmt = $conexion->prepare($sql);
        if (!$stmt) {
            throw new Exception("Error al preparar consultarInfoEtapa.sql: " . $conexion->error);
        }

        try {
            $stmt->bind_param("i", $etapa);
            $stmt->execute();
            $resultado = $stmt->get_result();
            $fila = $resultado->fetch_assoc();

            if (!$fila) {
                return "";
            }

            $fechaFormateada = date("d/m/Y", strtotime($fila['fecha']));
            return "{$fila['salida']} > {$fila['llegada']} - {$fechaFormateada}";
        } finally {
            $stmt->close();
        }
    }

    /* Clasificación individual de una etapa concreta */
    private function obtenerClasificacionEtapaIndividual(mysqli $conexion, int $etapa): array
    {
        $sql = $this->leerScriptSQL("consultarClasificacionEtapa.sql");
        $stmt = $conexion->prepare($sql);
        if (!$stmt) {
            throw new Exception("Error al preparar consultarClasificacionEtapa.sql: " . $conexion->error);
        }

        try {
            $stmt->bind_param("i", $etapa);
            $stmt->execute();
            $resultado = $stmt->get_result();

            $lista = [];
            while ($fila = $resultado->fetch_assoc()) {
                $lista[] = [
                    'posicion'     => (int) $fila['posicion'],
                    'dorsal'       => (int) $fila['dorsal'],
                    'ciclista'     => $fila['ciclista'],
                    'nacionalidad' => $fila['nacionalidad'],
                    'equipo'       => $fila['equipo'],
                    'tiempo'       => $fila['tiempo']
                ];
            }

            return $lista;
        } finally {
            $stmt->close();
        }
    }

    /* Clasificación general individual acumulada hasta $hastaEtapa */
    private function obtenerClasificacionGeneral(mysqli $conexion, int $hastaEtapa): array
    {
        $sql = $this->leerScriptSQL("consultarClasificacionGeneral.sql");
        $stmt = $conexion->prepare($sql);
        if (!$stmt) {
            throw new Exception("Error al preparar consultarClasificacionGeneral.sql: " . $conexion->error);
        }

        try {
            $stmt->bind_param("ii", $hastaEtapa, $hastaEtapa);
            $stmt->execute();
            $resultado = $stmt->get_result();

            $lista = [];
            $posicion = 1;
            while ($fila = $resultado->fetch_assoc()) {
                $lista[] = [
                    'posicion'     => $posicion++,
                    'dorsal'       => (int) $fila['dorsal'],
                    'ciclista'     => $fila['ciclista'],
                    'nacionalidad' => $fila['nacionalidad'],
                    'equipo'       => $fila['equipo'],
                    'tiempo'       => $fila['tiempo_total']
                ];
            }

            return $lista;
        } finally {
            $stmt->close();
        }
    }

    /* Clasificación general por equipos hasta $hastaEtapa (suma de los 3 mejores tiempos por etapa) */
    private function obtenerClasificacionEquipos(mysqli $conexion, int $hastaEtapa): array
    {
        $sql = $this->leerScriptSQL("consultarClasificacionEquipos.sql");
        $stmt = $conexion->prepare($sql);
        if (!$stmt) {
            throw new Exception("Error al preparar consultarClasificacionEquipos.sql: " . $conexion->error);
        }

        try {
            $stmt->bind_param("i", $hastaEtapa);
            $stmt->execute();
            $resultado = $stmt->get_result();

            // Agrupar tiempos por [etapa][id_equipo] (vienen ordenados por tiempo_segundos ASC)
            $tiemposPorEtapaYEquipo = [];
            $infoEquipos = [];

            while ($fila = $resultado->fetch_assoc()) {
                $etapa = (int) $fila['etapa'];
                $idEquipo = (int) $fila['id_equipo'];

                if (!isset($infoEquipos[$idEquipo])) {
                    $infoEquipos[$idEquipo] = [
                        'codigo_uci'     => $fila['codigo_uci'],
                        'equipo'         => $fila['equipo'],
                        'total_segundos' => 0
                    ];
                }

                if (!isset($tiemposPorEtapaYEquipo[$etapa][$idEquipo])) {
                    $tiemposPorEtapaYEquipo[$etapa][$idEquipo] = [];
                }

                // Solo se consideran los 3 mejores tiempos del equipo en cada etapa
                if (count($tiemposPorEtapaYEquipo[$etapa][$idEquipo]) < 3) {
                    $tiemposPorEtapaYEquipo[$etapa][$idEquipo][] = (int) $fila['tiempo_segundos'];
                }
            }

            // Sumar los 3 mejores tiempos de cada etapa para cada equipo
            foreach ($tiemposPorEtapaYEquipo as $equiposEnEtapa) {
                foreach ($equiposEnEtapa as $idEquipo => $mejoresTiempos) {
                    $infoEquipos[$idEquipo]['total_segundos'] += array_sum($mejoresTiempos);
                }
            }

            // Ordenar equipos de menor a mayor tiempo acumulado
            usort($infoEquipos, function (array $a, array $b): int {
                return $a['total_segundos'] <=> $b['total_segundos'];
            });

            $lista = [];
            $posicion = 1;
            foreach ($infoEquipos as $eq) {
                $seg = $eq['total_segundos'];
                $horas = intdiv($seg, 3600);
                $minutos = intdiv($seg % 3600, 60);
                $segundos = $seg % 60;

                $lista[] = [
                    'posicion'   => $posicion++,
                    'codigo_uci' => $eq['codigo_uci'],
                    'equipo'     => $eq['equipo'],
                    'tiempo'     => sprintf("%02d:%02d:%02d", $horas, $minutos, $segundos)
                ];
            }

            return $lista;
        } finally {
            $stmt->close();
        }
    }


    /* Convierte cadenas de tiempo ("04h 58' 01''", "B : 10''") a segundos enteros */
    private function tiempoEnSegundos(string $tiempo): int
    {
        $limpio = trim(str_replace(['B :', 'P :', '+', 'h', "''", "'"], ' ', $tiempo));

        if ($limpio === '' || $limpio === '-') {
            return 0;
        }

        $partes = array_map('intval', preg_split('/\s+/', $limpio));

        if (count($partes) === 3) {
            return ($partes[0] * 3600) + ($partes[1] * 60) + $partes[2];
        }
        if (count($partes) === 2) {
            return ($partes[0] * 60) + $partes[1];
        }

        return $partes[0] ?? 0;
    }
} // Fin de la clase GestorBaseDatos
