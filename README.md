# Copanbyte AquaSense

Aplicación móvil para visualizar el nivel de agua de un tanque y consultar lecturas, alertas e historial. El objetivo del proyecto es facilitar el monitoreo del agua; la conexión con sensores y un backend aún está pendiente.

## Estado del proyecto

El repositorio contiene actualmente una aplicación móvil Expo con interfaz de demostración. Las pantallas y los datos de muestra no deben interpretarse como lecturas provenientes de un sensor real.

### Implementado

- Aplicación móvil con Expo Router y navegación por pestañas: inicio, historial, alertas y configuración.
- Componentes de interfaz reutilizables para páginas y visualización del nivel.
- Datos de demostración tipados para lecturas, alertas e historial.
- Tema centralizado y TypeScript en modo estricto.

### Pendiente

- Sustituir los datos de demostración por lecturas reales.
- Definir y documentar el backend, persistencia, autenticación y API si aplican.
- Confirmar qué funcionalidades de configuración y alertas están operativas más allá de la interfaz.
- Documentar pruebas y proceso de despliegue, cuando se definan.

### Integraciones futuras

- **FastAPI:** backend previsto; todavía no hay código Python ni instrucciones de ejecución en este repositorio.
- **Wokwi:** integración o simulación prevista; no hay configuración ni proyecto Wokwi documentado todavía.

## Arquitectura y versiones actuales

- **Móvil:** React Native con Expo y Expo Router.
- **Expo SDK:** `~58.1.0`.
- **React:** `19.3.0`.
- **React Native:** `0.88.1`.
- **Expo Router:** `~58.0.33` declarado en `package.json`.
- **TypeScript:** `~6.0.3`, con `strict: true` en `mobile/tsconfig.json`.
- **Web:** `react-native-web` (`^0.21.4`) y scripts Expo para web.
- **Backend:** FastAPI es una integración futura, no incluida actualmente.

Las versiones anteriores se tomaron de `mobile/package.json`; la configuración de la app está en `mobile/app.json`. Para compatibilidad, consulta siempre esos archivos como fuente actual.

## Requisitos previos en Windows 10/11

