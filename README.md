# OVGS - Sistema de Gestão de Ordens de Venda (Front-end)

Solução para o desafio técnico de Desenvolvedor Front-end, cobrindo a interface de gestão
de Ordens de Venda (OVs), monitoramento operacional, central de agendamento, cadastros
básicos (clientes, tipos de transporte, itens) e auditoria, consumindo uma **API
mockada**.

## Tecnologias utilizadas

- **Next.js 14** (App Router) + **React 18** + **TypeScript**
- **SCSS** puro (sem framework de CSS) para estilização, com breakpoints responsivos
- **Context API** (nativa do React) para estado global de dados de referência
- **Jest** + **React Testing Library** para testes unitários e de integração

Não há dependência de backend real: os dados são servidos por uma camada de serviço
(`src/services/api.ts`) que simula uma API REST, populada a partir de arquivos
JSON em `src/mocks/`.

## Como executar

```bash
npm install
npm run dev
```

Acesse `http://localhost:3000`.

### Testes

```bash
npm test              # roda toda a suíte
npm run test:coverage  # com relatório de cobertura
```

## Rotas da aplicação

| Rota                             | Tela                            |
| -------------------------------- | ------------------------------- |
| `/`                              | Monitoramento Operacional       |
| `/orders`                        | Listagem de Ordens de Venda     |
| `/orders/new`                    | Criação de Ordem de Venda       |
| `/orders/[id]`                   | Detalhe da Ordem de Venda       |
| `/scheduling`                    | Central de Agendamento          |
| `/registrations/customers`       | Cadastro de Clientes            |
| `/registrations/transport-types` | Cadastro de Tipos de Transporte |
| `/registrations/items`           | Cadastro de Itens               |
| `/audit`                         | Auditoria                       |

## Decisões arquiteturais

**Next.js App Router com componentes client-side (`'use client'`).** Como toda a
aplicação depende de dados mockados carregados em runtime (sem necessidade de SSR/SEO),
optei por manter as páginas como client components, priorizando simplicidade e
velocidade de entrega dentro do prazo do desafio, em vez de introduzir Server
Components/Server Actions que adicionariam complexidade sem benefício real aqui.

**Camada de serviço (`services/api.ts`) como fronteira de integração.** Todos os
componentes de UI conversam apenas com funções como `createOrder`, `listOrders`,
`updateOrderStatus`, nunca diretamente com os arquivos JSON. Essa camada:

- centraliza a aplicação das regras de negócio (autorização de transporte, transição de
  status) antes de qualquer persistência;
- centraliza o registro de eventos de auditoria (`logAuditEvent`);
- simula latência de rede (`setTimeout`), permitindo validar estados de loading/erro na
  UI de forma realista;
- pode ser substituída por chamadas HTTP reais para o back-end (NestJS) trocando apenas
  a implementação interna das funções, sem exigir mudanças nos componentes de tela.

**Regras de negócio isoladas em funções puras (`utils/business-rules.ts`).** A validação
de transição de status (`isValidTransition`/`ensureValidTransition`) e a autorização de
transporte por cliente (`isTransportAuthorizedForCustomer`/`validateOrderCreation`) são
funções puras, sem dependência de React ou de I/O. Isso as torna triviais de testar
isoladamente (`__tests__/business-rules.test.ts`) e reutilizáveis tanto na camada de
serviço quanto, futuramente, no back-end, caso o mesmo racional de validação precise ser
espelhado lá.

**Context API em vez de Redux/Zustand.** O único estado verdadeiramente "global" e
compartilhado entre telas são os dados de referência de baixa volatilidade (clientes,
tipos de transporte, itens) — usados em filtros e formulários. Um `AppDataContext`
simples resolve isso sem a complexidade adicional de uma lib de estado. Estados locais de
tela (filtros, formulários, listagem de ordens) ficam em `useState` dentro de cada
página, evitando acoplamento desnecessário a um estado global.

## Estratégia de modelagem do domínio

O domínio foi modelado em `src/types/domain.ts` seguindo diretamente as regras do
enunciado:

- `Customer` possui `authorizedTransportTypes: string[]`, uma lista de IDs de
  `TransportType` — isso implementa diretamente a regra "uma OV só pode ser criada se o
  transporte estiver previamente autorizado para o cliente".
- `TransportType` é uma entidade independente e genérica (`id`, `name`, `description`,
  `active`), permitindo cadastrar novas modalidades sem alterar código de regra de
  negócio, apenas dados.
- `SalesOrder` referencia `customerId` e `transportTypeId` (nunca objetos aninhados
  completos), e contém `items: OrderItem[]` (referência a `Item.id` + quantidade),
  seguindo a premissa de que os itens já existem previamente no sistema.
- `OrderStatus` é um enum fechado com a sequência oficial do fluxo operacional
  (`CREATED → PLANNED → SCHEDULED → IN_TRANSIT → DELIVERED`), e a validação de transição
  é derivada da posição do status no array `STATUS_FLOW`, em vez de uma tabela de
  transições hardcoded — isso deixa explícito que o fluxo é estritamente sequencial e
  sem bifurcações, conforme especificado.
