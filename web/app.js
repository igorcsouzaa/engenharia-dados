const examples = {
  high: "Naquela manhã, o sol entrou pela janela e encheu a sala de luz. Ana abriu a porta com um sorriso, porque sabia que aquele dia seria leve. Na mesa, havia pão quente e flores colhidas no jardim. Ela sentiu gratidão pela amizade dos vizinhos e pelo carinho de cada gesto simples.\n\nO livro sobre a cadeira contava uma história de coragem. Ana leu uma página em voz alta e sentiu esperança. Do lado de fora, a cidade acordava tranquila, e o relógio da rua marcava a hora com paz.\n\nÀ tarde, ela encontrou os amigos na praça. Houve abraço, risadas e planos para o futuro. O sonho de abrir uma pequena livraria parecia possível outra vez. Era uma conquista pequena, mas cheia de alegria.\n\nQuando a noite chegou, Ana olhou para o céu e agradeceu. Não havia medo nem tristeza naquele dia: só a certeza de que a vida pode ser doce e generosa.",
  low: "A noite chegou pesada, e o medo voltou. Clara fechou a porta e a janela, mas a escuridão parecia entrar pelos cantos da casa. Na mesa, o livro continuava aberto na mesma página, como um lembrete de que a história não teria um final feliz.\n\nEla lembrou da guerra que vira na televisão, dos gritos, do sangue nas ruas da cidade. Sentiu uma tristeza profunda e uma solidão que nenhum abraço parecia curar. As flores do jardim haviam murchado, e o relógio da sala marcava as horas como uma condenação.\n\nClara chorou. Sentia raiva de si mesma, culpa por tudo e um cansaço que não passava. O espelho mostrava um rosto feio, marcado pela angústia. À tarde, o telefone tocou, mas ela não atendeu; a rejeição já morava ali dentro.\n\nQuando a manhã enfim chegou, não havia sol, apenas uma luz cinzenta. Para Clara, aquele tempo parecia uma derrota sem fim, e cada dia era um pesadelo que voltava.",
  neutral: "Era uma manhã de terça-feira na cidade. O relógio da sala marcava oito horas quando João abriu a porta, pegou o pão na mesa e saiu para a rua. O carro demorou a pegar, e ele esperou, tranquilo, observando a janela do vizinho.\n\nNo caminho, encontrou um livro esquecido no banco da praça. Leu a primeira página em pé, sem pressa. Havia uma história sobre uma festa antiga, com música e flores no salão. João sorriu, mas logo lembrou de uma dor no joelho e de uma conta atrasada. Sentiu raiva do trânsito e um medo pequeno, do tamanho de uma manhã comum.\n\nChegou ao trabalho às nove. Conversou com a chefe, recebeu uma notícia boa e depois uma notícia ruim. À tarde, almoçou sozinho, olhando o movimento da rua. Pensou na alegria de uma viagem e na tristeza de uma despedida, nas duas coisas ao mesmo tempo, como quem pesa dois pratos iguais.\n\nQuando voltou para casa, o sol já tinha ido embora. João abriu a janela, colocou água no copo e sentou na cadeira. O dia tinha sido apenas um dia: nem bom, nem mau, apenas tempo."
};
const exampleFiles = {high:"texto-alto-astral.txt",low:"texto-baixo-astral.txt",neutral:"texto-neutro.txt"};
const labels = {positive:"Positivas",negative:"Negativas",neutral:"Neutras"};
const sectionNames = {positivas:"positive",positiva:"positive",negativas:"negative",negativa:"negative",neutras:"neutral",neutra:"neutral"};
let dictionary = new Map();
const input = document.querySelector("#document-text");
const statusLine = document.querySelector("#status");
function normalize(s){return s.normalize("NFC").toLocaleLowerCase("pt-BR")}
function tokens(s){return s.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu)||[]}
function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function parseConfig(text){
 const sets={positive:new Set(),negative:new Set(),neutral:new Set()},owners=new Map();let current=null;
 text.replace(/^\uFEFF/,"").split(/\r?\n/).forEach((raw,i)=>{
  const line=raw.trim();if(!line||line.startsWith("#")||line.startsWith("//"))return;
  const section=line.match(/^\[([^\]]+)\]$/);
  if(section){current=sectionNames[section[1].trim().toLocaleLowerCase("pt-BR")];if(!current)throw Error("Seção desconhecida na linha "+(i+1)+": "+line);return}
  if(!current)throw Error("Palavra fora de uma seção na linha "+(i+1)+".");
  const word=normalize(line);if(!/^[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*$/u.test(word))throw Error("Cadastre uma palavra por linha (linha "+(i+1)+").");
  if(owners.has(word)&&owners.get(word)!==current)throw Error("A palavra '"+word+"' aparece em mais de uma categoria.");
  sets[current].add(word);owners.set(word,current);
 });
 const map=new Map();Object.keys(sets).forEach(k=>sets[k].forEach(w=>map.set(w,k)));return map
}
function loadDemo(){
 const common={
  positive:"amor amável amavel amizade afeto carinho alegria alegre feliz felicidade sorriso sorrisos sorrir riso risos risada risadas esperança esperanca sonho sonhos bonito bonita lindo linda maravilhoso maravilhosa leve leveza paz tranquilidade tranquilo tranquila gratidão gratidao abraço abraco abraços abracos beijo beijos luz sol flor flores doce gentil gentileza generoso generosa entusiasmo animado animada sereno serena cuidado união uniao sucesso vitória vitoria conquista coragem confiança confianca bondade bondoso bondosa calor aconchego",
  negative:"ódio odio tristeza triste melancolia medo medos angústia angustia solidão solidao dor dores sofrimento sofrer desespero raiva grosseiro grosseira cruel crueldade violência violencia morte lágrima lagrima lágrimas lagrimas fracasso derrota pesadelo pesadelos escuridão escuridao feio feia horrível horrivel terrível terrivel inveja culpa vergonha abandono rejeição rejeicao cansado cansada cansaço cansaco exausto exausta doente doença doenca guerra sangue grito gritos choro chorar chorou perda luto briga insegurança inseguranca carência carencia mágoa magua",
  neutral:"mesa mesas cadeira cadeiras janela janelas porta portas tempo cidade livro livros página pagina páginas paginas carro rua ruas água agua pão pao relógio relogio manhã manha tarde noite noites casa casas sala banco praça praca trabalho telefone espelho jardim escola escritório escritorio parede teto chão chao copo prato roupa sapato calendário calendario caminho movimento hora horas minuto minutos dia dias semana mês mes ano anos nome palavra palavras texto documento história historia"
 };
 dictionary=parseConfig("[positivas]\n"+common.positive+"\n[negativas]\n"+common.negative+"\n[neutras]\n"+common.neutral);
}
function highlight(text){
 const re=/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu;let out="",last=0,m;
 while((m=re.exec(text))){out+=escapeHtml(text.slice(last,m.index));const cat=dictionary.get(normalize(m[0]));out+=cat?"<mark class=\""+cat+"\">"+escapeHtml(m[0])+"</mark>":escapeHtml(m[0]);last=m.index+m[0].length}
 return out+escapeHtml(text.slice(last))
}
function analyze(){
 const text=input.value,all=tokens(text),counts={positive:0,negative:0,neutral:0},found=new Map();
 all.forEach(original=>{const word=normalize(original),cat=dictionary.get(word);if(!cat)return;counts[cat]++;const key=cat+"|"+word;found.set(key,(found.get(key)||0)+1)});
 const mood=counts.positive>counts.negative?"high":counts.negative>counts.positive?"low":"neutral";
 render({text,all,counts,found,mood})
}
function render(data){
 const c=data.counts,m=data.mood;
 const config={
  high:["☀","ALTO ASTRAL","Predomínio de palavras positivas","Positivas > negativas = alto astral"],
  low:["☁","BAIXO ASTRAL","Predomínio de palavras negativas","Negativas > positivas = baixo astral"],
  neutral:["◐","NEUTRO",c.positive===0&&c.negative===0?"Nenhuma palavra positiva ou negativa encontrada":"Equilíbrio entre positivas e negativas","Positivas = negativas = neutro"]
 }[m];
 document.querySelector("#verdict").className="verdict "+m;
 document.querySelector("#verdict-icon").textContent=config[0];
 document.querySelector("#verdict-title").textContent=config[1];
 document.querySelector("#verdict-description").textContent=config[2];
 document.querySelector("#rule-equation").textContent=config[3];
 document.querySelector("#rule-proof").textContent=c.positive+" positivas · "+c.negative+" negativas";
 document.querySelector("#word-count").textContent=data.all.length.toLocaleString("pt-BR")+" palavras";
 const max=Math.max(c.positive,c.negative,c.neutral,1);
 document.querySelector("#metrics").innerHTML=["positive","negative","neutral"].map(category=>"<div class=\"metric\"><div class=\"metric-top\"><span>"+labels[category]+"</span><strong>"+c[category].toLocaleString("pt-BR")+"</strong></div><div class=\"track\"><div class=\"fill "+category+"\" style=\"width:"+(c[category]/max*100)+"%\"></div></div></div>").join("");
 const ranked=[...data.found.entries()].map(entry=>{const x=entry[0].split("|");return {category:x[0],word:x[1],count:entry[1]}}).sort((a,b)=>b.count-a.count||a.word.localeCompare(b.word,"pt-BR"));
 document.querySelector("#word-list").innerHTML=ranked.length?ranked.slice(0,14).map(x=>"<span class=\"chip "+x.category+"\">"+escapeHtml(x.word)+" · "+x.count+"</span>").join(""):"<span class=\"empty\">Nenhuma palavra do dicionário foi encontrada.</span>";
 document.querySelector("#highlighted-text").innerHTML=data.text?highlight(data.text):"<span class=\"empty\">Insira um texto para ver os destaques.</span>";
}
function loadExample(key){
 input.value=examples[key];document.querySelector("#document-name").textContent="Exemplo: "+exampleFiles[key];document.querySelector("#example-select").value=key;analyze()
}
document.querySelector("#example-select").addEventListener("change",e=>loadExample(e.target.value));
document.querySelectorAll("[data-example]").forEach(b=>b.addEventListener("click",()=>loadExample(b.dataset.example)));
document.querySelector("#analyze-button").addEventListener("click",analyze);
input.addEventListener("input",()=>{document.querySelector("#document-name").textContent="Texto inserido manualmente";analyze()});
document.querySelector("#text-file").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;input.value=await f.text();document.querySelector("#document-name").textContent="Arquivo: "+f.name;statusLine.textContent="Texto carregado: "+f.name;analyze();e.target.value=""});
document.querySelector("#config-file").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;try{dictionary=parseConfig(await f.text());statusLine.textContent="Configuração carregada: "+f.name;analyze()}catch(err){statusLine.textContent="Configuração inválida: "+err.message}e.target.value=""});
loadDemo();loadExample("high");