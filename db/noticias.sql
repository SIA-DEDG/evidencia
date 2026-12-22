-- Notícias do EvidencIA Inovação (etapa 1 — publicação com curadoria).
--
-- Política editorial: o painel é um canal do Governo do Piauí, então nenhuma notícia vai ao ar sem
-- aprovação de uma pessoa responsável. O site só exibe linhas com status 'publicada', e o banco
-- recusa 'publicada' sem quem aprovou e quando. Itens coletados automaticamente (etapa 2) entram
-- como 'pendente' e esperam revisão.
--
-- Cada notícia é um link para a fonte original (não reproduzimos o texto). A imagem, quando houver,
-- precisa estar hospedada no próprio site (ex.: /assets/noticias/arquivo.png); fotos de terceiros
-- não são copiadas por causa de direitos autorais. Sem imagem, o card usa a marca do estudo.
--
-- O script pode ser executado mais de uma vez: cria a tabela se faltar e não duplica a carga inicial.

create table if not exists public.noticias (
  id               text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  titulo           text not null check (length(titulo) between 10 and 200),
  resumo           text not null check (length(resumo) between 10 and 400),
  url              text not null check (url ~ '^https://'),
  fonte            text not null check (length(fonte) between 2 and 40),
  estudo           text not null check (estudo in ('ibid', 'clp', 'outro')),
  data_publicacao  date not null,
  data_precisao    text not null default 'dia' check (data_precisao in ('dia', 'mes', 'ano')),
  imagem           text check (imagem is null or imagem ~ '^/assets/[A-Za-z0-9/_.-]+$'),
  prioridade       integer not null default 0,
  status           text not null default 'pendente' check (status in ('pendente', 'publicada', 'arquivada')),
  origem           text not null default 'manual' check (origem in ('manual', 'coleta')),
  aprovado_por     text,
  aprovado_em      timestamptz,
  criado_em        timestamptz not null default now(),
  atualizado_em    timestamptz not null default now(),
  constraint noticias_publicada_aprovada check (status <> 'publicada' or (aprovado_por is not null and aprovado_em is not null))
);

create index if not exists noticias_publicadas_idx
  on public.noticias (prioridade desc, data_publicacao desc)
  where status = 'publicada';

comment on table public.noticias is 'Notícias exibidas no EvidencIA Inovação. Só status = publicada aparece no site; publicar exige aprovado_por e aprovado_em.';

-- Carga inicial: as seis notícias que estavam fixas no código, na mesma ordem.
insert into public.noticias (id, titulo, resumo, url, fonte, estudo, data_publicacao, data_precisao, imagem, prioridade, status, aprovado_por, aprovado_em)
values
  ('clp-estados-2026',
   'Ranking de Competitividade dos Estados 2026: Santa Catarina assume a liderança pela primeira vez',
   'Edição avalia as 27 UFs em 100 indicadores e 10 pilares. Veja onde o Piauí aparece.',
   'https://rankingdecompetitividade.org.br/', 'CLP · Estados', 'clp', '2026-08-27', 'dia', null, 60,
   'publicada', 'Carga inicial (equipe EvidencIA)', now()),
  ('clp-municipios-teresina',
   'Teresina está entre os 100 municípios mais competitivos do país',
   'A capital ocupa a 90ª posição entre os 423 municípios avaliados no ranking de 2026.',
   'https://rankingdecompetitividade.org.br/', 'CLP · Municípios', 'clp', '2026-08-27', 'dia', '/assets/news-teresina.png', 50,
   'publicada', 'Carga inicial (equipe EvidencIA)', now()),
  ('ibid-2025',
   'IBID 2025: Piauí avança no ranking nacional de inovação',
   'Segunda edição do índice do INPI traz dados inéditos de 2025 para os 27 estados.',
   'https://www.gov.br/inpi/pt-br/inpi-data/indice-brasil-de-inovacao-e-desenvolvimento-ibid', 'IBID · INPI', 'ibid', '2025-08-29', 'dia', '/assets/news-pedra-furada.png', 40,
   'publicada', 'Carga inicial (equipe EvidencIA)', now()),
  ('clp-potencial-mercado',
   'Piauí é o 4º estado com maior Potencial de Mercado',
   'Resultado do pilar no Ranking de Competitividade dos Estados 2025, à frente de estados do Sul e do Sudeste.',
   'https://rankingdecompetitividade.org.br/', 'CLP · Estados', 'clp', '2025-01-01', 'ano', '/assets/news-piaui-market.png', 30,
   'publicada', 'Carga inicial (equipe EvidencIA)', now()),
  ('clp-esg-ods',
   'CLP divulga o Ranking de Sustentabilidade dos Estados: ESG e ODS 2026',
   'Um outro olhar sobre os indicadores de competitividade, com foco em desenvolvimento sustentável.',
   'https://rankingdecompetitividade.org.br/', 'CLP · ESG e ODS', 'clp', '2026-08-01', 'mes', null, 20,
   'publicada', 'Carga inicial (equipe EvidencIA)', now()),
  ('ibid-serie-historica',
   'INPI publica a série histórica do IBID com dados de 2014 a 2024',
   'Estudo relaciona inovação, PIB e IDH dos estados ao longo de uma década.',
   'https://www.gov.br/inpi/pt-br/inpi-data/indice-brasil-de-inovacao-e-desenvolvimento-ibid', 'IBID · INPI', 'ibid', '2025-05-01', 'mes', null, 10,
   'publicada', 'Carga inicial (equipe EvidencIA)', now())
on conflict (id) do nothing;

-- Para publicar uma notícia nova (enquanto a tela de curadoria não existe):
--
-- insert into public.noticias (id, titulo, resumo, url, fonte, estudo, data_publicacao, status, aprovado_por, aprovado_em)
-- values ('slug-da-noticia', 'Título', 'Resumo curto', 'https://fonte-oficial/...', 'CLP · Estados', 'clp', '2027-01-15',
--         'publicada', 'Nome de quem aprovou', now());
--
-- Para tirar do ar sem apagar o histórico:
-- update public.noticias set status = 'arquivada', atualizado_em = now() where id = 'slug-da-noticia';
