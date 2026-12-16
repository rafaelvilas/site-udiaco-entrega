// Só na página "não encontrada". O site antigo abria /Contato/ e /CONTATO/ do mesmo jeito que /contato/; no site novo os endereços são em
// minúsculas. Se o endereço pedido tem letra maiúscula, tenta o mesmo em minúsculas, uma vez só: ele já não terá maiúscula na volta.
// As letras de um acento em código (%C3%A9) e o que vem depois de ? e de # ficam como estão.
(() => {
'use strict';
const { origin, pathname, search, hash } = location;
const minusculo = pathname.replace(/%[0-9a-f]{2}|[^%]/gi, (p) => (p.length === 3 ? p : p.toLowerCase()));
if (minusculo !== pathname) location.replace(origin + minusculo + search + hash);
})();
