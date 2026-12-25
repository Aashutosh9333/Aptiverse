import {create} from "zustand";
import type {LeftTab} from "../types/notebook.types";
interface S{page:number;zoom:number;fit:"width"|"page"|"custom";tool:string;leftTab:LeftTab;searchOpen:boolean;focus:boolean;set:(p:Partial<S>)=>void}
export const usePdfStore=create<S>((set)=>({page:1,zoom:100,fit:"custom",tool:"select",leftTab:"outline",searchOpen:false,focus:false,set:(p)=>set(p)}));
