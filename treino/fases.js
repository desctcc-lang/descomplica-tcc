// Conteúdo do treino. Cada fase tem um cliente (c) e passos (p).
// Passo: meta = o que a resposta precisa fazer | cli = fala do cliente | ok = resposta modelo | no = [resposta ruim, motivo]
const MANUAL = `COMO TRABALHAMOS
Todo o atendimento acontece no WhatsApp, por texto e áudio: triagem, orçamento, agendamento e entrega. Não fazemos ligação, chamada de vídeo nem reunião presencial.
O cliente chega por anúncio ou indicação. O robô de triagem faz as 5 primeiras perguntas e passa a conversa para a atendente.
A atendente lê a triagem, não repete o que o cliente já respondeu e conduz: dificuldade, planejamento de entrega, garantias, orçamento e fechamento.
Depois do fechamento, a atendente agenda, libera para a produção e os consultores acompanham.

RESOLVER ANTES DE VENDER
Nenhum orçamento sai antes de a atendente interagir com o que o cliente contou.
Cada informação do cliente merece uma reação antes da próxima pergunta: acolher, comentar ou ajudar com algo concreto.
Antes do valor, a atendente precisa saber três coisas: a dificuldade, o que essa dificuldade causa na vida dele e o que seria um bom resultado.
O orçamento chega como solução para o problema que o cliente contou, com as palavras dele.
Se o cliente pedir o preço logo no início, não esconder nem enrolar: explicar o que falta saber e perguntar uma coisa.

ESTILO
Atendimento informal, acolhedor e próximo. Pode usar "querido(a)", "amigo(a)", "meu bem".
Mensagens de até 37 palavras, com uma pergunta por vez.
Primeiro acolher e entender, depois falar de valor.

PREÇOS
Projeto de TCC ou artigo de 10 páginas: R$ 390, ou 2 entregas de R$ 195.
Artigo de 12 páginas: R$ 430. Artigo de 15 páginas: R$ 480, ou 2 entregas de R$ 240.
Monografia de 20 páginas: R$ 620, ou 2 entregas de R$ 310.
Relatório de estágio de 10 páginas: R$ 390. Formatação: R$ 190. Slides: R$ 220.
Projeto de extensão Unopar ou Estácio: R$ 210. Projeto integrado: R$ 220. Projeto de ensino Unopar: R$ 390.
Dissertação de mestrado, tese de doutorado e trabalhos fora desta lista: confirmar o valor com a gestora antes de passar.
Página adicional pedida pelo orientador: R$ 30.
Slides de brinde só em trabalhos acima de R$ 300.

PRAZO
Entregar com no mínimo 7 dias de folga antes do prazo final do cliente.
Entre duas entregas, manter 10 dias de intervalo.

GARANTIAS
Pagamento somente no dia da entrega, nunca antes.
O cliente vê um vídeo do trabalho antes de pagar. Depois do pagamento recebe o arquivo.
Relatório de plágio CopySpider incluído. Correções necessárias por conta da equipe.

NEGOCIAÇÃO
Na primeira reclamação de preço, manter o valor com gentileza e reforçar as garantias.
Desconto de 10% ou parcelamento em 2 vezes no cartão: só na etapa de proposta especial do follow-up, nunca antes.

DEPOIS DO ORÇAMENTO
Follow-up 1, após 2 horas: mensagem automática pergunta o que o cliente achou da proposta.
Follow-up 2, 6 horas depois: mensagem automática avisa que há uma proposta especial do gestor e pergunta se pode enviar.
Follow-up 3: opção 1, desconto de 10%. Opção 2, parcelamento em 2 vezes no cartão.
Sem fechamento, o cliente vai para a coluna Recuperar. Depois de 7 dias, vai para Perdidos.
Quando o cliente responde a uma mensagem automática, a atendente assume como pessoa: retoma o que ele contou, descobre o motivo real e só então fala de condição.

LIMITES
Nunca prometer nota, aprovação ou resultado que depende da banca.
Nunca mentir sobre plágio, uso de IA, prazo ou concorrentes. Nunca inventar urgência.
Se não souber, dizer que vai confirmar com a gestora e dar um horário de retorno.`;

const BLOCOS = ['Assuma a conversa', 'Planeje e apresente', 'Contorne as dúvidas', 'Resgate depois do orçamento', 'Feche e agende'];

