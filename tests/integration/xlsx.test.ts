// @vitest-environment jsdom
import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {readWorkbookParts,workbookSheets,readSheet,exportWorkbook} from '../../src/core/advanced/xlsx.ts';
describe('XLSX integration',()=>{
 it('reads named sheets and typed sparse rows',async()=>{const parts=await readWorkbookParts(new Uint8Array(readFileSync('tests/fixtures/phase15-workbook.xlsx')));const sheets=workbookSheets(parts);expect(sheets.map(s=>s.name)).toEqual(['Data','Second']);expect(readSheet(parts,sheets[0]!)).toEqual([['ID','Name','Active'],['001','Example',true],[null,null,null],[null,null,42]]);expect(readSheet(parts,sheets[1]!)).toEqual([['Other']]);});
 it('round-trips trailing null cells and empty rows',async()=>{const p=await readWorkbookParts(exportWorkbook([[1,null],[null,null],[]]));expect(readSheet(p,workbookSheets(p)[0]!)).toEqual([[1,null],[null,null],[null,null]]);});
 it('rejects formula cells',()=>{const enc=new TextEncoder();const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';const parts=new Map([['xl/worksheets/sheet1.xml',enc.encode(`<worksheet xmlns="${ns}"><sheetData><row><c r="A1"><f>1+1</f><v>2</v></c></row></sheetData></worksheet>`)]]);expect(()=>readSheet(parts,{name:'Data',path:'xl/worksheets/sheet1.xml'})).toThrow();});
});