1. **Git para Windows** — clonar el repositorio y trabajar con ramas: [git-scm.com/download/win](https://git-scm.com/download/win).
2. **Node.js LTS con npm** — ejecutar las herramientas JavaScript y Expo: [nodejs.org](https://nodejs.org/). npm viene incluido con Node.js. Usa una versión LTS compatible con las dependencias instaladas; la versión mínima exacta no está especificada en el repositorio.
3. **Visual Studio Code** — editor recomendado: [code.visualstudio.com](https://code.visualstudio.com/).
4. **Expo Go** en un teléfono Android o iPhone — abrir la aplicación de desarrollo escaneando el QR de Expo: [expo.dev/go](https://expo.dev/go). La compatibilidad depende del SDK instalado; si Expo Go del dispositivo no es compatible, consulta las opciones de desarrollo de Expo.
5. **Python** — necesario cuando se incorpore el backend FastAPI. La versión requerida está pendiente porque el backend aún no está definido.
6. **Android Studio (opcional)** — para configurar un emulador Android local: [developer.android.com/studio](https://developer.android.com/studio). No es necesario si pruebas en un teléfono con Expo Go.

Verifica la instalación desde PowerShell:

```powershell
git --version
node --version
npm --version
```

## Clonar el repositorio

La URL remota todavía no está documentada en el repositorio. Sustituye `URL_DEL_REPOSITORIO` por la URL HTTPS o SSH confirmada por el equipo:

```powershell
git clone URL_DEL_REPOSITORIO
cd AquaSense
```

Si el directorio clonado tiene otro nombre, entra en el directorio que creó `git clone`.

## Ejecutar la aplicación móvil

Desde la raíz del repositorio:

```powershell
cd mobile
npm install
npx expo start
```

`npm install` instala las dependencias declaradas en `mobile/package.json`. `npx expo start` inicia Metro y muestra un código QR. Con el teléfono y la computadora conectados a la misma red local, abre Expo Go y escanea el QR para cargar la app.

También están declarados estos scripts: `npm run android`, `npm run ios`, `npm run web` y `npm run lint`. iOS requiere el entorno de desarrollo correspondiente; Android puede usar un emulador configurado en Android Studio. El script `lint` ejecuta Expo Lint.

### Conexión con Expo Go

- Confirma que el teléfono y la computadora estén en la misma red Wi-Fi y que la red permita comunicación entre dispositivos.
- Si la red corporativa, una VPN o el firewall impiden la conexión local, prueba la opción **Tunnel** en la interfaz/CLI de Expo; puede ser más lenta.
- Si el QR no abre Expo Go, verifica que Expo Go esté instalado y actualizado y que sea compatible con el SDK del proyecto.
- Detén y vuelve a iniciar el servidor si cambias de red. Para limpiar la caché de Metro puedes ejecutar `npx expo start --clear`.

## Estructura móvil actual

```text
mobile/
├── assets/
│   ├── aquasense-isotipo.svg
│   ├── aquasense-logo.svg
│   └── icon.png
├── app.json
├── package.json
├── tsconfig.json
└── src/
    ├── app/
    │   ├── _layout.tsx
    │   └── (tabs)/
    │       ├── _layout.tsx
    │       ├── index.tsx
    │       ├── history.tsx
    │       ├── alerts.tsx
    │       └── settings.tsx
    ├── components/
    │   ├── Page.tsx
    │   └── LevelMeter.tsx
    ├── data/
    │   └── demo.ts
    └── theme.ts
```

- `src/app/`: rutas y layouts de Expo Router. El grupo `(tabs)` reúne las pantallas de pestañas: inicio, historial, alertas y configuración.
- `src/components/`: componentes compartidos de interfaz, actualmente `Page` y `LevelMeter`.
- `src/data/demo.ts`: tipos y datos locales de demostración para lecturas, alertas e historial.
- `src/theme.ts`: valores compartidos del tema visual.
- `assets/`: recursos gráficos; incluye los logos SVG y el icono PNG usado por Expo.

## Flujo de trabajo con Git y GitHub

1. Actualiza la rama principal antes de empezar:

   ```powershell
   git switch main
   git pull
   ```

   Si el equipo usa otro nombre para la rama principal, utiliza ese nombre.

2. Crea una rama por funcionalidad o corrección, por ejemplo:

   ```powershell
   git switch -c feature/nombre-descriptivo
   ```

3. Revisa los cambios y crea commits pequeños con mensajes claros:

   ```powershell
   git status
   git add mobile/src
   git commit -m "feat: agregar resumen de nivel"
   ```

   Ajusta las rutas de `git add` para incluir únicamente los archivos del cambio.

4. Publica la rama:

   ```powershell
   git push -u origin feature/nombre-descriptivo
   ```

5. Abre un Pull Request en GitHub hacia la rama principal, describe el cambio y documenta los pasos de verificación. Atiende la revisión antes de integrar.

Para incorporar cambios recientes de la rama principal a tu rama:

```powershell
git fetch origin
git merge origin/main
```

Resuelve conflictos en los archivos afectados, revisa el resultado con `git status` y confirma la resolución en un commit.

## Convenciones de desarrollo

- Mantén TypeScript estricto y define tipos para los datos y las props.
- Construye componentes reutilizables y mantén cada módulo enfocado en una responsabilidad.
- Respeta las rutas y convenciones de Expo Router que ya usa `mobile/src/app`.
- Al agregar dependencias nativas o compatibles con Expo, prefiere `npx expo install nombre-paquete` para seleccionar una versión compatible con el SDK instalado.
- Consulta `mobile/package.json` y `mobile/app.json` antes de actualizar Expo o React Native.
- Evita modificar archivos generados o de infraestructura de Expo si el cambio no lo requiere.
- Documenta cambios de configuración, nuevos requisitos y pasos de ejecución en este README.

## Solución de problemas

### PowerShell no permite ejecutar `npm`

Si PowerShell muestra un error de política de ejecución al ejecutar `npm`, prueba el ejecutable por lotes incluido con Node:

```powershell
npm.cmd install
npx.cmd expo start
```

También puedes usar el Símbolo del sistema. No cambies la política de ejecución global sin seguir las reglas de seguridad de tu equipo.

### Dependencias o instalación

- Comprueba `node --version` y `npm --version`, y confirma que estás en `mobile` (`Get-Location`).
- Si la instalación falla, lee el primer error mostrado y verifica la conexión y el acceso al registro npm.
- Si Metro conserva estado antiguo, desde `mobile` ejecuta `npx expo start --clear`.
- No borres ni regeneres archivos de bloqueo a ciegas; consulta al equipo si una instalación produce cambios inesperados.

### Conflictos Git

- Ejecuta `git status` para identificar archivos en conflicto.
- Abre cada archivo marcado, conserva la versión correcta y elimina los marcadores `<<<<<<<`, `=======` y `>>>>>>>`.
- Marca los archivos resueltos con `git add ruta\del\archivo` y completa la operación indicada por Git (merge o rebase).
- Si no estás seguro de qué versión conservar, coordina con quien hizo el cambio antes de confirmar.

## Contribuir

Usa una rama por cambio, commits descriptivos y Pull Requests revisables. Actualiza este documento cuando cambien los requisitos, comandos, estructura o integraciones. Antes de publicar, sincroniza tu rama con la principal y confirma que los cambios reflejen la estructura y configuración reales del repositorio.
