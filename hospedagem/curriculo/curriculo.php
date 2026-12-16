<?php
/*
 * O receptor do currículo no Apache: recebe o formulário da página Trabalhe conosco e manda o arquivo, em anexo, ao e-mail do RH.
 * Não guarda o currículo (o PHP apaga o arquivo temporário ao fim do pedido) e não escreve no registro quem mandou. Faz o mesmo que
 * worker.js, na mesma ordem e com as mesmas respostas, que estão em regras.json: mudou aqui, mude lá.
 *
 * Não se copia este arquivo para o servidor: a montagem grava uma cópia em pronto/api/, já com as regras e com o e-mail do RH no lugar
 * da marca abaixo, e só quando conteudo/contatos.json liga o envio (curriculo.envio).
 *
 * Precisa de PHP 7.4 ou mais novo. Quem manda o e-mail é a função mail() do servidor, e "deu certo" só quer dizer que o servidor aceitou a
 * mensagem, não que ela chegou: antes de ligar, mande um currículo de teste e olhe a caixa do RH e o lixo eletrônico.
 */
declare(strict_types=1);

const CONFIGURACAO = <<<'JSON'
{{CONFIGURACAO}}
JSON;

$cfg = json_decode(CONFIGURACAO, true) ?: exit('{"ok":false}');
date_default_timezone_set('America/Sao_Paulo');

/** Responde JSON ao trabalhe.js. Sem JavaScript no navegador, devolve a pessoa à página. `$qual`: o nome da resposta em regras.json. */
function responde(string $qual = ''): void
{
    global $cfg;
    [$codigo, $erro] = $qual === '' ? [200, ''] : $cfg['respostas'][$qual];
    header('Cache-Control: no-store');
    if ($qual === 'metodo') header('Allow: POST');
    if (strpos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false) {
        http_response_code($codigo);
        header('Content-Type: application/json');
        echo json_encode($qual === '' ? ['ok' => true] : ['ok' => false, 'erro' => $erro], JSON_UNESCAPED_UNICODE);
    } else {
        header("Location: {$cfg['pagina']}#" . ($qual === '' ? 'enviado' : 'nao-enviado'), true, 303);
    }
    exit;
}

/** O campo como veio, ou vazio se não for um texto em UTF-8. */
function cru(string $nome): string
{
    $v = $_POST[$nome] ?? '';
    return is_string($v) && preg_match('//u', $v) ? $v : '';
}

/** Os primeiros `$maximo` caracteres, sem cortar uma letra acentuada no meio. */
function corta(string $texto, int $maximo): string
{
    return preg_match('/^.{0,' . $maximo . '}/us', $texto, $m) ? trim($m[0]) : '';
}

/** Texto de uma linha só: sem quebra nem caractere de controle, que abririam espaço no cabeçalho do e-mail. */
function linha(string $nome, int $maximo): string
{
    return corta(preg_replace('/\s+/u', ' ', preg_replace('/[\x00-\x1F\x7F]+/', ' ', cru($nome))), $maximo);
}

/** Um texto com acento no cabeçalho do e-mail, em pedaços que nenhum programa recusa. */
function cabecalho(string $texto): string
{
    preg_match_all('/.{1,10}/us', $texto, $pedacos);
    return implode("\r\n ", array_map(function ($p) { return '=?UTF-8?B?' . base64_encode($p) . '?='; }, $pedacos[0]));
}

/** O que o arquivo é, pelo começo dele, e não pelo nome. O .docx é um pacote compactado: a lista do que há dentro fica no fim. */
function conteudo_confere(string $extensao, string $bytes): bool
{
    $comeca = function (string $inicio) use ($bytes) { return strncmp($bytes, $inicio, strlen($inicio)) === 0; };
    switch ($extensao) {
        case 'pdf':  return strpos(substr($bytes, 0, 1024), '%PDF-') !== false;
        case 'doc':  return $comeca("\xD0\xCF\x11\xE0\xA1\xB1\x1A\xE1");
        case 'docx': return $comeca("PK\x03\x04") && strpos(substr($bytes, -65536), 'word/') !== false;
        case 'jpg':
        case 'jpeg': return $comeca("\xFF\xD8\xFF");
        case 'png':  return $comeca("\x89PNG\r\n\x1A\n");
    }
    return false;
}

