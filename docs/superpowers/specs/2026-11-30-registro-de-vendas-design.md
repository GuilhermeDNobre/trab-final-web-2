# Registro administrativo de vendas

## Fluxo do lojista

- A aba **Vendas** do painel lista as vendas mais recentes primeiro. A lista mostra data, comprador, itens com quantidades, total, saldo e situação. É possível buscar pelo nome do comprador e filtrar pela situação.
- Em **Nova venda**, o admin informa o comprador como texto, a data da venda (inicialmente hoje), um ou mais produtos com suas quantidades e o valor total cobrado. Cada item pode ser selecionado do catálogo ou digitado. O sistema guarda o nome usado no lançamento; alterações posteriores no catálogo não mudam a venda.
- O admin pode salvar sem recebimento ou já registrar um recebimento parcial ou integral em **Nova venda**. Ao abrir a venda, ele vê o histórico e pode usar **Registrar recebimento** enquanto houver saldo. Cada recebimento tem valor, data e forma (Pix, dinheiro, cartão ou outro). Recebimentos diferentes, no mesmo dia ou em dias diferentes, podem usar formas distintas.
- Nos campos de valor, o admin digita apenas os números, começando pelos centavos. Por exemplo, `8500` aparece como `R$ 85,00`, com os separadores inseridos automaticamente.
- **Pendente** indica que nada foi recebido; **Parcialmente paga**, que ainda há saldo após um recebimento; **Paga**, que o valor recebido é igual ao total. A data da venda permanece a mesma após o recebimento.

## Dados e API

Uma coleção `sales` no MongoDB guarda a venda e seus recebimentos. A venda contém a data, o comprador, a lista de itens (nome registrado e quantidade inteira positiva), o total e o acumulado recebido. O saldo é a diferença entre esses valores. Quantias são armazenadas em centavos inteiros. Datas são dias de calendário em `YYYY-MM-DD`, com “hoje” no fuso `America/Fortaleza`; é possível lançar datas anteriores. A data do recebimento deve estar entre a data da venda e hoje, inclusive.

As rotas `/admin/sales` (lista e criação), `/admin/sales/:id` (detalhe) e `/admin/sales/:id/payments` (novo recebimento) exigem o JWT administrativo. A API valida os dados e adiciona o recebimento e seu valor ao acumulado numa atualização atômica condicionada ao saldo, para impedir que recebimentos simultâneos excedam o total. Pagamentos acima do saldo recebem um erro de conflito; a interface informa o problema e atualiza o saldo apresentado.

## Escopo e verificação

A ação é manual, no painel administrativo. A venda não altera o estoque nem é criada automaticamente pelo checkout. Edição, exclusão e estorno ficam fora desta primeira versão.

Os testes da API cobrem autorização, criação sem pagamento ou com recebimento inicial, acúmulo de recebimentos, quitação, filtros, datas inválidas e recusa de valores acima do saldo, inclusive em lançamentos simultâneos.
