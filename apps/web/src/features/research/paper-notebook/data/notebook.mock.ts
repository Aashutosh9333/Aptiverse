import type {Annotation,Bookmark,DocPage,LinkedProject,OutlineItem,PaperMeta,Reference,ResearchNote,ResearchQuestion} from "../types/notebook.types";
export const paper:PaperMeta={id:"attention-is-all-you-need",title:"Attention Is All You Need",authors:"Ashish Vaswani et al.",venue:"NeurIPS",year:2017,identifier:"arXiv:1706.03762",type:"Conference Paper",field:"Artificial Intelligence",totalPages:15};
export const outline:OutlineItem[]=[
 {id:"abstract",label:"Abstract",page:1},{id:"intro",label:"1 Introduction",page:1},{id:"bg",label:"2 Background",page:2},
 {id:"arch",label:"3 Model Architecture",page:3,children:[
  {id:"3.1",label:"3.1 Encoder & Decoder Stacks",page:3},{id:"3.2",label:"3.2 Attention",page:4},
  {id:"3.2.1",label:"3.2.1 Scaled Dot-Product",page:4},{id:"3.2.2",label:"3.2.2 Multi-Head Attention",page:5},
  {id:"3.2.3",label:"3.2.3 Applications",page:5},{id:"3.3",label:"3.3 Feed-Forward Networks",page:6},
  {id:"3.4",label:"3.4 Embeddings & Softmax",page:6},{id:"3.5",label:"3.5 Positional Encoding",page:6}]},
 {id:"why",label:"4 Why Self-Attention",page:7},{id:"train",label:"5 Training",page:8},
 {id:"results",label:"6 Results",page:9},{id:"concl",label:"7 Conclusion",page:11},{id:"refs",label:"References",page:12}];
const P=(page:number,section:string,heading:string,paragraphs:string[]):DocPage=>({page,section,heading,paragraphs});
export const pages:DocPage[]=[
 P(1,"Abstract","Abstract",["Sample document text layer — short paraphrase for demonstration, not the original PDF. The authors propose the Transformer, a sequence model based entirely on attention mechanisms, dispensing with recurrence and convolutions.","Experiments on translation tasks show strong quality with more parallelizable training."]),
 P(2,"2 Background","2 Background",["Earlier sequence models relied on recurrent or convolutional layers. Attention had mostly been used alongside those layers to connect encoder and decoder.","This work asks whether attention alone can carry the full sequence-modelling load."]),
 P(3,"3 Model Architecture","3 Model Architecture",["The model follows an encoder–decoder structure built from stacked self-attention and point-wise feed-forward layers.","Residual connections and layer normalization wrap each sub-layer."]),
 P(4,"3.2 Attention","3.2 Attention",["An attention function maps a query and a set of key–value pairs to an output, where the query, keys, values, and output are all vectors. The output is a weighted sum of the values, with weights from a compatibility function of the query and each key.","3.2.1 Scaled Dot-Product Attention — The input consists of queries and keys of dimension dk, and values of dimension dv. We compute the dot products of the query with all keys, divide each by the square root of dk, and apply a softmax function to obtain the weights on the values.","In practice the attention function is computed on a set of queries simultaneously, packed into a matrix Q. The keys and values are packed into matrices K and V. We compute the matrix of outputs as shown in equation (1)."]),
 P(5,"3.2.2 Multi-Head Attention","3.2.2 Multi-Head Attention",["Instead of a single attention function, queries, keys and values are projected h times with different learned projections, letting the model attend to information from different representation subspaces.","Outputs are concatenated and projected once more."]),
 P(6,"3.3 Feed-Forward Networks","3.3 Feed-Forward Networks",["Each layer contains a position-wise feed-forward network applied identically to every position.","Embeddings, softmax output, and sinusoidal positional encodings complete the architecture."]),
 P(7,"4 Why Self-Attention","4 Why Self-Attention",["Self-attention connects all positions with a constant number of sequential operations and offers interpretable attention distributions.","Per-layer complexity compares favourably when sequence length is below representation dimensionality."]),
 P(8,"5 Training","5 Training",["Training uses the Adam optimizer with a warmup schedule, dropout, and label smoothing.","Sample paraphrase only — see the original source for exact hyperparameters."]),
 P(9,"6 Results","6 Results",["The model reports strong BLEU scores on WMT English–German and English–French translation.","Ablations vary heads, dimensions, dropout and positional encoding choices."]),
 P(10,"6 Results","6 Results (continued)",["English constituency parsing experiments test generalization beyond translation.","Attention visualizations show heads tracking syntactic and semantic structure."]),
 P(11,"7 Conclusion","7 Conclusion",["The Transformer is the first sequence transduction model based entirely on attention, replacing recurrent layers.","The authors plan to extend attention-based models to other modalities."]),
 P(12,"References","References",["Selected references are listed in the References tab of the Research Notebook panel.","Save any reference to your P35 Research Collection library."]),
 P(13,"Appendix","Appendix A",["Attention visualizations for selected heads (sample placeholder page)."]),
 P(14,"Appendix","Appendix B",["Additional ablation tables (sample placeholder page)."]),
 P(15,"Appendix","Appendix C",["End of sample document. Open the original source for the complete paper."])];