/** Um programa escondido no arquivo do Word, que é golpe conhecido contra quem recebe currículo. No .doc, o nome dele vem com duas casas por letra. */
function tem_macro(string $bytes): bool
{
    return preg_match('/_VBA_PROJECT|_\x00V\x00B\x00A\x00_\x00P\x00R\x00O\x00J\x00E\x00C\x00T|vbaProject\.bin/i', $bytes) === 1;
}

/** De quem é o envio, para o limite: o endereço de internet. No IPv6 vale só a primeira metade, que é a da ligação: a outra o aparelho troca à vontade. */
function da_ligacao(string $endereco): string
{
    $bytes = (string)@inet_pton($endereco);
    return strlen($bytes) === 16 && strpos($endereco, '.') === false ? bin2hex(substr($bytes, 0, 8)) : $endereco;       // ::ffff:203.0.113.7 é um IPv4
}

/** Marca mais um envio de `$quem` e diz se ele ainda está dentro do limite. No disco fica só um código, e nunca o endereço da pessoa. */
function cabe_mais_um(string $quem, array $limite): bool
{
    $pasta = rtrim(sys_get_temp_dir(), '/\\') . '/envios-do-site';
    if (!is_dir($pasta)) @mkdir($pasta, 0700, true);
    $arquivo = @fopen($pasta . '/' . hash('sha256', __FILE__ . $quem), 'c+');
    if (!$arquivo || !flock($arquivo, LOCK_EX)) return true;       // sem onde contar, não barra ninguém
    $agora = time();
    $antes = array_filter(explode(' ', (string)stream_get_contents($arquivo)), function ($t) use ($agora, $limite) { return (int)$t > $agora - $limite['segundos']; });
    $cabe = count($antes) < $limite['envios'];
    if ($cabe) {
        ftruncate($arquivo, 0);
        rewind($arquivo);
        fwrite($arquivo, implode(' ', array_merge($antes, [$agora])));
    }
    fclose($arquivo);
    return $cabe;
}

// ---------------------------------------------------------------------------------------------------------------------------------
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') responde('metodo');

// o pedido veio de uma página deste mesmo site? Todo navegador diz de onde envia um formulário
$origem = parse_url((string)($_SERVER['HTTP_ORIGIN'] ?? ''));
$casa = is_array($origem) ? ($origem['host'] ?? '') . (isset($origem['port']) ? ":{$origem['port']}" : '') : '';
if ($casa === '' || strcasecmp($casa, (string)($_SERVER['HTTP_HOST'] ?? '')) !== 0) responde('origem');
if (empty($cfg['destino'])) responde('desligado');