const FASES = [
{id:'abertura',b:0,t:'Assuma a conversa depois do robô',min:6,
 dica:'O cliente já respondeu 5 perguntas. Mostre que você leu e não repita nenhuma.',
 c:{n:'Camila',d:'Chegou pelo anúncio, está tímida e cansada de falar com robô.',tri:['Pedagogia','Unopar','Artigo científico','Ainda não sei'],v:'airy',skin:'#E9B48C',hair:'#5B2E1C',st:'longo',sh:'#C8553D'},
 p:[
 {meta:'Apresentar-se pelo nome, chamar Camila pelo nome e mostrar que leu a triagem, sem repetir perguntas do robô',cli:'Oi... já respondi as perguntas do robô. Agora é gente de verdade?',ok:'Oi, Camila! Agora é gente sim, sou a Thayse. Já vi aqui que é um artigo de Pedagogia. Como posso te ajudar?',no:[['Boa tarde. Informe nome, curso, universidade e tipo de trabalho.','O robô já perguntou tudo isso. Repetir mostra que você não leu a triagem.'],['Sim. O artigo de dez páginas custa 390 reais.','Você nem se apresentou e já falou de preço. Primeiro mostre que tem gente cuidando dela.']]},
 {meta:'Acolher a insegurança dela e perguntar qual parte está mais difícil',cli:'Que alívio! É que eu tô perdida, é a primeira vez que mexo com artigo.',ok:'Fica tranquila, querida, muita gente chega aqui assim. Qual parte está te deixando mais perdida?',no:[['Artigo é fácil, isso aí não tem segredo.','Você diminuiu a dificuldade dela. Quem está perdido precisa de acolhimento.'],['Certo. Já quer fechar o orçamento hoje?','Ela contou uma dificuldade e você pulou para a venda. Entenda o problema antes.']]},
 {meta:'Pedir as orientações ou o modelo pelo próprio WhatsApp e explicar o que acontece depois',cli:'Tudo, na verdade! A faculdade mandou um monte de orientação e eu não entendi nada.',ok:'Me manda essas orientações aqui mesmo que eu leio para você. Depois te explico o que precisa ser feito, tá?',no:[['Você precisa ler com atenção.','Ela já tentou e não entendeu. Tire esse peso dela e peça o material.'],['Vamos marcar uma chamada de vídeo para eu te explicar?','Nosso atendimento acontece todo no WhatsApp. Peça o arquivo e explique por mensagem ou áudio.']]}],
 end:'Nossa, já fiquei mais calma. Vou te mandar o arquivo agora!'},

{id:'reagir',b:0,t:'Reaja antes de perguntar de novo',min:7,
 dica:'O cliente contou algo? Primeiro responda a isso. A próxima pergunta vem depois.',
 c:{n:'Renata',d:'Trabalha em escola, cuida da avó e estuda de madrugada. Solta informações pessoais no meio da conversa.',tri:['Pedagogia','Anhanguera','Projeto de TCC','35 dias'],v:'airy',skin:'#C9875C',hair:'#2B1712',st:'chanel',sh:'#A8482F'},
 p:[
 {meta:'Reagir ao cansaço e à rotina dela antes de qualquer coisa e fazer uma pergunta ligada ao que ela contou',cli:'Oi! Desculpa a demora, só consigo responder agora. Trabalho na escola o dia todo e de noite cuido da minha avó.',ok:'Imagina, Renata, sem pressa! Que rotina puxada, e ainda cuidando da sua avó. Em que horário você consegue estudar?',no:[['Sem problema. Quantas páginas tem o projeto?','Ela abriu a vida dela e você respondeu com formulário. Reaja ao que ela contou antes de pedir dados.'],['Entendo. O projeto de dez páginas fica em 390 reais.','Um "entendo" seguido de preço não é empatia. Ela ainda nem contou onde está a dificuldade.']]},
 {meta:'Valorizar o esforço dela e perguntar o que já fez ou onde travou no projeto',cli:'Só de madrugada, quando ela dorme. Aí abro o computador e já tô morta.',ok:'Você é guerreira, viu! Estudar depois de um dia desses não é fácil. O que você já conseguiu fazer do projeto?',no:[['Então você precisa contratar a gente mesmo.','Você usou o cansaço dela como argumento de venda. Valorize o esforço e continue ouvindo.'],['Tenta dormir mais cedo, ajuda bastante.','Ela não escolheu essa rotina. Conselho pronto parece julgamento.']]},
 {meta:'Comemorar o que ela já tem e dar uma orientação útil e gratuita sobre o objetivo do projeto, ou oferecer para olhar o texto',cli:'Fiz a introdução, mas a professora disse que meu objetivo não tá claro. Fiquei até com vergonha.',ok:'Não precisa ter vergonha, você já tem a introdução! Objetivo claro diz o que você quer descobrir, com um verbo só. Me manda que eu olho?',no:[['A gente refaz tudo do zero para você.','Você jogou fora o que ela fez com esforço. Comemore o avanço e ajude no ponto que travou.'],['Professora é exigente mesmo. Posso mandar o orçamento?','Ela falou de vergonha e você falou de orçamento. Resolva uma dúvida dela primeiro.']]}],
 end:'Nossa, ninguém tinha me explicado assim. Vou te mandar agora! Você já me ajudou e eu nem contratei nada.'},

{id:'leitura',b:0,t:'Leia a triagem e a pessoa',min:7,
 dica:'Descubra o que a pessoa precisa antes de oferecer qualquer coisa.',
 c:{n:'Rogério',tri:['Administração','Estácio','Artigo científico','45 dias'],d:'Trabalha o dia todo, cursa Administração à noite e fala pouco.',v:'rounded',skin:'#C98F65',hair:'#2B211C',st:'curto',sh:'#3C5A73',beard:1},
 p:[
 {meta:'Mostrar que leu a triagem, explicar que falta um dado para o valor e perguntar só o número de páginas',cli:'Opa. Já falei tudo pro robô. Quanto fica?',ok:'Oi, Rogério! Já li tudo aqui. Para te passar o valor certinho só falta uma coisa: quantas páginas a faculdade pede?',no:[['Depende.','Resposta seca encerra a conversa. Diga do que depende e puxe a próxima pergunta.'],['A partir de 210 reais, pode chegar a mais de mil.','Uma faixa tão larga confunde. Pergunte o número de páginas e dê o valor correto depois.']]},
 {meta:'Descobrir a maior dificuldade dele com uma pergunta aberta',cli:'Quinze páginas. Só não tenho tempo pra nada.',ok:'Imagino, trabalhar e estudar cansa mesmo. O que mais está travando você nesse artigo hoje?',no:[['Todo mundo tem tempo, é só se organizar.','Você julgou o cliente. Mostre que entende a rotina dele e pergunte onde está a trava.'],['Beleza. Vou montar o orçamento.','Ele abriu uma brecha sobre a rotina e você passou direto. Descubra a dor antes de mandar o valor.']]},
 {meta:'Confirmar com as próprias palavras o que entendeu e perguntar se há modelo ou orientações da faculdade',cli:'Travei na metodologia. O orientador some e não responde.',ok:'Entendi: a metodologia parou e o orientador não ajuda. A faculdade te passou algum modelo ou orientação?',no:[['Orientador é tudo igual, nenhum presta.','Falar mal do orientador não ajuda e pega mal. Acolha o problema e avance.'],['Tá. Qual é o seu curso mesmo?','O curso está na triagem. Ele abriu um problema e você perguntou o que já tinha. Repita o que entendeu e avance.']]}],
 end:'Tenho o modelo sim, vou te mandar agora. Gostei que você prestou atenção.'},

{id:'prazo',b:0,t:'Descubra o prazo de verdade',min:7,
 dica:'O prazo que o cliente fala primeiro quase nunca é a data final.',
 c:{n:'Jéssica',tri:['Enfermagem','Unip','Monografia','Urgente'],d:'Enfermagem, ansiosa, fala rápido e quer tudo para ontem.',v:'glassy',skin:'#8E5A3C',hair:'#1E1614',st:'cacho',sh:'#2F7F79'},
 p:[
 {meta:'Acalmar e perguntar a data exata em que ela precisa enviar à faculdade',cli:'Coloquei urgente no robô porque é urgente mesmo, é pra ontem! Vocês conseguem?',ok:'Calma, meu bem, vamos resolver juntas. Qual é a data exata que a faculdade marcou para o envio?',no:[['Conseguimos sim, qualquer prazo!','Você prometeu sem saber a data. Promessa no escuro vira reclamação depois.'],['Urgente é mais caro.','Você respondeu com ameaça de preço. Descubra a data antes de qualquer conclusão.']]},
 {meta:'Separar a data de envio da data da apresentação e perguntar se o orientador precisa ver antes',cli:'A banca é daqui a um mês, dia trinta.',ok:'Ótimo saber! E antes da banca, seu orientador precisa receber o trabalho em qual dia?',no:[['Então entregamos dia trinta.','Dia trinta é a banca. O trabalho precisa chegar antes, com folga para ajustes.'],['Um mês é muito tempo, relaxa.','Você desmereceu a ansiedade dela e não descobriu quando o orientador precisa ver.']]},
 {meta:'Propor uma entrega com pelo menos 7 dias de folga antes do dia 20 e confirmar se atende',cli:'Nossa, é mesmo! Ele quer ver até o dia vinte.',ok:'Então a gente te entrega até o dia treze, assim sobra uma semana para ajustes. Essa data te atende?',no:[['Fechado, entrego dia vinte.','Faltou folga. A regra da casa pede no mínimo sete dias antes do prazo final.'],['Vou ver com a equipe e qualquer coisa te aviso.','Isso deixa a cliente no vazio. Proponha uma data concreta e peça a confirmação dela.']]}],
 end:'Dia treze tá perfeito! Ufa, agora eu consigo dormir.'},

{id:'tema',b:1,t:'Quando o cliente não tem tema',min:6,
 dica:'Sugira um tema só, com recorte claro. Muita opção trava a decisão.',
 c:{n:'Lucas',tri:['Direito','Uninassau','Monografia','60 dias'],d:'Estudante de Direito, indeciso, responde sempre com dúvida.',v:'rounded',skin:'#F0C6A4',hair:'#8A5A2B',st:'topete',sh:'#5C6B3A',glass:1},
 p:[
 {meta:'Tranquilizar e perguntar de qual área do Direito ele mais gosta',cli:'Então, eu nem tenho tema ainda. Isso é problema?',ok:'Problema nenhum, Lucas! A gente te ajuda nisso. De qual área do Direito você mais gosta?',no:[['Sem tema não dá para começar. Volte quando tiver.','Você mandou o cliente embora. Ajudar a escolher o tema já mostra o valor do atendimento.'],['Pode ser qualquer um, a gente inventa.','Isso passa descuido. Mostre interesse pelo que ele gosta de estudar.']]},
 {meta:'Sugerir UM único tema de Direito do Consumidor com recorte específico e pedir a opinião dele',cli:'Acho que consumidor... Mas não sei, é muito amplo, né?',ok:'O que acha deste tema: a responsabilidade das plataformas digitais nos golpes de compra pela internet?',no:[['Tem muitos: bancos, planos de saúde, internet, viagens, telefonia...','Ele já está indeciso e você abriu cinco caminhos. Escolha um tema e pergunte o que ele acha.'],['Faça sobre Direito do Consumidor mesmo.','Faltou recorte. Ele acabou de dizer que acha amplo demais.']]},
 {meta:'Orientar a validar o tema com o orientador e combinar o próximo passo com prazo',cli:'Gostei! Mas será que meu orientador vai aceitar?',ok:'Manda para ele hoje e pede o retorno. Se ele quiser mudar, a gente ajusta junto. Amanhã te chamo, combinado?',no:[['Vai aceitar com certeza, pode confiar.','Você prometeu uma decisão que é do orientador. Oriente a validar e ofereça ajuste.'],['Aí é com você.','Você soltou a mão do cliente bem na hora da dúvida. Diga o que ele faz agora e quando você retorna.']]}],
 end:'Combinado! Vou mandar pra ele agora mesmo.'},

{id:'resolver',b:1,t:'Resolva antes de vender',min:9,
 dica:'O orçamento está travado. Ele só abre quando você souber a dor, a consequência e o resultado que o cliente quer.',
 c:{n:'Fábio',d:'Pai de primeira viagem, já perdeu um semestre por causa do TCC. Pede o preço logo de cara para se proteger.',tri:['Administração','Unopar','Artigo científico','50 dias'],v:'rounded',skin:'#EBB992',hair:'#4B2A19',st:'topete',sh:'#365E54',beard:1},
 p:[
 {meta:'Não enrolar sobre o preço: dizer que já vai passar, explicar que quer entender o caso e perguntar o que aconteceu com o artigo até agora',cli:'Oi, só quero saber o valor. Artigo de quinze páginas.',ok:'Já te passo, Fábio! Só quero entender seu caso para te propor a coisa certa. O que aconteceu com esse artigo até agora?',no:[['Fica 480 reais. Vamos fechar?','O preço saiu sem nenhuma conversa. Agora ele só pode comparar número com número.'],['Primeiro responda minhas perguntas, depois eu falo o valor.','Você colocou condição e criou uma disputa. Diga que vai passar o valor e mostre interesse no caso.']]},
 {meta:'Acolher a perda do semestre e perguntar o que isso causou ou o que mais o preocupa agora',cli:'Aconteceu que eu reprovei semestre passado. Meu filho nasceu bem na época da entrega.',ok:'Parabéns pelo seu filho! E imagino como foi difícil escolher entre os dois. O que mais te preocupa dessa vez?',no:[['Com a gente você não reprova.','Você prometeu um resultado que não controla e passou por cima da história dele. Acolha primeiro.'],['Que pena. E qual é o tema?','Ele contou o momento mais difícil do curso e recebeu duas palavras. Reaja de verdade antes de seguir.']]},
 {meta:'Mostrar que entendeu o peso da promoção no emprego e perguntar o que seria um bom resultado para ele',cli:'Perder a promoção. A empresa só me promove com o diploma, e agora tenho uma família pra sustentar.',ok:'Agora entendi o tamanho disso para você. O que precisa acontecer nesses cinquenta dias para você ficar tranquilo?',no:[['Então vale a pena pagar 480, né?','Você usou o medo dele para empurrar o preço. Descubra o que ele precisa para ficar tranquilo.'],['Entendi. Vou mandar o orçamento.','Falta a última peça: o que é um bom resultado para ele. Sem isso a proposta sai genérica.']]},
 {meta:'Repetir com as palavras dele o problema e o que ele precisa, propor um plano com acompanhamento e folga no prazo, e pedir permissão para mostrar a proposta',cli:'Preciso ver o trabalho andando. Da outra vez deixei tudo pra última semana.',ok:'Então o plano é este: duas entregas, para você ver o trabalho andando, e uma semana de folga no prazo. Posso te mostrar a proposta?',no:[['Temos plágio, correção, vídeo e slides. Fica 480.','Você listou serviços e esqueceu o que ele pediu: ver o trabalho andando. Monte o plano em cima disso.'],['Não se preocupe, vai dar tudo certo.','Frase bonita não tranquiliza quem já reprovou. Mostre um plano com etapas e folga.']]}],
 end:'Era isso que eu precisava. Pode mostrar a proposta, eu já tô mais tranquilo.'},

{id:'preco',b:1,t:'Diga seu preço sem pedir desculpa',min:7,
 dica:'Fale o valor com firmeza, explique o que está incluído e pare de falar.',
 c:{n:'Patrícia',tri:['Psicologia','Unip','Artigo científico','40 dias'],d:'Cursa Psicologia, objetiva. Contou que o estágio toma as tardes e que tem medo de não dar conta do prazo.',v:'airy',skin:'#EDBE9B',hair:'#B5672B',st:'chanel',sh:'#7A3E5D'},
 p:[
 {meta:'Ligar a proposta ao que ela contou (estágio e medo do prazo) e dizer com firmeza R$ 480, sem se desculpar',cli:'Já te passei tudo: artigo de quinze páginas, Psicologia. Qual é o valor?',ok:'Patrícia, pensei em deixar uma semana de folga no prazo, já que o estágio toma suas tardes. O artigo completo fica em 480 reais.',no:[['Olha, é um pouquinho salgado, desculpa, mas fica 480.','Você pediu desculpa pelo preço. Se você acha caro, a cliente também vai achar.'],['Artigo de quinze páginas: 480 reais.','O valor está certo, mas veio solto. Ela contou do estágio e do medo do prazo: ligue a proposta a isso.']]},
 {meta:'Explicar a opção de 2 entregas de R$ 240 e que o pagamento só acontece no dia da entrega',cli:'E eu preciso pagar tudo agora?',ok:'Não! Você paga só no dia da entrega. E pode dividir em duas entregas de 240 reais.',no:[['Precisa de metade adiantado para começar.','Isso contraria a regra da casa: pagamento só no dia da entrega, nunca antes.'],['Depois a gente vê isso.','Cliente comparando preço quer clareza. Responda na hora como funciona o pagamento.']]},
 {meta:'Citar o vídeo do trabalho antes do pagamento e fazer uma pergunta de avanço sobre as datas',cli:'Hum. E como eu sei que o trabalho está pronto mesmo?',ok:'Você recebe um vídeo do trabalho antes de pagar. Viu, gostou, aí paga e recebe o arquivo. As datas te atendem?',no:[['Pode confiar, somos uma empresa séria.','Confiança pede prova. Conte que ela vê o vídeo do trabalho antes do pagamento.'],['Todo mundo confia, nunca ninguém reclamou.','Você fez uma afirmação que não consegue comprovar. Use a garantia real, que é o vídeo.']]}],
 end:'Ah, assim faz sentido. As datas me atendem sim.'},

{id:'silencio',b:1,t:'Escute o áudio até o final',min:6,
 dica:'O cliente que manda áudio longo quer ser ouvido. Responda curto e pergunte bem.',
 c:{n:'Seu Antônio',tri:['História','Uniasselvi','Projeto integrado','50 dias'],d:'Voltou a estudar aos 58 anos, conversa bastante e tem medo de tecnologia.',v:'buttery',skin:'#D9A27C',hair:'#C9C5BD',st:'calvo',sh:'#7B4B2A',glass:1,beard:1},
 p:[
 {meta:'Valorizar a história dele em uma frase e fazer uma pergunta curta, sem mudar para vendas',cli:'Minha filha, eu voltei a estudar com 58 anos, acredita? Todo mundo falou que eu era doido.',ok:'Que orgulho, seu Antônio! O que fez o senhor voltar a estudar?',no:[['Que legal. O projeto integrado sai por 220 reais, com relatório de plágio e correção.','Ele abriu o coração e você respondeu com tabela. Uma pergunta curta aqui vale mais que o preço.'],['Eu também acho difícil, minha tia tentou e desistiu, porque é muita coisa mesmo.','Você puxou a conversa para você e ainda desanimou o cliente.']]},
 {meta:'Descobrir com qual parte da tecnologia ele tem dificuldade, com paciência e sem infantilizar',cli:'Era um sonho antigo. Mas esse negócio de computador me derruba, viu.',ok:'A gente vai no seu ritmo. Qual parte do computador mais atrapalha o senhor?',no:[['É fácil, seu Antônio, até criança mexe.','Você constrangeu o cliente. Mostre paciência e pergunte onde ele trava.'],['Então peça para um neto ajudar.','Você passou o problema adiante. O cliente quer sentir que você vai ajudar.']]},
 {meta:'Oferecer um jeito simples de enviar as orientações e confirmar se ele consegue',cli:'É mandar arquivo. Eu nunca sei onde fica salvo.',ok:'O senhor pode tirar uma foto da folha e me mandar aqui mesmo. Fica bom assim?',no:[['Basta exportar em PDF e anexar pelo gerenciador de arquivos.','Você usou termos que ele acabou de dizer que não domina. Ofereça um caminho simples, como a foto.'],['Sem o arquivo eu não consigo fazer nada.','Você travou a conversa. Encontre outra forma de receber a orientação.']]}],
 end:'Foto eu sei tirar! Vou mandar já. Muito obrigado pela paciência, viu.'},

{id:'caro',b:2,t:'“Achei caro”',min:7,
 dica:'Não brigue e não corra para o desconto. Entenda a comparação.',
 c:{n:'Diego',tri:['Educação Física','Unopar','Projeto de TCC','30 dias'],d:'Educação Física, brincalhão, pechincha por esporte.',v:'rounded',skin:'#A86F48',hair:'#19130F',st:'curto',sh:'#D08A1D'},
 p:[
 {meta:'Acolher a reação sem baixar o preço e perguntar com o que ele está comparando',cli:'Eita! 390 reais? Tá caro demais, hein!',ok:'Entendo, Diego! Me conta, está caro comparando com quê?',no:[['Consigo fazer por 300 então.','Você cortou o preço em um segundo e mostrou que o valor não era sério.'],['Caro é reprovar.','Frase de efeito com medo pressiona o cliente. Pergunte o que está por trás da objeção.']]},
 {meta:'Manter o valor com gentileza e reforçar uma ou duas garantias reais',cli:'É que tô apertado esse mês. Não rola um precinho camarada?',ok:'Esse valor já está no limite, amigo. Nele entram as correções e o relatório de plágio, sem custo extra.',no:[['Não. O preço é esse.','A posição está certa, a forma não. Mantenha o valor com gentileza e lembre o que ele recebe.'],['Vou falar com a gestora e te dou 20% agora.','Você queimou a proposta especial cedo demais e passou do limite. Ela existe só no follow-up e é de 10%.']]},
 {meta:'Oferecer a divisão em 2 entregas de R$ 195 como saída para o orçamento apertado e perguntar se ajuda',cli:'Pô, mas pagar 390 de uma vez pra mim não dá mesmo.',ok:'Então a gente divide em duas entregas de 195, com dez dias entre elas. Assim ajuda você?',no:[['Aí fica difícil, né.','Você desistiu. A divisão em duas entregas resolve exatamente esse problema.'],['Pega emprestado com alguém, é rapidinho.','Nunca empurre o cliente para uma dívida. Ofereça a divisão em duas entregas.']]}],
 end:'Aí sim! 195 agora eu consigo. Bora fechar!'},

{id:'barato',b:2,t:'“Achei mais barato em outro lugar”',min:7,
 dica:'Compare garantias, não ataque o concorrente.',
 c:{n:'Bruna',tri:['Ciências Contábeis','Anhanguera','Relatório de estágio','35 dias'],d:'Contábeis, desconfiada, já levou um golpe na internet.',v:'glassy',skin:'#F2CDB0',hair:'#2A1A18',st:'longo',sh:'#3E3A72'},
 p:[
 {meta:'Responder sem falar mal do concorrente e convidar a comparar as garantias',cli:'Achei um cara que faz por 150. Por que o de vocês é 390?',ok:'Bom você pesquisar, Bruna! Vale comparar as garantias. Ele cobra antes ou só depois que você vê o trabalho?',no:[['Esse aí é golpista, certeza.','Você acusou alguém sem prova. Ensine a cliente a comparar e deixe ela tirar a conclusão.'],['Então fecha com ele.','Você encerrou a venda por orgulho. A cliente voltou porque ainda tem dúvida.']]},
 {meta:'Mostrar empatia pelo golpe e explicar a ordem segura: vídeo, pagamento, arquivo',cli:'Ele pede tudo adiantado... E eu já caí em golpe uma vez, perdi 200 reais.',ok:'Sinto muito, Bruna, isso é horrível. Aqui você vê o vídeo do trabalho, paga e só então recebe o arquivo.',no:[['Também, foi pagar adiantado...','Você culpou a vítima. Acolha primeiro e depois mostre como ela fica protegida.'],['Aqui isso não acontece, fica tranquila.','Faltou explicar o motivo. Conte a ordem: vídeo, pagamento e arquivo.']]},
 {meta:'Oferecer prova verificável sem se ofender e propor o próximo passo',cli:'Mas como eu sei que vocês não são golpe também?',ok:'Pergunta justa! Te mando nosso CNPJ e as avaliações para você conferir com calma. Posso enviar agora?',no:[['Então vamos fazer uma chamada de vídeo para você me ver.','Não fazemos chamada de vídeo. Ofereça o que existe: CNPJ, avaliações e o vídeo do trabalho antes do pagamento.'],['Se não confia, não posso fazer nada.','Pode sim. CNPJ, avaliações e o vídeo antes do pagamento respondem essa dúvida.']]}],
 end:'Pode mandar! Se estiver tudo certo eu fecho com vocês.'},

{id:'dificeis',b:2,t:'Perguntas difíceis, resposta honesta',min:8,
 dica:'Plágio, IA e nota: transparência vende mais que promessa.',
 c:{n:'Marcelo',tri:['Engenharia Civil','Estácio','Monografia','45 dias'],d:'Engenharia, cético, testa cada palavra que você fala.',v:'buttery',skin:'#DDAA84',hair:'#4A3527',st:'topete',sh:'#4B4F55',beard:1},
 p:[
 {meta:'Explicar o relatório CopySpider sem prometer 0% de plágio',cli:'Me garante zero por cento de plágio?',ok:'Zero ninguém pode garantir, porque citação também conta. Você recebe o relatório CopySpider para conferir tudo.',no:[['Garanto! Zero por cento, sempre.','Citações e termos técnicos aparecem no relatório. Essa promessa não se sustenta.'],['Isso aí quase nenhum professor olha.','Você tratou um assunto sério com descaso. Explique o relatório CopySpider.']]},
 {meta:'Responder sobre IA com transparência e sem mentir, explicando o processo ou dizendo que vai confirmar',cli:'E vocês usam inteligência artificial? Fala a verdade.',ok:'Boa pergunta, e merece resposta certa. Vou te mandar um áudio explicando como a equipe trabalha. Pode ser?',no:[['Imagina, nunca!','Não negue por reflexo. Se você não tem certeza de como a equipe fez, confirme e responda a verdade.'],['Hoje todo mundo usa, para de bobeira.','Você desviou da pergunta e diminuiu a preocupação dele. Responda com transparência.']]},
 {meta:'Não prometer nota ou aprovação e explicar o que está nas mãos da equipe, como correções e apoio',cli:'Então me promete que eu tiro dez.',ok:'A nota é da banca, Marcelo, essa eu não prometo. Prometo ajustar o que o orientador pedir até ficar certo.',no:[['Dez garantido, pode confiar!','Nota depende da banca e da sua apresentação. Prometa só o que a equipe controla.'],['Aí não é problema nosso.','A resposta afastou o cliente. Diga o que não promete e, em seguida, o que você entrega.']]}],
 end:'Respeito. Prefiro quem fala a verdade. Vamos em frente.'},

{id:'pensar',b:3,t:'Transforme “vou pensar” em data',min:7,
 dica:'Respeite o tempo do cliente e saia da conversa com um combinado.',
 c:{n:'Aline',tri:['Serviço Social','PUC Minas','Dissertação de mestrado','90 dias'],d:'Acabou de receber o orçamento. Educada, evita dizer não.',v:'airy',skin:'#7B4A30',hair:'#120D0B',st:'coque',sh:'#B8475A'},
 p:[
 {meta:'Descobrir com leveza qual dúvida ficou, sem pressionar',cli:'Achei interessante... Vou pensar e te falo, tá?',ok:'Claro, Aline, pensa com calma! Só me conta: ficou dúvida no valor, no prazo ou em outra coisa?',no:[['Tá bom, qualquer coisa chama.','Você soltou a conversa. Uma pergunta leve descobre o que falta para ela decidir.'],['Mas a promoção acaba hoje!','Você inventou urgência. Isso quebra a confiança e contraria a regra da casa.']]},
 {meta:'Acolher que ela decide com o marido e oferecer material que facilite a conversa dos dois',cli:'É que eu preciso ver com meu marido, a gente divide as contas.',ok:'Perfeito, decidam juntos! Te mando o orçamento escrito com as garantias, assim fica fácil mostrar para ele. Pode ser?',no:[['Você precisa de permissão dele?','Você constrangeu a cliente. Dividir a decisão é normal: ajude os dois a decidir.'],['Me passa o número dele que eu convenço.','Você invadiu a relação do casal. Dê o material e deixe ela conduzir.']]},
 {meta:'Combinar dia e horário específicos para o retorno',cli:'Pode sim, me manda. Aí a gente conversa.',ok:'Já estou enviando! Posso te chamar amanhã às dez para saber o que vocês decidiram?',no:[['Beleza, fico no aguardo.','Ficar no aguardo não é combinado. Proponha dia e horário.'],['Vou te chamar de hora em hora para não esquecer.','Insistência afasta. Um horário combinado já resolve.']]}],
 end:'Pode, amanhã às dez tá ótimo. Obrigada por não me apressar.'},

{id:'follow2h',b:3,t:'Follow-up de 2 horas: vire gente',min:7,
 dica:'A mensagem automática só abre a porta. Quem entra é você: retome a história do cliente.',
 c:{n:'Wesley',d:'Recebeu há 2 horas o orçamento de R$ 480, artigo de 15 páginas. Contou que o pai está doente e o tempo sumiu.',tri:['Logística','Unopar','Artigo científico','40 dias'],v:'rounded',skin:'#6F432B',hair:'#0F0B09',st:'curto',sh:'#2C6E8F',beard:1},
 pre:'Oi, Wesley! O que você achou da nossa proposta?',
 p:[
 {meta:'Agradecer o retorno, retomar algo pessoal que ele contou (o pai doente ou a falta de tempo) e perguntar o que faltou para decidir',cli:'Oi... vi sim. Achei legal, mas sei lá.',ok:'Oi, Wesley, aqui é a Thayse! Como está seu pai? Me conta com calma: o que te deixou em dúvida na proposta?',no:[['Legal! Então posso agendar?','Ele disse "sei lá" e você ouviu "sim". Descubra a dúvida antes de tentar fechar.'],['Qual parte da proposta você não entendeu?','Soou como cobrança e como robô. Retome o que ele contou e pergunte com leveza.']]},
 {meta:'Validar o medo dele e perguntar ou confirmar o ponto exato, sem oferecer desconto',cli:'Meu pai tá melhorando, obrigado por lembrar. É que eu tenho medo de pagar e dar ruim, sabe?',ok:'Que bom que ele está melhor! Seu medo é normal. O que seria dar ruim para você: atrasar ou vir diferente do pedido?',no:[['Te dou 10% e a gente fecha agora.','O problema dele é medo, não preço. Desconto aqui não resolve e ainda diminui seu trabalho.'],['Não vai dar ruim, confia.','Você pediu confiança sem entender o medo. Descubra do que exatamente ele tem receio.']]},
 {meta:'Ligar a garantia certa ao medo dele: ver o vídeo antes de pagar e correções por conta da equipe, e propor o próximo passo',cli:'Vir diferente do que a faculdade pediu. Já aconteceu com um colega meu.',ok:'Por isso você vê o vídeo do trabalho antes de pagar, e a gente corrige o que precisar. Posso reservar sua data?',no:[['Temos plágio, slides, correção, vídeo, prazo, formatação, tudo incluso.','Você listou tudo e o que importava se perdeu. Responda ao medo dele com a garantia certa.'],['Seu colega contratou errado.','Você julgou o colega e não respondeu ao medo. Mostre como aqui ele confere antes de pagar.']]}],
 end:'Ah, vendo antes eu fico tranquilo. Pode reservar!'},

{id:'especial',b:3,t:'Proposta especial sem parecer desespero',min:7,
 dica:'São duas opções: 10% de desconto ou 2 vezes no cartão. Descubra qual resolve o problema da pessoa.',
 c:{n:'Tatiane',d:'Orçamento de R$ 390, projeto de ensino. Mãe de dois filhos, com o mês apertado. Respondeu ao segundo follow-up.',tri:['Pedagogia','Unopar','Projeto de ensino','30 dias'],v:'airy',skin:'#D79B72',hair:'#3A211A',st:'cacho',sh:'#6B3F7C'},
 pre:'Oi, Tatiane! Temos uma proposta especial do gestor para você. Posso te passar?',
 p:[
 {meta:'Responder como pessoa e perguntar se o que pesa é o valor total ou pagar de uma vez, antes de apresentar as opções',cli:'Pode passar sim. Mas já aviso que esse mês tá difícil.',ok:'Obrigada por ser sincera, Tati! O que pesa mais para você: o valor total ou pagar tudo de uma vez?',no:[['Opção 1: 10%. Opção 2: cartão em 2x. Qual você quer?','Ela disse que o mês está difícil e recebeu um cardápio. Pergunte primeiro o que pesa mais.'],['Difícil está para todo mundo, né?','Você diminuiu a dificuldade dela. Acolha e descubra o que pesa mais.']]},
 {meta:'Indicar a opção que resolve o caso dela: 2 vezes de R$ 195 no cartão, com clareza, sem empurrar',cli:'É pagar de uma vez. O valor eu até entendo, mas com duas crianças não sobra.',ok:'Então o melhor para você é dividir no cartão: duas vezes de 195 reais. Assim cabe no seu mês?',no:[['Então te dou 10%, fica 351 à vista.','Ela explicou que o problema é pagar de uma vez. O desconto à vista não resolve isso.'],['Faço 10% e ainda em 2 vezes, só para você.','As opções são uma ou outra. Você não pode juntar as duas condições.']]},
 {meta:'Dizer que o pagamento acontece só na entrega e conduzir para reservar a data, sem inventar urgência',cli:'Cabe! Mas eu já tenho que passar o cartão hoje?',ok:'Não precisa! Você só paga no dia da entrega, depois de ver o vídeo do trabalho. Vamos reservar sua data?',no:[['Sim, é só hoje, amanhã acaba.','Você inventou urgência e contrariou a garantia. O pagamento acontece no dia da entrega.'],['Não. Quando quiser fechar, me chama.','Ela já disse que cabe e você devolveu a decisão. Conduza para reservar a data.']]}],
 end:'Vamos! Nossa, tirou um peso das minhas costas.'},

{id:'recuperar',b:3,t:'Resgate antes que vire perdido',min:8,
 dica:'Na coluna Recuperar, cobrança espanta. Volte com algo útil para aquela pessoa.',
 c:{n:'Larissa',d:'Sumiu depois do terceiro follow-up. Tinha dito que travou na escolha do tema, em Nutrição.',tri:['Nutrição','Unip','Monografia','50 dias'],v:'glassy',skin:'#F0C39E',hair:'#C4552B',st:'longo',sh:'#4E7A4B',glass:1},
 p:[
 {sis:1,meta:'Escrever a primeira mensagem de reaproximação: chamar pelo nome, retomar a trava dela no tema de Nutrição, oferecer uma ajuda útil e fazer uma pergunta fácil de responder',cli:'Larissa está na coluna Recuperar há 4 dias e não respondeu a nenhum follow-up. Escreva a mensagem que faz ela voltar.',ok:'Oi, Larissa! Lembrei de você: já conseguiu definir o tema de Nutrição? Separei uma ideia, quer que eu te mande?',no:[['Oi, tudo bem? Ainda tem interesse?','Essa mensagem serve para qualquer pessoa e pede um não. Retome a dificuldade que ela contou.'],['Último aviso: sua proposta vai expirar hoje!','Ameaça afasta e a urgência é falsa. Volte com algo útil para ela.']]},
 {meta:'Entregar a ajuda prometida: UM tema específico de Nutrição e perguntar o que ela acha',cli:'Oi! Desculpa o sumiço, tô sem cabeça. Ainda não tenho tema não. Manda a ideia!',ok:'Imagina, acontece! O que acha deste tema: consumo de ultraprocessados e saúde de adolescentes em escolas públicas?',no:[['Mando sim, mas primeiro vamos fechar?','Você prometeu ajuda e cobrou por ela. Entregue a ideia e ganhe a confiança de volta.'],['Pode ser obesidade, diabetes, atletas, idosos ou gestantes.','Ela está sem cabeça e recebeu cinco opções. Mande um tema só.']]},
 {meta:'Aproveitar o entusiasmo, perguntar o que travou da outra vez ou propor um próximo passo pequeno e com data',cli:'Amei! Era isso que tava me travando, eu nem abri mais a proposta.',ok:'Que bom! Então vou atualizar sua proposta com esse tema e te mando hoje às quatro. Pode ser?',no:[['Que bom! Qualquer coisa estou aqui.','Ela voltou animada e você deixou esfriar. Proponha um próximo passo com horário.'],['Por que você não me respondeu antes?','Cobrança estraga a volta. O que importa é o próximo passo.']]}],
 end:'Pode sim! Obrigada por não desistir de mim, viu.'},

{id:'agendar',b:4,t:'Fechou? Agende e libere a produção',min:6,
 dica:'O sim do cliente ainda não é venda pronta. Confirme tudo por escrito e explique o próximo passo.',
 c:{n:'Théo',d:'Aceitou um artigo de 15 páginas em 2 entregas de R$ 240, dias 10 e 20. Quer saber o que acontece agora.',tri:['Marketing','Anhanguera','Artigo científico','Dia 27'],v:'rounded',skin:'#B9794E',hair:'#2E1A12',st:'cacho',sh:'#26221F',glass:1},
 p:[
 {meta:'Comemorar com o cliente e pedir o nome completo para fazer o agendamento',cli:'Fechado, pode fazer! E agora, o que acontece?',ok:'Que alegria, Théo! Agora eu agendo o seu trabalho. Me passa seu nome completo?',no:[['Ok, vou agendar.','Ele acabou de dizer sim e recebeu frieza. Comemore e peça o que falta para agendar.'],['Agora você faz o Pix.','Pagamento só no dia da entrega. Agora é a hora do agendamento.']]},
 {meta:'Confirmar por escrito o combinado: artigo de 15 páginas, dias 10 e 20, R$ 240 em cada entrega, e pedir o ok',cli:'Théo Martins da Silva. Só isso?',ok:'Só confirma para mim: artigo de quinze páginas, entregas nos dias 10 e 20, 240 reais em cada uma. Está certinho?',no:[['Só isso, obrigada!','Faltou confirmar o combinado. Páginas, datas e valores por escrito evitam briga depois.'],['Só. O total é 480 e entrego assim que der.','Assim que der não é data. Confirme dia 10 e dia 20.']]},
 {meta:'Explicar que o trabalho segue para a produção, que os consultores acompanham e que tudo continua neste WhatsApp',cli:'Certinho! E enquanto isso eu falo com quem?',ok:'Comigo, aqui mesmo no WhatsApp! Já liberei para a produção e nossos consultores acompanham. Se a faculdade mudar algo, me avisa.',no:[['Com ninguém, é só esperar.','Cliente sem notícia fica ansioso e desiste. Diga quem acompanha e por onde ele fala.'],['Te ligo toda semana para contar.','Não fazemos ligação. Todo o acompanhamento acontece pelo WhatsApp.']]}],
 end:'Show! Vou passar seu contato para um amigo meu que também está precisando.'},

{id:'bravo',b:4,t:'Acalme o cliente bravo',min:8,
 dica:'Ouça, assuma o próximo passo e dê um prazo. Nessa ordem.',
 c:{n:'Vanessa',antiga:1,tri:['Letras','Mackenzie','Tese de doutorado','Em correção'],d:'Cliente antiga, o orientador devolveu o trabalho e ela está furiosa.',v:'glassy',skin:'#E3AC86',hair:'#7A1F1A',st:'chanel',sh:'#262322'},
 p:[
 {meta:'Acolher sem se justificar nem culpar alguém e pedir o apontamento do orientador',cli:'Olha, eu tô muito chateada! O orientador devolveu o trabalho todo riscado!',ok:'Vanessa, entendo sua chateação e vou resolver com você. Me manda os apontamentos do orientador?',no:[['Calma, não precisa falar assim.','Mandar alguém se acalmar piora tudo. Reconheça o sentimento e assuma o próximo passo.'],['O orientador é que é chato mesmo.','Culpar o orientador não corrige o trabalho. Peça os apontamentos.']]},
 {meta:'Confirmar que as correções necessárias são por conta da equipe, sem custo',cli:'E ainda vou ter que pagar por isso, né? Só me faltava essa!',ok:'Não vai, não! As correções necessárias são por nossa conta, isso faz parte da garantia.',no:[['Depende do tamanho da correção.','A garantia cobre as correções necessárias. Resposta vaga aumenta a raiva.'],['São 30 reais por página.','Esse valor é de página adicional, não de correção. Aqui a garantia cobre.']]},
 {meta:'Dar um prazo concreto de retorno e dizer quem acompanha',cli:'Tá, mas eu preciso disso rápido. Quando fica pronto?',ok:'Vou conferir com a equipe agora e te confirmo a data ainda hoje, até as seis. Eu mesma acompanho, tá?',no:[['O mais rápido possível.','Isso não é prazo. Diga o horário em que você retorna com a data.'],['Fica pronto em uma hora!','Você prometeu antes de ver o tamanho da correção. Dê primeiro um horário de retorno e cumpra.']]}],
 end:'Tá bom. Obrigada, eu cheguei aqui nervosa e você me ouviu.'},

{id:'chefao',b:4,t:'Atendimento completo com a Dona Sônia',min:9,
 dica:'Agora vale tudo: acolher, investigar, apresentar o valor, contornar e fechar.',
 c:{n:'Dona Sônia',tri:['Gestão Pública','Faveni','Monografia','Uns 40 dias'],d:'Gestão Pública, exigente, muda de assunto e testa sua paciência.',v:'buttery',skin:'#C68A62',hair:'#8D8A86',st:'coque',sh:'#8B2E2E',glass:1},
 p:[
 {meta:'Apresentar-se, chamar pelo nome, mostrar que leu a triagem e perguntar a maior preocupação dela',cli:'Boa tarde. Já chamei três lugares e ninguém me responde direito. Vocês também vão me enrolar?',ok:'Oi, dona Sônia, sou a Thayse! Já li sua monografia de Gestão Pública aqui e vou cuidar da senhora. O que mais te preocupa nela?',no:[['Aqui é diferente, somos os melhores.','Autoelogio não resolve a frustração dela. Acolha e pergunte o que mais preocupa.'],['Pois não.','Ela contou que foi mal atendida em três lugares e recebeu mais uma resposta fria.']]},
 {meta:'Investigar o prazo com uma única pergunta',cli:'É não dar tempo! São vinte páginas. O tema e o modelo eu já tenho.',ok:'Com tema e modelo a senhora já está adiantada! Qual é a data final para enviar à faculdade?',no:[['São 620 reais.','O valor está certo, mas falta o prazo. Sem a data você não monta uma proposta.'],['Qual o prazo, o curso, a universidade e o tipo de trabalho?','Foram quatro perguntas, e três já estão na triagem. Pergunte só o prazo exato.']]},
 {meta:'Apresentar R$ 620 com firmeza, com a opção de 2 entregas de R$ 310 e pagamento na entrega',cli:'Tenho quarenta dias. E quanto vai me custar essa brincadeira?',ok:'A monografia fica em 620 reais, em duas entregas de 310. A senhora só paga no dia de cada entrega.',no:[['Uns seiscentos e pouco.','Valor aproximado passa insegurança. Diga 620 reais e explique a divisão.'],['620, com entrada de 310 hoje.','A regra da casa não permite entrada. O pagamento acontece no dia da entrega.']]},
 {meta:'Manter o valor com gentileza e reforçar garantia real, sem dar desconto',cli:'Minha sobrinha pagou bem menos. Você não consegue melhorar isso?',ok:'Entendo, dona Sônia. Esse valor já está no limite e inclui correções, relatório de plágio e os slides de brinde.',no:[['Sua sobrinha deve ter pegado coisa ruim.','Você ofendeu a sobrinha e perdeu a cliente. Reforce o que está incluído.'],['Tá bom, faço por 500.','Você deu um desconto que não pode dar. A proposta especial só entra no follow-up, e o limite é 10%.']]},
 {meta:'Conduzir ao fechamento pedindo o nome completo e confirmando o próximo passo',cli:'Hum... gostei de você, minha filha. O que eu preciso fazer agora?',ok:'Fico feliz! Me passa seu nome completo e o modelo da faculdade, e eu já agendo as duas entregas.',no:[['Pensa direitinho e depois me fala.','Ela disse sim e você devolveu a dúvida. Peça o nome completo e agende.'],['Faz o Pix que eu começo.','Pagamento antes da entrega contraria a garantia que você acabou de vender.']]}],
 end:'Sônia Maria Ferreira, pode anotar! E vou indicar você para minha turma inteira.'}
];

