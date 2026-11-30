import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import * as Dialog from '@radix-ui/react-dialog';
import * as Tooltip from '@radix-ui/react-tooltip';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import * as Context from '@radix-ui/react-context-menu';
import { AlertCircle, CheckCircle2, LoaderCircle, X, type LucideIcon } from 'lucide-react';
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
const buttonVariants = cva('ui-button', {variants:{variant:{primary:'button-primary',secondary:'button-secondary',ghost:'button-ghost',danger:'button-danger'},size:{default:'button-default',small:'button-small',icon:'button-icon'}},defaultVariants:{variant:'primary',size:'default'}});
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> { icon?: LucideIcon; busy?: boolean }
export const Button = forwardRef<HTMLButtonElement,ButtonProps>(function Button({className,variant,size,icon:Icon,busy,disabled,children,type='button',...props},ref){return <button ref={ref} type={type} className={cn(buttonVariants({variant,size}),className)} disabled={disabled||busy} aria-busy={busy||undefined} {...props}>{busy?<LoaderCircle className="spin" size={16} aria-hidden="true"/>:Icon?<Icon size={16} aria-hidden="true"/>:null}{children}</button>});
export function Badge({children,tone='neutral'}:{children:ReactNode;tone?:'neutral'|'success'|'warning'|'danger'}){return <span className={`badge badge-${tone}`}><span className="status-dot" aria-hidden="true"/>{children}</span>}
export function Panel({children,className}:{children:ReactNode;className?:string}){return <section className={cn('panel',className)}>{children}</section>}
export function EmptyState({icon:Icon,title,description,children}:{icon:LucideIcon;title:string;description:string;children?:ReactNode}){return <div className="empty-state"><span className="empty-icon"><Icon size={25} aria-hidden="true"/></span><h2>{title}</h2><p>{description}</p>{children&&<div className="empty-actions">{children}</div>}</div>}
export function Notice({error,children,onDismiss}:{error?:boolean;children:ReactNode;onDismiss?:()=>void}){const Icon=error?AlertCircle:CheckCircle2;return <div className={cn('notice',error?'notice-error':'notice-success')} role={error?'alert':'status'}><Icon size={18} aria-hidden="true"/><span>{children}</span>{onDismiss&&<Button variant="ghost" size="icon" icon={X} aria-label="Dismiss message" onClick={onDismiss}/>}</div>}
export function Loading({label='Loading workspace…'}:{label?:string}){return <div className="loading" role="status"><LoaderCircle size={20} className="spin" aria-hidden="true"/>{label}</div>}
export function Hint({label,children}:{label:string;children:ReactNode}){return <Tooltip.Root><Tooltip.Trigger asChild>{children}</Tooltip.Trigger><Tooltip.Portal><Tooltip.Content className="tooltip" sideOffset={7}>{label}<Tooltip.Arrow className="tooltip-arrow"/></Tooltip.Content></Tooltip.Portal></Tooltip.Root>}
export function UiProvider({children}:{children:ReactNode}){return <Tooltip.Provider delayDuration={450}>{children}</Tooltip.Provider>}
export function Modal({open,onOpenChange,title,description,children}:{open:boolean;onOpenChange:(open:boolean)=>void;title:string;description:string;children:ReactNode}){return <Dialog.Root open={open} onOpenChange={onOpenChange}><Dialog.Portal><Dialog.Overlay className="dialog-overlay"/><Dialog.Content className="dialog-content" onOpenAutoFocus={e=>{const target=document.querySelector<HTMLInputElement>('.palette-search input');if(target){e.preventDefault();target.focus();}}}><div className="dialog-heading"><div><Dialog.Title className="dialog-title">{title}</Dialog.Title><Dialog.Description className="dialog-description">{description}</Dialog.Description></div><Dialog.Close asChild><Button variant="ghost" size="icon" icon={X} aria-label="Close dialog"/></Dialog.Close></div>{children}</Dialog.Content></Dialog.Portal></Dialog.Root>}
export const Menu = Dropdown;
export const ContextMenu = Context;
