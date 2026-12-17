'use strict';

window.PERFIS_PATRIMONIAL = {
  generico: {
    rotulo: 'Padrão / Empresarial Geral',
    tipoTexto: 'Seguro Patrimonial Empresarial',
    enquadramento: '',
    intro: 'O estudo foi elaborado com base nas informações previamente coletadas, considerando o perfil e as necessidades apresentadas, com o objetivo de oferecer a melhor relação entre proteção e investimento para a atividade da sua empresa.',
    destaques: [
      { t: 'Foco Estrutural e Responsabilidade Civil:', x: 'Mapeamento prioritário contra danos à infraestrutura física do imóvel e proteção financeira dedicada para eventuais danos materiais e corporais causados a terceiros durante a operação comercial.' },
      { t: 'Garantia de Valor de Novo:', x: 'Aplicação explícita de Cláusula de Valor de Novo nas coberturas aplicáveis, garantindo que, em situações de sinistro, a indenização seja calculada pelo custo de reposição atual dos bens, sem dedução ou aplicação de depreciação pelo tempo de uso.' }
    ],
    coberturasSugeridas: ['incendio', 'danos_eletricos', 'vendaval', 'rc_operacoes'],
    riscos: [
      { t: 'Instalações Elétricas:', x: 'Adequar toda a fiação elétrica aparente, protegendo-a por meio de eletrodutos e/ou eletrocalhas rígidas.' },
      { t: 'Extintores de Incêndio:', x: 'Realizar a recarga dos extintores quando necessária (mantendo conformidade com as normas da ABNT) e garantir que permaneçam desobstruídos e com livre acesso.' },
      { t: 'Armazenamento de Materiais:', x: 'Organizar e manter mercadorias e matérias-primas com distância mínima de 1 (um) metro em relação a luminárias, cobertura, estruturas metálicas e fontes de calor.' },
      { t: 'Corredores de Circulação:', x: 'Manter os corredores livres e organizados, preservando largura mínima de 1 (um) metro para facilitar a circulação e o acesso aos equipamentos de combate a incêndio.' }
    ]
  },

  alimentos: {
    rotulo: 'Alimentos (Supermercados, Atacados e Distribuidoras)',
    tipoTexto: 'Seguro Patrimonial Empresarial — Alimentos e Distribuição',
    enquadramento: 'Supermercados, Atacados, Atacarejos e Distribuidoras de Alimentos',
    intro: 'O estudo foi estruturado considerando a operação de supermercados, atacados e distribuidoras de alimentos, com foco na proteção de estoques de alto giro, mercadorias em câmaras frias, estrutura de armazenagem e equipamentos de movimentação interna.',
    destaques: [
      { t: 'Proteção de Estoque e Cadeia do Frio:', x: 'Atenção dedicada às coberturas de Danos Elétricos e Contaminação/Deterioração de Mercadorias em Ambientes Frigorificados, preservando produtos secos, resfriados e congelados.' },
      { t: 'Operação e Continuidade:', x: 'Amparo financeiro para paralisações decorrentes de sinistros cobertos, além de proteção para empilhadeiras, estrutura do galpão/loja e danos a terceiros.' }
    ],
    coberturasSugeridas: [
      'incendio', 'danos_eletricos', 'vendaval', 'deterioracao_frigorificados',
      'equipamentos_moveis', 'lucros_cessantes', 'subtracao_bens', 'rc_operacoes'
    ],
    riscos: [
      { t: 'Câmaras Frias e Refrigeração:', x: 'Realizar manutenção preventiva periódica nos compressores, condensadores e sensores de temperatura, mantendo registro atualizado das revisões.' },
      { t: 'Armazenamento e Paletização:', x: 'Manter mercadorias e embalagens com distância mínima de 1 (um) metro em relação a luminárias, cobertura, quadros elétricos e fontes de calor.' },
      { t: 'Movimentação Interna:', x: 'Delimitar corredores de circulação para empilhadeiras e paleteiras, preservando largura livre e acesso desobstruído aos extintores e hidrantes.' },
      { t: 'Instalações Elétricas:', x: 'Adequar toda a fiação aparente com eletrodutos rígidos e manter manutenção em dia nos painéis de força que alimentam as áreas frigorificadas.' }
    ]
  },


  saude: {
    rotulo: 'Saúde (Clínicas, Consultórios, Laboratórios)',
    tipoTexto: 'Seguro Patrimonial Empresarial — Clínicas e Saúde',
    enquadramento: 'Clínicas Médicas, Odontológicas, Consultórios e Laboratórios',
    intro: 'O estudo foi elaborado para proteger a infraestrutura física, os equipamentos eletrônicos de alto valor agregado e a continuidade do atendimento aos pacientes, assegurando tranquilidade patrimonial para a gestão da clínica.',
    destaques: [
      { t: 'Equipamentos Sensíveis:', x: 'Cobertura reforçada contra Danos Elétricos e Subtração de Bens para proteger aparelhos de diagnóstico, computadores e mobiliário clínico.' },
      { t: 'Ambiente com Fluxo de Pacientes:', x: 'Proteção de Responsabilidade Civil Operações e Vidros, além de suporte para recomposição de documentos e registros.' }
    ],
    coberturasSugeridas: [
      'incendio', 'danos_eletricos', 'subtracao_bens', 'rc_operacoes',
      'vidros', 'recomposicao_docs', 'perda_aluguel', 'assistencia'
    ],
    riscos: [
      { t: 'Proteção Elétrica:', x: 'Utilizar estabilizadores, nobreaks e aterramento adequado nos equipamentos médicos e de diagnóstico de maior sensibilidade.' },
      { t: 'Insumos Refrigerados:', x: 'Caso a clínica armazene vacinas ou reagentes, manter controle diário de temperatura e sistema de contingência.' },
      { t: 'Segurança Física:', x: 'Manter controle de acesso, fechaduras reforçadas e circuito interno de câmeras (CFTV) em funcionamento.' },
      { t: 'Prevenção de Incêndio:', x: 'Conservar extintores dentro da validade, sinalização de emergência e corredores livres para circulação de pacientes.' }
    ]
  },

  escritorios: {
    rotulo: 'Escritórios (Advocacia, Contabilidade, Tecnologia)',
    tipoTexto: 'Seguro Patrimonial Empresarial — Escritórios e Serviços',
    enquadramento: 'Escritórios Administrativos, Consultorias e Prestadores de Serviços',
    intro: 'O estudo foi desenhado para proteger o espaço de trabalho, mobiliário, estações de computadores e documentação estratégica do escritório, garantindo rápida retomada das atividades em caso de imprevisto.',
    destaques: [
      { t: 'Infraestrutura e TI:', x: 'Cobertura voltada para danos elétricos em computadores, servidores e sistemas de climatização, além de proteção contra subtração de bens.' },
      { t: 'Documentos e Continuidade:', x: 'Amparo para recomposição de registros e documentos e pagamento ou perda de aluguel em caso de interdição do imóvel.' }
    ],
    coberturasSugeridas: [
      'incendio', 'danos_eletricos', 'subtracao_bens', 'recomposicao_docs',
      'perda_aluguel', 'rc_operacoes', 'vidros', 'assistencia'
    ],
    riscos: [
      { t: 'Sistemas Elétricos e Climatização:', x: 'Evitar sobrecarga em tomadas/benjamins e realizar limpeza e manutenção periódica dos aparelhos de ar-condicionado.' },
      { t: 'Backup de Dados:', x: 'Manter rotina regular de backup em nuvem ou servidor externo para arquivos contábeis, jurídicos ou administrativos.' },
      { t: 'Controle de Acesso:', x: 'Zelar pelo fechamento seguro de portas e janelas fora do horário comercial e pela manutenção de alarmes/câmeras.' }
    ]
  }
};