export const initialAnnotations:Annotation[]=[
 {id:"a1",code:"A01",page:4,section:"3.2.1",color:"yellow",quote:"We compute the dot products of the query with all keys, divide each by √dk, and apply a softmax function to obtain the weights on the values.",comment:"Scaling prevents softmax saturation — key insight.",tags:["Attention"],created:"Today"},
 {id:"a2",code:"A02",page:4,section:"3.2.1",color:"blue",quote:"We compute the matrix of outputs as:",comment:"Matrix form enables parallel computation.",tags:["Implementation"],created:"Today"},
 ...Array.from({length:10},(_,i):Annotation=>({id:`a${i+3}`,code:`A${String(i+3).padStart(2,"0")}`,page:2+i,section:`Section ${2+Math.floor(i/2)}`,color:(["green","purple","pink","yellow","blue"] as const)[i%5],quote:`Sample highlighted passage ${i+3} from the demonstration text layer.`,comment:i%2?"Follow up while implementing.":"Connect with Note 01.",tags:["Reading"],created:"Yesterday"}))];
export const initialNotes:ResearchNote[]=[
 {id:"n1",code:"Note 01",title:"Understanding Self-Attention",type:"Technical Explanation",section:"Section 3.2",page:4,body:"Technical Explanation: Scaling by 1/√dk prevents dot products from growing too large in magnitude, which would push softmax into regions with extremely small gradients.",tags:["Transformers","Attention"],linkedHighlights:2,edited:"Today",versions:[{at:"Today",body:"Scaling by 1/√dk prevents softmax saturation."}]},
 {id:"n2",code:"Note 02",title:"Transformer Architecture",type:"Paper Summary",section:"Section 3 · Model Architecture",page:3,body:"Paper Summary: Encoder–decoder stack relying entirely on self-attention mechanisms without recurrence or convolutions.",tags:["Architecture"],linkedHighlights:4,edited:"Yesterday",versions:[{at:"Yesterday",body:"Encoder–decoder stack, attention only."}]},
 {id:"n3",code:"Note 03",title:"Engineering Applications",type:"Implementation Idea",section:"Implementation Idea",page:4,body:"Prototype multi-head attention visualization for code-search ranking in the Research module.",tags:["Project"],linkedHighlights:0,edited:"Yesterday",versions:[{at:"Yesterday",body:"Prototype attention visualization."}]}];
export const initialBookmarks:Bookmark[]=[
 {id:"b1",label:"Transformer Architecture",page:3,section:"3 Model Architecture"},
 {id:"b2",label:"Attention Formula",page:4,section:"3.2.1"},
 {id:"b3",label:"Multi-Head Attention",page:5,section:"3.2.2"}];
export const initialReferences:Reference[]=[
 {id:"r1",title:"Neural Machine Translation by Jointly Learning to Align and Translate",authors:"Bahdanau, Cho, Bengio",venue:"ICLR",year:2015,saved:true},
 {id:"r2",title:"Effective Approaches to Attention-based Neural Machine Translation",authors:"Luong, Pham, Manning",venue:"EMNLP",year:2015,saved:false},
 {id:"r3",title:"Deep Residual Learning for Image Recognition",authors:"He et al.",venue:"CVPR",year:2016,saved:false},
 {id:"r4",title:"Layer Normalization",authors:"Ba, Kiros, Hinton",venue:"arXiv",year:2016,saved:false},
 {id:"r5",title:"Long Short-Term Memory",authors:"Hochreiter, Schmidhuber",venue:"Neural Computation",year:1997,saved:true}];
export const initialQuestions:ResearchQuestion[]=[
 {id:"q1",text:"Why does scaling by √dk keep gradients healthy?",answer:"Dot products grow with dimension; dividing keeps softmax inputs moderate so gradients stay usable.",status:"answered"},
 {id:"q2",text:"How many heads are enough for code-search ranking?",answer:"",status:"open"}];
export const initialProjects:LinkedProject[]=[{id:"p1",name:"Research Module",idea:"Attention visualization for code-search ranking"}];
export const sampleCode=`// Scaled dot-product attention (educational sample)
function attention(Q:number[][],K:number[][],V:number[][]){
  const dk=K[0].length;
  const scores=Q.map(q=>K.map(k=>
    q.reduce((s,x,i)=>s+x*k[i],0)/Math.sqrt(dk)));
  const weights=scores.map(row=>{
    const m=Math.max(...row);
    const e=row.map(x=>Math.exp(x-m));
    const t=e.reduce((a,b)=>a+b,0);
    return e.map(x=>x/t);});
  return weights.map(w=>V[0].map((_,j)=>
    w.reduce((s,x,i)=>s+x*V[i][j],0)));
}`;
