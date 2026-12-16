// A prova do site num Apache de verdade. Roda no GitHub (.github/workflows/provar-apache.yml), numa máquina Linux que já traz o Apache e o PHP:
// sobe os dois, sem precisar de administrador e longe da internet, publica o site neles pelo mesmo caminho do servidor (SFTP) e faz as
// perguntas de lib/prova-no-ar.mjs e as que só cabem a ele. Nada sai para fora: o e-mail do currículo vira um arquivo.
// O Apache daqui é o menos generoso possível: só "AllowOverride FileInfo", com a lista de pastas à mostra e o index.php valendo antes do nosso.
import { execFileSync, spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir, userInfo } from 'node:os';
import { join } from 'node:path';
import { setTimeout as espera } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { RAIZ, SITE } from './lib/caminhos.mjs';
import { para, roda } from './lib/erros.mjs';
import { pede } from './lib/pedido.mjs';
import { DO_ENORME, provaDoCurriculo } from './lib/prova-do-curriculo.mjs';
import { provaAsPortas, provaNoAr } from './lib/prova-no-ar.mjs';
import { ligacao, publicaPorSftp } from './lib/sftp.mjs';

const HTTP = '127.0.0.1:8080', HTTPS = '127.0.0.1:8443', SSH = '2222', ENSAIO = 'https://ensaio.example';
const MODULOS = ['mpm_event', 'authz_core', 'mime', 'dir', 'autoindex', 'alias', 'rewrite', 'headers', 'setenvif', 'filter', 'deflate', 'ssl', 'proxy', 'proxy_fcgi'];
const { hostname } = new URL(SITE);

/** Uma cópia do projeto com o formulário do currículo ligado. Devolve as funções de montagem dela. */
async function comFormulario(pasta) {
  cpSync(RAIZ, pasta, { recursive: true, filter: (f) => !/[\\/](\.git|\.previa|pronto|node_modules)$/.test(f) });
  const arquivo = join(pasta, 'conteudo', 'contatos.json'), dados = JSON.parse(readFileSync(arquivo, 'utf8'));
  dados.curriculo = { envio: '/api/curriculo', email: 'rh@example.com' };
  writeFileSync(arquivo, JSON.stringify(dados));
  return montada(pasta);
}

/** Monta o projeto da pasta e devolve o que montaSite() disse. */
async function montada(pasta) {
  const [{ montaSite }, { comHospedagem }, { grava }] = await Promise.all(['site', 'hospedagem', 'escrever'].map((f) => import(pathToFileURL(join(pasta, 'ferramentas', 'lib', `${f}.mjs`)).href)));
  const site = montaSite();
  grava(join(pasta, 'pronto'), comHospedagem(site));
  return site;
}

/** Um e-mail que o PHP mandou: { cabecalho, texto, anexo }. */
function leEmail(arquivo) {
  const [cabeca, ...resto] = readFileSync(arquivo, 'latin1').split(/\r?\n\r?\n/), divisa = /boundary="([^"]+)"/.exec(cabeca)[1];
  const partes = resto.join('\n\n').split(`--${divisa}`).filter((p) => /base64/.test(p)).map((p) => Buffer.from(p.slice(p.indexOf('\n\n')), 'base64'));
  const cabecalho = cabeca.replace(/\?=\s+=\?UTF-8\?B\?/g, '\0').replace(/=\?UTF-8\?B\?([^?]+)\?=/g, (_, t) => t.split('\0').map((b) => Buffer.from(b, 'base64')).reduce((a, b) => Buffer.concat([a, b])).toString('utf8'));
  return { cabecalho, texto: partes[0].toString('utf8'), anexo: partes[1] };
}

