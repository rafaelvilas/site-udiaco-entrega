// As datas do projeto se escrevem 2026-12-31 (ano, mês, dia), no cabeçalho dos textos e no package.json.

/** A data existe? 2026-02-30 tem o formato certo e não existe. */
export const dataValida = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d);

/** O dia de hoje no relógio deste computador, e não no de Londres: às 22h de domingo, aqui ainda é domingo. */
export const hoje = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

/** 2026-12-31 vira 31/12/2026. */
export const diaMesAno = (d) => d.split('-').reverse().join('/');

export const diasDesde = (d) => Math.round((Date.parse(hoje()) - Date.parse(d)) / 86400000);

/** O dia e a hora deste computador, para nome de cópia: 2026-12-31-0915. */
export const agora = () => { const d = new Date(), dois = (n) => String(n).padStart(2, '0'); return `${hoje()}-${dois(d.getHours())}${dois(d.getMinutes())}`; };
