import { createContext, useContext, useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
const ToastContext=createContext(null);
export function ToastProvider({children}) {
  const [toasts,setToasts]=useState([]);
  const timers=useRef(new Map());
  const dismiss=useCallback(id=>{
    const timer=timers.current.get(id);if(timer)clearTimeout(timer.handle);
    setToasts(items=>items.map(t=>t.id===id?{...t,closing:true}:t));
    const handle=setTimeout(()=>{setToasts(items=>items.filter(t=>t.id!==id));timers.current.delete(id);},180);
    timers.current.set(id,{handle,remaining:180,started:Date.now(),closing:true});
  },[]);
  const resume=useCallback(id=>{
    const t=timers.current.get(id);if(!t||t.closing)return;
    clearTimeout(t.handle);t.paused=false;t.started=Date.now();t.handle=setTimeout(()=>dismiss(id),t.remaining);
  },[dismiss]);
  const pause=useCallback(id=>{
    const t=timers.current.get(id);if(!t||t.closing||t.paused)return;
    clearTimeout(t.handle);t.paused=true;t.remaining=Math.max(0,t.remaining-(Date.now()-t.started));
  },[]);
  const show=useCallback((message,type='info')=>{
    const id=crypto.randomUUID();
    setToasts(items=>[...items,{id,message,type}]);
    timers.current.set(id,{remaining:type==='error'?7000:4500,started:Date.now()});resume(id);
  },[resume]);
  useEffect(()=>()=>{for(const timer of timers.current.values())clearTimeout(timer.handle);timers.current.clear();},[]);
  const value=useMemo(()=>({success:msg=>show(msg,'success'),error:msg=>show(msg,'error'),info:msg=>show(msg,'info')}),[show]);
  return <ToastContext.Provider value={value}>{children}
    <div className="toast-stack" aria-label="Thông báo" aria-live="polite" aria-relevant="additions">
      {toasts.map(t=>{const Icon=t.type==='success'?CheckCircle2:t.type==='error'?AlertCircle:Info;return <div key={t.id} role={t.type==='error'?'alert':'status'} className={`toast ${t.closing?'is-closing':''}`} onMouseEnter={()=>pause(t.id)} onMouseLeave={()=>resume(t.id)} onFocusCapture={()=>pause(t.id)} onBlurCapture={()=>resume(t.id)}>
        <Icon size={21} className="text-terracotta-600 shrink-0"/><p>{t.message}</p><button aria-label="Đóng thông báo" className="icon-button" onClick={()=>dismiss(t.id)}><X size={17}/></button>
      </div>;})}
    </div>
  </ToastContext.Provider>;
}
export function useToast(){return useContext(ToastContext);}
