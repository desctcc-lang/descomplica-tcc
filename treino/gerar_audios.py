"""Grava em audio/ todas as falas fixas de fases.js. Rode de novo sempre que mudar um texto.
Uso: python gerar_audios.py kokoro-v1.0.onnx voices.bin   (requer kokoro-onnx, soundfile, node e ffmpeg)
Nomes: <fase>-<passo>-c cliente | e1, e2 correções | q motivo | m sugestão | <fase>-f fala de encerramento"""
import json,re,subprocess,sys,os
from multiprocessing import Pool
AQUI=os.path.dirname(os.path.abspath(__file__))
SR=('sr',1.14,1.08)  # mistura de vozes jovens, montada em abre()
VOZ={'Marina':('pf_dora',1.02,1.05),'Edson':('pm_alex',.93,1),'Cleide':('pf_dora',.95,1.02),'Rosana':('pf_dora',.98,.98),'Gabriel':('pm_alex',1.02,1.06),'Sandra':('pf_dora',.93,1),'Henrique':('pm_alex',.99,1),'Isabela':('pf_dora',1.04,1.1),'Camila':('pf_dora',1.03,1),'Renata':('pf_dora',.97,.98),'Rogério':('pm_alex',.95,1.05),'Jéssica':('pf_dora',1.08,1.15),'Lucas':('pm_alex',1.07,1),
'Fábio':('pm_alex',1,1.05),'Patrícia':('pf_dora',.99,1.08),'Seu Antônio':('pm_alex',.88,.92),'Diego':('pm_alex',1.05,1.1),'Bruna':('pf_dora',1.05,1.05),
'Marcelo':('pm_alex',.92,1.05),'Aline':('pf_dora',1.01,.98),'Wesley':('pm_alex',.97,.98),'Tatiane':('pf_dora',.96,1.03),'Larissa':('pf_dora',1.06,1),
'Théo':('pm_alex',1.09,1.08),'Vanessa':('pf_dora',1,1.14),'Dona Sônia':('pf_dora',.9,.97)}
def fala(t):
    t=re.sub(r'R\$ ?(\d+)',r'\1 reais',t)
    for a,b in [('CopySpider','Cópi Ispáider'),('WhatsApp','uótsap'),('Thayse','Taíse'),('Théo','Téo'),('2x','duas vezes'),('2 vezes','duas vezes'),('duas entregas','duas entregas'),('2 entregas','duas entregas'),('Pix','píquis'),('(a)',''),('“',''),('”',''),('"','')]:t=t.replace(a,b)
    return t
def lista():
    f=json.loads(subprocess.check_output(['node','-e',open(AQUI+'/fases.js',encoding='utf8').read()+';console.log(JSON.stringify([...FASES,SURPRESA]))']))
    bib=json.loads(subprocess.check_output(['node','-e',open(AQUI+'/biblioteca.js',encoding='utf8').read()+';console.log(JSON.stringify(BIB.map(b=>b.n)))']))
    r=[(f'bib-{i}','Aqui cabe o áudio '+re.sub(r'\bx\b','ou',n).replace('IA','í á').replace('TCC I','T C C um')+'.',SR) for i,n in enumerate(bib)]
    r+=[(f'elogio-{i}',t,SR) for i,t in enumerate(['Muito bem! Gostei dessa resposta.','Boa! É assim que se atende.','Isso aí! Mandou bem.','Muito bom! Você cuidou do cliente.'],1)]
    fo=json.loads(subprocess.check_output(['node','-e',open(AQUI+'/orcamento.js',encoding='utf8').read()+";const g={};for(const k in FALAS_ERRO)g['g_'+k]=FALAS_ERRO[k];console.log(JSON.stringify({...FALAS_ORC,...g,...FALAS_MOMENTO}))"]))
    r+=[(f'elogio-{k}',('' if k in('ok','gar','antes','depois','lembraantes','lembradepois') else 'Pausa! ')+t,SR) for k,t in fo.items()]+[('elogio-revise','Pense nisto: Abra o orçamento de novo e revise só esse ponto. O resto já está pronto.',SR)]
    ori=json.loads(subprocess.check_output(['node','-e',open(AQUI+'/orientacoes.js',encoding='utf8').read()+';console.log(JSON.stringify(ORIENTA))']))
    r+=[(f'{i}-{k}-d','Pense nisto: '+t,SR) for i,l in ori.items() for k,t in enumerate(l)]
    r+=[('pausa','Pausa! Essa resposta ainda não chegou lá. A correção está na tela.',SR)]
    for x in f:
        v=VOZ.get(x['c']['n'],('pf_dora',1.01,1.04))
        for k,p in enumerate(x['p']):
            b=f"{x['id']}-{k}-"
            r+=[(b+'c',p['cli'],SR if p.get('sis') else v),(b+'e1','Pausa! '+p['no'][0][1],SR),(b+'e2','Pausa! '+p['no'][1][1],SR),(b+'q','O motivo: '+p['pq'],SR),(b+'m','Um bom caminho: '+p['ok'],SR)]
        r.append((x['id']+'-f',x['end'],v))
    return r
def abre(m,v):
    global K
    import onnxruntime as o
    from kokoro_onnx import Kokoro
    s=o.SessionOptions();s.intra_op_num_threads=1
    global JOVEM
    K=Kokoro.from_session(o.InferenceSession(m,s,providers=['CPUExecutionProvider']),v)
    JOVEM=K.get_voice_style('pm_alex')*.5+K.get_voice_style('am_puck')*.5
def grava(i):
    n,t,(v,tom,vel)=i
    a,r=K.create(fala(t),voice=JOVEM if v=='sr' else v,speed=vel,lang='pt-br')
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(r),'-ac','1','-i','-','-af',f'asetrate={int(r*tom)},aresample={r},atempo={1/tom:.4f},loudnorm=I=-17:TP=-2,aresample=24000','-b:a','48k',f'{AQUI}/audio/{n}.mp3'],input=a.astype('float32').tobytes(),check=True)
    return n
def empacota():
    # um JSON por fase, com os mp3 em base64: o jogo carrega tudo antes de a conversa abrir
    import base64
    por={}
    for n,_,_ in lista():
        por.setdefault(n.split('-')[0],{})[n]=base64.b64encode(open(f'{AQUI}/audio/{n}.mp3','rb').read()).decode()
    for k,d in por.items():json.dump(d,open(f'{AQUI}/audio/{k}.json','w'))
if __name__=='__main__':
    l=lista();l=[i for i in l if not sys.argv[3:] or i[0].startswith(tuple(sys.argv[3:])) or ('orienta' in sys.argv and i[0].endswith('-d'))]
    with Pool(4,abre,sys.argv[1:3]) as p:
        for k,_ in enumerate(p.imap_unordered(grava,l),1):
            if k%40==0:print(k,'de',len(l),flush=True)
    empacota();print('pronto',len(l))
