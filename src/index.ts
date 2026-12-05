// index.ts — punto de entrada del servidor

import { app } from './app.js';

const puerto = process.env['PORT'] !== undefined ? parseInt(process.env['PORT'], 10) : 3000;

app.listen(puerto, () => {
  console.log(`Feria Andina API escuchando en puerto ${puerto}`);
});