- `Scheduling` é modelado como uma entidade 1:1 com a OV (não uma lista de tentativas de
  agendamento), pois o enunciado trata "reagendamento" como uma atualização do
  agendamento vigente, não um novo registro histórico — o histórico dessa mudança fica a
  cargo da auditoria.
- `AuditEvent` guarda `entity` + `entityId` de forma genérica (em vez de uma tabela de
  auditoria por entidade), permitindo registrar eventos de qualquer parte do sistema (OV,
  Agendamento, etc.) com o mesmo formato.

## Estratégia de persistência (mock)

Não há back-end real neste desafio (perfil Front-end). Os dados são carregados uma única
vez a partir dos JSONs em `src/mocks/` para variáveis em memória dentro de
`services/api.ts`, e todas as operações de escrita (criar cliente, criar OV, mudar
status, definir agendamento) mutam esse estado em memória e retornam Promises, o mesmo
contrato assíncrono que uma chamada HTTP real teria.

**Trade-off assumido:** o estado em memória não sobrevive a um refresh da página. Isso é
aceitável para o propósito do teste (demonstrar a UI e as regras de negócio), mas seria
resolvido em produção substituindo essa camada por chamadas HTTP a uma API real — o
formato das funções já foi desenhado para tornar essa troca mecânica.

## Considerações sobre escalabilidade

- A separação estrita entre **UI → serviço → dados** significa que trocar a fonte de
  dados (mock → REST real → GraphQL) não exige tocar em nenhuma página ou componente.
- Filtros (status, cliente, transporte, data) já são aplicados na camada de serviço, não
  no componente — em uma API real, isso se traduziria diretamente em query params/filtros
  no back-end, evitando trazer para o cliente mais dados do que o necessário.
- Componentes de tabela e filtro (`OrdersTable`, `OrderFilters`) são reutilizados entre
  as telas de Monitoramento e de Ordens de Venda, reduzindo duplicação à medida que novas
  telas de listagem forem adicionadas.
- Para volumes de dados maiores, o próximo passo natural seria paginação (server-side) na
  função `listOrders`, já que a assinatura baseada em `OrderFilters` comporta a adição de
  `page`/`pageSize` sem quebrar os consumidores.

## Considerações sobre performance

- Dados de referência (clientes, tipos de transporte, itens) são carregados uma única vez
  no `AppDataContext` e reaproveitados por todas as telas via `getCustomerById`,
  `getTransportTypeById`, `getItemById` — evitando refetch repetido em cada tela.
- Listagens usam `useMemo`/derivação simples em vez de recalcular estruturas pesadas a
  cada renderização.
- A camada de serviço simula latência de rede propositalmente, o que força a UI a tratar
  estados de `loading`/erro de forma explícita — importante para performance percebida em
  uma API real, onde a latência não é opcional.
- O layout é responsivo (breakpoints em `globals.scss`), com tabelas roláveis
  horizontalmente em telas pequenas em vez de espremer colunas, evitando reflows custosos.

## Trade-offs assumidos

- **Sem SSR/data-fetching no servidor:** por trabalhar com API mockada em memória no
  cliente, não fazia sentido usar Server Components para buscar dados — isso seria
  revisitado ao integrar com o back-end NestJS real.
- **Sem biblioteca de formulários (React Hook Form/Zod):** dado o escopo do teste,
  validações de formulário foram feitas manualmente e de forma simples. Em uma aplicação
  maior, isso escalaria mal e uma lib dedicada seria justificada.
- **SCSS puro em vez de um design system/CSS-in-JS:** priorizei um conjunto pequeno e
  direto de classes utilitárias (`globals.scss`) o suficiente para as telas pedidas,
  evitando introduzir uma dependência de UI kit para um teste técnico.
- **Estado do agendamento como entidade única (não histórico):** simplifica o modelo,
  mas significa que o "reagendamento" em si só é rastreável via auditoria, não via um
  histórico de agendamentos dedicado.

## Estrutura de pastas

```
src/
  app/
    page.tsx                          # Monitoramento Operacional (rota "/")
    orders/                           # Listagem, criação e detalhe de Ordens de Venda
    scheduling/                      # Central de Agendamento
    registrations/                    # Cadastros (customers, transport-types, items)
    audit/                             # Auditoria
  components/                        # Componentes de UI reutilizáveis
  context/                            # AppDataContext (dados de referência em cache)
  mocks/                              # JSONs usados como "banco de dados" mockado
  services/                           # Camada de serviço (simula a API REST)
  styles/                             # SCSS (variáveis + globals + responsividade)
  types/                              # Tipos de domínio
  utils/                              # Regras de negócio puras (fluxo de status, autorização de transporte)
__tests__/                            # Testes unitários e de integração (Jest + Testing Library)
```
