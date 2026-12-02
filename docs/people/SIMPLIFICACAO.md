# Colaboradores — simplificação

## Conferência do pedido

- Vínculo escolhido antes do formulário. Seis etapas: Dados pessoais, Contato, Informações profissionais, Dados bancários, Documentos, Conferir e salvar. Sem etapa Contrato.
- RG, um E-mail, sem emergência/parentesco, Unidade, remuneração, comissão ou jornada CLT. Supervisor nos três vínculos. Campos com altura uniforme e Observações ao final.
- CLT: entrada, setor, cargo, supervisor, CTPS, PIS/PASEP, modalidade e cinco opções de experiência. Entrada conta como dia 1; dois períodos de 45 dias exibem fim inicial e previsão, sem efetivar prorrogação. Datas ajustáveis.
- Estágio: sem Cargo/Unidade, com escola/curso/semestre, jornada 20h/30h, término inicial de um ano inclusivo, ajustável. Aumentar o término na edição exige confirmação do RH ao salvar; não há renovação automática.
- PJ: entrada, setor, supervisor, CNPJ e razão social; sem Cargo/Unidade/jornada/remuneração.
- Dados bancários nas etapas e ficha: banco, titular, tipo/chave Pix, agência, conta e tipo da conta; editáveis.
- Documentos em pastas por vínculo com ícone, contagem, busca e indicadores. Adicionar e solicitar por ação; conferência recolhida. Coleta compacta no cadastro, sem notas fiscais e sem obrigar anexos.
- Notas Fiscais em subaba somente da ficha PJ; área própria existente no Meu Espaço PJ preservada. Prazos, competências e conferências mantidos.
- Ficha apenas com Visão Geral, Dados Pessoais, Documentos, Dados Bancários e Notas Fiscais PJ. Sem Contratos/Histórico/Acessos na interface; estruturas, arquivos e registros internos preservados. Campos profissionais apresentados conforme vínculo e valores preenchidos.
- Configurações de campos/documentos e referências futuras compartilhadas preservadas. Unidade permanece somente interna, sem opção no menu de configurações.

## Validação

Tipos, lint restrito aos arquivos afetados e build Next. Conferência pontual no navegador local com Auth/Data API sintéticos em loopback: cadastro, edição e ficha CLT/Estágio/PJ, cálculo 45+45 inclusivo (01/01/2026 → 14/02/2026 e previsão 31/03/2026), estágio 01/01/2026 → 31/12/2026, banco, cadastro sem anexos, pastas e exclusividade da subaba fiscal. Sem suíte extensa nem novos testes permanentes. Capturas e logs na pasta ignorada `work/simple-people`.

ViaCEP: consulta client-side somente do CEP informado, timeout, proteção contra respostas obsoletas e fallback manual. Exemplo público tentado: 01001000. O proxy de saída do ambiente retornou HTTP 403 no túnel antes de alcançar o ViaCEP. A solicitação de liberação apenas desse domínio não concluiu a confirmação; nenhuma configuração mudou. No navegador, a mensagem de falha e o preenchimento manual foram conferidos. **Retorno real do ViaCEP continua pendente de validação em rede autorizada; não foi substituído por resposta simulada nem declarado aprovado.**

Sem Supabase real nos testes, sem Auth/RLS/grants, produção, integrações adicionais, merges ou armazenamento remoto. Proteção de acesso e isolamento local preservados. A única consulta externa implementada é ViaCEP, solicitada explicitamente; não envia nome/CPF/endereço cadastrado, apenas CEP.
