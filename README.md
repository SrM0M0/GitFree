# GitFree · 0.6.0

Servidor Git privado autogestionado. Usa [Forgejo 15 LTS](https://forgejo.org/docs/v15.0/admin/installation/docker/) con SQLite y un volumen Docker. Incluye interfaz web, organizaciones, permisos, incidencias, revisión de cambios, wikis, versiones y Git LFS. Los proyectos se guardan en tu servidor. Este repositorio público contiene la configuración de despliegue.

## Primer arranque en Ubuntu

Necesitas Git, Bash, Docker Engine y el complemento Docker Compose v2 con soporte para `up --wait`. Ejecuta desde una cuenta con acceso a Docker.

```bash
git clone https://github.com/SrM0M0/GitFree.git
cd GitFree
bash gitfree admin SrM0M0 correo@example.com
```

Sustituye el correo antes de ejecutar el comando. Arranca el servicio, espera a que responda y crea el administrador. Guarda la contraseña temporal que aparece en la consola. Entra en http://127.0.0.1:3080/ desde el servidor, cámbiala y activa el segundo factor. Para entrar desde otro PC por túnel usa `ssh -L 3080:127.0.0.1:3080 usuario@servidor` y abre la misma URL.

El registro está cerrado. Crea cuentas desde la administración. Se fuerza la creación de repositorios privados. Revisa por separado los proyectos existentes, colaboradores, equipos, claves de despliegue y tokens. Los ejecutores de Actions en la instancia están desactivados.

## Acceso desde varios equipos por Tailscale

Copia `.env.example` a `.env` y asigna a GF_BIND y GF_HOST la misma IPv4 de Tailscale del servidor. Arranca Tailscale antes del contenedor. Aplica con `bash gitfree up`. Abre http://IP_TAILSCALE:3080 y limita en tu red privada quién puede llegar a los puertos 3080 y 2222. El servidor usa HTTP dentro del túnel. Evita publicar estos puertos en Internet.

Añade tu clave pública SSH al perfil y crea un repositorio vacío desde la web. Copia su URL SSH. Para conservar el origen de un proyecto existente, ejecuta desde su carpeta lo siguiente, adaptando la URL.

```bash
git remote add gitfree ssh://git@127.0.0.1:2222/SrM0M0/Iberus.git
git push -u gitfree HEAD
```

Para Unity, instala Git LFS en cada cliente. Antes de añadir binarios nuevos usa `git lfs install`, luego `git lfs track "*.fbx" "*.psd" "*.glb" "*.wav"` y guarda `.gitattributes` en Git. Esto afecta a futuras incorporaciones. Conserva los archivos .meta y excluye Library/, Temp/ y Logs/ de Unity.

## Operación y recuperación

- `bash gitfree up` inicia o actualiza la configuración. Para renovar la imagen ejecuta primero una copia y después `docker compose pull` y `bash gitfree up`.
- `bash gitfree status`, `bash gitfree logs` y `bash gitfree stop` permiten revisar y detener el servicio.
- `bash gitfree backup` arranca la instancia si estaba parada, la detiene durante el archivado y vuelve a arrancarla. Incluye SQLite, repositorios, LFS, configuración y claves del volumen. Copia el .tar.gz, su .sha256 y el .env por separado a almacenamiento privado cifrado. La copia contiene secretos.
- Para recuperar en otra máquina, clona la misma versión de GitFree, configura .env y coloca ambos archivos en backups/. Antes del primer arranque ejecuta `bash gitfree restore backups/NOMBRE.tar.gz`. Usa solo copias propias de confianza. Se verifica la suma y se rechaza un volumen con datos. Comprueba el acceso y clona un proyecto antes de retirar la instancia anterior.

No uses `docker compose down -v` en producción, elimina el volumen. Para ensayar en el mismo servidor usa otro COMPOSE_PROJECT_NAME y otros puertos. El script test.sh está destinado a un entorno desechable y crea y elimina su propio volumen de prueba.

## Panel GitFree

Selecciona **Panel GitFree** en la barra superior o abre [el panel local](http://127.0.0.1:3080/assets/gitfree/index.html). El servicio auxiliar `panel` instala los recursos estáticos y termina. Es normal que aparezca como Exited (0). Solo Forgejo queda en ejecución. No hay un segundo puerto web ni acceso al socket Docker.

- Pulsa `/` para buscar por propietario, nombre, descripción o lenguaje. Los indicadores y el CSV se limitan a los resultados filtrados, incluidas las páginas que no se ven en pantalla.
- El gráfico cuenta repositorios por lenguaje principal. El tamaño suma los valores que devuelve la API en KiB. No representa el espacio libre del servidor ni una medición de los objetos LFS.
- La estrella a la derecha guarda un favorito local por cuenta y navegador. El contador de estrellas junto al lenguaje refleja las estrellas de Forgejo.
- Pulsa el nombre para ver hasta 15 elementos por pestaña, copiar la dirección de clonación o descargar un ZIP. La flecha abre el proyecto en Forgejo.
- Las altas, importaciones, comparaciones y cambios de permisos se realizan en Forgejo con los permisos de la cuenta que tiene la sesión web.
- En Forgejo 15, el panel necesita un token de lectura aunque ya hayas iniciado sesión en la web. Ve a Ajustes → Aplicaciones. Crea un token con los permisos mínimos `read:user`, `read:repository` y `read:issue`. Utiliza la misma cuenta del navegador. El panel conserva el token solo en memoria. Pulsa el botón de desconexión junto al CSV o recarga para desconectarlo y revócalo desde Aplicaciones si ya no lo necesitas. No compartas el CSV si contiene datos privados.

### Actualizar una instalación 0.1.0

Desde el mismo directorio y con el mismo nombre de proyecto Compose, ejecuta:

```bash
bash gitfree backup
git pull --ff-only
bash gitfree up
```

El instalador gestiona `gitea/public/assets/gitfree/` y `gitea/templates/custom/extra_links.tmpl` en el volumen. Si añadiste enlaces manualmente, intégralos en extra_links.tmpl antes de arrancar. Para aplicar cambios de plantilla con Forgejo ya iniciado usa `docker compose restart forge`.

### Pruebas

GitHub Actions ejecuta las pruebas de interfaz en Chrome con datos simulados y guarda capturas de escritorio y móvil en GitFree-UI. Después crea un servidor temporal con un repositorio privado para probar Git, la vista de commits y la recuperación de una copia. Las pruebas usan Chrome, Python con Playwright, Node, Git y Docker Compose del runner de Linux.

## 0.4.0 · Ficha de proyecto

Pulsa el nombre y abre **Personalizar**. El panel calcula porcentajes con los bytes clasificados por Forgejo y busca manifiestos en la raíz. El análisis local funciona también para subproyectos si indicas su carpeta. Un repositorio recién creado puede tardar en mostrar estadísticas.

Puedes abrir una licencia existente o añadir un archivo LICENSE revisado por ti. La detección comprueba nombres convencionales de archivo. No determina los derechos de uso del contenido. Puedes cargar una plantilla disponible en tu servidor, rellenar los campos pendientes o pegar un texto propio. El administrador del proyecto puede cambiar el icono con un PNG o JPEG cuadrado. El panel lo convierte en un PNG de 256 px.

Cada escritura necesita confirmación y un token separado con permiso write:repository. Usa un token de la misma cuenta con el alcance más limitado disponible y revócalo al terminar. El formulario vacía la credencial después de usarla. Se aplican las protecciones de rama del servidor. Si una rama está protegida, crea el archivo en otra rama mediante el editor de Forgejo y abre una solicitud de cambios.

## Compilaciones en una máquina de trabajo

Usa una VM de compilación independiente con Python 3.11 o posterior. Clona el proyecto de confianza y GitFree en carpetas hermanas. Descarga los objetos LFS antes de compilar. Desde GitFree, para detectar sin ejecutar y después generar un paquete de prueba Android:

```bash
python build.py ../MiApp
python build.py ../MiApp --type android --trusted
```

El segundo comando ejecuta código de terceros con los permisos del usuario local. La copia temporal no es una barrera de seguridad. Usa un clon limpio, sin credenciales ni enlaces simbólicos. No ejecutes proyectos desconocidos ni montes los datos del servidor en la VM. El panel muestra los comandos y no ejecuta builds remotas. Las herramientas de compilación pueden necesitar red para resolver dependencias.

| Tipo | Requisito en el equipo de trabajo | Salida prevista |
|---|---|---|
| android | JDK, SDK Android y wrapper Gradle | APK debug mediante assembleDebug |
| unity | Editor activado de la versión del proyecto, módulo del destino y escenas configuradas. Define UNITY_EDITOR con la ruta al ejecutable | Player para Windows o Linux |
| godot | GODOT_EDITOR o godot, plantillas y preset Windows Desktop o Linux | Ejecutable y datos |
| node | npm, package-lock.json y script build | Contenido de dist, build u out |
| dotnet | SDK .NET y un proyecto .csproj | dotnet publish Release |
| go | Compilador Go, go.mod y paquete main | Ejecutable nativo |
| rust | Cargo y Cargo.lock | Binarios release |
| python | pip y pyproject.toml | Wheel sin dependencias |

```bash
python build.py ../MiJuego --type unity --target windows --trusted
python build.py ../MiJuego --type godot --target linux --trusted
```

El resultado se guarda en artifacts/ como ZIP con suma SHA-256. Usa --output para otro directorio fuera del proyecto. No se incluyen SDK, licencias, certificados de firma ni publicación automática. Comprueba el paquete en su plataforma antes de adjuntarlo a una versión de Forgejo.

### Avance, versión y multimedia

Abre el nombre del repositorio → **Ficha** → **Editar ficha y multimedia**. Se necesita permiso de escritura. Puedes fijar una fase, una versión informativa, un porcentaje entero entre 0 y 100 y una descripción de hasta 4000 caracteres. No se crean etiquetas ni publicaciones automáticamente. La descripción de GitFree se guarda por separado de la descripción corta de Forgejo.

Adjunta hasta ocho imágenes PNG, JPEG o WebP y vídeos MP4 o WebM en total. El límite de archivos nuevos es 12 MiB por guardado y puede ser menor si el servidor aplica restricciones. Usa clips cortos que admita tu navegador. Para contenido pesado conviene usar LFS o adjuntarlo a una versión del proyecto.

Un único commit guarda los archivos en `.gitfree/media/` y la ficha en `.gitfree.json` en la rama predeterminada. Se comprueba el identificador de la ficha previa para detectar ediciones simultáneas. Si otro colaborador se adelanta, actualiza el panel y revisa sus cambios. Retirar elementos de la galería quita sus referencias, los archivos permanecen en el repositorio y en el historial. No subas información sensible.

El listado carga solo las fichas visibles, en grupos de hasta tres peticiones simultáneas. Reutiliza los resultados durante la sesión. El botón de actualizar vuelve a consultar Forgejo. Los archivos multimedia se descargan al abrir la ficha y los vídeos no se reproducen automáticamente.

## 0.5.0 · Trabajo en paralelo con agentes

Abre el proyecto común → **Agentes**. El panel muestra los forks directos que permite consultar Forgejo, las ramas y las solicitudes abiertas para el destino elegido. Si abres un fork y el servidor devuelve su padre, el panel usa ese padre como destino. La pestaña no pone en marcha agentes de IA ni les concede acceso.

### Una cuenta por agente

1. Crea una cuenta independiente por agente. Concede lectura del proyecto privado y comprueba que la política del servidor permite crear el fork. En cada fork privado concede lectura al revisor desde Ajustes → Colaboradores. Cada agente entra con su propia sesión web y su token de lectura.
2. En **Crear fork** confirma la copia desde Forgejo. Usa una carpeta de trabajo y una clave SSH distintas para cada agente. Cada uno debe subir cambios a su propia copia.
3. En el repositorio de origen decide una rama común, por ejemplo `integracion/0.6`. Puedes crearla desde `main` en la pestaña **Agentes** si tienes escritura. Protege las ramas de destino desde los ajustes de Forgejo según los permisos de tu equipo.
4. Escoge destino, fork y rama del agente. **Comparar y proponer cambios** abre el diff de Forgejo. Revisa los archivos, crea la PR y valida las pruebas. Si ya hay una propuesta abierta para ese par de ramas, el panel enlaza la revisión.
5. Integra una propuesta cada vez. Actualiza la siguiente rama con los cambios aceptados y resuelve conflictos antes de continuar. Cuando la compilación conjunta pase las pruebas, abre una PR desde la rama de integración a `main`.

### Varios agentes con la misma cuenta

Crea ramas separadas desde el mismo punto de partida. El formulario requiere un token con write:repository para esa operación. Las ramas no aíslan permisos. Para evitar que los agentes escriban en los mismos archivos locales, desde un clon del proyecto puedes preparar carpetas independientes para ramas ya creadas:

```bash
git fetch origin
git worktree add --track -b agentes/mapa ../juego-mapa origin/agentes/mapa
git worktree add --track -b agentes/interfaz ../juego-interfaz origin/agentes/interfaz
```

Asigna una carpeta por agente. En Unity, reparte escenas, prefabs y archivos binarios para minimizar conflictos. Guarda cada asset junto a su archivo .meta. Reserva los cambios de versión y de .gitfree.json para quien integre el conjunto. Antes de compilar cambios de un fork, revisa sus scripts y dependencias en un entorno aislado.

## 0.6.0 · GitFree Guard

Agente local de revisión para CPU. Funciona sobre un clon que hayas preparado y mantengas actualizado. Analiza el árbol de trabajo, incluidos archivos sin commit, excepto directorios .git. Usa un clon limpio por rama y una salida privada diferente para cada proyecto. No se conecta a Forgejo ni descarga repositorios. No tiene permiso para fusionar, borrar o modificar código en el modo de vigilancia.

### Vigilancia en Docker

En Ubuntu instala ClamAV y el actualizador de firmas en el host. Comprueba que FreshClam ha terminado la primera descarga antes de confiar en el resultado.

```bash
sudo apt install clamav clamav-freshclam
sudo systemctl enable --now clamav-freshclam
clamscan --version
export GF_SOURCE="$(realpath ../MiProyecto)"
export GF_REPORTS="$HOME/gitfree-informes/MiProyecto"
export GF_UID="$(id -u)" GF_GID="$(id -g)"
mkdir -p -m 700 "$GF_REPORTS"
docker compose -p guard-miproyecto -f compose.guard.yaml up --build -d
```

Ejecuta Docker como usuario sin privilegios de root. Configura GF_SOURCE y GF_REPORTS como rutas absolutas independientes. Conserva estas variables para ejecutar comandos de Compose posteriores. El contenedor lee /var/lib/clamav del host. Usa GF_SIGNATURES si las bases residen en otro lugar. No monta el socket de Docker, no tiene red y mantiene el clon en solo lectura. El proceso termina cada pasada antes de esperar GF_INTERVAL segundos (1800 por defecto). Vuelve a calcular la huella de todos los archivos dos veces por pasada. Amplía el intervalo en proyectos grandes. El límite inicial es 4 CPU y 8 GiB. Puedes cambiar GF_GUARD_CPUS y GF_GUARD_RAM. En una VM de 32 GiB deja margen para Linux, la caché y el resto de procesos.

Abre index.html en la carpeta de informes o ve a GitFree → repositorio → Revisión y selecciona report.json. El visor lee el JSON localmente. El informe no está firmado ni vinculado automáticamente al repositorio seleccionado. Comprueba la fecha, la ruta de procedencia y la huella. Si el agente se detiene, el último informe permanece en disco.

### Revisión, referencia y compilación

Para el uso directo instala Python 3.11 o posterior, clamscan con soporte para --fail-if-cvd-older-than y las herramientas del proyecto. Usa una VM desechable de compilación con una copia de GitFree de confianza separada del código revisado. No montes secretos, volúmenes del servidor ni credenciales de administrador. No uses simultáneamente la salida del vigilante y la del compilador.

```bash
python3 -B guard.py ../MiProyecto --output ../revision
python3 -B guard.py ../MiProyecto --output ../revision --baseline HUELLA_REVISADA
python3 -B guard.py ../MiProyecto --output ../revision --log ../errores.log
python3 -B guard.py ../MiProyecto --output ../revision --build android --trusted --approve HUELLA_REVISADA
```

Sustituye HUELLA_REVISADA por la huella SHA-256 del árbol que hayas comprobado. No es el identificador de commit. La referencia guarda una lista de rutas. Si desaparecen al menos 10 archivos y el 20 % del conjunto, se bloquea el proceso. Para aceptar una reorganización grande, revisa el diff y tus copias y usa un nuevo directorio de informes. La referencia no sustituye un respaldo.

El agente comprueba otra vez la huella en una copia temporal antes de invocar build.py. Admite las ocho recetas de compilación. La opción --target selecciona windows o linux en Unity y Godot. Las compilaciones ejecutan código con los permisos del usuario, pueden acceder a la red y no están aisladas por el script. Revisa las dependencias y usa una VM separada. El modo Docker de vigilancia nunca compila. La ruta directa build.py sigue siendo independiente de estas comprobaciones.

Solo entrega el ZIP con su suma después de revisar el paquete. El log de compilación se guarda como build.log y puede contener información privada. Si se rechaza una salida, las compilaciones anteriores siguen presentes. Comprueba el campo package del informe actual. La protección no cubre dependencias descargadas durante el proceso ni otros archivos que genere un script fuera del directorio de salida.

### Qué puede detectar

- Conflictos Git, GUID de Unity duplicados, algunos secretos y operaciones destructivas. Verifica sintaxis Python y JSON estricto en archivos de hasta 2 MiB. No realiza análisis semántico completo de todos los lenguajes.
- Diagnóstico orientativo de errores frecuentes de C#, Android, dependencias, licencias, permisos, disco y memoria. No modifica automáticamente el código.
- ClamAV sobre el árbol y el ZIP. Una alerta, una ejecución incompleta, firmas de más de tres días o ficheros mayores de 256 MiB impiden la entrega. El límite de análisis por contenedor comprimido es 512 MiB. Esto puede bloquear juegos y assets grandes. Considéralos pendientes de una revisión específica. Un resultado sin alertas no garantiza ausencia de malware.
- El código de salida 2 indica bloqueo. Un aviso requiere revisión humana pero permite una compilación expresamente aprobada. Los informes detallan como máximo 400 hallazgos.

### Interpretación opcional con IA local

En la VM con Python puedes instalar llama-cpp-python para CPU y añadir `--model /ruta/modelo-chat.gguf` al comando de revisión. Proporciona un modelo de confianza fuera del proyecto. No se incluye ni se descarga un modelo. El asistente recibe hasta 15 hallazgos resumidos y genera recomendaciones cuando hay incidencias. No recibe el código completo, no tiene herramientas y no puede cambiar la decisión del agente. El contenedor básico no incluye este extra. Ajusta el tamaño del modelo a la memoria libre real. El informe conserva las sugerencias como texto sin ejecutarlas.