// o arquivo passou do que o PHP deste servidor aceita: ele entrega o pedido vazio
if (!$_POST && !$_FILES) responde((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 1048576 ? 'grande' : 'ilegivel');

// o campo que a pessoa não vê: quem o preenche é robô, e ele fica achando que deu certo
if (trim(cru('confirma_x7')) !== '') responde();
$tempo = (int)preg_replace('/\D/', '', cru('tempo'));
if ($tempo > 0 && $tempo < $cfg['segundosNaPagina'] * 1000) responde('pressa');

$nome = linha('nome', 120);
$email = linha('email', 120);
$unidade = linha('unidade', 300);
$vaga = linha('vaga', 300);
$celular = preg_replace('/^55(?=\d{10,11}$)/', '', preg_replace('/\D/', '', linha('celular', 30)));
$mensagem = corta(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]+/', '', cru('mensagem')), 1000);
if (!preg_match('/^.{3,}$/u', $nome) || !preg_match('/\p{L}/u', $nome)) responde('nome');
if (!preg_match('/^[1-9][1-9]\d{8,9}$/D', $celular)) responde('celular');
if ($email !== '' && !preg_match('/^[A-Za-z0-9._%+\'-]+@(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,}$/D', $email)) responde('email');
// só o que está nas listas da página: texto livre aqui viraria o assunto de um e-mail que o RH recebe em nome do site
if (!in_array($unidade, $cfg['unidades'], true)) responde('unidade');
if (!in_array($vaga, $cfg['vagas'], true)) responde('vaga');
if (cru('aceite') !== 'sim') responde('aceite');

$arquivo = $_FILES['curriculo'] ?? null;
$falha = $arquivo['error'] ?? UPLOAD_ERR_NO_FILE;
if ($falha === UPLOAD_ERR_INI_SIZE || $falha === UPLOAD_ERR_FORM_SIZE) {
    error_log('curriculo.php: o PHP deste servidor recusou um arquivo pelo tamanho. Confira upload_max_filesize e post_max_size.');
    responde('grande');
}
if ($falha !== UPLOAD_ERR_OK || !is_uploaded_file($arquivo['tmp_name'])) responde('semArquivo');
if ($arquivo['size'] <= 0) responde('vazio');
if ($arquivo['size'] > $cfg['limiteEmMB'] * 1024 * 1024) responde('grande');
$extensao = strtolower(pathinfo((string)$arquivo['name'], PATHINFO_EXTENSION));
if (!isset($cfg['tipos'][$extensao])) responde('extensao');
$bytes = (string)file_get_contents($arquivo['tmp_name']);
if (!conteudo_confere($extensao, $bytes)) responde('conteudo');
if (strpos($extensao, 'doc') === 0 && tem_macro($bytes)) responde('macro');

// por último, para quem errou um campo não gastar a vez. O do site vem depois: quem passou do seu não gasta o de todos
if (!cabe_mais_um(da_ligacao((string)($_SERVER['REMOTE_ADDR'] ?? '')), $cfg['porPessoa']) || !cabe_mais_um('site', $cfg['doSite'])) responde('muitos');

$semAcento = preg_replace('/[^a-z0-9]+/', '-', strtolower(strtr($nome, [
    'á' => 'a', 'à' => 'a', 'â' => 'a', 'ã' => 'a', 'ä' => 'a', 'é' => 'e', 'è' => 'e', 'ê' => 'e', 'ë' => 'e', 'í' => 'i', 'ï' => 'i',
    'ó' => 'o', 'ô' => 'o', 'õ' => 'o', 'ö' => 'o', 'ú' => 'u', 'ü' => 'u', 'ç' => 'c', 'ñ' => 'n',
    'Á' => 'a', 'À' => 'a', 'Â' => 'a', 'Ã' => 'a', 'É' => 'e', 'Ê' => 'e', 'Í' => 'i', 'Ó' => 'o', 'Ô' => 'o', 'Õ' => 'o', 'Ú' => 'u', 'Ç' => 'c'
])));
$anexo = 'curriculo-' . (trim(substr($semAcento, 0, 40), '-') ?: 'candidato') . '.' . $extensao;
$texto = implode("\r\n", [
    'Currículo enviado pela página Trabalhe conosco do site.', '',
    "Nome: {$nome}", "Celular: {$celular}", 'E-mail: ' . ($email ?: '(não informou)'), "Unidade: {$unidade}", "Vaga: {$vaga}",
    'Mensagem: ' . ($mensagem !== '' ? "\r\n" . preg_replace('/\r\n|\r|\n/', "\r\n", $mensagem) : '(nenhuma)'), '',
    'Consentimento: a pessoa marcou que leu o aviso de privacidade e autorizou o uso dos dados só para seleção de vagas.',
    'Recebido em ' . date('d/m/Y H:i') . '.', ''
]);
$divisa = 'curriculo-' . bin2hex(random_bytes(12));
$corpo = "--{$divisa}\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($texto))
    . "--{$divisa}\r\nContent-Type: {$cfg['tipos'][$extensao]}\r\nContent-Transfer-Encoding: base64\r\nContent-Disposition: attachment; filename=\"{$anexo}\"\r\n\r\n"
    . chunk_split(base64_encode($bytes)) . "--{$divisa}--\r\n";
$cabecalhos = ['MIME-Version: 1.0', "Content-Type: multipart/mixed; boundary=\"{$divisa}\"", 'From: ' . cabecalho($cfg['remetente']['nome']) . " <{$cfg['remetente']['email']}>"];
if ($email !== '') $cabecalhos[] = "Reply-To: {$email}";

if (!mail($cfg['destino'], cabecalho("{$cfg['assunto']}: {$vaga} · {$nome}"), $corpo, implode("\r\n", $cabecalhos))) {
    error_log('curriculo.php: o servidor não aceitou o e-mail (função mail).');
    responde('correio');
}
responde();
