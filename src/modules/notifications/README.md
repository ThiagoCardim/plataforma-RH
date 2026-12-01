# Central de notificações — protótipo local

`NotificationCenter` recebe um feed já autorizado (`NotificationItem[]`), o catálogo de destinos permitidos (`Shortcut[]`) e uma chave de persistência. Cada item tem ID estável, categoria, título, mensagem, data ISO e destino opcional por ID do catálogo. A central é reutilizável; futuros adaptadores devem filtrar mensagens e informações no servidor antes de fornecê-las ao componente. O estado do cliente nunca autoriza acesso a módulos ou dados.

Nesta etapa, `demoNotifications` fornece apenas exemplos fictícios. Não consulta módulos, não gera obrigações, não envia mensagens e não implementa transporte remoto. Destinos são resolvidos pelo catálogo disponível para a visualização atual; não há URLs arbitrárias persistidas. O clique no destino também marca o exemplo como lido. Marcar todas atua sobre todo o feed, independentemente do filtro visual.

Somente IDs e horários de leitura ficam no armazenamento local. As chaves reais usam `notifications-v1:real:<organização>:<usuário>`; as simuladas usam `notifications-v1:simulation:<chave de simulação>`. A troca de perfil remonta a central com outro feed/chave. As preferências não são copiadas entre contas, organizações ou simulações, nem sincronizadas entre dispositivos. Integração real, entrega e permissões definitivas permanecem fora deste protótipo.
