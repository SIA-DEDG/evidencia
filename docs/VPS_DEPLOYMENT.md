# Deploy do EvidêncIA em uma VPS

Na VPS, o EvidêncIA roda com Docker Compose em dois containers:

- `app`: imagem Node que executa `vite preview`. Ele serve o build de `dist/` e a rota `/api/dashboard` pelo mesmo `server/dashboardService.ts` usado em desenvolvimento e na Vercel;
- `db`: PostgreSQL 17 exclusivo do projeto, com os dados em um volume Docker. É uma instância separada de qualquer outro PostgreSQL já instalado na VPS. O banco é criado com a mesma collation do Supabase (ICU `en-US`), para que nomes como "Pará" e "Paraná" saiam na mesma ordem.

O banco só é acessível pela rede interna do Compose e por `127.0.0.1` na própria VPS. Ele nunca fica exposto na internet.

## 1. Pré-requisitos

- Docker Engine com o plugin Compose v2 (`docker compose version`);
- um token clássico do GitHub com `read:packages` e acesso à organização `SIA-DEDG`, para instalar `@sia-dedg/shared-ui` (veja [VERCEL_DEPLOYMENT.md](VERCEL_DEPLOYMENT.md#1-pacote-privado));
- opcionalmente, Nginx ou Caddy na frente, para servir o domínio com HTTPS.

## 2. Configuração

Na pasta do projeto, na VPS:

```bash
cp .env.vps.example .env
openssl rand -hex 24   # use o resultado como POSTGRES_PASSWORD
```

Preencha o `.env`:

| Variável | Uso |
|---|---|
| `POSTGRES_DB`, `POSTGRES_USER` | Nome do banco e do usuário criados no primeiro `up`. |
| `POSTGRES_PASSWORD` | Senha do banco. Use só letras e números, porque ela entra na URL de conexão. Só vale na criação do volume. |
| `POSTGRES_HOST_PORT` | Porta do banco em `127.0.0.1` da VPS. O padrão `5433` não conflita com um PostgreSQL que já use a `5432`. |
| `NPM_TOKEN` | Token do GitHub. É usado só no build, como segredo, e não fica gravado na imagem. |
| `ALLOWED_HOSTS` | Domínios do site, separados por vírgula. O `vite preview` recusa outros nomes com `403 Blocked request`. O acesso por IP é sempre aceito. |
| `APP_BIND_ADDRESS`, `APP_PORT` | Onde o site escuta na VPS. Use `127.0.0.1` com proxy na frente ou `0.0.0.0` para acesso direto por `IP:porta`. |

O `.env` está no `.gitignore` e não deve ser versionado. A aplicação recebe a conexão do banco pelo próprio `docker-compose.yml`, na variável `SUPABASE_URL` que o código já lê. `CRON_SECRET` e o keep-alive da Vercel não são usados na VPS.

## 3. Subir

```bash
docker compose up -d --build
docker compose ps        # db e app devem ficar "healthy"
docker compose logs -f app
```

O banco nasce vazio. Antes de abrir o site, carregue os dados (seção 4).

## 4. Migrar os dados do Supabase

O banco atual está no Supabase em PostgreSQL 17, o mesmo major do container. O dashboard usa só o schema `public`, que não tem RLS, funções nem tipos próprios. Por isso a cópia é direta.

Use a URI do **Session Pooler** (porta `5432`). Não use a do Transaction Pooler (`6543`). Os comandos usam o `pg_dump` do próprio container `db`, sem instalar nada na VPS:

```bash
# 1. Exporta o schema public do Supabase para um arquivo local
docker compose exec -T db pg_dump \
  "postgresql://USUARIO:SENHA@aws-0-us-east-2.pooler.supabase.com:5432/postgres?sslmode=require" \
  --schema=public --no-owner --no-privileges --format=custom > supabase-public.dump

# 2. Restaura no banco novo e atualiza as estatísticas do planejador
docker compose exec -T db sh -c \
  'pg_restore --clean --if-exists --no-owner --no-privileges --exit-on-error -U "$POSTGRES_USER" -d "$POSTGRES_DB" && vacuumdb --analyze-only -U "$POSTGRES_USER" -d "$POSTGRES_DB"' \
  < supabase-public.dump
```

O `--clean` é necessário porque o dump do Supabase recria o schema `public`. Ele também permite repetir os dois passos para sincronizar de novo antes da virada. Atenção: a restauração substitui tudo o que estiver no `public` do banco da VPS.

Para conferir, abra `http://IP-DA-VPS:APP_PORT/api/dashboard?kind=ibid` ou o domínio. O retorno deve ser JSON com status 200.

## 5. Domínio e HTTPS

Com Nginx na VPS (e `APP_BIND_ADDRESS=127.0.0.1`):

```nginx
server {
    server_name evidencia.seudominio.com.br;

    location / {
        proxy_pass http://127.0.0.1:4173;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 90s;
    }
}
```

Em seguida, emita o certificado com `certbot --nginx -d evidencia.seudominio.com.br`. O domínio precisa estar em `ALLOWED_HOSTS`.

## 6. Novas cargas de dados

O importador de [`tools/ranking-clp-db`](../tools/ranking-clp-db) e `scripts/import-governance-metadata.py` acessam o banco por túnel SSH a partir da sua máquina:

```bash
ssh -N -L 5433:127.0.0.1:5433 usuario@IP-DA-VPS
```

Com o túnel aberto, use no `.env` do importador:

```env
DATABASE_URL=postgresql+psycopg://evidencia:SENHA@127.0.0.1:5433/evidencia?sslmode=disable
```

O SSH já cifra o tráfego, por isso o `sslmode=disable`. O dashboard guarda as respostas em cache por 60 segundos. Depois desse tempo, os dados novos aparecem sem reiniciar nada.

## 7. Operação

```bash
# Atualizar o código
git pull && docker compose up -d --build

# Backup do banco
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom' \
  > backup-$(date +%F).dump

# Trocar a senha do banco depois da criação (exemplo com os nomes padrão):
# altere no PostgreSQL, depois em POSTGRES_PASSWORD no .env, e recrie os containers
docker compose exec db psql -U evidencia -d evidencia -c "ALTER USER evidencia PASSWORD 'nova-senha'"
docker compose up -d
```

`docker compose down` preserva os dados. `docker compose down -v` apaga o volume do banco.
