import { z } from 'zod/v4';
import type { ProjectionDefinition } from '@deepseek-ai/dsh-session-projection';
const taskSchema = z.object({task:z.string(),outcome:z.string(),failureCode:z.string().nullable(),turn:z.number()});
export type TaskState = z.infer<typeof taskSchema>;
declare module '@deepseek-ai/dsh-session-projection/types' { interface SessionProjectionMap { teamworkTask: TaskState; teamworkStep: StepState } }
export const taskProjection = {
  key:'teamworkTask',stateSchema:taskSchema,init:()=>({task:'',outcome:'not-started',failureCode:null,turn:0}),
  apply:(state,event)=>{
    if(event.type==='user/message' && event.data.source.kind==='user') {
      const text=event.data.content.filter(b=>b.type==='text').map(b=>b.text).join('\n');
      // Empty for a message with no text: the phone app titles such a session in its own language.
      return {...state,task:text.slice(0,240)};
    }
    if(event.type==='turn/start') return {...state,turn:event.data.turn,outcome:'running',failureCode:null};
    if(event.type==='turn/end') return {...state,outcome:event.data.reason.kind,failureCode:event.data.reason.kind==='error' ? event.data.reason.error.code ?? 'UNKNOWN' : null};
    return state;
  },wire:{viewSchema:taskSchema,view:state=>state},stateVersion:1,
} satisfies ProjectionDefinition<'teamworkTask',TaskState>;
const stepSchema = z.object({turn:z.number(),count:z.number(),tool:z.string(),target:z.string()});
export type StepState = z.infer<typeof stepSchema>;
/** The most of a step's target a session summary carries: a path or a command's first line, never a file's contents. */
const TARGET_CHARS = 120;
/** What a tool call works on, as the phone's session view names it; '' when its arguments name nothing. */
export function stepTarget(args:string) {
  try {
    const parsed:unknown = JSON.parse(args);
    if (parsed && typeof parsed==='object') for (const key of ['command','path','file_path','query','url','description']) {
      const value = (parsed as Record<string,unknown>)[key];
      if (typeof value==='string') return value.split('\n')[0]!.slice(0,TARGET_CHARS);
    }
  } catch { /* Not JSON: nothing worth showing. */ }
  return '';
}
/**
 * The running turn's progress for the phone's session list: how many tool calls
 * it has made and what the latest works on. A new turn starts at zero and an
 * ended one clears, so an idle session says nothing.
 */
export const stepProjection = {
  key:'teamworkStep',stateSchema:stepSchema,init:()=>({turn:0,count:0,tool:'',target:''}),
  apply:(state,event)=>{
    if(event.type==='turn/start') return {turn:event.data.turn,count:0,tool:'',target:''};
    if(event.type==='tool/call') return {...state,count:state.count+1,tool:event.data.name.slice(0,100),target:stepTarget(event.data.arguments)};
    if(event.type==='turn/end') return {...state,count:0,tool:'',target:''};
    return state;
  },wire:{viewSchema:stepSchema,view:state=>state},stateVersion:1,
} satisfies ProjectionDefinition<'teamworkStep',StepState>;
