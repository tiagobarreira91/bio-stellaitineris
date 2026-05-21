# Stella Itineris — bio.stellaitineris.com

Landing page editorial para o link da bio do Instagram da Revista Stella Itineris.

Consome automaticamente a REST API do WordPress principal (`stellaitineris.com`) sem edição manual.

---

## Estrutura de arquivos

```
bio-stellaitineris/
├── index.html          ← landing page completa (HTML + CSS + JS inline)
├── api-proxy.php       ← proxy opcional com cache server-side (PHP)
├── .htaccess           ← Apache: segurança, compressão, cache, HTTPS redirect
├── _headers            ← Cloudflare Pages / Netlify: cabeçalhos HTTP
├── cache/              ← criada automaticamente pelo proxy PHP (não versionar)
│   └── posts.json
└── README.md
```

---

## Personalização rápida

Abra `index.html` e edite o objeto `CFG` no `<script>` (final do arquivo):

```js
var CFG = {
  api:           'https://stellaitineris.com/wp-json/wp/v2/posts',
  perPage:       7,          // total buscado (1 destaque + 6 feed)
  feedLimit:     6,          // posts no feed
  cacheTTL:      15 * 60 * 1000,  // cache no browser (ms)
  timeout:       8000,            // timeout da API (ms)
  newsletterUrl: 'https://stellaitineris.com/newsletter'  // ← URL real
};
```

### Usar proxy PHP com cache server-side (recomendado para Hostinger)

1. Suba `api-proxy.php` junto com `index.html`.
2. No `CFG`, altere `api` para:
   ```js
   api: 'https://bio.stellaitineris.com/api-proxy.php',
   ```
3. Remova `?per_page=...` do `url` dentro da função `load()` — o proxy já define isso.
4. Crie a pasta `cache/` na raiz (o script cria automaticamente, mas Hostinger pode exigir permissão 755).

---

## Deploy no Hostinger

1. Acesse o **hPanel** → Subdomínios → crie `bio.stellaitineris.com`.
2. Aponte a pasta raiz do subdomínio para `public_html/bio` (ou o caminho criado).
3. Faça upload dos arquivos via **File Manager** ou FTP:
   - `index.html`
   - `.htaccess`
   - `api-proxy.php` *(opcional)*
4. Certifique-se de que o **SSL está ativo** para o subdomínio (Hostinger oferece Let's Encrypt gratuito).
5. Teste: `https://bio.stellaitineris.com`

### Permissões de pasta (PHP proxy)

```bash
chmod 755 cache/
```

Se o Hostinger não permitir criação automática de pasta, crie `cache/` manualmente via File Manager.

---

## Configuração no Cloudflare

Se o domínio `stellaitineris.com` usa Cloudflare:

### 1. Registro DNS para o subdomínio

| Tipo  | Nome  | Conteúdo                     | Proxy |
|-------|-------|------------------------------|-------|
| CNAME | `bio` | `stellaitineris.com` *(ou IP do host)* | Ligado (laranja) |

> Se hospedar na Hostinger, use o IP do servidor Hostinger em vez de CNAME.

### 2. Regras de Cache (Cache Rules)

Crie uma regra em **Rules → Cache Rules**:

- **Se:** `hostname equals bio.stellaitineris.com`
- **Então:**
  - Cache Level: Standard
  - Edge Cache TTL: 5 minutes
  - Browser Cache TTL: 5 minutes

### 3. Transformações de segurança

Em **Security → Settings**:
- Security Level: Medium
- Bot Fight Mode: On

### 4. Speed

Em **Speed → Optimization**:
- Auto Minify: HTML ✓, CSS ✓, JS ✓
- Brotli: On
- Rocket Loader: Off *(pode interferir com o fetch da API)*

### 5. CORS no WordPress principal

Se a API do WordPress retornar erros de CORS, adicione ao `functions.php` do tema ou a um plugin:

```php
add_filter('rest_pre_serve_request', function ($served, $result, $request) {
    header('Access-Control-Allow-Origin: https://bio.stellaitineris.com');
    header('Access-Control-Allow-Methods: GET');
    return $served;
}, 10, 3);
```

---

## Performance esperada

| Métrica       | Alvo         |
|---------------|-------------|
| LCP           | < 2.0 s     |
| FID / INP     | < 100 ms    |
| CLS           | < 0.1       |
| Total HTML    | < 20 KB     |
| JS            | 0 dependências externas |
| Fontes        | Sistema (zero download) |

---

## Segurança

- Sem dependências externas de JS (zero CDN calls).
- Todo HTML da API é sanitizado via `stripHtml()` antes de inserção no DOM.
- Inserção feita com `innerHTML` mas apenas com strings escapadas (`escHtml`, `escAttr`).
- O proxy PHP valida o JSON antes de salvar o cache.
- A pasta `cache/` é bloqueada no `.htaccess`.
- Cabeçalhos de segurança incluídos (CSP, X-Frame-Options, etc.).

---

## Versionamento no GitHub

```bash
git init
git add index.html .htaccess _headers api-proxy.php README.md
git commit -m "chore: initial Stella Itineris bio landing"
git remote add origin https://github.com/SEU_USUARIO/bio-stellaitineris.git
git push -u origin main
```

Adicione ao `.gitignore`:

```
cache/
*.log
.DS_Store
Thumbs.db
```

---

## Atualização de conteúdo

**Nenhuma ação manual necessária.**

Ao publicar um novo artigo no WordPress:
- O cache do browser expira em 15 minutos.
- O cache do proxy PHP expira em 15 minutos.
- O Cloudflare invalida em até 5 minutos.
- O artigo mais recente passa automaticamente para o destaque principal.

Para forçar atualização imediata no Cloudflare: **Caching → Purge Cache → Purge Everything**.

---

## Licença

Uso exclusivo da Revista Stella Itineris.
