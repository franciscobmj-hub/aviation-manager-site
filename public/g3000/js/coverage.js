(() => {
  'use strict';
  // A related module is a concrete training entry point, not a claim that every
  // procedure under the same chapter has an implemented system behind it.
  const sections={
    '1.1':['SDU Apps','Displays e organização'], '1.2':['Window Manager','Seleção, divisão e conteúdo das janelas'], '1.3':['Electrical Panel','Alimentação do cenário e reversão de display'], '1.4':['SDU Apps','Navegação SDU e MFW'], '1.5':['System Setup','Ajustes e ferramentas'], '1.6':['Initialization','Tarefas de inicialização'],
    '2.1':['PFD Settings','Atitude, altitude, proa, velocidade e referências'],'2.2':['Timers & Messages','Dados suplementares e cronômetros'],'2.3':['PFD Settings','Ativação do SVT, relevo sintético e simbologia de treino'],'2.4':['Alert Settings','Configuração de alertas de treino'],'2.5':['Sensor Status','Falhas e seleção de fontes'],
    '3.1':['Engine','Instrumentos ligados à potência do cenário'],'3.2':['Aircraft Systems','Motor, combustível, elétrica e ECS'],'3.3':['Reversionary Mode','Reconfiguração após falha'],
    '4.1':['Audio','Seleção de áudio'],'4.2':['COM1','Sintonia e transferência COM'],'4.3':['NAV1','Sintonia e transferência NAV'],'4.4':['Transponder','Código, modo e IDENT'],'4.5':['CPDLC','Logon e diálogo CPDLC local'],'4.6':['Intercom','Volume, isolamento e squelch'],'4.7':['COM Abnormal','Transmissão PTT contínua e indisponibilidade de sintonia'],
    '5.1':['Flight Plan','Rota ativa'],'5.2':['Map','Escala, orientação e camadas'],'5.3':['Alert Settings','Filtros e altitude de alerta'],'5.4':['Waypoint Info','Pontos de navegação e mais próximos'],'5.5':['Direct-To','Destino direto e perna ativa'],'5.6':['Flight Plan','Plano MOD, ativação e catálogo'],'5.7':['Procedures','SID, STAR e aproximação de treino'],'5.8':['PERF','Pesos, combustível e planejamento'],'5.9':['Trip Statistics','Tempo, combustível e posição'],'5.10':['Sensor Settings','Estado, seleção e inibição de sensores'],'5.11':['Sensor Status','Perda de fontes no cenário'],
    '6.1':['Datalink Weather','Fonte, camadas e alcance'],'6.2':['ACARS Weather','Pedido e leitura de boletins fictícios'],'6.3':['Lightning','Strike, Cell e limpeza dos retornos'],'6.4':['Weather Radar','Controles e ecos sintéticos'],'6.5':['Weather Radar','Tilt, ganho e setor'],'6.6':['Terrain','Apresentação relativa e topográfica'],'6.7':['Inhibits','Seleção e indicação de inibição'],'6.8':['Vertical Situation Display','Perfil sintético da trajetória'],'6.9':['Traffic','Apresentação de alvos de treino'],'6.10':['Traffic','Filtro e alcance de alvos de treino'],'6.11':['Traffic','Apresentação ADS-B e vetores de movimento absoluto ou relativo'],
    '7.1':['AFCS','Modos e referências'],'7.2':['AFCS','Seleção no controlador'],'7.3':['AFCS','Diretor de voo e painel de modos'],'7.4':['AFCS','HDG, NAV, ALT, VS e FLC'],'7.5':['AFCS','Acoplamento e indicação dos modos no painel'],'7.6':['Autothrottle','Seleção de modos e sequência guiada'],'7.7':['AFCS CPDLC','Resposta ao uplink e aplicação da referência aceita'],'7.8':['AFCS Alerts','Anúncios do AFCS, alertas sonoros e indicação de sobrevelocidade'],'7.9':['AFCS Abnormal','Compensação dos servos e descida de emergência em cenário de treino'],
    '8.1':['MFW Apps','Aplicativos do display multifunção'],'8.2':['SafeTaxi','Diagrama vetorial de pista da base local'],'8.3':['SurfaceWatch','Seleção de pista e aviso demonstrativo'],'8.4':['Charts','Catálogo local, procedimentos didáticos, escala, rotação e iluminação'],'8.5':['Phone','Discagem, histórico e contatos locais'],'8.6':['ACARS','Mensagem de texto e caixa de saída local'],'8.7':['Position Reports','Relatório de posição e envio periódico local'],'8.8':['Connectivity','Pareamento demonstrativo'],'8.9':['Connection Settings','Conexões disponíveis no cenário'],'8.10':['SXM Radio','Canal, favoritos e volume'],'8.11':['Data Logging','Gravação e exportação do voo em CSV'],'8.12':['Checklists','Navegação e marcação de listas didáticas'],'8.13':['Video','Seleção de duas vistas sintéticas'],'8.14':['ESP','Bancada da faixa de proteção lateral'],'8.15':['Databases','Estado e revisão das bases de exemplo'],'8.16':['Datalink Status','Estado do GDL 60 e efeito na telefonia de treino']
  };
  const appendices={
    'Annunciations and Alerts':['Messages','Consulta às mensagens do cenário'],
    'Database Management':['Databases','Estado e revisão das bases de exemplo'],
    'Aviation Terms, Abbreviations, and Acronyms':[null,'Glossário de referência'],
    'Frequently Asked Questions':[null,'Perguntas e respostas do fabricante']
  };
  const specific=[
    [/ADF|Tuning DME|DME Tuning|DME Hold/i,'ADF & DME'],
    [/Overpowering Autopilot Servos|Suspected Autopilot Malfunction|Emergency Descent Mode/i,'AFCS Abnormal'],
    [/Horizontal Situation Indicator|HSI Settings/i,'HSI Settings'],[/^Wind Data/i,'Wind'],[/MFW .*Apps.* Window/i,'MFW Apps'],[/^Window Manager$/i,'Window Manager'],
    [/^(?:Standby Database Catalog|Databases and Cycles|Databases)$/i,'Databases'],
    [/PERF VNAV/i,'PERF VNAV'],[/Active Landing PERF/i,'Landing PERF'],[/Active Takeoff PERF/i,'Takeoff Assistant'],
    [/^Departures$/i,'Departures'],[/^Arrivals$/i,'Arrivals'],[/^Approaches$/i,'Approaches'],[/Nearest Waypoints|Nearest, Viewing/i,'Nearest'],
    [/Intercom/i,'Intercom'],[/Trip Stat|OOOI/i,'Trip Statistics'],[/^Direct.to|Direct.to Navigation/i,'Direct-To'],[/Weight and Fuel|Weight & Fuel/i,'Weight & Fuel'],
    [/Crew Profiles?/i,'Crew Profiles'],[/Speed Bugs|Minimums|Barometric|Bearing Pointer/i,'PFD Settings'],[/Airspace Alert/i,'Alert Settings'],[/User Waypoints?/i,'User Waypoints'],
    [/Takeoff (PERF|Performance)/i,'Takeoff Assistant'],[/Landing (PERF|Performance)/i,'Landing PERF'],[/Emergency Return/i,'Emergency Return'],[/Timers and Messages|Timers & Messages/i,'Timers & Messages'],
    [/SiriusXM Radio/i,'SXM Radio'],[/^Contacts$/i,'Contacts'],[/^Fix(es| List)$/i,'Fix List'],[/Nearest Airports?/i,'Nearest'],[/Active Flight Plan/i,'Flight Plan'],[/Mode S Transponder/i,'Transponder'],[/Reversionary Mode/i,'Reversionary Mode'],
    [/Setting Up.*Range|Map Range|Map Orientation/i,'Map'],[/Selecting a Lightning Detection|Clearing Lightning Detection/i,'Lightning'],[/Position Report/i,'Position Reports'],[/^Checking Database Status$/i,'Databases']
  ];
  function section(p){let id;for(const [lv,title,start] of ManualData.outline){if(start>p)break;if(lv===1)id=null;if(lv===2)id=title.match(/^(\d+\.\d+)/)?.[1]||title;}return id;}
  function related(p,title){const id=section(p), base=sections[id]||appendices[id];if(!base||!base[0])return null;for(const [rx,app] of specific){const match=(title||'').match(rx);if(match)return app;}return base[0];}
  globalThis.Coverage={sections:{...sections,...appendices},related};
})();
