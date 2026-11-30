import { dataText, parseCsv, formatCsv, isoDate } from '../advanced/data.ts';
import { AppError } from '../errors/app-error.ts';
import { copyValue, fields, list, oneOf, record, variableName, invalid } from './data.ts';
import type { Expression, Value, VariableScope } from './model.ts';
export function parseExpression(raw: unknown, depth=0): Expression {
  if(depth>32)invalid();
  const v=record(raw), child=(x:unknown)=>parseExpression(x,depth+1);
  switch(v.kind){
    case 'literal': fields(v,['kind','value']);return {kind:v.kind,value:copyValue(v.value)};
    case 'variable': fields(v,['kind','name'],['scope']);return {kind:v.kind,name:variableName(v.name),...(v.scope===undefined?{}:{scope:oneOf<VariableScope>(v.scope,['local','workflow'])})};
    case 'unary': fields(v,['kind','operator','operand']);return {kind:v.kind,operator:oneOf(v.operator,['not','negate','length','trim','upper','lower','parseCsv','formatCsv','parseJson','formatJson','isoDate']),operand:child(v.operand)};
    case 'binary': fields(v,['kind','operator','left','right']);return {kind:v.kind,operator:oneOf(v.operator,['add','subtract','multiply','divide','modulo','eq','ne','lt','lte','gt','gte','and','or','concat','contains','startsWith','endsWith','split','join']),left:child(v.left),right:child(v.right)};
    case 'get':fields(v,['kind','target','key']);return {kind:v.kind,target:child(v.target),key:child(v.key)};
    case 'array':fields(v,['kind','items']);return {kind:v.kind,items:list(v.items,1000).map(child)};
    default:return invalid();
  }
}
export function requireBoolean(v:Value):boolean { if(typeof v!=='boolean')throw new AppError('EXPRESSION_TYPE');return v; }
export function requireNumber(v:Value):number { if(typeof v!=='number')throw new AppError('EXPRESSION_TYPE');return v; }
export function requireInteger(v:Value):number { const n=requireNumber(v);if(!Number.isSafeInteger(n))throw new AppError('EXPRESSION_RANGE');return n; }
function checked(n:number):number { if(!Number.isFinite(n))throw new AppError('EXPRESSION_RANGE');return n; }
export function equalValues(a:Value,b:Value):boolean {
  if(a===b)return true;
  if(a===null||b===null||typeof a!=='object'||typeof b!=='object')return false;
  if(Array.isArray(a))return Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>{const other=b[i];return other!==undefined&&equalValues(v,other);});
  if(Array.isArray(b))return false;
  const keys=Object.keys(a);return keys.length===Object.keys(b).length&&keys.every(k=>{const left=a[k],right=b[k];return left!==undefined&&right!==undefined&&Object.hasOwn(b,k)&&equalValues(left,right);});
}
export function evaluate(expr:Expression, read:(name:string,scope:VariableScope)=>Value):Value {
  function visit(e:Expression):Value {
    switch(e.kind){
      case 'literal':return e.value;
      case 'variable':return read(e.name,e.scope??'local');
      case 'array':return e.items.map(visit);
      case 'get':{
        const target=visit(e.target), key=visit(e.key);
        if(Array.isArray(target)&&typeof key==='number'&&Number.isSafeInteger(key)&&key>=0){const item=target[key];if(item!==undefined)return item;}
        else if(target!==null&&typeof target==='object'&&!Array.isArray(target)&&typeof key==='string'&&Object.hasOwn(target,key)){const item=target[key];if(item!==undefined)return item;}
        throw new AppError('EXPRESSION_RANGE');
      }
      case 'unary':{const v=visit(e.operand);switch(e.operator){case 'trim':return dataText(v).trim();case 'upper':return dataText(v).toUpperCase();case 'lower':return dataText(v).toLowerCase();case 'parseCsv':return parseCsv(dataText(v));case 'formatCsv':return formatCsv(v);case 'parseJson':try{return copyValue(JSON.parse(dataText(v)));}catch{throw new AppError('EXPRESSION_RANGE');}case 'formatJson':return JSON.stringify(v);case 'isoDate':return isoDate(v);case 'not':return !requireBoolean(v);case 'negate':return checked(-requireNumber(v));case 'length':if(typeof v==='string'||Array.isArray(v))return v.length;throw new AppError('EXPRESSION_TYPE');}}
      case 'binary':{
        const a=visit(e.left);
        if(e.operator==='and')return requireBoolean(a)&&requireBoolean(visit(e.right));
        if(e.operator==='or')return requireBoolean(a)||requireBoolean(visit(e.right));
        const b=visit(e.right);
        switch(e.operator){
          case 'contains':return dataText(a).includes(dataText(b));case 'startsWith':return dataText(a).startsWith(dataText(b));case 'endsWith':return dataText(a).endsWith(dataText(b));case 'split':{const parts=dataText(a).split(dataText(b),100001);if(parts.length>100000)throw new AppError('EXPRESSION_RANGE');return parts;}case 'join':{if(!Array.isArray(a))throw new AppError('EXPRESSION_TYPE');const sep=dataText(b),parts=a.map(dataText);if(parts.reduce((n,x)=>n+x.length,0)+Math.max(0,parts.length-1)*sep.length>2_000_000)throw new AppError('EXPRESSION_RANGE');return parts.join(sep);}case 'eq':return equalValues(a,b);case 'ne':return !equalValues(a,b);
          case 'concat':if(typeof a!=='string'||typeof b!=='string')throw new AppError('EXPRESSION_TYPE');if(a.length+b.length>2_000_000)throw new AppError('EXPRESSION_RANGE');return a+b;
          case 'add':return checked(requireNumber(a)+requireNumber(b));case 'subtract':return checked(requireNumber(a)-requireNumber(b));case 'multiply':return checked(requireNumber(a)*requireNumber(b));case 'divide':return checked(requireNumber(a)/requireNumber(b));case 'modulo':return checked(requireNumber(a)%requireNumber(b));
          case 'lt':return requireNumber(a)<requireNumber(b);case 'lte':return requireNumber(a)<=requireNumber(b);case 'gt':return requireNumber(a)>requireNumber(b);case 'gte':return requireNumber(a)>=requireNumber(b);
        }
      }
    }
  }
  return copyValue(visit(expr));
}
