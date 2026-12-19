# GitFree · 0.1.0

Servidor Git privado para equipos pequeños. Usa [Forgejo 15 LTS](https://forgejo.org/docs/v15.0/admin/installation/docker/) con SQLite y un volumen Docker. Incluye interfaz web, organizaciones, permisos, incidencias, revisión de cambios, wikis, versiones y Git LFS. Los proyectos se guardan en tu servidor. Este repositorio público contiene la configuración de despliegue.

## Primer arranque en Ubuntu

Necesitas Git, Bash, Docker Engine y el complemento Docker Compose v2 con soporte para `up --wait`. Ejecuta desde una cuenta con acceso a Docker.

```bash
git clone https://github.com/SrM0M0/GitFree.git
cd GitFree
bash gitfree admin SrM0M0 correo@example.com
```

Sustituye el correo antes de ejecutar el comando. Arranca el servicio, espera a que responda y crea el administrador. Guarda la contraseña temporal que aparece en la consola. Entra en http://127.0.0.1:3080/ desde el servidor, cámbiala y activa el segundo factor. Para entrar desde otro PC por túnel usa `ssh -L 3080:127.0.0.1:3080 usuario@servidor` y abre la misma URL.

El registro está cerrado. Crea cuentas desde la administración. Los repositorios son privados por defecto. Los ejecutores de Actions en la instancia están desactivados.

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
