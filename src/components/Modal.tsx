import { useRef, useEffect, useId } from 'react'
import type { ReactNode } from 'react'
import Icon from './Icon'
export default function Modal({title,onClose,children,icon='info'}:{
  title:string;onClose:()=>void;children:ReactNode;icon?:string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(()=>{
    const el = ref.current
    el?.showModal()
    return ()=>el?.close()
  },[])
  return <dialog className="app-dialog" ref={ref} aria-labelledby={id} onCancel={e=>{e.preventDefault();onClose()}}
    onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)onClose()}}}>
    <div className="dialog-title"><span className="stat-icon cyan"><Icon name={icon}/></span>
      <h2 id={id}>{title}</h2><button aria-label="닫기" className="icon-button" onClick={onClose}><Icon name="close"/></button></div>
    {children}
  </dialog>
}
