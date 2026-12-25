import {create} from "zustand";
interface S{selectedText:string;popover:boolean;set:(p:Partial<S>)=>void}
export const useSelectionStore=create<S>((set)=>({selectedText:"",popover:false,set:(p)=>set(p)}));