// Cliente surpresa: o jogo sorteia nome e triagem. As falas servem para qualquer curso e trabalho.
const SORTEIO={
 nomes:['Juliana','Fernanda','Mariana','Beatriz','Carolina','Priscila'],
 cursos:['Pedagogia','Direito','Enfermagem','Administração','Psicologia','Ciências Contábeis','Serviço Social','Educação Física','Nutrição','Engenharia Civil','Farmácia','Gestão de RH'],
 faculdades:['Unopar','Anhanguera','Estácio','Unip','Uniasselvi','Uninter','Faveni','Cruzeiro do Sul'],
 trabalhos:['Projeto de extensão','Projeto de TCC','Projeto integrado','Artigo científico','Monografia','Relatório de estágio','Relatório de aula prática','Dissertação de mestrado','Tese de doutorado','Slides de apresentação'],
 prazos:['20 dias','30 dias','45 dias','60 dias','Ainda não sei']};
const SURPRESA={id:'surpresa',b:-1,t:'Cliente surpresa',min:8,
 dica:'A triagem muda a cada partida. Leia as respostas do robô e resolva antes de vender.',
 c:{n:'',d:'Acabou de sair do robô de triagem. Você só sabe o que ela respondeu nele.',tri:[],v:'airy',skin:'',hair:'',st:'',sh:''},
 p:[
 {meta:'Apresentar-se, chamar a cliente pelo nome, citar algo da triagem dela e perguntar como pode ajudar',cli:'Oi! O robô falou que uma pessoa ia me atender. É você?',ok:'Sou eu sim, me chamo Thayse! Já li tudo o que você contou para o robô. O que está mais difícil nesse trabalho?',no:[['Sim. Qual é o seu curso e o tipo de trabalho?','Essas respostas estão na triagem do robô. Leia antes e mostre que você já conhece o caso.'],['Sim. Vou te passar o orçamento.','Você ainda não conversou com ela. Nenhum orçamento sai antes de entender a dificuldade.']]},
 {meta:'Reagir com empatia ao que ela contou e perguntar o que já tentou ou já tem pronto',cli:'Ai, tudo! Eu começo, apago, começo de novo. Já chorei na frente do computador.',ok:'Poxa, imagino sua angústia. Começar e apagar cansa demais mesmo. O que você já tem escrito, mesmo que ache ruim?',no:[['Entendo. Quantas páginas são?','Ela contou que chorou e recebeu um pedido de dados. Reaja ao sentimento antes de perguntar.'],['Então deixa com a gente que resolve.','Você ainda não sabe o que precisa ser resolvido. Pergunte o que ela já tem.']]},
 {meta:'Valorizar o que ela já tem e perguntar o que está em jogo ou o que mais a preocupa',cli:'Tenho umas duas páginas, mas acho que não serve pra nada.',ok:'Serve sim, duas páginas já mostram seu caminho! Me conta: o que mais te preocupa se esse trabalho não sair?',no:[['Duas páginas é muito pouco mesmo.','Você confirmou a insegurança dela. Valorize o que já existe e continue ouvindo.'],['Joga fora, a gente começa do zero.','Você descartou o esforço dela sem nem ler. Valorize e pergunte o que mais preocupa.']]},
 {meta:'Acolher a pressão da família e perguntar o que a deixaria tranquila, sem usar o medo para vender',cli:'Decepcionar minha mãe. Ela pagou meu curso inteiro, sabe?',ok:'Que lindo o esforço da sua mãe, dá para sentir seu carinho. O que deixaria você tranquila nas próximas semanas?',no:[['Então fecha logo, para não decepcionar ela.','Você usou a mãe dela para pressionar. Isso quebra a confiança. Acolha e pergunte o que traz tranquilidade.'],['Entendi. Você paga em quantas vezes?','Ela falou da mãe e você falou de pagamento. Reaja ao que ela contou.']]},
 {meta:'Juntar o que ela contou, propor um plano que responda a isso e pedir permissão para apresentar a proposta',cli:'Saber que alguém tá me acompanhando e que não vai atrasar.',ok:'Então faço assim: aproveito suas páginas, te dou notícia por aqui e deixo uma semana de folga. Posso te mostrar a proposta?',no:[['Todos os nossos clientes ficam satisfeitos.','Frase genérica não responde ao pedido dela. Fale de acompanhamento e de folga no prazo.'],['Ótimo, me manda seu nome completo para fechar.','Ela ainda não viu a proposta. Mostre o plano e peça permissão para apresentar o valor.']]}],
 end:'Pode sim! Nossa, pela primeira vez eu senti que alguém me escutou.'};