await roda(async () => {
  const php = existsSync('/usr/sbin') ? readdirSync('/usr/sbin').find((f) => /^php-fpm[\d.]+$/.test(f)) : null;
  if (!php || !['/usr/sbin/apache2', '/usr/sbin/sshd'].every(existsSync)) para('esta prova precisa de um Linux com Apache, PHP (php-fpm) e servidor SSH. Ela roda no GitHub, na aba Actions, com o nome Provar o Apache.');
  const pasta = mkdtempSync(join(tmpdir(), 'apache-')), aqui = (...p) => join(pasta, ...p), casa = aqui('casa', 'site'), emails = aqui('emails');
  for (const p of [casa, emails, aqui('tmp')]) mkdirSync(p, { recursive: true });

  // ---------- os três servidores ----------
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', `/CN=${hostname}`, '-keyout', aqui('tls.key'), '-out', aqui('tls.crt')], { stdio: 'ignore' });
  for (const nome of ['servidor', 'usuario', 'outro']) execFileSync('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-f', aqui(nome)]);
  writeFileSync(aqui('sshd.conf'), `Port ${SSH}\nListenAddress 127.0.0.1\nHostKey ${aqui('servidor')}\nAuthorizedKeysFile ${aqui('usuario.pub')}\nStrictModes no\nUsePAM no\nPasswordAuthentication no\nPidFile none\nSubsystem sftp internal-sftp\n`);
  // o "correio": guarda cada e-mail num arquivo, na ordem em que chega
  writeFileSync(aqui('correio.sh'), `#!/bin/sh\ncat > "${emails}/$(date +%s%N).eml"\n`, { mode: 0o755 });
  writeFileSync(aqui('php.conf'), `[global]\nerror_log = ${aqui('php.log')}\n[site]\nlisten = ${aqui('php.sock')}\npm = static\npm.max_children = 2\ncatch_workers_output = yes\nphp_admin_value[sendmail_path] = ${aqui('correio.sh')}\nphp_admin_value[sys_temp_dir] = ${aqui('tmp')}\nphp_admin_value[upload_tmp_dir] = ${aqui('tmp')}\n`);
  const site = (porta, nome, tls) => `<VirtualHost ${porta}>\n  ServerName ${nome}\n  DocumentRoot "${casa}"\n${tls}</VirtualHost>\n`;
  writeFileSync(aqui('apache.conf'), `ServerRoot "${pasta}"
DefaultRuntimeDir "${pasta}"
PidFile apache.pid
Mutex file:${pasta} default
Listen ${HTTP}
Listen ${HTTPS}
${MODULOS.map((m) => `LoadModule ${m}_module /usr/lib/apache2/modules/mod_${m}.so`).join('\n')}
ServerName ${hostname}
TypesConfig /etc/mime.types
DirectoryIndex index.php index.html
ErrorLog apache.log
LogFormat "%h %U %>s" curto
CustomLog acessos.log curto
<Directory "${casa}">
  Options Indexes FollowSymLinks
  AllowOverride FileInfo
  Require all granted
</Directory>
<FilesMatch "\\.php$">
  SetHandler "proxy:unix:${aqui('php.sock')}|fcgi://localhost"
</FilesMatch>
SSLSessionCache none
${site(HTTP, `http://${hostname}:80`, '')}${site(HTTPS, `https://${hostname}:443`, `  SSLEngine on\n  SSLCertificateFile "${aqui('tls.crt')}"\n  SSLCertificateKeyFile "${aqui('tls.key')}"\n`)}`);
  const tela = { stdio: 'inherit' }, REGISTROS = ['apache.log', 'php.log'], registro = (f) => (existsSync(aqui(f)) ? readFileSync(aqui(f), 'utf8') : '');
  const abertos = [spawn('/usr/sbin/sshd', ['-D', '-e', '-f', aqui('sshd.conf')], { stdio: 'ignore' }), spawn(`/usr/sbin/${php}`, ['-F', '-y', aqui('php.conf')], tela), spawn('/usr/sbin/apache2', ['-f', aqui('apache.conf'), '-DFOREGROUND'], tela)];

  let erros = 0;
  const anota = { certo: (m) => console.log(`Certo: ${m}.`), aviso: (m) => console.log(`Aviso: ${m}`), erro: (m) => { erros++; console.error(`ERRO: ${m}.`); } };
  const confere = (frase, certo, veio) => (certo ? anota.certo(frase) : anota.erro(`${frase}: ${veio}`));
  const abre = (endereco, cabecalhos = {}) => pede(endereco, { cabecalhos, em: { http: HTTP, https: HTTPS } });
  const salto = async (de, codigo, destino) => { const r = await abre(de); confere(`${de} vai direto a ${destino}`, r.codigo === codigo && r.cabecalhos.location === destino, `respondeu ${r.codigo} ${r.cabecalhos.location ?? ''}`); };
  try {
    for (let i = 0; ; i++) {
      if (await abre(`${SITE}/`).catch(() => null)) break;
      if (i > 40 || abertos.some((p) => p.exitCode !== null)) para(`o servidor de prova não subiu. ${existsSync(aqui('apache.log')) ? readFileSync(aqui('apache.log'), 'utf8').slice(-800) : ''}`);
      await espera(250);
    }
    await espera(1000);             // os outros dois são mais leves e sobem junto

    // ---------- a publicação por SFTP ----------
    const chaves = (nome, impressao) => { mkdirSync(aqui(nome)); return ligacao({ servidor: '127.0.0.1', usuario: userInfo().username, porta: SSH, chave: readFileSync(aqui('usuario'), 'utf8'), impressao: `[127.0.0.1]:${SSH} ${readFileSync(aqui(impressao), 'utf8')}` }, aqui(nome)); };
    const certa = chaves('ligacao', 'servidor.pub'), publica = (pronto, alvo = certa) => publicaPorSftp({ pronto, destino: casa, alvo });
    const entregue = await montada(RAIZ), recusa = await publica(join(RAIZ, 'pronto'), chaves('ligacao-errada', 'outro.pub')).then(() => 'publicou', (e) => e.message);
    confere('SFTP: servidor com outra impressão digital é recusado', /impressão digital/.test(recusa) && !readdirSync(casa).length, recusa);
    console.log('\nO site como vai ser entregue, com o formulário do currículo desligado');
    const feito = await publica(join(RAIZ, 'pronto'));
    confere(`SFTP: ${feito}`, /trocada de uma vez só/.test(feito), 'não trocou a pasta');

    // ---------- as perguntas de sempre, no endereço oficial e num de ensaio ----------
    await provaNoAr({ casa: SITE, site: entregue, opcoes: { em: HTTPS } }, anota);
    console.log(`\nO mesmo site num endereço de ensaio (${ENSAIO})`);
    await provaNoAr({ casa: ENSAIO, site: entregue, opcoes: { em: HTTPS } }, anota);

    // ---------- o que é só do Apache ----------
    console.log('\nO que é só do Apache');
    await provaAsPortas(anota, { em: { http: HTTP, https: HTTPS } });
    await salto(`http://${hostname}/obra/?a=1`, 301, `${SITE}/obra/?a=1`);
    await salto(`https://www.${hostname}/obra/?a=1`, 301, `${SITE}/obra/?a=1`);
    await salto(`http://www.${hostname}/`, 301, `${SITE}/`);
    await salto(`http://www.${hostname}/contato/?gclid=1`, entregue.antigos.codigo, `${SITE}/?gclid=1#contato`);
    await salto(`http://${hostname}/tag/vergalhao`, entregue.antigos.codigo, `${SITE}/blog/`);
    await salto(`${SITE}/obra`, 301, `${SITE}/obra/`);
    const estranha = await abre(`${SITE}/contato/?texto=tudo%20bem%3F`);
    confere('busca com ponto de interrogação não é recusada', estranha.codigo === entregue.antigos.codigo && estranha.cabecalhos.location.endsWith('/#contato'), `respondeu ${estranha.codigo} ${estranha.cabecalhos.location}`);

    for (const [f, texto] of [['.well-known/acme-challenge/prova', 'certificado'], ['antigo/catalogo.pdf', 'segredo'], ['antigo/catalogo.DOCX', 'segredo'], ['antigo/dados.txt', 'texto']]) { mkdirSync(join(casa, f, '..'), { recursive: true }); writeFileSync(join(casa, f), texto); }
    for (const de of [`http://${hostname}`, `http://www.${hostname}`, SITE]) { const r = await abre(`${de}/.well-known/acme-challenge/prova`); confere(`${de}/.well-known/ responde sem redirecionar`, r.codigo === 200 && r.corpo.equals(Buffer.from('certificado')), `respondeu ${r.codigo}`); }
    for (const f of ['antigo/catalogo.pdf', 'antigo/catalogo.DOCX', 'antigo/', 'css/', 'wp-login.php', '.publicado.json', 'api/.user.ini']) { const r = await abre(`${SITE}/${f}`); confere(`/${f} não aparece, e quem responde é a página 404 do site`, r.codigo === 404 && r.corpo.equals(readFileSync(join(casa, '404.html'))), `respondeu ${r.codigo}`); }

    const arquivo = (final) => `/${[...entregue.saida.keys()].find((f) => f.endsWith(final) && !f.startsWith('anatomia/'))}`;
    const video = arquivo('.mp4'), inteiro = readFileSync(join(casa, video)), trecho = await abre(`${SITE}${video}?v=1`, { Range: 'bytes=100-299' });
    confere('vídeo: o navegador pede um trecho e recebe só ele', trecho.codigo === 206 && trecho.corpo.equals(inteiro.subarray(100, 300)) && trecho.cabecalhos['content-range'] === `bytes 100-299/${inteiro.length}`, `respondeu ${trecho.codigo} ${trecho.cabecalhos['content-range']}`);
    for (const f of ['/', arquivo('.css'), arquivo('.js'), '/feed.xml']) { const r = await abre(SITE + f, { 'Accept-Encoding': 'gzip' }); confere(`${f} vai comprimido`, r.cabecalhos['content-encoding'] === 'gzip' && gunzipSync(r.corpo).equals(readFileSync(join(casa, f === '/' ? 'index.html' : f))), `veio ${r.cabecalhos['content-encoding'] ?? 'sem compressão'}`); }
    const foto = await abre(SITE + arquivo('.webp'), { 'Accept-Encoding': 'gzip' });
    confere('foto vai como está, e sem o ?v= não fica guardada', !foto.cabecalhos['content-encoding'] && /max-age=0/.test(foto.cabecalhos['cache-control']), JSON.stringify(foto.cabecalhos));

    // ---------- o formulário do currículo, ligado ----------
    console.log('\nO site com o formulário do currículo ligado');
    const copia = aqui('copia'), ligado = await comFormulario(copia);
    const segundo = await publica(join(copia, 'pronto'));
    confere(`SFTP: ${segundo}`, /Envio direto/.test(segundo) && existsSync(join(casa, 'antigo/dados.txt')), 'era para enviar direto e não mexer no que não é do site');
    await provaNoAr({ casa: SITE, site: ligado, opcoes: { em: HTTPS } }, anota);
    await provaDoCurriculo({ casa: SITE, opcoes: { em: HTTPS }, limite: 5, doSite: 60, destino: 'rh@example.com', correio: async () => readdirSync(emails).sort().map((f) => leEmail(join(emails, f))) }, anota);
    const registros = [...REGISTROS, 'acessos.log'].map(registro).join('\n');
    confere('nenhum registro guarda o nome, o celular ou o e-mail de quem mandou', !/Pessoa de Prova|98888-?7777|prova@example/.test(registros), 'há dado pessoal no registro');
    confere('o currículo não ficou no servidor', readdirSync(aqui('tmp'), { recursive: true }).every((f) => /^envios-do-site(\/[0-9a-f]{64})?$/.test(f)), readdirSync(aqui('tmp'), { recursive: true }).join(', '));
    // a queixa do PHP, e a do Apache sobre a conversa com ele, por causa do arquivo de 12 MB, são esperadas: foi a prova que o mandou
    const daProva = (l) => /exceeds the limit/.test(l) || (l.includes(`[client ${DO_ENORME}:`) && /\[proxy_fcgi:/.test(l));
    const queixas = registros.split('\n').filter((l) => /\[(?:\w+:)?(?:error|crit|alert|emerg)\]|PHP (?:Warning|Fatal|Parse|Deprecated|Notice)/.test(l));
    for (const l of queixas.filter(daProva)) console.log(`Do arquivo de 12 MB, como se espera: ${l}`);
    const outras = queixas.filter((l) => !daProva(l));
    confere('nenhuma outra queixa do Apache nem do PHP', !outras.length, outras.slice(0, 5).join('\n'));
  } catch (erro) { erros++; throw erro; } finally {
    abertos.forEach((p) => p.kill());
    if (erros) console.log(`\nO fim dos registros, para achar a causa:\n${REGISTROS.map((f) => `${f}\n${registro(f).split('\n').slice(-15).join('\n')}`).join('\n')}`);
  }

  console.log(erros ? `\n${erros === 1 ? 'Há 1 erro' : `Há ${erros} erros`}.` : '\nNenhum erro: o site está pronto para um Apache.');
  if (erros) process.exitCode = 1;
});
