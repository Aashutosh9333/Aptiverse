"use client";
export function MathRenderer({onClick}:{onClick?:()=>void}){
 return <button onClick={onClick} className="my-4 block w-full rounded-xl border border-border bg-pill/40 px-4 py-4 text-center font-serif text-lg text-ink hover:border-primary" aria-label="Equation 1 — open mathematical explanation">
  Attention(Q, K, V) = softmax(<span className="inline-block align-middle text-center leading-tight"><span className="block border-b border-ink px-1">QK<sup>T</sup></span><span className="block px-1">√d<sub>k</sub></span></span>)V
  <span className="float-right text-sm text-muted">(1)</span></button>}
