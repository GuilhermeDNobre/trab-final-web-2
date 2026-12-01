# Sugestões de fotos no cadastro de produtos

No cadastro e na edição, **Buscar imagens** usa o nome do produto para mostrar até seis fotos de embalagens do Open Food Facts. Cada opção mostra uma miniatura, o nome e o volume quando informado pelo catálogo. Clicar em uma opção atualiza a prévia; só salvar o formulário altera o produto. É possível substituir ou remover a seleção, ou escolher **Enviar do computador** a qualquer momento.

A busca parte de uma rota autenticada do backend, que valida o nome, limita o tempo da consulta e devolve apenas opções com imagem do CDN do Open Food Facts. O formulário mostra mensagens distintas para busca vazia e falha do provedor; nenhuma delas bloqueia o cadastro ou o upload local. Se o nome mudar, resultados da consulta anterior não são exibidos.

Fotos sugeridas são salvas pela URL original, com crédito para o Open Food Facts e link para a licença CC BY-SA 3.0 no catálogo. Fotos locais continuam usando o upload existente. Não é preciso migrar o banco nem obter uma chave de API.

Validar autenticação, consulta por nome, remoção de resultados sem foto e indisponibilidade da fonte. Conferir no formulário a seleção, substituição por arquivo local, remoção e salvamento com e sem foto.
