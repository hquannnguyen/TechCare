import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import Modal from './Modal';
const Context = createContext(null);
export function ConfirmProvider({ children }) {
  const [question, setQuestion] = useState(null);
  const resolver = useRef(null);
  useEffect(() => () => resolver.current?.(false), []);
  const finish = value => { resolver.current?.(value); resolver.current = null; setQuestion(null); };
  const confirm = message => new Promise(resolve => {
    resolver.current?.(false); resolver.current = resolve; setQuestion(message);
  });
  return <Context.Provider value={confirm}>{children}{question && <Modal label="Xác nhận thao tác" onClose={() => finish(false)}>
    <div className="card p-6 sm:p-8 max-w-md w-full">
      <div className="icon-tile mb-5"><ShieldCheck aria-hidden="true" /></div>
      <h2 className="text-xl font-bold">Xác nhận thao tác</h2>
      <p className="mt-3 text-stone-600 leading-relaxed whitespace-pre-line">{question}</p>
      <div className="mt-7 flex justify-end gap-3"><button autoFocus className="btn-secondary" onClick={() => finish(false)}>Quay lại</button>
        <button className="btn-primary" onClick={() => finish(true)}>Xác nhận</button></div>
    </div>
  </Modal>}</Context.Provider>;
}
export const useConfirm = () => useContext(Context);
