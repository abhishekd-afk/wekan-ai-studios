import { useEffect, useState } from 'react';
import { readDemoRoute } from './demo-state';

const prefix=(scenario=readDemoRoute().scenario)=>`agency-kit-draft-${scenario}/`;
export function useDraft<T>(key:string, fallback:T) {
  const storage=prefix()+key;
  const [value,setValue]=useState<T>(()=>{
    try {const saved=sessionStorage.getItem(storage);return saved?JSON.parse(saved):fallback;}
    catch {return fallback;}
  });
  useEffect(()=>{try{sessionStorage.setItem(storage,JSON.stringify(value));}catch{/* The current form remains editable. */}},[storage,value]);
  return [value,setValue] as const;
}
