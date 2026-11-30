import { createContext, useContext, useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { motionDuration } from '../utils/motion';
const ToastContext=createContext(null);
function ToastItem({ toast, dismiss, pause, resume }) {
  const [entered, setEntered] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    // Establish the initial style before toggling, including on browsers without @starting-style.
    void ref.current?.offsetHeight;
    const frame = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  const Icon = toast.type === 'success' ? CheckCircle2 : toast.type === 'error' ? AlertCircle : Info;
  return <div ref={ref} role={toast.type === 'error' ? 'alert' : 'status'}
    className={`toast t-toast ${entered && !toast.closing ? 'is-open' : ''}`}
    onMouseEnter={() => pause(toast.id)} onMouseLeave={() => resume(toast.id)}
    onFocusCapture={() => pause(toast.id)} onBlurCapture={() => resume(toast.id)}>
    <Icon size={21} className="text-terracotta-600 shrink-0" aria-hidden="true" />
    <p>{toast.message}</p><button aria-label="Đóng thông báo" className="icon-button" onClick={() => dismiss(toast.id)}><X size={17}/></button>
  </div>;
}
export function ToastProvider({children}) {
  const [toasts,setToasts]=useState([]);
  const timers=useRef(new Map());
  const dismiss=useCallback(id=>{
    if (timers.current.get(id)?.closing) return;
    const timer=timers.current.get(id);if(timer)clearTimeout(timer.handle);
    setToasts(items=>items.map(t=>t.id===id?{...t,closing:true}:t));
    const duration = motionDuration('--toast-close', 250);
    const handle=setTimeout(()=>{setToasts(items=>items.filter(t=>t.id!==id));timers.current.delete(id);},duration);
    timers.current.set(id,{handle,remaining:duration,started:Date.now(),closing:true});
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
      {toasts.map(toast => <ToastItem key={toast.id} toast={toast} dismiss={dismiss} pause={pause} resume={resume} />)}
    </div>
  </ToastContext.Provider>;
}
export function useToast(){return useContext(ToastContext);}
