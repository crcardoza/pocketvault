# PocketVault

Upload, retrieve and remove small temporary files.

[Live demo](https://carlosrcardoza.uk/labs/pocketvault/) · [Portfolio](https://carlosrcardoza.uk/#labs) · English / Español

## Try it

Upload a test text file, download the copy, then remove it.

One temporary file per tab, maximum 256 KiB. A new upload replaces the previous file. No permanent cloud account or antivirus scanning. Use test files only.

The Java service keeps temporary data in memory for up to 30 minutes from the first write or until restart. Access is based on a random room token. Use fictional data only.

## En español

Sube, recupera y elimina archivos temporales pequeños. Sube un TXT falso y compara el original con la descarga. Elimínalo y actualiza. La lista debe permanecer vacía.

## Run locally

Requires JDK 21. Run from the repository root.

```sh
javac --release 21 -encoding UTF-8 Labs.java
java Labs 8090
```

Open [127.0.0.1:8090](http://127.0.0.1:8090/). The server binds to loopback. The UI uses native browser JavaScript, HTML and CSS.

## Browser test

Keep the server running. In a second terminal with Node.js 20+ run

```sh
npm install --no-save playwright-core@1.60.0
npx playwright-core install chromium
node test.cjs
```

The test exercises the primary workflow and checks English, Spanish, persistence of the language preference and mobile layout. Set `CHROME` to use an installed Chromium executable.
