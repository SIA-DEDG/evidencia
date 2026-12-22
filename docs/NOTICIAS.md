# Notícias do EvidencIA Inovação

> **Situação atual: desligada.** A parte de notícias está escondida até a curadoria ser validada: a seção da página inicial, a página `#/noticias` e o atalho na busca não aparecem. Para religar, troque `news: false` para `true` em `src/config/features.ts` e publique. A rota `/api/noticias` continua ativa (só leitura) para testar a tabela antes de religar o site.

## Política editorial

O painel é um canal do Governo do Piauí. Por isso, **nenhuma notícia vai ao ar sem aprovação de uma pessoa responsável**, mesmo as que vierem de busca automática.

- Cada notícia é um **link para a fonte original** (CLP, INPI, órgãos públicos, imprensa). O site mostra só título, resumo curto, fonte e data; o texto da matéria não é copiado.
- **Fotos de terceiros não são copiadas** (direitos autorais). A imagem, quando houver, precisa ser própria e ficar em `public/assets/noticias/`. Sem imagem, o card usa a marca do estudo (CLP, IBID ou EvidencIA).
- Preferência por fontes oficiais: o próprio CLP, o INPI e o Governo do Piauí.
- Tirar uma notícia do ar é **arquivar**, não apagar: o histórico fica no banco.

O banco garante parte dessas regras sozinho: recusa `publicada` sem `aprovado_por` e `aprovado_em`, link que não seja `https://` e imagem que não esteja em `/assets/`. A API (`server/newsService.ts`) checa tudo de novo antes de entregar ao site.

## Como funciona

| Parte | Arquivo |
| --- | --- |
| Tabela `public.noticias` e carga inicial | `db/noticias.sql` |
| Rota `GET /api/noticias` (só `status = 'publicada'`, cache de 1 minuto) | `server/newsApi.ts`, `server/newsService.ts`, `api/noticias.ts` (Vercel) |
| Carrossel da página inicial | `src/components/HomeNewsV3.tsx` |
| Página "Todas as notícias" (`#/noticias`) | `src/components/NewsPage.tsx` |
| Lista de reserva, usada só se a API falhar | `src/data/news.ts` |

Ordem de exibição: `prioridade` (maior primeiro) e depois a data mais recente. Sem nenhuma notícia publicada, a seção some da página inicial.

## Criar a tabela

Rodar uma vez no banco do painel (pode repetir sem duplicar nada):

```bash
psql "$SUPABASE_URL" -f db/noticias.sql
# ou, na VPS:
docker compose exec -T db psql -U evidencia -d evidencia < db/noticias.sql
```

Até a tabela existir, a API responde 503 e o site mostra a lista de reserva (as mesmas seis notícias da carga inicial).

## Publicar, editar e arquivar (enquanto não há tela de curadoria)

```sql
-- Publicar
insert into public.noticias (id, titulo, resumo, url, fonte, estudo, data_publicacao, data_precisao, status, aprovado_por, aprovado_em)
values ('clp-estados-2027', 'Título da notícia', 'Resumo de uma ou duas frases.',
        'https://site-da-fonte/...', 'CLP · Estados', 'clp', '2027-08-27', 'dia',
        'publicada', 'Nome de quem aprovou', now());

-- Arquivar (sai do site em até 1 minuto)
update public.noticias set status = 'arquivada', atualizado_em = now() where id = 'clp-estados-2027';
```

Campos: `estudo` é `ibid`, `clp` ou `outro`; `data_precisao` é `dia`, `mes` ou `ano` (o card mostra "27 ago 2026", "ago 2026" ou "2026"); `fonte` é o rótulo do card, até 40 caracteres.

## Próximas etapas

1. **Coleta automática de sugestões.** Uma rotina periódica lê feeds das fontes oficiais e de busca de notícias e grava o que encontrar com `status = 'pendente'` e `origem = 'coleta'`. Nada é publicado por ela.
2. **Tela de curadoria com login.** Lista as pendentes para aprovar, editar ou descartar, e permite cadastrar à mão. Depende de definir o login (SSO da SIA, se existir, ou acesso próprio para administradores).
