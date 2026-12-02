# Documentos de colaboradores — demonstração local

## Entrega

Categorias expansíveis por vínculo: pessoais, formação, contratos/aditivos, profissionais, saúde ocupacional restrita, notas fiscais PJ, termos/declarações, desligamento e outros. Categorias e tipos são configuráveis, ordenáveis e desativáveis. Configurações incluem vínculos, obrigatoriedade na admissão, validade sugerida, antecedência do lembrete e visibilidade ao profissional. Obrigatoriedade na admissão não impede concluir o cadastro manual.

A quinta etapa do cadastro é Documentos. A sequência fica Dados pessoais, Contato, Informações profissionais, Contrato, Documentos e Conferir. Os anexos desta etapa passam a integrar a mesma ficha ao salvar, sem cópia paralela para Admissão. `professionalId`, ID do documento e versões são referências reutilizáveis no futuro.

Envios, edição de informações, substituições, conferências e arquivamento preservam versões e histórico com autor/data. Estados de conferência: Pendente, Em análise, Aprovado e Correção solicitada. Vencido é calculado pela validade, preservando o estado de conferência. Nova versão volta a Em análise. PDF e imagens permitem visualização; outros formatos podem ser baixados. Arquivos demonstrativos locais de até 10 MB. O PDF público fornecido contém apenas texto fictício e nenhuma informação pessoal.

PJ: competências mensais por ano dentro dos contratos PJ; múltiplas notas, conferência individual, pendências/atrasos, registro de envio após o prazo e configuração de vencimento padrão ou específico. O dia padrão 10 do mês seguinte é apenas demonstrativo, editável; dia 31 é ajustado ao último dia do mês. Não há integração fiscal, contábil ou financeira.

## Acesso demonstrativo

- A Base de Colaboradores continua restrita às guardas gerenciais existentes e RH/Diretoria.
- Meu Espaço é acessado pelo menu da conta, com a guarda existente `home.view`. Contém apenas os documentos do cadastro próprio **fictício**, sem inferir uma associação com cadastro real por nome/e-mail.
- Profissionais CLT, Estágio, PJ e lideranças consultam/enviam somente os documentos próprios autorizados; sem aprovação, edição de metadados, arquivamento, solicitação ou acesso à equipe. Os novos arquivos aguardam conferência do RH.
- Saúde ocupacional e categorias marcadas como restritas são bloqueadas para todos nesta etapa. Não existe permissão privada específica configurada; RH/Diretoria não recebem autorização implícita. Não foi criado seletor de autorização para contornar isso. A categoria de saúde permanece restrita mesmo ao renomear.
- O simulador existente demonstra as diferenças, sem novas permissões reais ou alteração de Auth. IDs, organização, modo e chave de contexto vêm do servidor autenticado. Ações locais verificam proprietário, organização, vínculo e visibilidade.

## Persistência e notificações

Mantida a chave gerencial anterior `people-registry-v1:real:<org>:<user>:<roles>` e o namespace `people-registry-v1:simulation:<selection-key>`. Meu Espaço de perfis não gerenciais tem chave própria por organização/usuário/vínculo. O carregamento adapta o formato antigo, preservando arquivos/versões existentes; exemplos só são usados na primeira inicialização. Configurações salvas anteriormente não são substituídas por novos exemplos.

Os perfis simulados continuam isolados entre si e dos reais. Não há sincronização entre contas, perfis ou dispositivos; enviar como profissional simulado não injeta arquivos na simulação RH. A conferência pelo RH pode ser testada com os envios fictícios já preparados na própria visualização gerencial.

A central global lê os avisos derivados do mesmo registro local e recebe atualizações da página por evento do navegador com chave de contexto. O adaptador de leitura não grava nem replica arquivos. Avisos: conferência, validade próxima/vencida, notas pendentes/atrasadas, solicitações e correções. Categorias restritas e documentos não autorizados não produzem avisos para aquele contexto. Links resolvidos pelo catálogo permitido. Leitura individual/todas preservada. Nenhuma entrega externa, e-mail, WhatsApp ou tarefa remota.

Tudo permanece demonstrativo. O armazenamento do navegador e o relógio local não substituem autorização, confidencialidade, auditoria e horários de um servidor. Usar exclusivamente dados e arquivos fictícios. Sem Supabase, Storage remoto, migrations, Auth/RLS, grants, produção, portal operacional ou merge.

## Validação e roteiro manual

Verificações essenciais: tipos, lint dos arquivos afetados, compilação e revisão das guardas/chaves. Checagem pontual efêmera dos fluxos de envio/conferência/substituição, organização/proprietário, confidencialidade, notificações, arquivamento e competências PJ. Sem nova suíte ou testes de navegador; validação funcional/visual manual pelo usuário conforme AGENTS.md.

1. RH: Colaboradores → ficha → Documentos. Solicitar, enviar, aprovar, pedir correção, reenviar, consultar versões e arquivar.
2. Configurações: criar/editar categoria e tipo, ajustar vínculos, validade/lembretes e visibilidade. Saúde permanece bloqueada.
3. Novo cadastro: avançar até a quinta etapa, anexar PDF fictício e concluir; repetir sem anexos.
4. Simulador CLT/Estágio: menu da conta → Meu Espaço. Consultar solicitação/correção, enviar versão e conferir ausência das ações gerenciais.
5. Simulador PJ: Meu Espaço → Notas fiscais; ano/competência, duas notas e prazo. RH testa aprovação dos exemplos PJ na própria ficha gerencial.
6. Simulador Liderança: apenas documentos próprios; Base de Colaboradores e documentos da equipe indisponíveis.
7. Abrir o envelope, conferir avisos, marcar como lidos e recarregar para validar persistência. Alternar perfis para conferir isolamento.
