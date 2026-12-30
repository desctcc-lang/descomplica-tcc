// Tabela de preços: tipo -> [páginas padrão, {páginas: valor}]
const ART={10:390,12:430,15:480,20:620,30:750,40:975,60:1740};
const TABELA={
'Artigo científico':[10,{7:290,...ART}],'Monografia':[20,ART],'Projeto de TCC':[10,{7:290,8:320,10:390}],'TCC I':[7,{7:290}],
'Relatório de estágio':[10,{10:390}],'Projeto de extensão':[4,{4:210}],'Projeto integrado':[4,{4:220}],'Projeto de ensino':[10,{10:390}],
'Prática pedagógica':[4,{4:210}],'Relatório de aula prática':[10,{10:290}],'Slides':['',{'':220}],'Formatação de trabalho':['',{'':190}],
'Dissertação de mestrado':['',{}],'Tese de doutorado':['',{}]};
const GARANTIAS=`✅ Pagamento somente no dia da entrega
✅ Todas as correções necessárias são por minha conta
✅ Receberá um relatório de plágio Copy Spider comprovando a autenticidade do trabalho.
✅ Você recebe um vídeo do seu trabalho para ver que de fato foi feito antes de fazer o pagamento, em seguida você faz o pagamento e eu envio o arquivo`;
const BRINDE='BRINDE: E ainda mais, Você ganha um Slide de apresentação em PowerPoint Padrão ABNT para valorizar ainda mais a sua pesquisa 🎓';
const FECHO='O que achou das datas sugeridas, te atendem bem para solucionarmos o seu trabalho?';
// Momentos do treino em que o orçamento é a resposta certa. prazo: 'dia/mês' ou dias a partir de hoje. n = mínimo de entregas
const ORCA={
'marina-3':{tipo:'Artigo científico',tema:'Saúde mental dos enfermeiros',pag:12,prazo:'20/05',card:1},
'edson-3':{tipo:'Artigo científico',tema:'Clima organizacional e saída de funcionários em pequenas empresas',pag:10,prazo:'10/06',card:1,livre:1},
'edson-4':{tipo:'Artigo científico',tema:'Clima organizacional e saída de funcionários em pequenas empresas',pag:10,prazo:'10/06',n:2,livre:1},
'cleide-3':{tipo:'Projeto de extensão',tema:'Leitura com crianças na creche',pag:4,prazo:'15/04',card:1},
'cleide-5':{tipo:'Projeto integrado',tema:'Alfabetização e ludicidade',pag:4,prazo:'29/04',card:1},
'rosana-3':{tipo:'Relatório de estágio',tema:'Estágio no CRAS',pag:10,prazo:'24/06',card:1},
'preco-0':{tipo:'Artigo científico',tema:'A definir',pag:15,prazo:40},
'preco-1':{tipo:'Artigo científico',tema:'A definir',pag:15,prazo:40,n:2},
'caro-2':{tipo:'Projeto de TCC',tema:'A definir',pag:10,prazo:30,n:2},
'chefao-2':{tipo:'Monografia',tema:'Tema enviado pela cliente',pag:20,prazo:40},
'recuperar-2':{tipo:'Monografia',tema:'Consumo de ultraprocessados e saúde de adolescentes em escolas públicas',pag:20,prazo:50}};
const FALAS_ORC={
ok:'O orçamento saiu completo: dados do trabalho, datas, valor e garantias por escrito. O cliente lê tudo e decide com segurança.',
gar:'As garantias por escrito respondem ao medo do cliente, e ele pode reler quando quiser.',
cedo:'Este ainda não é o momento do orçamento. Primeiro responda ao que o cliente acabou de dizer.',
valor:'O valor do orçamento não bate com a tabela da casa. Confira o tipo de trabalho e o número de páginas.',
data:'A data passou do prazo final do cliente, ou falta o intervalo de dez dias entre as entregas.',
divide:'O cliente precisa dividir o pagamento, e o orçamento saiu em entrega única. Escolha duas entregas.',
gcedo:'As garantias não respondem ao que o cliente acabou de dizer. Guarde para quando ele mostrar medo de pagar, de golpe ou de correção.'};
// O que o Sr. Desc fala na hora em cada erro da conversa livre. A tela mostra o ponto exato da resposta.
const FALAS_ERRO={
pagcedo:'Formas de pagamento vai depois do orçamento. O cliente ainda não sabe o valor.',
gartarde:'O áudio de garantias vai antes do orçamento. Aqui, responda ao que o cliente acabou de dizer.',
ignorou:'Você passou direto pelo que o cliente acabou de contar.',
fora:'Sua resposta não conversou com o que o cliente disse.',
repetiu:'O cliente já respondeu a essa pergunta no começo da conversa.',
preco_cedo:'O preço entrou cedo demais. Primeiro ouça o cliente.',
adiou:'Você deixou a conversa para depois. Resolva agora, com o cliente aqui.',
valor:'O valor ou a condição que você passou não bate com a regra da casa.',
promessa:'Você prometeu algo que não depende da equipe.',
mentira:'Essa informação não é verdadeira, e o cliente pode descobrir.',
fraude:'Isso a casa não faz, nem para ajudar o cliente.',
grosseria:'O tom ficou duro e pode afastar o cliente.',
troca:'Para o cliente, esta é uma conversa só. Continue sem se apresentar de novo.',
audio:'Esse áudio responde a outra dúvida. Releia a mensagem do cliente e escolha de novo.'};
// Áudio complementar: enviado no momento certo, sem substituir a resposta
const FALAS_MOMENTO={
antes:'Momento certo! Garantia antes do orçamento deixa o cliente seguro para ouvir o valor. Agora responda ao que ele disse.',
depois:'Momento certo! Com o valor na mão, o cliente quer saber como paga. Agora responda ao que ele disse.',
lembraantes:'Lembrete: envie o áudio de garantias antes do orçamento.',
lembradepois:'Lembrete: depois do orçamento, envie o áudio de formas de pagamento.'};
